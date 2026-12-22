import { readFileSync } from 'node:fs';

type ZbllCase = { key?: string; algs: string[]; scrambles?: Record<string, string[]> };

// Resolve the published shared asset without inferring a type for each scramble.
export const zbllCases: Record<string, ZbllCase> = JSON.parse(
  readFileSync(new URL(import.meta.resolve('@cuberoot/shared/data/zbll.json')), 'utf8'),
);
