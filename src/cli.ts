import { run } from './pipeline/run';
import { GoogleSheetClient } from './sheet/client';
import { GooglePlacesClient } from './places/client';
import { makeFetchHtml } from './sources/types';
import { makeAnthropicClassify } from './classify/anthropic';
import { JOB_SOURCES, SOURCE_PREFERENCE } from '../config/job-sources';
import { EMPLOYER_CATEGORIES } from '../config/employer-categories';
import { SETTINGS } from '../config/settings';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const res = await run({
    sheet: new GoogleSheetClient(required('GOOGLE_SHEETS_ID'), required('GOOGLE_SERVICE_ACCOUNT_JSON')),
    places: new GooglePlacesClient(required('GOOGLE_MAPS_API_KEY')),
    fetchHtml: makeFetchHtml(SETTINGS.userAgent),
    classify: makeAnthropicClassify(required('ANTHROPIC_API_KEY')),
    jobSources: JOB_SOURCES, sourcePreference: SOURCE_PREFERENCE, employerCategories: EMPLOYER_CATEGORIES, settings: SETTINGS,
    now: () => new Date(), dryRun, log: (m) => console.log(m),
  });
  console.log(JSON.stringify(res));
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
