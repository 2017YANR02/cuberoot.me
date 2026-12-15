/** The browser never supplies a competitor, render parameters, a job ID or a file name. */
export type TrailFilmView =
  | { state: 'link' | 'subscribe' | 'offline' | 'idle' | 'full' }
  | { state: 'queued'; ahead: number }
  | { state: 'rendering'; progress: number }
  | { state: 'failed'; reason: 'unavailable' | 'no_results' | 'expired'; retryAfter: number }
  | { state: 'ready'; playback: string; expires: number; refreshable: boolean; checked: string };
