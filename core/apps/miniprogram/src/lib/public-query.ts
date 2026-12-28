import { miniProgramApi } from './platform';
import { API_ORIGIN } from './runtime-config';

// Shared by the public query tabs only. Re-selecting an entry while its
// request is pending joins that request. A later refresh always goes online.
const pending = new Map<string, Promise<object>>();

/** Public lookup requests never attach login credentials. */
export function publicQuery<T extends object>(path: string, timeout = 20000): Promise<T> {
  const existing = pending.get(path);
  if (existing) return existing as Promise<T>;
  const origin = path.startsWith('/stats/') ? 'https://static.cuberoot.me' : API_ORIGIN;
  const request = new Promise<T>((resolve, reject) => {
    miniProgramApi().request<T>({
      url: origin + path,
      timeout,
      success({ statusCode, data }) {
        if (statusCode === 200 && data != null && typeof data === 'object') resolve(data);
        else reject(new Error(`Query failed (${statusCode})`));
      },
      fail: reject,
    });
  }).finally(() => { pending.delete(path); });
  pending.set(path, request);
  return request;
}
