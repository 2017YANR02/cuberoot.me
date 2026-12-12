import type { QueryRunner } from '../db/connection.js';
import type { WcaUser } from '../utils/recon_helpers.js';
import { eligibleRecipient } from '../workspace/project-recipient.js';

// Manual employee access is 'active'. The derived admin_access flag alone must never grant ownership.
export const documentCreatorPredicate = `(?::boolean OR EXISTS (
  SELECT 1 FROM workspace_members m JOIN app_users u ON u.id=m.user_id
  WHERE u.id=? AND m.active AND ${eligibleRecipient}
))`;
export const documentCreatorParams = (user: WcaUser) => [user.isAdmin, user.uid ?? null];

export async function canCreateDocuments(run: QueryRunner, user: WcaUser) {
  if (user.isAdmin) return true;
  if (!user.uid) return false;
  const [row] = await run<{allowed: boolean}>(`SELECT ${documentCreatorPredicate} AS allowed`, documentCreatorParams(user));
  return row.allowed;
}
