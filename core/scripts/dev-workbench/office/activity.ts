import { realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { asActivity, excerpt, projectPath, type Item } from './activity-format.ts';
import type { Activity, DeskDetail, Member, Preview, Roster, WorkState } from './contract.ts';

const staleAfter = 5 * 60 * 1000;
const leadCount = 3;
const fileCount = 4;
const recentTurnAge = 24 * 60 * 60 * 1000;

interface Thread {
  id: string;
  desktop: number;
  name: string | null;
  path: string | null;
  nickname: string | null;
  model: string | null;
  created: number;
  updated: number;
}
type Child = Thread & { parent: string; edge: string };
interface Turn {
  id: string;
  root: string | null;
  status: string;
  started: number | null;
  completed: number | null;
}

function workState(turn: Turn, updated: number, now: number): WorkState {
  switch (turn.status) {
    case 'completed':
      return 'completed';
    case 'failed':
      return 'failed';
    case 'cancelled':
    case 'interrupted':
      return 'interrupted';
    case 'waiting':
    case 'waitingForInput':
    case 'waitingForApproval':
      return 'waiting';
    case 'inProgress':
      return now - updated > staleAfter ? 'stale' : 'active';
    default:
      return 'unknown';
  }
}

function query<T>(db: DatabaseSync, sql: string) {
  const statement = db.prepare(sql);
  return {
    all: (...args: SQLInputValue[]) => statement.all(...args) as T[],
    get: (...args: SQLInputValue[]) => statement.get(...args) as T | undefined,
  };
}

const threadColumns = `t.id, t.name, t.model, t.agent_path AS path, t.agent_nickname AS nickname,
  (t.source IN ('vscode', '{"custom":"atlas"}', '{"custom":"chatgpt"}') OR t.originator = 'Codex Desktop')
    AND coalesce(t.thread_source, '') != 'cuberoot-office'
    AND coalesce(t.originator, '') != 'cuberoot_agent_office' AS desktop,
  t.created_at_ms AS created, t.updated_at_ms AS updated`;
const primary = `FROM threads t WHERE t.cwd = ? AND t.archived = 0
  AND t.agent_nickname IS NULL AND (t.agent_path IS NULL OR t.agent_path = '/root')
  AND t.attached_thread_parent_id IS NULL AND t.source <> 'subagent' AND t.source NOT LIKE '%"subagent"%'
  AND NOT EXISTS (SELECT 1 FROM thread_spawn_edges e WHERE e.child_thread_id = t.id)`;
const turnColumns = `SELECT turn_id AS id, root_turn_id AS root, status,
  started_at * 1000 AS started, completed_at * 1000 AS completed
  FROM thread_turns WHERE thread_id = ?`;
const visibleMessage = `CASE WHEN json_extract(item_json, '$.phase') IN ('commentary', 'final_answer')
  AND json_extract(item_json, '$.moderation') IS NULL THEN substr(json_extract(item_json, '$.text'), 1, 8192) END`;
// The desktop records a browser UI marker as a separate commentary item.
// Skip it before LIMIT so it never displaces the speaker's last actual update.
const progressItem = `trim(coalesce(json_extract(item_json, '$.text'), '')) NOT GLOB '::browser-complete{*}'`;

// Project a small allow-list in SQLite. In particular, no shell output, patches,
// user text, web results, private reasoning, or MCP arguments enter the feed.
const activitySql = `SELECT item_type AS type, coalesce(completed_at_ms, started_at_ms, created_at_ms) AS at,
  CASE item_type
    WHEN 'agentMessage' THEN ${visibleMessage}
    WHEN 'imageView' THEN json_extract(item_json, '$.path')
    WHEN 'subAgentActivity' THEN json_extract(item_json, '$.agentThreadId')
    WHEN 'commandExecution' THEN substr(json_extract(item_json, '$.command'), 1, 256)
    WHEN 'mcpToolCall' THEN json_extract(item_json, '$.tool')
  END AS value,
  CASE item_type
    WHEN 'agentMessage' THEN CASE WHEN json_extract(item_json, '$.delivery') = 'async' THEN 'commentary'
      ELSE json_extract(item_json, '$.phase') END
    WHEN 'webSearch' THEN json_extract(item_json, '$.action.type')
    WHEN 'mcpToolCall' THEN json_extract(item_json, '$.server')
  END AS action,
  CASE WHEN item_type = 'subAgentActivity' THEN json_extract(item_json, '$.kind')
    ELSE json_extract(item_json, '$.status') END AS status,
  CASE WHEN item_type = 'commandExecution' THEN json_extract(item_json, '$.cwd') END AS cwd,
  json_extract(item_json, '$.exitCode') AS exitCode, json_extract(item_json, '$.durationMs') AS durationMs,
  CASE item_type
    WHEN 'fileChange' THEN (SELECT json_group_array(json_extract(c.value, '$.path'))
      FROM json_each(item_json, '$.changes') c WHERE c.key < 32)
    WHEN 'commandExecution' THEN (SELECT json_group_array(json_extract(c.value, '$.path'))
      FROM json_each(item_json, '$.commandActions') c
      WHERE c.key < 12 AND json_extract(c.value, '$.type') IN ('read', 'listFiles', 'search'))
  END AS paths
  FROM thread_items WHERE thread_id = ? AND turn_id = ? AND created_at_ms >= ?
    AND item_type IN ('agentMessage', 'commandExecution', 'fileChange', 'imageView', 'subAgentActivity', 'webSearch', 'mcpToolCall')
    AND length(cast(item_json AS blob)) <= 2097152 AND json_valid(item_json)
    AND (item_type <> 'agentMessage' OR ${progressItem})
  ORDER BY updated_at_ordinal DESC LIMIT 80`;

// Keep a per-turn cursor even when recent items do not refer to a file. Only
// structured successful reads and edits can supply paths for people search.
const sourceSql = `WITH recent AS (
  SELECT updated_at_ordinal AS ordinal, item_type AS type,
    CASE WHEN item_type IN ('fileChange', 'commandExecution') AND length(cast(item_json AS blob)) <= 524288
      AND json_valid(item_json) AND json_extract(item_json, '$.status') = 'completed' THEN item_json END AS data
  FROM thread_items WHERE thread_id = ? AND turn_id = ? AND updated_at_ordinal > ? AND created_at_ms >= ?
  ORDER BY updated_at_ordinal DESC LIMIT 64
)
SELECT ordinal, type,
  CASE WHEN type = 'commandExecution' THEN json_extract(data, '$.cwd') END AS cwd,
  CASE
    WHEN type = 'fileChange' THEN (
      SELECT json_group_array(coalesce(json_extract(c.value, '$.kind.move_path'),
        json_extract(c.value, '$.kind.movePath'), json_extract(c.value, '$.path')))
      FROM json_each(data, '$.changes') c WHERE c.key < 16 AND c.type = 'object'
        AND json_extract(c.value, '$.kind.type') IN ('add', 'update'))
    WHEN type = 'commandExecution' AND json_extract(data, '$.exitCode') = 0 THEN (
      SELECT json_group_array(json_extract(c.value, '$.path'))
      FROM json_each(data, '$.commandActions') c WHERE c.key < 16 AND c.type = 'object'
        AND json_extract(c.value, '$.type') = 'read')
  END AS paths
FROM recent ORDER BY ordinal DESC`;

// A search hint is more public than the desk log. Exclude all internal working
// directories, generated code, credentials and paths through symbolic links.
function sourcePath(project: string, path: unknown, cwd?: string) {
  if (typeof path !== 'string' || (cwd != null && (typeof cwd !== 'string' || !isAbsolute(cwd)))) return;
  const file = projectPath(project, path, cwd || project);
  if (
    !file ||
    !/^[\p{L}\p{N}_./()[\]@ -]+$/u.test(file) ||
    /(^|\/)(?:\.|(?:node_modules|vendor|dist|build|target|coverage|cache|tmp|scratch|logs|generated|out|__pycache__)\/)/i.test(
      file
    ) ||
    /(?:^|[./_-])(?:private|tokens?|auth|cert|vault|id_rsa|id_ed25519)(?:[./_-]|$)/i.test(file) ||
    !/\.(?:[cm]?[jt]sx?|vue|svelte|html|css|scss|less|wxml|wxss|ets|swift|kt|java|m|mm|c|cc|cpp|h|hpp|rs|go|py|rb|sh|sql|wgsl|glsl|metal)$/i.test(
      file
    )
  )
    return;
  const full = join(project, file);
  try {
    if (realpathSync.native(full) === full && statSync(full).isFile()) return file;
  } catch {
    // The item may name a file that has since moved or been removed.
  }
}

function reader(project: string, state: DatabaseSync, history: DatabaseSync) {
  const roots = query<Thread>(state, `SELECT ${threadColumns} ${primary} ORDER BY t.recency_at_ms DESC, t.id DESC`);
  const findLead = query<Thread>(state, `SELECT ${threadColumns} ${primary} AND t.id = ?`);
  const children = query<Thread>(
    state,
    `SELECT ${threadColumns}
    FROM thread_spawn_edges e JOIN threads t ON t.id = e.child_thread_id
    WHERE e.parent_thread_id = ? AND t.cwd = ? AND t.archived = 0 AND t.updated_at_ms >= ?
    ORDER BY t.created_at_ms, t.id`
  );
  const childColumns = `SELECT ${threadColumns}, e.parent_thread_id AS parent, e.status AS edge
    FROM threads t JOIN thread_spawn_edges e ON e.child_thread_id=t.id
    WHERE t.cwd=? AND t.archived=0`;
  const childById = query<Child>(state, `${childColumns} AND t.id=?`);
  const recentChildren = query<Child>(
    state,
    `${childColumns} AND t.updated_at_ms >= ? AND e.status='open' ORDER BY t.updated_at_ms DESC, t.id DESC`
  );
  // A lead can enter a new turn while relaying a question. Recheck the entire
  // project-scoped chain by ID instead of looking up a reused nickname or path.
  function chatChild(lead: string, id: string, sending = true) {
    if (!findLead.get(project, lead)?.desktop) return;
    const row = childById.get(project, id);
    if (!row?.path || !/^\/root(?:\/[\p{L}\p{N}_.-]+)+$/u.test(row.path)) return;
    const seen = new Set<string>();
    for (let node = row; node; ) {
      if (seen.has(node.id) || (sending && node.edge !== 'open')) return;
      seen.add(node.id);
      if (node.parent === lead) return row;
      const next = childById.get(project, node.parent);
      if (!next) return;
      node = next;
    }
  }
  const latest = query<Turn>(history, `${turnColumns} ORDER BY rollout_ordinal DESC LIMIT 1`);
  const exact = query<Turn>(history, `${turnColumns} AND turn_id = ?`);
  const summary = query<{ text: string }>(
    history,
    `SELECT ${visibleMessage} AS text FROM thread_items
    WHERE thread_id = ? AND turn_id = ? AND created_at_ms >= ? AND item_type = 'agentMessage' AND json_valid(item_json)
      AND ${progressItem}
    ORDER BY rollout_ordinal DESC LIMIT 1`
  );
  // A turn can contain several asynchronous updates tagged as final_answer.
  // Only its recorded final item may become input to a dependent assignment.
  const finalMessage = query<{ text: string }>(
    history,
    `SELECT ${visibleMessage} AS text
    FROM thread_turns t JOIN thread_items i ON i.thread_id = t.thread_id
      AND i.turn_id = t.turn_id AND i.item_id = t.final_agent_item_id
    WHERE t.thread_id = ? AND t.turn_id = ? AND t.status = 'completed' AND i.created_at_ms >= ?
      AND i.item_type = 'agentMessage' AND json_valid(i.item_json)
      AND json_extract(i.item_json, '$.phase') = 'final_answer'
      AND json_extract(i.item_json, '$.delivery') IS NULL`
  );
  const events = query<Item>(history, activitySql);
  const fileEvents = query<Pick<Item, 'type' | 'paths' | 'cwd'> & { ordinal: number }>(history, sourceSql);
  const fileCache = new Map<string, { turn: string; cursor: number; edits: string[]; reads: string[] }>();
  function recentFiles(id: string, turn: string, created: number) {
    let cache = fileCache.get(id);
    if (cache?.turn !== turn) {
      cache = { turn, cursor: -1, edits: [], reads: [] };
      fileCache.set(id, cache);
    }
    const updates = fileEvents.all(id, turn, cache.cursor, created);
    if (updates[0]) {
      const edits = new Set<string>();
      const reads = new Set<string>();
      for (const item of updates) {
        if (!item.paths) continue;
        const group = item.type === 'fileChange' ? edits : reads;
        for (const path of JSON.parse(item.paths)) {
          if (group.size >= fileCount) break;
          const file = sourcePath(project, path, item.cwd);
          if (file) group.add(file);
        }
      }
      cache.edits = [...new Set([...edits, ...cache.edits])].slice(0, fileCount);
      cache.reads = [...new Set([...reads, ...cache.reads])].slice(0, fileCount);
      cache.cursor = updates[0].ordinal;
    }
    return [...new Set([...cache.edits, ...cache.reads])].slice(0, fileCount);
  }
  const images = query<Item & { ordinal: number }>(
    history,
    `SELECT rollout_ordinal AS ordinal, item_type AS type, created_at_ms AS at, json_extract(item_json, '$.path') AS value
    FROM thread_items WHERE thread_id = ? AND turn_id = ? AND created_at_ms >= ? AND item_type = 'imageView'
    AND json_valid(item_json) ORDER BY rollout_ordinal DESC LIMIT 32`
  );
  // An active thread alone is not a receipt. Match only a user item added to the
  // intended thread since dispatch. The actual message never leaves SQLite.
  const receipt = query<{ turnId: string }>(
    history,
    `SELECT turn_id AS turnId FROM thread_items
    WHERE thread_id = ? AND item_type = 'userMessage' AND created_at_ms >= ? AND json_valid(item_json)
    AND (item_id = ? OR json_extract(item_json, '$.clientId') = ? OR json_extract(item_json, '$.clientUserMessageId') = ?
      OR (json_extract(item_json, '$.content[0].type') = 'text'
          AND substr(json_extract(item_json, '$.content[0].text'), 1, length(?)) = ?))
    ORDER BY rollout_ordinal DESC LIMIT 1`
  );

  // A main-thread summary or an unrelated child update is never a reply.
  const marked = query<{ text: string }>(
    history,
    `SELECT ${visibleMessage} AS text FROM thread_items
     WHERE thread_id=? AND created_at_ms>=? AND item_type='agentMessage' AND json_valid(item_json)
     AND substr(json_extract(item_json, '$.text'),1,length(?))=?
     AND json_extract(item_json,'$.moderation') IS NULL
     AND json_extract(item_json,'$.phase') IN ('commentary','final_answer')
     ORDER BY rollout_ordinal DESC LIMIT 1`
  );
  function chatReply(lead: string, id: string, clientId: string, since: number) {
    const row = chatChild(lead, id, false);
    if (!row) return;
    const tag = '[OfficeReply#' + clientId + ']';
    const answer = marked.get(id, Math.max(since, row.created), tag, tag);
    return excerpt(answer?.text?.slice(tag.length), project, 4000);
  }

  let extra = new Set<string>();
  let conversations = new Map<string, string>();
  // A fork can include earlier turns in its own history. Turn times have
  // seconds precision, while thread and item timestamps are milliseconds.
  function ownTurn(row: Thread, current = latest.get(row.id)) {
    if (current && (current.started ?? 0) >= Math.floor(row.created / 1000) * 1000) return current;
  }

  function displayName(row: Thread, name = row.name) {
    return excerpt(name, project, 120) || 'Codex ' + row.id.slice(-6);
  }

  function desktopThreads(): { id: string; name: string; updatedAt: number }[] {
    return roots
      .all(project)
      .filter((row) => row.desktop)
      .map((row) => ({
        id: row.id,
        name: displayName(row),
        updatedAt: row.updated,
      }));
  }

  function snapshot() {
    const sampledAt = Date.now();
    const members = new Map<string, Member>();
    const turns = new Map<string, Turn>();
    const created = new Map<string, number>();

    function include(row: Thread, current: Turn | undefined, parent?: Member) {
      const name = parent ? (row.path?.split('/').pop() ?? null) : row.name;
      const startedAt = current?.started ?? row.created;
      const updatedAt = Math.max(row.updated, startedAt, current?.completed ?? 0);
      const member: Member = {
        id: row.id,
        rootId: parent?.rootId ?? row.id,
        name: displayName(row, name),
        createdAt: row.created,
        state: current ? workState(current, updatedAt, sampledAt) : 'unknown',
        startedAt,
        updatedAt,
      };
      const nickname = excerpt(row.nickname, project, 70);
      const model = excerpt(row.model, project, 70);
      if (parent) member.parentId = parent.id;
      if (nickname) member.nickname = nickname;
      if (model) member.model = model;
      if (current) {
        turns.set(row.id, current);
        const text = excerpt(summary.get(row.id, current.id, row.created)?.text, project, 160);
        if (text) member.summary = text;
        if (member.state === 'active' || sampledAt - (current.completed ?? updatedAt) <= recentTurnAge) {
          const files = recentFiles(row.id, current.id, row.created);
          if (files.length) member.recentFiles = files;
        }
      }
      created.set(row.id, row.created);
      members.set(row.id, member);
    }

    // Select ordinary desktop desks before adding pinned or office-owned threads.
    // Pinning a visible thread must not move its desk or expose an older thread.
    const leads = new Map<string, Thread>();
    for (const row of roots.all(project)) {
      if (row.desktop || extra.has(row.id)) leads.set(row.id, row);
      if (!row.desktop) continue;
      const requested = members.size < leadCount;
      if (!requested && row.updated < sampledAt - staleAfter) continue;
      const current = ownTurn(row);
      if (requested || (current && ['active', 'waiting'].includes(workState(current, row.updated, sampledAt)))) {
        include(row, current);
      }
    }
    for (const id of extra) {
      const row = leads.get(id);
      if (row && !members.has(id)) include(row, ownTurn(row));
    }

    // Map iteration includes newly appended children. A spawn edge can remain
    // open for hundreds of old tasks, so match the exact root turn at every depth.
    for (const parent of members.values()) {
      const root = turns.get(parent.rootId);
      if (!root?.started) continue;
      for (const row of children.all(parent.id, project, root.started)) {
        if (members.has(row.id)) continue;
        const current = ownTurn(row);
        if (!current || current.root !== (root.root ?? root.id) || current.id === turns.get(parent.id)?.id) continue;
        include(row, current, parent);
      }
    }

    // A lead may start a new turn before a worker (or grandchild) finishes.
    // Recover only a live branch with an unbroken open chain and an exact
    // originating turn on an eligible lead. Never pull in its old siblings.
    function recover(row: Child) {
      const current = ownTurn(row);
      if (!current?.root || !['active', 'waiting'].includes(workState(current, row.updated, sampledAt))) return;
      const branch = [row];
      let node = row;
      while (!leads.has(node.parent)) {
        const parent = childById.get(project, node.parent);
        if (!parent || parent.edge !== 'open' || branch.some((item) => item.id === parent.id)) return;
        branch.push(parent);
        node = parent;
      }
      const lead = leads.get(node.parent)!;
      const origin = exact.get(lead.id, current.root);
      if (!origin || !ownTurn(lead, origin) || exact.get(row.parent, current.id)) return;
      if (!members.has(lead.id)) include(lead, ownTurn(lead));
      for (const worker of branch.reverse()) {
        if (!members.has(worker.id))
          include(worker, worker === row ? current : ownTurn(worker), members.get(worker.parent)!);
      }
    }
    for (const row of recentChildren.all(project, sampledAt - staleAfter)) {
      if (!members.has(row.id)) recover(row);
    }
    for (const [id, lead] of conversations) {
      const parent = members.get(lead);
      if (!parent || members.has(id)) continue;
      const row = chatChild(lead, id);
      if (row) include(row, ownTurn(row), members.get(row.parent) ?? parent);
    }
    for (const id of fileCache.keys()) if (!turns.has(id)) fileCache.delete(id);
    return { members, turns, created, sampledAt };
  }

  function roster(extraIds: readonly string[] = [], withScreens = false, chats = new Map<string, string>()): Roster {
    conversations = chats;
    extra = new Set(extraIds);
    const { members, sampledAt, turns, created } = snapshot();
    if (withScreens)
      for (const [id, current] of turns) {
        const member = members.get(id)!;
        const item = images.get(id, current.id, created.get(id)!);
        if (!item) continue;
        const frame = asActivity(item, project, member.rootId, members);
        if (frame) member.screen = { path: frame.text, at: item.at, ordinal: item.ordinal };
      }
    return { members: [...members.values()], sampledAt };
  }

  function detail(id: string): DeskDetail | null {
    const { members, turns, created, sampledAt } = snapshot();
    const member = members.get(id);
    if (!member) return null;
    const activities: Activity[] = [];
    const previews: Preview[] = [];
    const current = turns.get(id);
    if (current) {
      const since = created.get(id)!;
      for (const item of events.all(id, current.id, since)) {
        const activity = asActivity(item, project, member.rootId, members);
        if (activity) activities.push(activity);
      }
      activities.sort((a, b) => b.at - a.at);
      for (const item of images.all(id, current.id, since)) {
        const image = asActivity(item, project, member.rootId, members);
        if (image && !previews.some((p) => p.path === image.text))
          previews.push({ path: image.text, at: item.at, ordinal: item.ordinal });
        if (previews.length === 12) break;
      }
    }
    return { member, activities, previews, sampledAt };
  }

  function checkedTurn(threadId: string, turnId: string) {
    const row = findLead.get(project, threadId);
    const current = row && exact.get(threadId, turnId);
    if (!row || !current || !ownTurn(row, current)) return;
    return { state: workState(current, row.updated, Date.now()), created: row.created };
  }

  function turn(threadId: string, turnId: string): WorkState | null {
    return checkedTurn(threadId, turnId)?.state ?? null;
  }

  function record(threadId: string, turnId: string, limit = 1800): { state: WorkState; answer?: string } | undefined {
    const scoped = checkedTurn(threadId, turnId);
    if (!scoped) return;
    const { state, created } = scoped;
    if (state !== 'completed') return { state };
    const answer = excerpt(finalMessage.get(threadId, turnId, created)?.text, project, limit);
    return answer ? { state, answer } : { state };
  }

  function delivery(threadId: string, clientId: string, since: number) {
    if (!/^[\w.:-]{1,128}$/.test(clientId) || !Number.isSafeInteger(since) || since < 0) return null;
    const row = findLead.get(project, threadId);
    if (!row) return null;
    const marker = '[Office#' + clientId + ']';
    const match = receipt.get(threadId, Math.max(since, row.created), clientId, clientId, clientId, marker, marker);
    if (!match) return null;
    const state = turn(threadId, match.turnId);
    return state ? { turnId: match.turnId, state } : null;
  }

  return { roster, detail, desktopThreads, delivery, turn, record, chatChild, chatReply };
}

/** Both connections are read-only. No hooks are installed and no threads resumed. */
export function createActivitySource(
  repoRoot: string,
  codexHome = process.env.CODEX_HOME || join(homedir(), '.codex')
) {
  const state = new DatabaseSync(join(codexHome, 'state_5.sqlite'), { readOnly: true, timeout: 100 });
  let history: DatabaseSync | undefined;
  function close() {
    if (history?.isOpen) history.close();
    if (state.isOpen) state.close();
  }
  try {
    history = new DatabaseSync(join(codexHome, 'thread_history_1.sqlite'), { readOnly: true, timeout: 100 });
    return { ...reader(resolve(repoRoot), state, history), close };
  } catch (error) {
    close();
    throw error;
  }
}
