import { describe, it, expect } from 'vitest';
import { GooglePlacesClient } from '../../src/places/client';

const fakeFetch = async (_url: any, _init: any) => ({
  ok: true,
  json: async () => ({ places: [{
    id: 'PID1', displayName: { text: 'Endurskoðun Norðurlands' }, types: ['accounting'],
    formattedAddress: 'Glerárgata 1, Akureyri', location: { latitude: 65.68, longitude: -18.09 },
    nationalPhoneNumber: '460 1000', websiteUri: 'https://x.is', googleMapsUri: 'https://maps/x' }] }),
}) as any;

describe('GooglePlacesClient', () => {
  it('maps the Places searchText response to PlaceRecord[]', async () => {
    const c = new GooglePlacesClient('key', fakeFetch);
    const out = await c.searchText({ textQuery: 'endurskoðun Akureyri', lat: 65.68, lng: -18.09, radiusM: 5000 });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ placeId: 'PID1', name: 'Endurskoðun Norðurlands', address: 'Glerárgata 1, Akureyri' });
  });

  it('throws on non-ok response', async () => {
    const bad = async () => ({ ok: false, status: 403, text: async () => 'denied' }) as any;
    const c = new GooglePlacesClient('key', bad);
    await expect(c.searchText({ textQuery: 'x', lat: 0, lng: 0, radiusM: 1 })).rejects.toThrow('Places 403');
  });
});
