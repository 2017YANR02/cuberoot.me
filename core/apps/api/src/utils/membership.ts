import { isAdminWcaId } from '@cuberoot/shared/admin';
import type postgres from 'postgres';
import { sql } from '../db/connection.js';

export function activeMembershipSql(ownerKey: string | postgres.Fragment) {
  return sql`EXISTS (SELECT 1 FROM effective_memberships m
    WHERE m.wca_id = ${ownerKey} AND (m.expires_at IS NULL OR m.expires_at > NOW()))`;
}

/** Canonical member entitlement gate: administrators inherit every member permission. */
export async function hasActiveMembership(wcaId: string): Promise<boolean> {
  if (isAdminWcaId(wcaId)) return true;
  const rows = await sql`SELECT 1 WHERE ${activeMembershipSql(wcaId)}`;
  return rows.length > 0;
}
