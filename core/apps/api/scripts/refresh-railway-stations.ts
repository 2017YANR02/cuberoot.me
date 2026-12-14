// Update the offline fallback from core/apps/api:
// curl -fsSL https://kyfw.12306.cn/otn/resources/js/framework/station_name.js | node --import tsx scripts/refresh-railway-stations.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { parseStations } from '../src/utils/railway_stations.js';

const table = parseStations(readFileSync(0, 'utf8'));
writeFileSync(new URL('../src/generated/railway-stations.json', import.meta.url), JSON.stringify(table, null, 2) + '\n');
