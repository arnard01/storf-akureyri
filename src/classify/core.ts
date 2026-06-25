import type { JobPosting } from '../sources/types';

export interface JobClassification {
  roleFit: 'accounting' | 'architecture' | 'office' | 'other';
  languageReq: 'icelandic-required' | 'english-ok' | 'unclear';
  summary: string;
}

const ROLE = new Set(['accounting', 'architecture', 'office', 'other']);
const LANG = new Set(['icelandic-required', 'english-ok', 'unclear']);

export function cacheKey(p: JobPosting): string { return `${p.source}:${p.externalId}`; }

export function buildPrompt(p: JobPosting): string {
  return [
    'You classify Icelandic job postings for an office-job seeker in Akureyri.',
    'Return ONLY a JSON object with exactly these keys:',
    '  roleFit: one of "accounting" | "architecture" | "office" | "other"',
    '    ("office" = general administrative/clerical/HR/finance-adjacent office work;',
    '     "other" = anything that is not an office/accounting/architecture role).',
    '  languageReq: one of "icelandic-required" | "english-ok" | "unclear"',
    '  summary: a one-line plain summary (Icelandic ok), <= 140 chars.',
    '',
    `TITLE: ${p.title}`,
    `EMPLOYER: ${p.employer}`,
    `BODY: ${p.rawText.slice(0, 2000)}`,
  ].join('\n');
}

export function parseClassification(raw: string): JobClassification | null {
  const candidates: string[] = [];
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced) candidates.push(fenced[1]);
  candidates.push(raw.trim());
  const braces = raw.match(/\{[\s\S]*\}/); // outermost braces, last resort
  if (braces) candidates.push(braces[0]);

  for (const c of candidates) {
    let obj: any;
    try { obj = JSON.parse(c); } catch { continue; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) continue;
    if (!ROLE.has(obj.roleFit) || !LANG.has(obj.languageReq)) continue;
    if (typeof obj.summary !== 'string' || obj.summary.length === 0) continue;
    return { roleFit: obj.roleFit, languageReq: obj.languageReq, summary: obj.summary };
  }
  return null;
}
