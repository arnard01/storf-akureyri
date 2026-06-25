import type { PlacesClient, PlaceRecord } from '../places/client';
import type { EmployerCategory } from '../../config/employer-categories';
import { emptyEmployerRow, type EmployerRow } from '../schema/employer';

export function placeToEmployerRow(p: PlaceRecord, category: string): EmployerRow {
  const r = emptyEmployerRow();
  r.id = p.placeId; r.name = p.name; r.category = category; r.address = p.address;
  r.phone = p.nationalPhone ?? ''; r.website = p.website ?? ''; r.mapsUrl = p.mapsUrl ?? '';
  return r;
}

export async function collectEmployers(
  places: PlacesClient, cats: EmployerCategory[], area: { lat: number; lng: number; radiusM: number },
): Promise<EmployerRow[]> {
  const byId = new Map<string, EmployerRow>();
  for (const cat of cats) {
    for (const q of cat.queries) {
      let found: PlaceRecord[];
      try { found = await places.searchText({ textQuery: q, ...area }); }
      catch { continue; }                              // one bad query never sinks the run
      for (const p of found) if (p.placeId && !byId.has(p.placeId)) byId.set(p.placeId, placeToEmployerRow(p, cat.label));
    }
  }
  return [...byId.values()];
}
