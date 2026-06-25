export interface MergeResult<T> {
  toAppend: T[];
  enrichments: { rowIndex: number; patch: Partial<T> }[];
}

/**
 * Pure reconciliation of scraped candidates against the existing sheet rows.
 * - Dedup by `id` (against existing rows AND within this batch).
 * - New candidates are appended with firstSeen/lastSeen=runStamp and isNew='NEW'.
 * - Existing matches enrich only EMPTY, non-owner cells, refresh lastSeen, and clear isNew.
 * - Owner-owned columns are NEVER written.
 * - Any existing row still carrying a stale 'NEW' that is not re-marked this run is cleared.
 */
export function mergeRows<T extends Record<string, any>>(
  existing: T[], candidates: T[], ownerOwned: (keyof T)[], runStamp: string,
): MergeResult<T> {
  const owner = new Set(ownerOwned as string[]);
  const toAppend: T[] = [];
  const patches = new Map<number, Partial<T>>();   // existing rowIndex -> patch
  const appendedIds = new Set<string>();
  const indexById = new Map<string, number>();
  existing.forEach((r, i) => { if (r.id) indexById.set(r.id, i); });
  const touchedExisting = new Set<number>();

  for (const cand of candidates) {
    const id = cand.id as string;
    if (indexById.has(id)) {
      const rowIndex = indexById.get(id)!;
      touchedExisting.add(rowIndex);
      const target = existing[rowIndex];
      const patch: Partial<T> = (patches.get(rowIndex) ?? {});
      (patch as any).lastSeen = runStamp;
      if (target.isNew === 'NEW') (patch as any).isNew = '';
      for (const k of Object.keys(cand) as (keyof T)[]) {
        if (owner.has(k as string)) continue;
        if (k === 'firstSeen' || k === 'isNew' || k === 'lastSeen') continue;
        const empty = target[k] === '' || target[k] === undefined || target[k] === null;
        if (empty && cand[k] !== '' && cand[k] != null) (patch as any)[k] = cand[k];
      }
      patches.set(rowIndex, patch);
    } else if (!appendedIds.has(id)) {
      appendedIds.add(id);
      toAppend.push({ ...cand, firstSeen: runStamp, lastSeen: runStamp, isNew: 'NEW' });
    }
  }

  // Clear stale NEW flags on existing rows not re-marked this run.
  existing.forEach((r, i) => {
    if (r.isNew === 'NEW' && !touchedExisting.has(i)) {
      const patch = patches.get(i) ?? {};
      (patch as any).isNew = '';
      patches.set(i, patch);
    }
  });

  const enrichments = [...patches.entries()].map(([rowIndex, patch]) => ({ rowIndex, patch }));
  return { toAppend, enrichments };
}
