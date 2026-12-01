import type { loadCpuFitter } from './wasm-host.mjs';

export const SINGLE_SEARCH_BYTES: number;
export const PARALLEL_SIDE_BYTES: number;
export const MAX_MEETING_KEYS: number;
export const SEARCH_MEMORY_ERROR: 'review_memory_budget';
export function runSearchRequest(engine: Awaited<ReturnType<typeof loadCpuFitter>>, request: unknown, budget: number): any;
