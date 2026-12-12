import { miniProgramApi } from './platform';
import { API_ORIGIN } from './runtime-config';

/** Public lookup requests never attach login credentials. */
export function publicQuery<T extends object>(path: string): Promise<T> {
  const origin = path.startsWith('/stats/') ? 'https://static.cuberoot.me' : API_ORIGIN;
  return new Promise((resolve, reject) => {
    miniProgramApi().request<T>({
      url: origin + path,
      timeout: 20000,
      success({ statusCode, data }) {
        if (statusCode === 200 && data != null && typeof data === 'object') resolve(data);
        else reject(new Error(`Query failed (${statusCode})`));
      },
      fail: reject,
    });
  });
}
