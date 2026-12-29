import './copy-space-basis.mts';
import { fileURLToPath } from 'node:url';
import { prepareShanghaiChart } from './space-atlas-chart.mjs';

await prepareShanghaiChart(fileURLToPath(new URL('../public/assets/space/', import.meta.url)));
