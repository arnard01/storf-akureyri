import { describe, it, expect } from 'vitest';
import { collectEmployers, placeToEmployerRow } from '../../src/engines/employers';
import type { PlaceRecord, PlacesClient } from '../../src/places/client';

const rec = (id: string, name: string): PlaceRecord => ({
  placeId: id, name, types: [], address: 'Akureyri', lat: 65.68, lng: -18.09, mapsUrl: 'm' });

describe('employer engine', () => {
  it('placeToEmployerRow maps fields + sets category', () => {
    const r = placeToEmployerRow(rec('P1', 'Endurskoðun ehf'), 'accounting');
    expect(r).toMatchObject({ id: 'P1', name: 'Endurskoðun ehf', category: 'accounting', mapsUrl: 'm' });
  });

  it('collectEmployers queries every category query and dedups by placeId', async () => {
    const calls: string[] = [];
    const places: PlacesClient = { async searchText({ textQuery }) {
      calls.push(textQuery);
      return [rec('SAME', 'Dup Co')];   // same place returned for every query
    } };
    const out = await collectEmployers(places,
      [{ label: 'accounting', queries: ['q1', 'q2'] }], { lat: 0, lng: 0, radiusM: 1 });
    expect(calls).toEqual(['q1', 'q2']);
    expect(out).toHaveLength(1);                 // deduped
    expect(out[0].category).toBe('accounting');
  });
});
