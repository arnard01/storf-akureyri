import { describe, it, expect } from 'vitest';
import { emptyJobRow, JOB_COLUMNS, JOB_OWNER } from '../../src/schema/job';

describe('job schema', () => {
  it('emptyJobRow has every column and sane defaults', () => {
    const r = emptyJobRow();
    for (const k of JOB_COLUMNS) expect(k in r).toBe(true);
    expect(r.status).toBe('');
    expect(r.isNew).toBe('');
  });
  it('owner columns are a subset of all columns', () => {
    for (const k of JOB_OWNER) expect(JOB_COLUMNS).toContain(k);
  });
});
