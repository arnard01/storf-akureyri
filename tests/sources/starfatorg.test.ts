import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseStarfatorg } from '../../src/sources/starfatorg';

const html = readFileSync(new URL('../fixtures/starfatorg.html', import.meta.url), 'utf8');

describe('parseStarfatorg', () => {
  it('extracts postings with the required fields', () => {
    const out = parseStarfatorg(html);
    expect(out.length).toBeGreaterThan(0);
    expect(out.length).toBe(12);
    for (const p of out) {
      expect(p.source).toBe('starfatorg');
      expect(p.externalId).toBeTruthy();
      expect(p.title).toBeTruthy();
      expect(p.url).toMatch(/^https?:\/\//);
    }
  });
});
