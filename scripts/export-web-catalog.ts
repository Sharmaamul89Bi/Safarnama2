import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALL_14_CATEGORIES,
  ALL_36_STATES_AND_UTS,
  GEOGRAPHICAL_REGIONS,
  PILOT_DESTINATIONS,
} from '../apps/api/src/database/seed-data/reference-data.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(__dirname, '../apps/web/src/data/catalog-snapshot.json');

mkdirSync(dirname(outPath), { recursive: true });

const snapshot = {
  generatedFrom: 'apps/api/src/database/seed-data/reference-data.ts',
  states: ALL_36_STATES_AND_UTS,
  regions: GEOGRAPHICAL_REGIONS,
  categories: ALL_14_CATEGORIES,
  destinations: PILOT_DESTINATIONS.filter((d) => d.cmsStatus === 'published'),
};

writeFileSync(outPath, JSON.stringify(snapshot));
console.log(
  `Exported ${snapshot.destinations.length} published destinations, ${snapshot.states.length} states, ${snapshot.categories.length} categories, ${snapshot.regions.length} regions -> ${outPath}`,
);
