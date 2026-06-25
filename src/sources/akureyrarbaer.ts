import type { JobPosting, JobSource, FetchHtml } from './types';

const FEED_URL = 'https://static-jobs-api.50skills.app/public/akureyri/jobs.json';
const EMPLOYER = 'Akureyrarbær';

/**
 * Akureyrarbær (municipality) job board, served by 50skills.
 *
 * Extraction method: a public static JSON feed (no auth) behind the
 * jobs.50skills.com/akureyri SPA. Each element is a job with `id`, `url`,
 * `deadline`, `visibility`, and a `languages[]` array whose entries carry the
 * `title`/`shortDescription` (the postings are Icelandic-only today). The
 * top-level `companyFullName` is just "Akureyri", so we label the employer
 * "Akureyrarbær" ourselves.
 *
 * JobSource passes a text fetcher; this feed is JSON, which we JSON.parse —
 * the same shape as parseAlfred (which parses an embedded JSON blob).
 */
interface RawLang { language?: string; title?: string; shortDescription?: string; description?: string }
interface RawJob {
  id?: number | string; url?: string; deadline?: string; visibility?: string; languages?: RawLang[];
}

function pickLang(langs: RawLang[]): RawLang | undefined {
  return langs.find(l => l.language === 'is') ?? langs[0];
}

export function parseAkureyrarbaer(jsonText: string): JobPosting[] {
  let data: unknown;
  try { data = JSON.parse(jsonText); } catch { return []; }
  if (!Array.isArray(data)) return [];

  const out: JobPosting[] = [];
  for (const item of data as RawJob[]) {
    if (item.visibility !== 'public') continue;             // only published roles
    const langs = Array.isArray(item.languages) ? item.languages : [];
    const lang = pickLang(langs);
    const title = typeof lang?.title === 'string' ? lang.title.trim() : '';
    const externalId = item.id != null ? String(item.id) : '';
    if (!externalId || !title) continue;

    const url = typeof item.url === 'string' && item.url
      ? item.url
      : `https://jobs.50skills.com/akureyri/${externalId}`;
    const deadline = typeof item.deadline === 'string' ? item.deadline.slice(0, 10) : undefined;
    const desc = lang?.shortDescription || lang?.description || title;
    const rawText = desc.replace(/\s+/g, ' ').trim();

    out.push({
      source: 'akureyrarbaer',
      externalId,
      title,
      employer: EMPLOYER,
      location: 'Akureyri',
      url,
      deadline,
      rawText,
    });
  }

  // Within-source dedup by externalId (matches parseAlfred).
  return [...new Map(out.map(p => [p.externalId, p])).values()];
}

export const akureyrarbaer: JobSource = {
  name: 'akureyrarbaer',
  async fetchPostings(fetchHtml: FetchHtml): Promise<JobPosting[]> {
    return parseAkureyrarbaer(await fetchHtml(FEED_URL));
  },
};
