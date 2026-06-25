import type { JobPosting } from '../sources/types';

/** Normalize a title for cross-source equality: unicode-fold, lowercase, collapse whitespace. */
function normTitle(title: string): string {
  return title.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Collapse the same real-world job appearing on multiple sources (cross-posting)
 * to ONE posting, BEFORE classification and merge.
 *
 * Key = normalized title only. Employers differ across sources (50skills says
 * "Akureyrarbær"; Alfreð extracts "Glerárskóli" from the title), so keying on
 * employer would wrongly prevent the match.
 *
 * Survivor for a title-group with >1 member:
 *   1. Continuity: if exactly one member already has a sheet row, keep it (so the
 *      owner's status/notes survive even when a job's "owning" source flips).
 *   2. Else fixed preference (earliest in `preference`), tiebroken by externalId.
 *
 * Single-member groups pass through. Output is stable in first-occurrence order.
 *
 * KNOWN LIMITATION (accepted): continuity covers the OVERLAP case (both sources
 * present in one run). It does NOT cover cross-run DISAPPEARANCE: if a job was
 * first seen on source A (owner annotated A's row), later also appears on a
 * higher-preference source B, and then A drops the listing — this run sees only
 * B, passes it through as a single-member group, and merge (which never deletes)
 * appends B as a new row while A's annotated row lingers orphaned. Net: one job,
 * two rows. This is not a regression (without dedup, cross-posts always produced
 * two rows); it is rare here because 50skills is the municipal origin, not the
 * aggregator. Closing it fully needs title-aware annotation carryover in merge.
 */
export function dedupeAcrossSources(
  postings: JobPosting[],
  existingIds: Set<string>,
  preference: string[],
): JobPosting[] {
  const rank = (source: string) => {
    const i = preference.indexOf(source);
    return i === -1 ? preference.length : i;
  };
  const better = (a: JobPosting, b: JobPosting) =>
    rank(a.source) < rank(b.source) ||
    (rank(a.source) === rank(b.source) && a.externalId < b.externalId);

  const groups = new Map<string, JobPosting[]>();
  for (const post of postings) {
    const key = normTitle(post.title);
    const g = groups.get(key);
    if (g) g.push(post); else groups.set(key, [post]);
  }

  const survivors: JobPosting[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) { survivors.push(group[0]); continue; }
    const existing = group.filter(post => existingIds.has(`${post.source}:${post.externalId}`));
    if (existing.length === 1) { survivors.push(existing[0]); continue; }
    const pool = existing.length > 1 ? existing : group;
    survivors.push(pool.reduce((best, post) => (better(post, best) ? post : best)));
  }
  return survivors;
}
