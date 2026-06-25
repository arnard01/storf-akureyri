import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseAlfred } from '../../src/sources/alfred';

const html = readFileSync(new URL('../fixtures/alfred.html', import.meta.url), 'utf8');

describe('parseAlfred', () => {
  it('extracts Akureyri postings linking to /starf/', () => {
    const out = parseAlfred(html);
    expect(out.length).toBeGreaterThan(0);
    // Pinned count derived from tests/fixtures/alfred.html captured 2026-06-24.
    // Update this constant if the fixture is refreshed.
    expect(out.length).toBe(5);
    for (const p of out) {
      expect(p.source).toBe('alfred');
      expect(p.url).toContain('/starf/');
      expect(p.externalId).toBeTruthy();
      expect(p.title).toBeTruthy();
    }
    // Regression: titles like "Glerárskóli: Aðstoðarmatráður" must yield a non-empty employer.
    expect(out.some(p => p.employer !== '')).toBe(true);
  });
});
