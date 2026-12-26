import type { QueryRunner } from '../db/connection.js';

/** 私有数据:[表, 归属列]。整行删除。 */
export const PURGE_TABLES: readonly (readonly [string, string])[] = [
  ['comp_follows', 'wca_id'],            // 关注的比赛
  ['alg_case_marks', 'wca_id'],          // 公式掌握标记
  ['alg_chain_orders', 'wca_id'],        // 公式集连拧顺序
  ['alg_preferred_algs', 'wca_id'],      // 公式记忆主公式偏好
  ['alg_case_srs', 'wca_id'],            // 公式记忆调度
  ['alg_set_progress', 'wca_id'],        // 「过遍」进度(轮次 + 游标 + 折叠时刻)
  ['alg_srs_daily', 'wca_id'],           // 每日复习计数
  ['alg_submission_reads', 'wca_id'],    // 公式提交的已读位置
  ['scramble_marks', 'wca_id'],          // 打乱标记
  ['timer_sync', 'wca_id'],               // 计时器增量同步
  ['timer_backups', 'wca_id'],           // 计时器云备份
  ['timer_sessions', 'wca_id'],          // 计时器会话
  ['recon_videos', 'owner_wca_id'],      // 未提交的复盘视频上传
  ['train_results', 'user_id'],          // 训练成绩
  ['paint_drawings', 'wca_id'],          // 画板作品(仅本人可见)
  ['pb_records', 'owner_key'],            // CubePB 个人纪录历史
  ['pb_profiles', 'owner_key'],           // CubePB 公开设置
  ['notifications', 'user_key'],         // 我的收件箱
  ['feedback', 'wca_id'],                // 反馈会话(feedback_media / feedback_messages 见下)
  ['feedback_messages', 'wca_id'],
  ['colpi_votes', 'voter_wca_id'],       // 术语投票
  // 日历整套都是私人行程 —— 标题 / 地点 / 参会人比多数表更敏感,一律硬删。
  // 先删跨事件的两张(我在别人事件里的受邀行、提醒去重记录),再删事件与日历本体。
  ['calendar_guests', 'guest_key'],      // 我被别人邀请的那些行
  ['calendar_reminder_log', 'user_key'], // 提醒去重记录
  ['calendar_competitions', 'owner_key'], // Competition identities and deleted-event markers
  ['calendar_delete_undo', 'owner_key'], // 可撤销删除的日程快照
  ['calendar_events', 'owner_key'],      // 我的日程(删日历也会级联,这里显式兜一遍)
  ['calendars', 'owner_key'],            // 日历本体
  ['calendar_shares', 'owner_key'],      // 对外展示设置 + 分享 token
  ['video_meetings', 'owner_key'],      // 私人会议安排；无身份信息的预留码保留，避免旧链接指向新会议
  // 导入批次行。事件和日历都已在上面删掉了,但批次行不会跟着走 —— 那两列是
  // ON DELETE SET NULL,删的是被指向的一方,批次自己留了下来,还带着导入文件名。
  ['calendar_imports', 'owner_key'],     // 一次 .ics / .zip 导入一行(source = 原文件名)
  ['collaborative_document_subscriptions', 'user_key'], // 我的协作文档订阅与最后查看时间
  ['collaborative_document_members', 'user_key'], // 别人文档授予我的权限
  ['collaborative_documents', 'owner_key'],       // 我的私有协作文档(成员随文档级联删除)
  ['platform_idempotency_requests', 'actor_key'], // Platform 短期写入防重记录
  ['wca_users', 'wca_id'],               // WCA OAuth 缓存(含 access_token,必须销毁)
];

/** 公开内容:作者列换墓碑键,姓名快照清空(前端按墓碑键显示「已注销用户」)。 */
export const ANONYMIZE_TABLES: readonly { table: string; idCol: string; nameCol?: string }[] = [
  { table: 'forum_threads', idCol: 'author_id', nameCol: 'author_name' },
  { table: 'forum_threads', idCol: 'last_post_author_id', nameCol: 'last_post_author_name' },
  { table: 'forum_posts', idCol: 'author_id', nameCol: 'author_name' },
  { table: 'forum_reactions', idCol: 'author_id', nameCol: 'author_name' },
  { table: 'forum_reports', idCol: 'reporter_id', nameCol: 'reporter_name' },
  { table: 'comments', idCol: 'author_id', nameCol: 'author_name' },
  { table: 'alg_submissions', idCol: 'author_id', nameCol: 'author_name' },
  { table: 'recons', idCol: 'added_by_id', nameCol: 'added_by' },
  { table: 'notifications', idCol: 'actor_key', nameCol: 'actor_name' },
  { table: 'wiki_terms', idCol: 'owner_wca_id', nameCol: 'owner_name' },
  { table: 'wiki_additions', idCol: 'owner_wca_id', nameCol: 'owner_name' },
  { table: 'article', idCol: 'owner_wca_id', nameCol: 'owner_name' },
  { table: 'article_image', idCol: 'owner_wca_id' },
  { table: 'article_report', idCol: 'reporter_wca_id' },
  { table: 'teacher_directory_entries', idCol: 'owner_key', nameCol: 'owner_name' },
  // 我给别人文档添加成员的操作痕迹不属于被邀请人,只切断操作者身份。
  { table: 'collaborative_document_members', idCol: 'added_by' },
];

const OWNER_COLUMNS = [
  // WCA OAuth credentials stay with the provider ID. Numeric UID references never use owner keys.
  ...PURGE_TABLES.filter(([table]) => table !== 'wca_users' && table !== 'pb_profiles' && table !== 'pb_records'),
  ...ANONYMIZE_TABLES.map(({ table, idCol }) => [table, idCol] as const),
  ['memberships', 'wca_id'] as const,
  ['membership_orders', 'wca_id'] as const,
];

export function quoteIdent(value: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error('unsafe SQL identifier');
  return `"${value}"`;
}

export class OwnerDataConflictError extends Error {}

/** Caller holds the account lock. Any collision must abort the entire identity change. */
export async function moveOwnerKey(tx: QueryRunner, from: string, to: string): Promise<void> {
  if (from === to) return;
  try {
    for (const [table, column] of OWNER_COLUMNS) {
      await tx(
        `UPDATE ${quoteIdent(table)} SET ${quoteIdent(column)} = ? WHERE ${quoteIdent(column)} = ?`,
        [to, from],
      );
    }

    // pb_records has an immediate FK without ON UPDATE CASCADE. Keep both parents
    // until all children have moved. Never overwrite a destination profile.
    const copied = await tx(`
      INSERT INTO pb_profiles (owner_key, is_public, created_at, updated_at)
      SELECT ?, is_public, created_at, updated_at FROM pb_profiles WHERE owner_key = ?
      FOR UPDATE RETURNING owner_key`, [to, from]);
    if (copied.length) {
      await tx('UPDATE pb_records SET owner_key = ? WHERE owner_key = ?', [to, from]);
      await tx('DELETE FROM pb_profiles WHERE owner_key = ?', [from]);
    }
  } catch (error) {
    if ((error as { code?: string })?.code === '23505') throw new OwnerDataConflictError();
    throw error;
  }
}
