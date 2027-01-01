import type { Context } from 'hono';
import { AUTOMATION_HEADER, verifyAutomationRead } from '@cuberoot/shared/site-automation';
import { fromLocalNginx } from './competition_access.js';

// Only nginx on this host constructs these fields. A successful response
// concerns bot accounting, never the authorization of another API operation.
export function verifyAutomation(c: Context) {
  c.header('Cache-Control', 'private, no-store');
  if (!fromLocalNginx(c) || c.req.header('host') !== 'localhost') return c.body(null, 403);
  const status = verifyAutomationRead(
    c.req.header('user-agent') ?? '', c.req.header('x-read-method') ?? '',
    c.req.header('x-read-url') ?? '', c.req.header(AUTOMATION_HEADER) ?? '',
  );
  return c.body(null, status === 'verified' ? 204 : 403);
}
