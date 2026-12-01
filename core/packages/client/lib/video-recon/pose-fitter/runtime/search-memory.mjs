// These budgets apply to the search workers' WASM heaps. In bidirectional
// mode the page also retains meeting keys to join the two workers' paths.
export const SINGLE_SEARCH_BYTES = 512 * 1024 * 1024;
export const PARALLEL_SIDE_BYTES = 224 * 1024 * 1024;
export const MAX_MEETING_KEYS = 262_144;
export const SEARCH_MEMORY_ERROR = 'review_memory_budget';

export function runSearchRequest(engine, request, budget) {
  if (engine.memoryBytes >= budget) throw new Error(SEARCH_MEMORY_ERROR);
  try {
    const result = engine.call('move_search_json', request);
    if (engine.memoryBytes >= budget) throw new Error(SEARCH_MEMORY_ERROR);
    if (result.Err) throw new Error(result.Err);
    return result.Ok;
  } catch (error) {
    if (engine.memoryBytes >= budget || /out of memory|memory allocation .*failed|(?:unable|failed) to grow.*memory/i.test(String(error))) {
      throw new Error(SEARCH_MEMORY_ERROR);
    }
    throw error;
  }
}
