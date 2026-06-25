import type { JobSource } from '../src/sources/types';
import { starfatorg } from '../src/sources/starfatorg';
import { alfred } from '../src/sources/alfred';
import { akureyrarbaer } from '../src/sources/akureyrarbaer';

export const JOB_SOURCES: JobSource[] = [starfatorg, alfred, akureyrarbaer];

// Most-authoritative-first; consumed by dedupeAcrossSources for brand-new cross-posts.
export const SOURCE_PREFERENCE: string[] = ['akureyrarbaer', 'starfatorg', 'alfred'];
