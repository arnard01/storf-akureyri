import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseAkureyrarbaer } from '../../src/sources/akureyrarbaer';

const json = readFileSync(new URL('../fixtures/akureyrarbaer.json', import.meta.url), 'utf8');
const raw = JSON.parse(json) as any[];

describe('parseAkureyrarbaer', () => {
  it('parses the live municipal feed: count = public postings, with correct field mapping', () => {
    const out = parseAkureyrarbaer(json);
    expect(out.length).toBeGreaterThan(0);
    // Pinned to the frozen fixture: one row per public posting.
    const publicCount = raw.filter(j => j.visibility === 'public').length;
    expect(out.length).toBe(publicCount);

    // Field mapping for the first public posting, re-derived from the fixture.
    const src = raw.find(j => j.visibility === 'public')!;
    const lang = src.languages.find((l: any) => l.language === 'is') ?? src.languages[0];
    const row = out.find(p => p.externalId === String(src.id))!;
    expect(row).toBeDefined();
    expect(row.source).toBe('akureyrarbaer');
    expect(row.employer).toBe('Akureyrarbær');
    expect(row.location).toBe('Akureyri');
    expect(row.title).toBe(lang.title.trim());
    expect(row.url).toBe(src.url);
    expect(row.deadline).toBe(typeof src.deadline === 'string' ? src.deadline.slice(0, 10) : undefined);
    expect(row.rawText.length).toBeGreaterThan(0);
  });

  it('falls back to the first language when none is "is"', () => {
    const j = JSON.stringify([
      { id: 1, url: 'u', visibility: 'public', deadline: '2026-07-01',
        languages: [{ language: 'en', title: 'Office Clerk', shortDescription: 'desc' }] },
    ]);
    const out = parseAkureyrarbaer(j);
    expect(out).toHaveLength(1);
    expect(out[0].title).toBe('Office Clerk');
    expect(out[0].employer).toBe('Akureyrarbær');
  });

  it('excludes non-public postings', () => {
    const j = JSON.stringify([
      { id: 1, url: 'u1', visibility: 'public', languages: [{ language: 'is', title: 'A' }] },
      { id: 2, url: 'u2', visibility: 'draft',  languages: [{ language: 'is', title: 'B' }] },
    ]);
    const out = parseAkureyrarbaer(j);
    expect(out.map(p => p.externalId)).toEqual(['1']);
  });

  it('skips postings with no id or no title, and returns [] on malformed input', () => {
    const j = JSON.stringify([
      { url: 'u', visibility: 'public', languages: [{ language: 'is', title: 'No id' }] },
      { id: 9, url: 'u', visibility: 'public', languages: [{ language: 'is', title: '' }] },
    ]);
    expect(parseAkureyrarbaer(j)).toEqual([]);
    expect(parseAkureyrarbaer('not json')).toEqual([]);
    expect(parseAkureyrarbaer('{"not":"an array"}')).toEqual([]);
  });
});
