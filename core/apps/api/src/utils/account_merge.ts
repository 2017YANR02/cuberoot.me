import { ownerKey } from '@cuberoot/shared/account';
import type { TransactionSql } from 'postgres';
import { transactionQuery, withTransaction, type QueryRunner } from '../db/connection.js';
import { moveOwnerKey, OwnerDataConflictError, quoteIdent } from './account_ownership.js';

export type AccountMergeErrorCode =
  | 'not_found'
  | 'already_merged'
  | 'credential_conflict'
  | 'wca_conflict'
  | 'linked_data'
  | 'data_conflict';

export class AccountMergeError extends Error {
  constructor(public readonly code: AccountMergeErrorCode) {
    super(code);
  }
}

type MergeUser = {
  id: number | string;
  wca_id: string | null;
  password_hash: string | null;
  merged_into_user_id: number | string | null;
};

const MERGE_OWNED_DIRECT_TABLES = new Set([
  'auth_identities',
  'account_last_devices',
  'auth_app_links',
  'auth_web_session_tickets',
  'user_pets',
  'timer_replay_shares',
  'apple_membership_accounts',
  'google_membership_accounts',
  'app_users',
]);

/** 用户看到的合并码包含保留账号 UID，方向不会靠猜。 */
export function parseAccountMergeCode(raw: unknown): { targetUserId: number; code: string } | null {
  if (typeof raw !== 'string') return null;
  const match = /^([1-9]\d*)-([0-9]{6})$/.exec(raw.trim());
  if (!match) return null;
  const targetUserId = Number(match[1]);
  return Number.isSafeInteger(targetUserId) ? { targetUserId, code: match[2] } : null;
}

async function rejectUnsupportedDirectData(tx: QueryRunner, sourceUserId: number): Promise<void> {
  const refs = await tx<{ table_name: string; column_name: string }>(`
    SELECT child.relname AS table_name, child_col.attname AS column_name
    FROM pg_constraint constraint_row
    JOIN pg_class child ON child.oid = constraint_row.conrelid
    JOIN pg_namespace child_ns ON child_ns.oid = child.relnamespace
    JOIN pg_attribute child_col
      ON child_col.attrelid = child.oid AND child_col.attnum = constraint_row.conkey[1]
    WHERE constraint_row.contype = 'f'
      AND constraint_row.confrelid = 'app_users'::regclass
      AND array_length(constraint_row.conkey, 1) = 1
      AND child_ns.nspname = current_schema()
  `);
  for (const ref of refs) {
    if (MERGE_OWNED_DIRECT_TABLES.has(ref.table_name)) continue;
    const rows = await tx(
      `SELECT 1 FROM ${quoteIdent(ref.table_name)} WHERE ${quoteIdent(ref.column_name)} = ? LIMIT 1`,
      [sourceUserId],
    );
    if (rows.length) throw new AccountMergeError('linked_data');
  }
}

/**
 * source 并入 target。所有检查和迁移共用一个事务；唯一键冲突会整单回滚。
 * ponytail: 直接引用 app_users 的复杂业务域暂不猜合并策略，有真实需求时按域补规则。
 */
export async function mergeAccounts(sourceUserId: number, targetUserId: number, transaction?: TransactionSql): Promise<void> {
  if (sourceUserId === targetUserId) throw new AccountMergeError('already_merged');
  try {
    const merge = async (tx: QueryRunner) => {
      const users = await tx<MergeUser>(
        `SELECT id, wca_id, password_hash, merged_into_user_id FROM app_users
         WHERE id IN (?, ?) ORDER BY id FOR UPDATE`,
        [sourceUserId, targetUserId],
      );
      const source = users.find((user) => Number(user.id) === sourceUserId);
      const target = users.find((user) => Number(user.id) === targetUserId);
      if (!source || !target) throw new AccountMergeError('not_found');
      if (source.merged_into_user_id != null || target.merged_into_user_id != null) {
        throw new AccountMergeError('already_merged');
      }
      if (source.wca_id && target.wca_id && source.wca_id !== target.wca_id) {
        throw new AccountMergeError('wca_conflict');
      }
      if (source.password_hash && target.password_hash && source.password_hash !== target.password_hash) {
        throw new AccountMergeError('credential_conflict');
      }

      const credentialCounts = await tx<{ user_id: number | string; provider: string }>(
        `SELECT user_id, provider FROM auth_identities
         WHERE user_id IN (?, ?) AND provider IN ('email', 'phone') FOR UPDATE`,
        [sourceUserId, targetUserId],
      );
      for (const provider of ['email', 'phone']) {
        if (credentialCounts.some((row) => Number(row.user_id) === sourceUserId && row.provider === provider)
          && credentialCounts.some((row) => Number(row.user_id) === targetUserId && row.provider === provider)) {
          throw new AccountMergeError('credential_conflict');
        }
      }

      await rejectUnsupportedDirectData(tx, sourceUserId);

      // Both account rows are locked above; pet writes use that same boundary.
      // Keep the most-grown care record intact, including its reward/cooldown state.
      await tx(`
        INSERT INTO user_pets (user_id, pet_id, adopted_at, care)
        SELECT ?, pet_id, adopted_at, care FROM user_pets WHERE user_id = ?
        ON CONFLICT (user_id, pet_id) DO UPDATE SET
          adopted_at = LEAST(user_pets.adopted_at, EXCLUDED.adopted_at),
          care = CASE
            WHEN (EXCLUDED.care->>'bond')::numeric > (user_pets.care->>'bond')::numeric
              THEN EXCLUDED.care
            ELSE user_pets.care
          END
      `, [targetUserId, sourceUserId]);
      await tx('DELETE FROM user_pets WHERE user_id = ?', [sourceUserId]);

      const finalWcaId = target.wca_id ?? source.wca_id;
      const finalOwnerKey = ownerKey(targetUserId, finalWcaId);
      // Any real WCA key is already the final key (distinct IDs were rejected).
      // Include pre-binding rows that older versions left under either stable UID.
      await moveOwnerKey(tx, ownerKey(targetUserId, null), finalOwnerKey);
      await moveOwnerKey(tx, ownerKey(sourceUserId, null), finalOwnerKey);

      await tx('UPDATE timer_replay_shares SET user_id = ? WHERE user_id = ?', [targetUserId, sourceUserId]);
      await tx('DELETE FROM account_last_devices WHERE user_id = ?', [sourceUserId]);
      await tx('DELETE FROM auth_app_links WHERE user_id IN (?, ?)', [sourceUserId, targetUserId]);
      await tx('DELETE FROM auth_web_session_tickets WHERE user_id = ?', [sourceUserId]);
      await tx('UPDATE auth_identities SET user_id = ? WHERE user_id = ?', [targetUserId, sourceUserId]);
      // Preserve every original Apple token so renewals and restored transactions
      // continue to resolve to the explicitly merged account.
      await tx('UPDATE apple_membership_accounts SET user_id = ? WHERE user_id = ?', [targetUserId, sourceUserId]);
      await tx('UPDATE google_membership_accounts SET user_id = ? WHERE user_id = ?', [targetUserId, sourceUserId]);

      // 先释放 source 持有的唯一 WCA ID，再写入 target；仍在同一事务内，不会出现中间态。
      await tx('UPDATE app_users SET wca_id = NULL WHERE id = ?', [sourceUserId]);

      await tx(`
        UPDATE app_users AS target SET
          wca_id = ?,
          display_name = CASE
            WHEN target.wca_id IS NULL AND ? THEN source.display_name
            ELSE COALESCE(NULLIF(target.display_name, ''), source.display_name)
          END,
          avatar_url = CASE
            WHEN target.avatar_source = 'auto' AND ? THEN source.avatar_url
            ELSE target.avatar_url
          END,
          forum_banned = target.forum_banned OR source.forum_banned,
          home_onboarding_seen = target.home_onboarding_seen OR source.home_onboarding_seen,
          site_settings = COALESCE(target.site_settings, source.site_settings) || jsonb_build_object(
            'dismissedHomeNotices', COALESCE(source.site_settings->'dismissedHomeNotices', '{}'::jsonb)
              || COALESCE(target.site_settings->'dismissedHomeNotices', '{}'::jsonb)),
          deskpet_selection = COALESCE(target.deskpet_selection, source.deskpet_selection),
          full_name = COALESCE(target.full_name, source.full_name),
          birth_date = COALESCE(target.birth_date, source.birth_date),
          gender = COALESCE(target.gender, source.gender),
          country_iso2 = CASE
            WHEN target.wca_id IS NULL AND ? THEN source.country_iso2
            ELSE COALESCE(target.country_iso2, source.country_iso2)
          END,
          region_code = COALESCE(target.region_code, source.region_code),
          city_name = COALESCE(target.city_name, source.city_name),
          store_renewal_contact = COALESCE(target.store_renewal_contact, source.store_renewal_contact),
          store_renewal_contact_kind = CASE WHEN target.store_renewal_contact IS NULL
            THEN source.store_renewal_contact_kind ELSE target.store_renewal_contact_kind END,
          public_intro = COALESCE(target.public_intro, source.public_intro),
          public_intro_image_ids = CASE
            WHEN target.public_intro_image_ids = '[]'::jsonb THEN source.public_intro_image_ids
            ELSE target.public_intro_image_ids
          END,
          password_hash = COALESCE(target.password_hash, source.password_hash),
          password_updated_at = COALESCE(target.password_updated_at, source.password_updated_at),
          is_admin = target.is_admin OR source.is_admin,
          show_in_member_list = target.show_in_member_list AND source.show_in_member_list,
          email_notify = target.email_notify AND source.email_notify,
          lang = COALESCE(target.lang, source.lang),
          created_at = LEAST(target.created_at, source.created_at)
        FROM app_users AS source
        WHERE target.id = ? AND source.id = ?
      `, [finalWcaId, !!source.wca_id, !!source.wca_id, !!source.wca_id, targetUserId, sourceUserId]);

      // WCA mirror triggers already move each account's contracts to its current key.
      // Transfer source contracts only after target owns the final WCA key.
      await tx(
        'UPDATE membership_contracts SET wca_id = ? WHERE wca_id IN (?, ?)',
        [finalOwnerKey, ownerKey(sourceUserId, null), ownerKey(sourceUserId, source.wca_id)],
      );

      await tx(`
        UPDATE app_users SET
          display_name = '', avatar_url = NULL, avatar_source = 'auto', avatar_preset = NULL,
          wca_id = NULL, is_admin = FALSE, full_name = NULL, birth_date = NULL, gender = NULL,
          store_renewal_contact = NULL, store_renewal_contact_kind = NULL,
          country_iso2 = NULL, region_code = NULL, city_name = NULL, public_intro = NULL,
          public_intro_image_ids = '[]'::jsonb, show_in_member_list = FALSE,
          password_hash = NULL, password_updated_at = NULL, email_notify = FALSE, lang = NULL, site_settings = NULL,
          merged_into_user_id = ?
        WHERE id = ?
      `, [targetUserId, sourceUserId]);
      await tx(
        `UPDATE auth_codes SET consumed_at = NOW()
         WHERE channel = 'merge' AND target = ? AND consumed_at IS NULL`,
        [String(sourceUserId)],
      );
    };
    if (transaction) await merge(transactionQuery(transaction));
    else await withTransaction(merge);
  } catch (error) {
    if (error instanceof AccountMergeError) throw error;
    if (error instanceof OwnerDataConflictError || (error as { code?: string })?.code === '23505') throw new AccountMergeError('data_conflict');
    throw error;
  }
}
