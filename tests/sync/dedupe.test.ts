import { describe, it, expect } from 'vitest';
import { dedupeAcrossSources } from '../../src/sync/dedupe';
import type { JobPosting } from '../../src/sources/types';

const PREF = ['akureyrarbaer', 'starfatorg', 'alfred'];

function p(source: string, externalId: string, title: string): JobPosting {
  return { source, externalId, title, employer: 'E', location: 'Akureyri', url: 'u', rawText: 'r' };
}

describe('dedupeAcrossSources', () => {
  it('collapses same-title postings from different sources to one survivor', () => {
    const out = dedupeAcrossSources(
      [p('alfred', 'a1', 'Bókari'), p('akureyrarbaer', '99', 'Bókari')],
      new Set(), PREF,
    );
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe('akureyrarbaer'); // higher preference wins for new jobs
  });

  it('keeps the existing-row member over a higher-preference newcomer (continuity)', () => {
    const out = dedupeAcrossSources(
      [p('akureyrarbaer', '99', 'Bókari'), p('alfred', 'a1', 'Bókari')],
      new Set(['alfred:a1']), PREF,
    );
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe('alfred'); // alfred:a1 already has a row → preserve it
  });

  it('uses preference when two members both already have rows', () => {
    const out = dedupeAcrossSources(
      [p('alfred', 'a1', 'Bókari'), p('akureyrarbaer', '99', 'Bókari')],
      new Set(['alfred:a1', 'akureyrarbaer:99']), PREF,
    );
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe('akureyrarbaer');
  });

  it('treats titles differing only by case / whitespace / unicode form as duplicates', () => {
    const a = p('alfred', 'a1', '  Bókari   Aðstoð ');
    const b = p('akureyrarbaer', '99', 'bókari aðstoð'.normalize('NFD'));
    const out = dedupeAcrossSources([a, b], new Set(), PREF);
    expect(out).toHaveLength(1);
  });

  it('retains all distinct titles (no false merge) in stable order', () => {
    const out = dedupeAcrossSources(
      [p('alfred', 'a1', 'Bókari'), p('alfred', 'a2', 'Bílstjóri'), p('starfatorg', 's1', 'Ritari')],
      new Set(), PREF,
    );
    expect(out.map(x => x.externalId)).toEqual(['a1', 'a2', 's1']);
  });

  it('is a no-op for single-source input and empty existingIds', () => {
    const input = [p('alfred', 'a1', 'Bókari'), p('alfred', 'a2', 'Ritari')];
    expect(dedupeAcrossSources(input, new Set(), PREF)).toHaveLength(2);
  });
});
