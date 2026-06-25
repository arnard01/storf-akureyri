import { describe, it, expect } from 'vitest';
import { mergeRows } from '../../src/sync/merge';

type Row = { id: string; firstSeen: string; lastSeen: string; isNew: string;
  title: string; status: string; notes: string };
const owner: (keyof Row)[] = ['status', 'notes'];
const base = (over: Partial<Row>): Row => ({
  id: '', firstSeen: '', lastSeen: '', isNew: '', title: '', status: '', notes: '', ...over });

describe('mergeRows', () => {
  it('appends brand-new candidates with firstSeen/lastSeen/isNew set', () => {
    const r = mergeRows<Row>([], [base({ id: 'a:1', title: 'Bókari' })], owner, '2026-06-24');
    expect(r.toAppend).toHaveLength(1);
    expect(r.toAppend[0]).toMatchObject({ firstSeen: '2026-06-24', lastSeen: '2026-06-24', isNew: 'NEW' });
    expect(r.enrichments).toHaveLength(0);
  });

  it('enriches an existing row only in empty, non-owner cells + refreshes lastSeen', () => {
    const existing = [base({ id: 'a:1', title: '', firstSeen: '2026-06-01', lastSeen: '2026-06-01',
      isNew: 'NEW', status: 'applied', notes: 'mine' })];
    const cand = base({ id: 'a:1', title: 'Bókari', status: 'IGNORED', notes: 'IGNORED', lastSeen: '2026-06-24' });
    const r = mergeRows<Row>(existing, [cand], owner, '2026-06-24');
    expect(r.toAppend).toHaveLength(0);
    const patch = r.enrichments[0].patch;
    expect(patch.title).toBe('Bókari');     // empty cell filled
    expect(patch.lastSeen).toBe('2026-06-24');
    expect(patch.isNew).toBe('');            // stale NEW flag cleared
    expect('status' in patch).toBe(false);   // owner cell never touched
    expect('notes' in patch).toBe(false);
  });

  it('does not duplicate within a single batch of candidates', () => {
    const cands = [base({ id: 'a:1', title: 'X' }), base({ id: 'a:1', title: 'X dup' })];
    const r = mergeRows<Row>([], cands, owner, '2026-06-24');
    expect(r.toAppend).toHaveLength(1);
  });

  it('clears a stale NEW flag on an existing row even if no new data arrives', () => {
    const existing = [base({ id: 'a:1', title: 'Bókari', isNew: 'NEW' })];
    const r = mergeRows<Row>(existing, [], owner, '2026-06-24');
    expect(r.enrichments[0].patch).toEqual({ isNew: '' });
  });
});
