import { describe, it, expect } from 'vitest';
import { classifyJobs } from '../../src/classify/service';
import type { JobPosting } from '../../src/sources/types';

const mk = (id: string): JobPosting => ({ source: 'alfred', externalId: id, title: 'Bókari',
  employer: 'X', location: 'Akureyri', url: 'u', rawText: 'r' });
const ok = '{"roleFit":"accounting","languageReq":"icelandic-required","summary":"s"}';

describe('classifyJobs', () => {
  it('classifies uncached postings and writes them into the cache', async () => {
    let calls = 0;
    const { results, cache } = await classifyJobs([mk('1')], {}, async () => { calls++; return ok; }, 40);
    expect(calls).toBe(1);
    expect(results.get('alfred:1')).toMatchObject({ roleFit: 'accounting' });
    expect(cache['alfred:1']).toBeDefined();
  });

  it('reuses cache and never re-calls for a cached id', async () => {
    const seed = { 'alfred:1': { roleFit: 'office', languageReq: 'unclear', summary: 's' } as const };
    let calls = 0;
    const { results } = await classifyJobs([mk('1')], { ...seed }, async () => { calls++; return ok; }, 40);
    expect(calls).toBe(0);
    expect(results.get('alfred:1')!).toMatchObject({ roleFit: 'office' });
  });

  it('marks unclassified on model failure and does not poison the cache', async () => {
    const { results, cache } = await classifyJobs([mk('1')], {}, async () => { throw new Error('429'); }, 40);
    expect(results.get('alfred:1')).toBe('unclassified');
    expect(cache['alfred:1']).toBeUndefined();
  });

  it('respects maxCalls (leftover postings are unclassified this run)', async () => {
    let calls = 0;
    const { results } = await classifyJobs([mk('1'), mk('2')], {}, async () => { calls++; return ok; }, 1);
    expect(calls).toBe(1);
    const vals = [results.get('alfred:1'), results.get('alfred:2')];
    expect(vals.filter(v => v === 'unclassified')).toHaveLength(1);
  });
});
