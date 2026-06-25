import type { JobPosting } from '../sources/types';
import { buildPrompt, parseClassification, cacheKey, type JobClassification } from './core';

export type ClassifyFn = (prompt: string) => Promise<string>;

export async function classifyJobs(
  postings: JobPosting[], cache: Record<string, JobClassification>, classify: ClassifyFn,
  maxCalls: number, log: (m: string) => void = () => {},
): Promise<{ results: Map<string, JobClassification | 'unclassified'>; cache: Record<string, JobClassification> }> {
  const results = new Map<string, JobClassification | 'unclassified'>();
  const nextCache = { ...cache };
  let calls = 0;
  for (const p of postings) {
    const key = cacheKey(p);
    if (results.has(key)) continue;
    if (key in nextCache) { results.set(key, nextCache[key]); continue; }
    if (calls >= maxCalls) { results.set(key, 'unclassified'); continue; }
    calls++;
    try {
      const raw = await classify(buildPrompt(p));
      const parsed = parseClassification(raw);
      if (parsed) { nextCache[key] = parsed; results.set(key, parsed); }
      else { results.set(key, 'unclassified'); log(`unparseable classification for ${key}`); }
    } catch (err) {
      results.set(key, 'unclassified'); log(`classify failed for ${key}: ${(err instanceof Error ? err.message : String(err))}`);
    }
  }
  return { results, cache: nextCache };
}
