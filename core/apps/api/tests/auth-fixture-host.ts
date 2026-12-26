import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

// Preserve the existing loopback suites. The auth runner additionally creates
// its own socket-only PostgreSQL cluster under the repository's scratch root.
export function isAuthSocket() {
  const root = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
  const host = process.env.DB_HOST ?? '';
  return isAbsolute(host) && process.env.DB_USER === 'auth_fixture' && process.env.NODE_ENV === 'test'
    && /^auth-pg-[a-zA-Z0-9]{6}\/data$/.test(relative(root, resolve(host)));
}
