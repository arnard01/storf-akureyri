export interface PlaceRecord {
  placeId: string; name: string; types: string[]; address: string;
  lat: number; lng: number; nationalPhone?: string; website?: string; mapsUrl?: string;
}

export interface PlacesClient {
  searchText(q: { textQuery: string; lat: number; lng: number; radiusM: number }): Promise<PlaceRecord[]>;
}

const FIELD_MASK = [
  'places.id', 'places.displayName', 'places.types', 'places.formattedAddress', 'places.location',
  'places.nationalPhoneNumber', 'places.websiteUri', 'places.googleMapsUri',
].join(',');

export class GooglePlacesClient implements PlacesClient {
  constructor(private apiKey: string, private fetchFn: typeof fetch = fetch) {}

  async searchText(q: { textQuery: string; lat: number; lng: number; radiusM: number }): Promise<PlaceRecord[]> {
    const body = {
      textQuery: q.textQuery, languageCode: 'is', regionCode: 'IS',
      locationBias: { circle: { center: { latitude: q.lat, longitude: q.lng }, radius: q.radiusM } },
    };
    const res = await this.fetchFn('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': this.apiKey, 'X-Goog-FieldMask': FIELD_MASK },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Places ${res.status}: ${await res.text()}`);
    const data = await res.json() as { places?: any[] };
    return (data.places ?? []).map(p => ({
      placeId: p.id, name: p.displayName?.text ?? '', types: p.types ?? [],
      address: p.formattedAddress ?? '', lat: p.location?.latitude ?? 0, lng: p.location?.longitude ?? 0,
      nationalPhone: p.nationalPhoneNumber, website: p.websiteUri, mapsUrl: p.googleMapsUri,
    }));
  }
}
