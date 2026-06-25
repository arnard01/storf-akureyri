export interface JobPosting {
  source: string;
  externalId: string;
  title: string;
  employer: string;
  location: string;
  url: string;
  postedAt?: string;
  deadline?: string;
  rawText: string;
}

export type FetchHtml = (url: string) => Promise<string>;

export interface JobSource {
  name: string;
  fetchPostings(fetchHtml: FetchHtml): Promise<JobPosting[]>;
}

export function makeFetchHtml(userAgent: string, fetchFn: typeof fetch = fetch): FetchHtml {
  return async (url: string) => {
    const res = await fetchFn(url, { headers: { 'User-Agent': userAgent, 'Accept-Language': 'is,en' } });
    if (!res.ok) throw new Error(`fetch ${res.status} for ${url}`);
    return res.text();
  };
}
