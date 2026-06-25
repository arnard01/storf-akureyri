import * as cheerio from 'cheerio';
import type { JobPosting, JobSource, FetchHtml } from './types';

const BASE = 'https://island.is';
const LIST_URL = `${BASE}/starfatorg?location=Nor%C3%B0urland+eystra`;

/**
 * Parse the server-rendered Starfatorg results page.
 *
 * Extraction method: DOM anchor parsing.
 * island.is renders the job listing server-side — the 993 KB HTML contains 12 fully-rendered
 * job cards in the fixture. Each posting is an <a> element with:
 *   - aria-label="[job title]"
 *   - href="/starfatorg/[externalId]"
 * Inside the anchor, the first two <p> elements are category and employer.
 * The deadline appears in a <span> with text matching "Umsóknarfrestur: DD.MM.YYYY".
 *
 * The brief's generic selector `a[href*="/starfatorg/"]` correctly identifies the anchors;
 * we additionally require the aria-label to be present (confirms it's a job card, not a
 * navigation link) and that the path has a real slug after /starfatorg/.
 */
export function parseStarfatorg(html: string): JobPosting[] {
  const $ = cheerio.load(html);
  const out: JobPosting[] = [];

  $('a[href*="/starfatorg/"]').each((_i, el) => {
    const href = $(el).attr('href') ?? '';
    // Require a slug segment after /starfatorg/ (not just the listing page itself)
    if (!/\/starfatorg\/.+/.test(href)) return;

    const title = $(el).attr('aria-label')?.trim() ?? '';
    if (!title) return; // no aria-label = not a job card; skip cleanly rather than guess

    const url = href.startsWith('http') ? href : BASE + href;
    // The slug is the last path segment (e.g. "c-2BdYe4VaSXUx5djBupHlEr")
    const externalId = href.split('/').filter(Boolean).pop() ?? href;

    // First two <p> elements inside the card: [0] = category, [1] = employer
    const paragraphs = $(el).find('p');
    const employer = paragraphs.eq(1).text().trim();

    // Deadline: span containing "Umsóknarfrestur: DD.MM.YYYY"
    const deadlineMatch = $(el).text().match(/Umsóknarfrestur:\s*(\d{2}\.\d{2}\.\d{4})/);
    const deadline = deadlineMatch ? deadlineMatch[1] : undefined;

    const rawText = $(el).text().replace(/\s+/g, ' ').trim();

    out.push({
      source: 'starfatorg',
      externalId,
      title,
      employer,
      location: 'Norðurland eystra',
      url,
      deadline,
      rawText,
    });
  });

  // Dedup by externalId (page could theoretically repeat a card)
  return [...new Map(out.map(p => [p.externalId, p])).values()];
}

export const starfatorg: JobSource = {
  name: 'starfatorg',
  async fetchPostings(fetchHtml: FetchHtml): Promise<JobPosting[]> {
    return parseStarfatorg(await fetchHtml(LIST_URL));
  },
};
