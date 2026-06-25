import type { JobPosting, JobSource, FetchHtml } from './types';

const BASE = 'https://alfred.is';
const LIST_URL = `${BASE}/vinnustadir/akureyri/storf`;

/**
 * Alfreð.is Akureyri workplace listings.
 *
 * Extraction method: __NEXT_DATA__ JSON script tag.
 * alfred.is is a Next.js app that embeds the full page data in a
 * <script id="__NEXT_DATA__"> block as JSON. This block is present in the
 * server-rendered HTML (verified against tests/fixtures/alfred.html) and
 * contains `props.pageProps.initialJobsData.jobs`, an array of job objects with
 * `id`, `slug`, `title`, `published`, `deadline`, and `description` fields.
 *
 * Using the JSON payload (rather than DOM/CSS selectors) is the most robust
 * strategy here: the CSS class names in alfred.is use hashed Next.js CSS Modules
 * identifiers (e.g. `card-base_container__eCB_0`) that will change on every
 * framework upgrade, whereas the __NEXT_DATA__ contract is a Next.js convention
 * that has been stable for years.
 *
 * The same approach Starfatorg uses (aria-label) would have worked too, but
 * alfred.is anchors carry no aria-label — the JSON path is cleaner.
 *
 * Each posting links to /starf/<slug> on alfred.is.
 *
 * Employer extraction: alfred.is's listing endpoint exposes no dedicated employer
 * field. Many Akureyri municipal postings encode it in the title as
 * "EmployerName: JobTitle" (colon-space delimiter). We extract from that pattern;
 * postings without the delimiter (e.g. free-text titles) get employer ''.
 */

/** Extract employer from titles formatted as "EmployerName: Role". */
function employerFromTitle(title: string): string {
  const colonIdx = title.indexOf(': ');
  return colonIdx > 0 ? title.slice(0, colonIdx).trim() : '';
}
export function parseAlfred(html: string): JobPosting[] {
  // Extract the __NEXT_DATA__ JSON block
  const match = html.match(/<script\s+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) return [];

  let data: unknown;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return [];
  }

  // Navigate: props → pageProps → initialJobsData → jobs
  const jobs: unknown[] =
    (data as Record<string, unknown>)?.props &&
    ((data as Record<string, unknown>).props as Record<string, unknown>)?.pageProps &&
    (
      ((data as Record<string, unknown>).props as Record<string, unknown>)
        .pageProps as Record<string, unknown>
    )?.initialJobsData
      ? (
          (
            (
              ((data as Record<string, unknown>).props as Record<string, unknown>)
                .pageProps as Record<string, unknown>
            ).initialJobsData as Record<string, unknown>
          ).jobs as unknown[]
        ) ?? []
      : [];

  const out: JobPosting[] = [];
  for (const job of jobs) {
    const j = job as Record<string, unknown>;
    const slug = typeof j.slug === 'string' ? j.slug : '';
    const title = typeof j.title === 'string' ? j.title.trim() : '';
    if (!slug || !title) continue;

    const url = `${BASE}/starf/${slug}`;
    const externalId = slug; // slug is the human-readable unique key
    const published = typeof j.published === 'string' ? j.published.slice(0, 10) : undefined;
    const deadline = typeof j.deadline === 'string' ? j.deadline.slice(0, 10) : undefined;
    const rawText =
      typeof j.description === 'string'
        ? j.description.replace(/\s+/g, ' ').trim()
        : title;

    out.push({
      source: 'alfred',
      externalId,
      title,
      employer: employerFromTitle(title),
      location: 'Akureyri',
      url,
      postedAt: published,
      deadline,
      rawText,
    });
  }

  // Dedup by externalId in case the page ever repeats a card
  return [...new Map(out.map(p => [p.externalId, p])).values()];
}

export const alfred: JobSource = {
  name: 'alfred',
  async fetchPostings(fetchHtml: FetchHtml): Promise<JobPosting[]> {
    return parseAlfred(await fetchHtml(LIST_URL));
  },
};
