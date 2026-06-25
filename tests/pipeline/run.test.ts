import { describe, it, expect } from 'vitest';
import { run } from '../../src/pipeline/run';
import type { SheetClient, SheetState } from '../../src/sheet/client';
import type { JobRow } from '../../src/schema/job';
import type { EmployerRow } from '../../src/schema/employer';
import type { PlacesClient } from '../../src/places/client';
import type { JobSource } from '../../src/sources/types';

function fakeSheet(): SheetClient & { jobs: JobRow[]; emps: EmployerRow[]; state: SheetState | null } {
  const s: any = { jobs: [], emps: [], state: null };
  s.readJobs = async () => s.jobs;
  s.appendJobs = async (r: JobRow[]) => { s.jobs.push(...r); };
  s.enrichJobs = async () => {};
  s.readEmployers = async () => s.emps;
  s.appendEmployers = async (r: EmployerRow[]) => { s.emps.push(...r); };
  s.enrichEmployers = async () => {};
  s.readState = async () => s.state;
  s.writeState = async (x: SheetState) => { s.state = x; };
  return s;
}

const places: PlacesClient = { async searchText() {
  return [{ placeId: 'P1', name: 'Endurskoðun ehf', types: [], address: 'Akureyri', lat: 65.6, lng: -18, mapsUrl: 'm' }]; } };

const jobSource: JobSource = { name: 'alfred', async fetchPostings() {
  return [
    { source: 'alfred', externalId: 'bokari', title: 'Bókari', employer: 'X', location: 'Akureyri', url: 'http://a/bokari', rawText: 'r' },
    { source: 'alfred', externalId: 'bilstjori', title: 'Bílstjóri', employer: 'Y', location: 'Akureyri', url: 'http://a/bilstjori', rawText: 'r' },
  ]; } };

const baseDeps = (sheet: SheetClient, dryRun = false) => ({
  sheet, places, fetchHtml: async () => '', jobSources: [jobSource],
  employerCategories: [{ label: 'accounting' as const, queries: ['q'] }],
  settings: { akureyri: { lat: 65.6, lng: -18, radiusM: 5000 }, userAgent: 'ua', maxClassifyPerRun: 40 },
  now: () => new Date('2026-06-24T07:00:00Z'), dryRun,
  // classify: bokari=accounting (kept), bilstjori=other (dropped)
  classify: async (prompt: string) => prompt.includes('Bókari')
    ? '{"roleFit":"accounting","languageReq":"icelandic-required","summary":"Bókari"}'
    : '{"roleFit":"other","languageReq":"unclear","summary":"Bílstjóri"}',
});

describe('pipeline run', () => {
  it('writes office-relevant jobs + employers, drops "other", caches classifications', async () => {
    const sheet = fakeSheet();
    const res = await run(baseDeps(sheet));
    expect(sheet.jobs.map(j => j.id)).toEqual(['alfred:bokari']);     // bilstjori dropped
    expect(sheet.jobs[0]).toMatchObject({ roleFit: 'accounting', language: 'icelandic-required', isNew: 'NEW' });
    expect(sheet.emps.map(e => e.id)).toEqual(['P1']);
    expect(res).toMatchObject({ jobsNew: 1, employersNew: 1 });
    expect(sheet.state!.classifierCache['alfred:bokari']).toBeDefined();
    expect(sheet.state!.classifierCache['alfred:bilstjori']).toBeDefined();   // 'other' cached too (won't re-call)
  });

  it('dryRun writes nothing', async () => {
    const sheet = fakeSheet();
    await run(baseDeps(sheet, true));
    expect(sheet.jobs).toHaveLength(0);
    expect(sheet.emps).toHaveLength(0);
    expect(sheet.state).toBeNull();
  });
});
