import { describe, it, expect } from 'vitest';
import { emptyEmployerRow, EMP_COLUMNS, EMP_OWNER } from '../../src/schema/employer';

describe('employer schema', () => {
  it('emptyEmployerRow has every column', () => {
    const r = emptyEmployerRow();
    for (const k of EMP_COLUMNS) expect(k in r).toBe(true);
  });
  it('owner columns subset', () => {
    for (const k of EMP_OWNER) expect(EMP_COLUMNS).toContain(k);
  });
});
