import { describe, it, expect } from 'vitest';
import { collectJobs } from '../../src/engines/jobs';
import type { JobSource, JobPosting } from '../../src/sources/types';

const post = (id: string): JobPosting => ({ source: 's', externalId: id, title: 't', employer: 'e',
  location: 'Akureyri', url: 'http://x/' + id, rawText: 'r' });

describe('collectJobs', () => {
  it('aggregates postings from every source', async () => {
    const a: JobSource = { name: 'a', async fetchPostings() { return [post('1')]; } };
    const b: JobSource = { name: 'b', async fetchPostings() { return [post('2')]; } };
    const out = await collectJobs([a, b], async () => '');
    expect(out.map(p => p.externalId).sort()).toEqual(['1', '2']);
  });

  it('a failing source never sinks the others', async () => {
    const bad: JobSource = { name: 'bad', async fetchPostings() { throw new Error('boom'); } };
    const good: JobSource = { name: 'good', async fetchPostings() { return [post('9')]; } };
    const out = await collectJobs([bad, good], async () => '');
    expect(out).toHaveLength(1);
    expect(out[0].externalId).toBe('9');
  });
});
