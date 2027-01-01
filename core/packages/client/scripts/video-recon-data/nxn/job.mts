/** Small, job-relative observation and result files. Video pixels stay in a
 * separate random-access source so callers never have to copy the movie. */
export interface Job {
  report?(...values: (string | number)[]): void;
  has(name: string): boolean;
  get(name: string): Uint8Array | undefined;
  set(name: string, value: Uint8Array): void;
}

export function assert(condition: unknown, message = 'Invalid NxN observation'): asserts condition {
  if (!condition) throw new Error(message);
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function bytes(job: Job, name: string) {
  const data = job.get(name);
  assert(data, 'Missing NxN observation ' + name);
  return data;
}

export function text(job: Job, name: string) {
  return decoder.decode(bytes(job, name));
}

export function json(job: Job, name: string) {
  return JSON.parse(text(job, name + '.json'));
}

export function write(job: Job, name: string, value: string) {
  job.set(name, encoder.encode(value));
}

export function checkTimeline({ time, first }: { time: number[]; first: number }, frames: number) {
  assert(Number.isInteger(first) && first >= 0 && time.length === frames && frames > 1 &&
    time.every((t, i) => Number.isFinite(t) && (!i || t > time[i - 1])), 'Invalid frame timeline');
}
