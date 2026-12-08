/** @module Personal employee overview: report rhythm, owned schedules, open issues, and synced Dev App Git stats. */
import { z } from 'zod';
import { isWorkDate } from '@app-foundation/workspace-policy';
import {
  planningDate,
  planningDay,
  type MyOverviewRange,
  type ScheduleTask,
  type WorkspaceGitCommitDigest,
  type WorkspaceGitTypeCounts,
  type WorkspaceMyOverview,
  type WorkspaceMyReportDay,
  type WorkspaceMyReportItem,
  type WorkspaceMyScheduleItem,
} from '@cuberoot/shared/workspace-planning';
import type { QueryRunner } from '../db/connection.js';

const rangeSchema = z.enum(['7', '30', '90', 'all']).default('90');
const isoDateSchema = z.string().refine(isWorkDate);
const gitAuthorValueSchema = z.string().trim().max(80);
const gitAuthorInputSchema = z.object({
  gitAuthor: gitAuthorValueSchema,
  userId: z.number().int().positive().safe().optional(),
});

const typeCountsSchema = z.object({
  feature: z.number().int().min(0).max(100000).default(0),
  fix: z.number().int().min(0).max(100000).default(0),
  docs: z.number().int().min(0).max(100000).default(0),
  other: z.number().int().min(0).max(100000).default(0),
});

const commitDigestSchema = z.object({
  hash: z.string().trim().min(4).max(40),
  title: z.string().trim().min(1).max(200),
  at: z.number().int().min(0),
});

const authorSyncSchema = z.object({
  author: z.string().trim().min(1).max(80),
  dailyCounts: z.record(isoDateSchema, z.number().int().min(0).max(5000)),
  typeCounts: typeCountsSchema,
  todayDate: isoDateSchema.nullable().optional(),
  todayCommits: z.array(commitDigestSchema).max(40).default([]),
  total90d: z.number().int().min(0).max(100000),
  lastCommitAt: z.number().int().min(0).nullable().optional(),
});

const gitSyncInputSchema = z.object({
  authors: z.array(authorSyncSchema).max(100),
  activeAuthor: gitAuthorValueSchema.optional(),
});

const BOT_AUTHOR_RE = /\[bot\]$|^dependabot\b|^github-actions\b/i;

function isBotAuthor(author: string): boolean {
  return BOT_AUTHOR_RE.test(author.trim());
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

function ownerMatches(ownerField: string, candidates: string[]): boolean {
  const cleaned = candidates.map(normalizeToken).filter(Boolean);
  if (!cleaned.length || !ownerField.trim()) return false;
  const parts = ownerField
    .split(/[,，、/&+|]+/)
    .map(normalizeToken)
    .filter(Boolean);
  if (!parts.length) return false;
  return parts.some(part => cleaned.some(candidate => part === candidate));
}

function reportHours(startHour?: number | null, endHour?: number | null): number | null {
  if (typeof startHour === 'number' && typeof endHour === 'number' && endHour > startHour) {
    return endHour - startHour;
  }
  return null;
}

function firstLineSnippet(text: string): string {
  const line = text.split(/\r?\n/).map(s => s.trim()).find(Boolean) ?? '';
  return line.length > 96 ? `${line.slice(0, 95)}…` : line;
}

function rangeCutoff(today: string, range: MyOverviewRange): string | null {
  if (range === 'all') return null;
  const days = Number(range);
  return planningDate(planningDay(today) - (days - 1));
}

function computeStreak(submittedDates: Set<string>, today: string): number {
  const todayIndex = planningDay(today);
  let cursor = submittedDates.has(today) ? todayIndex
    : submittedDates.has(planningDate(todayIndex - 1)) ? todayIndex - 1
    : -1;
  if (cursor < 0) return 0;
  let streak = 0;
  while (submittedDates.has(planningDate(cursor))) {
    streak++;
    cursor--;
  }
  return streak;
}

function parseTypeCounts(raw: unknown): WorkspaceGitTypeCounts {
  const parsed = typeCountsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : { feature: 0, fix: 0, docs: 0, other: 0 };
}

function parseDailyCounts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [day, count] of Object.entries(raw as Record<string, unknown>)) {
    if (isWorkDate(day) && typeof count === 'number' && Number.isFinite(count) && count > 0) {
      out[day] = Math.trunc(count);
    }
  }
  return out;
}

function parseTodayCommits(raw: unknown): WorkspaceGitCommitDigest[] {
  const parsed = z.array(commitDigestSchema).safeParse(raw ?? []);
  return parsed.success ? parsed.data : [];
}

function sumCountsInRange(daily: Record<string, number>, cutoff: string | null, today: string): number {
  let sum = 0;
  for (const [day, count] of Object.entries(daily)) {
    if (day > today) continue;
    if (cutoff && day < cutoff) continue;
    sum += count;
  }
  return sum;
}

type ServiceContext = {
  memberId: number;
  userId: number;
  name: string;
  canManageAll: boolean;
  now: () => number;
  audit: (action: string, target: string) => Promise<void>;
  fail: (message: string, status?: number) => never;
};

export function myOverviewService(query: QueryRunner, ctx: ServiceContext) {
  return {
    async overview(search: URLSearchParams): Promise<WorkspaceMyOverview> {
      const range = rangeSchema.parse(search.get('range') ?? '90');
      const rawToday = search.get('today');
      const today = rawToday && isWorkDate(rawToday) ? rawToday : new Date().toISOString().slice(0, 10);
      const cutoff = rangeCutoff(today, range);
      const heatmapCutoff = planningDate(planningDay(today) - 90);

      const [
        memberRows,
        hostRows,
        reportRows,
        goalRows,
        helpRows,
        resolvedHelpRows,
        scheduleRows,
        gitRows,
      ] = await Promise.all([
        query<{ gitAuthor: string }>('SELECT git_author AS "gitAuthor" FROM workspace_members WHERE id=?', [ctx.memberId]),
        query<{ host: string }>(
          `SELECT 'dev-' || owner_slug || '-' || device_slug || '.cuberoot.me' AS host
           FROM dev_preview_requests
           WHERE user_id=? AND status IN ('approved','provisioning','ready')
           ORDER BY host`,
          [ctx.userId],
        ),
        query<{
          id: string;
          workDate: string;
          status: 'draft' | 'submitted';
          visibility: 'company' | 'managers';
          version: number;
          payload: { progress?: string; resultUrl?: string; help?: string; next?: string; startHour?: number | null; endHour?: number | null };
        }>(
          `SELECT id, work_date::text AS "workDate", status, visibility, version, payload
           FROM workspace_reports
           WHERE member_id=?
           ORDER BY work_date DESC, updated_at DESC, id DESC`,
          [ctx.memberId],
        ),
        query<{ id: string; body: string; createdAt: string }>(
          `SELECT id::text, body, created_at::text AS "createdAt"
           FROM workspace_posts
           WHERE member_id=? AND kind='goal'
           ORDER BY created_at DESC, id DESC
           LIMIT 5`,
          [ctx.memberId],
        ),
        query<{ id: string; title: string; createdAt: string; replyCount: number }>(
          `SELECT p.id::text, p.title, p.created_at::text AS "createdAt",
             (SELECT COUNT(*)::int FROM workspace_post_replies r WHERE r.post_id=p.id) AS "replyCount"
           FROM workspace_posts p
           WHERE p.member_id=? AND p.kind='help' AND NOT p.resolved
           ORDER BY p.created_at DESC, p.id DESC
           LIMIT 10`,
          [ctx.memberId],
        ),
        query<{ count: number }>(
          `SELECT COUNT(*)::int AS count
           FROM workspace_posts
           WHERE member_id=? AND kind='help' AND resolved AND created_at >= ?`,
          [ctx.memberId, cutoff ? Date.parse(`${cutoff}T00:00:00Z`) : 0],
        ),
        query<{ id: string; name: string; tasks: ScheduleTask[] }>(
          'SELECT id::text, name, tasks FROM workspace_schedules WHERE active ORDER BY created_at, id',
        ),
        query<{
          author: string;
          dailyCounts: unknown;
          typeCounts: unknown;
          todayDate: string | null;
          todayCommits: unknown;
          total90d: number;
          lastCommitAt: number | null;
          syncedAt: number;
        }>(
          `SELECT author, daily_counts AS "dailyCounts", type_counts AS "typeCounts",
             today_date::text AS "todayDate", today_commits AS "todayCommits",
             total_90d AS "total90d", last_commit_at AS "lastCommitAt", synced_at AS "syncedAt"
           FROM workspace_git_activity
           ORDER BY total_90d DESC, author ASC`,
        ),
      ]);

      const gitAuthor = (memberRows[0]?.gitAuthor ?? '').trim();

      // Reports aggregation
      const submittedAllDates = new Set<string>();
      const submittedRangeDates = new Set<string>();
      const daily: Record<string, WorkspaceMyReportDay> = {};
      let totalHours = 0;
      let hoursDays = 0;
      let deliveryCount = 0;
      let todayReport: WorkspaceMyOverview['reports']['todayReport'] = null;
      const recent: WorkspaceMyReportItem[] = [];

      for (const row of reportRows) {
        const workDate = String(row.workDate).slice(0, 10);
        const progress = row.payload?.progress ?? '';
        const resultUrl = row.payload?.resultUrl ?? '';
        const help = row.payload?.help ?? '';
        const next = row.payload?.next ?? '';
        const startHour = row.payload?.startHour ?? null;
        const endHour = row.payload?.endHour ?? null;
        const hours = reportHours(startHour, endHour);

        if (workDate === today && !todayReport) {
          todayReport = {
            id: row.id, workDate, status: row.status, visibility: row.visibility, version: row.version,
            hours, progress, resultUrl, help, next, startHour, endHour,
          };
        }

        if (recent.length < 8) {
          recent.push({ id: row.id, workDate, status: row.status, hours, progress, resultUrl, help, next });
        }

        if (row.status === 'submitted') {
          submittedAllDates.add(workDate);
          const inRange = workDate <= today && (!cutoff || workDate >= cutoff);
          if (inRange) {
            submittedRangeDates.add(workDate);
            if (hours != null) {
              totalHours += hours;
              hoursDays++;
            }
            if (resultUrl.trim()) deliveryCount++;
          }
        }

        const inHeatmap = workDate <= today && workDate >= heatmapCutoff;
        const existing = daily[workDate];
        if ((inHeatmap || (cutoff && workDate >= cutoff)) && (!existing || (existing.status === 'draft' && row.status === 'submitted'))) {
          daily[workDate] = {
            reportId: row.id,
            hours,
            status: row.status,
            snippet: firstLineSnippet(progress),
            hasResult: Boolean(resultUrl.trim()),
          };
        }
      }

      const streakDays = computeStreak(submittedAllDates, today);
      const avgHours = hoursDays > 0 ? Math.round((totalHours / hoursDays) * 10) / 10 : null;

      // Match today's goal (within ~36h window and local date matching today, or fallback to latest today UTC/local match)
      const todayStartMs = Date.parse(`${today}T00:00:00Z`) - 14 * 3600_000;
      const todayEndMs = Date.parse(`${today}T23:59:59Z`) + 14 * 3600_000;
      const todayGoal = goalRows.find(goal => {
        const ms = Number(goal.createdAt);
        return Number.isFinite(ms) && ms >= todayStartMs && ms <= todayEndMs;
      }) ?? null;

      // Owned active schedule tasks
      const ownerCandidates = [ctx.name, gitAuthor].filter(Boolean);
      const schedules: WorkspaceMyScheduleItem[] = [];
      for (const board of scheduleRows) {
        for (const task of Array.isArray(board.tasks) ? board.tasks : []) {
          if (task.progress >= 100) continue;
          if (!ownerMatches(task.owner ?? '', ownerCandidates)) continue;
          schedules.push({
            scheduleId: board.id,
            scheduleName: board.name,
            id: task.id,
            group: task.group,
            name: task.name,
            kind: task.kind,
            start: task.start,
            end: task.end,
            progress: task.progress,
          });
        }
      }
      schedules.sort((a, b) => a.end.localeCompare(b.end) || a.start.localeCompare(b.start));

      // Git activity
      const visibleGitRows = gitRows.filter(row => !isBotAuthor(row.author));
      const knownAuthors = visibleGitRows.map(row => ({
        author: row.author,
        total90d: row.total90d,
        lastCommitAt: row.lastCommitAt == null ? null : Number(row.lastCommitAt),
      }));
      const syncedAt = visibleGitRows.length
        ? Math.max(...visibleGitRows.map(row => Number(row.syncedAt) || 0)) || null
        : null;

      const suggestedAuthor = !gitAuthor
        ? knownAuthors.find(item => normalizeToken(item.author) === normalizeToken(ctx.name))?.author ?? null
        : null;

      let teamTotalInRange = 0;
      let totalInRange = 0;
      let boundDailyCounts: Record<string, number> = {};
      let boundTypeCounts: WorkspaceGitTypeCounts = { feature: 0, fix: 0, docs: 0, other: 0 };
      let boundTodayDate: string | null = null;
      let boundTodayCommits: WorkspaceGitCommitDigest[] = [];

      for (const row of visibleGitRows) {
        const counts = parseDailyCounts(row.dailyCounts);
        const subtotal = sumCountsInRange(counts, cutoff, today);
        teamTotalInRange += subtotal;
        if (gitAuthor && row.author === gitAuthor) {
          totalInRange = subtotal;
          boundDailyCounts = counts;
          boundTypeCounts = parseTypeCounts(row.typeCounts);
          const rowTodayDate = row.todayDate ? String(row.todayDate).slice(0, 10) : null;
          if (rowTodayDate === today) {
            boundTodayDate = rowTodayDate;
            boundTodayCommits = parseTodayCommits(row.todayCommits);
          }
        }
      }

      return {
        range,
        today,
        profile: {
          memberId: ctx.memberId,
          userId: ctx.userId,
          name: ctx.name,
          gitAuthor,
          developmentHosts: hostRows.map(row => row.host),
        },
        reports: {
          daysInRange: submittedRangeDates.size,
          allTimeDays: submittedAllDates.size,
          streakDays,
          totalHours,
          hoursDays,
          avgHours,
          deliveryCount,
          daily,
          todayReport,
          recent,
        },
        collaboration: {
          todayGoal,
          openHelp: helpRows,
          resolvedHelpCount: resolvedHelpRows[0]?.count ?? 0,
        },
        schedules: schedules.slice(0, 12),
        git: {
          boundAuthor: gitAuthor,
          suggestedAuthor,
          knownAuthors,
          syncedAt,
          totalInRange,
          teamTotalInRange,
          dailyCounts: boundDailyCounts,
          typeCounts: boundTypeCounts,
          todayDate: boundTodayDate,
          todayCommits: boundTodayCommits,
        },
      };
    },

    async setGitAuthor(input: unknown) {
      const data = gitAuthorInputSchema.parse(input);
      const targetUserId = data.userId ?? ctx.userId;
      if (targetUserId !== ctx.userId && !ctx.canManageAll) {
        ctx.fail('仅本人或超级管理员可修改 Git 作者绑定 / Only the member or a super administrator can change Git author binding', 403);
      }
      const [updated] = await query<{ id: number; gitAuthor: string }>(
        'UPDATE workspace_members SET git_author=? WHERE user_id=? RETURNING id, git_author AS "gitAuthor"',
        [data.gitAuthor, targetUserId],
      );
      if (!updated) ctx.fail('成员不存在 / Member unavailable', 404);
      await ctx.audit('member.git-author', `${updated.id}:${data.gitAuthor || 'cleared'}`);
      return { id: updated.id, gitAuthor: updated.gitAuthor };
    },

    async syncGitActivity(input: unknown) {
      const data = gitSyncInputSchema.parse(input);
      const syncedAt = ctx.now();
      let updatedAuthors = 0;
      for (const entry of data.authors) {
        if (isBotAuthor(entry.author)) continue;
        // Keep only the most recent 120 daily entries to prevent unbounded growth.
        const dailyEntries = Object.entries(entry.dailyCounts)
          .filter(([, count]) => count > 0)
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, 120);
        const dailyCounts = Object.fromEntries(dailyEntries);
        await query(
          `INSERT INTO workspace_git_activity
             (author, daily_counts, type_counts, today_date, today_commits, total_90d, last_commit_at, synced_by_user_id, synced_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (author) DO UPDATE SET
             daily_counts = EXCLUDED.daily_counts,
             type_counts = EXCLUDED.type_counts,
             today_date = EXCLUDED.today_date,
             today_commits = EXCLUDED.today_commits,
             total_90d = EXCLUDED.total_90d,
             last_commit_at = EXCLUDED.last_commit_at,
             synced_by_user_id = EXCLUDED.synced_by_user_id,
             synced_at = EXCLUDED.synced_at`,
          [
            entry.author,
            dailyCounts,
            entry.typeCounts,
            entry.todayDate ?? null,
            entry.todayCommits,
            entry.total90d,
            entry.lastCommitAt ?? null,
            ctx.userId,
            syncedAt,
          ],
        );
        updatedAuthors++;
      }
      // If the syncing member has no bound git_author yet and Dev App reported a non-bot activeAuthor, leave binding explicit or auto-bind only if exact match? Keep binding explicit via UI so nobody gets mis-attributed on shared machines!
      return { syncedAt, updatedAuthors };
    },
  };
}
