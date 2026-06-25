import type { SheetClient } from '../sheet/client';
import type { PlacesClient } from '../places/client';
import type { JobSource, FetchHtml } from '../sources/types';
import type { EmployerCategory } from '../../config/employer-categories';
import type { ClassifyFn } from '../classify/service';
import type { SETTINGS as SETTINGS_T } from '../../config/settings';
import { collectEmployers } from '../engines/employers';
import { collectJobs } from '../engines/jobs';
import { classifyJobs } from '../classify/service';
import { cacheKey, type JobClassification } from '../classify/core';
import { mergeRows } from '../sync/merge';
import { dedupeAcrossSources } from '../sync/dedupe';
import { emptyJobRow, JOB_OWNER, type JobRow } from '../schema/job';
import { EMP_OWNER } from '../schema/employer';

export interface RunDeps {
  sheet: SheetClient; places: PlacesClient; fetchHtml: FetchHtml; classify: ClassifyFn;
  jobSources: JobSource[]; employerCategories: EmployerCategory[];
  sourcePreference: string[];
  settings: typeof SETTINGS_T; now: () => Date; dryRun: boolean; log?: (m: string) => void;
}
export interface RunResult { jobsNew: number; jobsClassified: number; employersNew: number; }

export async function run(deps: RunDeps): Promise<RunResult> {
  const log = deps.log ?? (() => {});
  const stamp = deps.now().toISOString().slice(0, 10);
  const state = (await deps.sheet.readState()) ?? { lastRunAt: '', classifierCache: {} as Record<string, JobClassification> };

  const employers = await collectEmployers(deps.places, deps.employerCategories, deps.settings.akureyri);
  const postings = await collectJobs(deps.jobSources, deps.fetchHtml, log);

  const existingJobs = await deps.sheet.readJobs();
  const existingIds = new Set(existingJobs.map(r => r.id));
  const deduped = dedupeAcrossSources(postings, existingIds, deps.sourcePreference);

  const { results, cache } = await classifyJobs(deduped, state.classifierCache as Record<string, JobClassification>, deps.classify, deps.settings.maxClassifyPerRun, log);

  const jobCandidates: JobRow[] = [];
  for (const p of deduped) {
    const c = results.get(cacheKey(p));
    if (c && c !== 'unclassified' && c.roleFit === 'other') continue;   // skip irrelevant roles
    const r = emptyJobRow();
    r.id = cacheKey(p); r.source = p.source; r.title = p.title; r.employer = p.employer;
    r.location = p.location; r.posted = p.postedAt ?? ''; r.deadline = p.deadline ?? ''; r.url = p.url;
    if (c && c !== 'unclassified') { r.roleFit = c.roleFit; r.language = c.languageReq; r.summary = c.summary; }
    else { r.roleFit = 'unclassified'; }
    jobCandidates.push(r);
  }

  const existingEmps = await deps.sheet.readEmployers();
  const jobMerge = mergeRows<JobRow>(existingJobs, jobCandidates, JOB_OWNER, stamp);
  const empMerge = mergeRows(existingEmps, employers, EMP_OWNER, stamp);

  const result: RunResult = {
    jobsNew: jobMerge.toAppend.length,
    jobsClassified: [...results.values()].filter(v => v !== 'unclassified').length,
    employersNew: empMerge.toAppend.length,
  };

  if (deps.dryRun) { log(`[dry-run] jobsNew=${result.jobsNew} employersNew=${result.employersNew}`); return result; }

  await deps.sheet.appendJobs(jobMerge.toAppend);
  await deps.sheet.enrichJobs(jobMerge.enrichments);
  await deps.sheet.appendEmployers(empMerge.toAppend);
  await deps.sheet.enrichEmployers(empMerge.enrichments);
  await deps.sheet.writeState({ lastRunAt: deps.now().toISOString(), classifierCache: cache });

  log(`done jobsNew=${result.jobsNew} employersNew=${result.employersNew} classified=${result.jobsClassified}`);
  return result;
}
