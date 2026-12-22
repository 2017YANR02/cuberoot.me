import { readFileSync } from 'node:fs';
import type { Dataset } from './types';

// Only the catalog generator and research tests need these raw records.
// Preserve the publication order without inferring types for every JSON literal.
const datasets = [
  'historical', 'historical-brands', 'historical-collectibles', 'gan', 'gan-smart',
  'moyu-yj', 'moyu-yj-variants', 'qiyi-other', 'qiyi-xman',
].map(name => JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8')) as Dataset);

export const researchCubes = datasets.flatMap(dataset => dataset.cubes);
// Both language editions use mainland-China CNY quotes only. Filter before any
// view, evidence filter, coverage count or JSON export consumes the catalog.
// Keep original research observations in the datasets; never convert an
// overseas amount or change its market to manufacture a domestic quote.
export const CUBES = researchCubes.map(cube => ({
  ...cube,
  prices: cube.prices.filter(price => price.region === 'CN' && price.currency === 'CNY'),
}));
export const SOURCES = datasets.flatMap(dataset => dataset.sources);
