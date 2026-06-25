import type { JobSource, JobPosting, FetchHtml } from '../sources/types';

export async function collectJobs(
  sources: JobSource[], fetchHtml: FetchHtml, log: (m: string) => void = () => {},
): Promise<JobPosting[]> {
  const all: JobPosting[] = [];
  for (const src of sources) {
    try {
      const postings = await src.fetchPostings(fetchHtml);
      log(`${src.name}: ${postings.length} postings`);
      all.push(...postings);
    } catch (err) {
      log(`${src.name} FAILED: ${(err instanceof Error ? err.message : String(err))}`);   // resilient: keep going
    }
  }
  return all;
}
