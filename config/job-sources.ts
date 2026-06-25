import type { JobSource } from '../src/sources/types';
import { starfatorg } from '../src/sources/starfatorg';
import { alfred } from '../src/sources/alfred';
// NOTE (v1): fiftyskills is DEFERRED (Task 8 skipped) — only two v1 sources registered.
export const JOB_SOURCES: JobSource[] = [starfatorg, alfred];
