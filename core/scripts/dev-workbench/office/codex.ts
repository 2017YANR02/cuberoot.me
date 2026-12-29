import { realpathSync } from 'node:fs';
import type { Access } from './contract.ts';
import { excerpt } from './activity-format.ts';
import { openRpc, originator } from './codex-rpc.ts';

type Rpc = ReturnType<typeof openRpc>;
type Thread = {
  id: string;
  cwd: string;
  status: { type: string };
  parentThreadId?: string | null;
  attachedToThreadId?: string | null;
  forkedFromId?: string | null;
  source: string | { custom?: string; subAgent?: unknown };
  threadSource?: string | null;
  originator?: string | null;
  canAcceptDirectInput?: boolean | null;
};
type Session = {
  thread: Thread;
  approvalPolicy: string;
  cwd: string;
  runtimeWorkspaceRoots: string[];
  sandbox: {
    type: string;
    networkAccess: boolean;
    writableRoots?: string[];
    excludeTmpdirEnvVar?: boolean;
    excludeSlashTmp?: boolean;
  };
};
type Message = {
  type: string;
  text?: string;
  phase?: string;
  delivery?: string;
  moderation?: { moderated?: boolean; display?: { mode: string } };
};
type ErrorInfo = string | Record<string, { httpStatusCode?: number } | null>;
type Turn = {
  id: string;
  status: string;
  completedAt?: number;
  items?: Message[];
  error?: { codexErrorInfo?: ErrorInfo };
};
type Result = { status: 'completed' | 'failed' | 'interrupted'; error?: string; answer?: string };
type Submission = { id: string; clientUserMessageId: string };
type Worker = { rpc: Rpc; access: Access; expiry?: NodeJS.Timeout; turnId?: string; starting?: boolean };
const officeSource = 'cuberoot-office';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
function requireValue(condition: unknown, code = 'codex_protocol'): asserts condition {
  if (!condition) throw new Error(code);
}
export function input(text: string, clientId: string) {
  requireValue(uuid.test(clientId) && typeof text === 'string' && text.trim());
  return { clientUserMessageId: clientId, input: [{ type: 'text', text, text_elements: [] }] };
}
function finalAnswer(item: Message, cwd: string) {
  if (
    item.type !== 'agentMessage' ||
    item.phase !== 'final_answer' ||
    item.delivery ||
    item.moderation?.moderated ||
    (item.moderation?.display && item.moderation.display.mode !== 'show')
  )
    return;
  return excerpt(item.text, cwd, 4000);
}
function outcome(turn: Turn, answer?: string): Result {
  if (turn.status === 'completed') return { status: 'completed', answer };
  if (turn.status === 'interrupted') return { status: 'interrupted' };
  if (turn.status !== 'failed') return { status: 'failed', error: 'codex_uncertain' };
  const info = turn.error?.codexErrorInfo;
  const status = info && typeof info === 'object' ? Object.values(info)[0]?.httpStatusCode : undefined;
  const limited = status === 429 || (typeof info === 'string' && /(?:Limit|Budget)Exceeded$/.test(info));
  const error =
    info === 'unauthorized' || status === 401
      ? 'codex_auth'
      : info === 'sandboxError'
        ? 'codex_access'
        : limited
          ? 'codex_limit'
          : 'codex_failed';
  return { status: 'failed', error };
}

// Disable direct connectors as well as plugin features: a shell sandbox alone
// cannot constrain a configured external MCP server. Overrides are per thread.
async function settings(rpc: Rpc, cwd: string, access: Access) {
  const { config } = await rpc.ask<{ config: { mcp_servers?: object } }>('config/read', {
    cwd,
    includeLayers: false,
    excludeOrigins: true,
  });
  const mcp_servers = Object.fromEntries(
    Object.keys(config.mcp_servers ?? {}).map((name) => [name, { enabled: false, required: false }])
  );
  return {
    cwd,
    runtimeWorkspaceRoots: [cwd],
    sandbox: access,
    approvalPolicy: 'never',
    config: {
      mcp_servers,
      shell_environment_policy: { inherit: 'core', ignore_default_excludes: false },
      sandbox_workspace_write: {
        writable_roots: [],
        network_access: false,
        exclude_tmpdir_env_var: true,
        exclude_slash_tmp: true,
      },
    },
  };
}

export function createCodexClient(directory: string) {
  const cwd = realpathSync(directory);
  const workers = new Map<string, Worker>();
  const preparing = new Set<string>();
  const connections = new Set<Rpc>();
  let closed = false;
  let mailbox: Promise<Rpc> | undefined;
  let queueRequests = 0;
  let idle: NodeJS.Timeout | undefined;

  async function connect() {
    requireValue(!closed, 'codex_unavailable');
    const rpc = openRpc(cwd);
    connections.add(rpc);
    void rpc.closed.then(() => connections.delete(rpc));
    try {
      await rpc.initialize();
      return rpc;
    } catch (error) {
      await rpc.stop();
      throw error;
    }
  }
  function checkRoot(thread: Thread, id: string) {
    const source = thread?.source;
    const topLevel =
      typeof source === 'string'
        ? ['vscode', 'appServer', 'cli', 'exec'].includes(source)
        : source &&
          typeof source === 'object' &&
          !('subAgent' in source) &&
          (source.custom === 'atlas' || source.custom === 'chatgpt');
    requireValue(
      thread?.id === id &&
        uuid.test(id) &&
        thread.cwd === cwd &&
        topLevel &&
        !thread.parentThreadId &&
        !thread.attachedToThreadId,
      'codex_access'
    );
  }
  async function read(rpc: Rpc, threadId: string) {
    requireValue(uuid.test(threadId), 'codex_access');
    const { thread } = await rpc.ask<{ thread: Thread }>('thread/read', { threadId, includeTurns: false });
    checkRoot(thread, threadId);
    return thread;
  }
  async function checkIdle(rpc: Rpc, threadId: string) {
    const thread = await read(rpc, threadId);
    requireValue(
      thread.threadSource === officeSource && thread.originator === originator && !thread.forkedFromId,
      'codex_access'
    );
    requireValue(thread.status.type === 'notLoaded', 'codex_busy');
    // A different app-server's active turn can look interrupted, without
    // completedAt. Never resume it, or a thread with a pending submission.
    const last = await rpc.ask<{ data: Turn[] }>('thread/turns/list', { threadId, limit: 1, itemsView: 'notLoaded' });
    const turn = last.data[0];
    requireValue(
      !turn || (turn.completedAt != null && ['completed', 'failed', 'interrupted'].includes(turn.status)),
      'codex_busy'
    );
    const queue = await rpc.ask<{ data: Submission[] }>('thread/queue/list', { threadId, limit: 1 });
    requireValue(queue.data.length === 0, 'codex_busy');
  }
  async function prepare({ threadId, name, access }: { threadId?: string; name: string; access: Access }) {
    requireValue(access === 'read-only' || access === 'workspace-write', 'codex_access');
    if (threadId !== undefined) {
      requireValue(uuid.test(threadId), 'codex_access');
      requireValue(!workers.has(threadId) && !preparing.has(threadId), 'codex_busy');
      preparing.add(threadId);
    }
    // A loaded thread can ignore changed sandbox settings on resume. Use one
    // writer per managed turn and let it exit before accepting a follow-up.
    let connection: Rpc | undefined;
    try {
      const rpc = (connection = await connect());
      const options = await settings(rpc, cwd, access);
      if (threadId) await checkIdle(rpc, threadId);
      const session = threadId
        ? await rpc.ask<Session>('thread/resume', { ...options, threadId, excludeTurns: true })
        : await rpc.ask<Session>('thread/start', {
            ...options,
            historyMode: 'paginated',
            threadSource: officeSource,
          });
      const { thread, sandbox, runtimeWorkspaceRoots: roots } = session;
      checkRoot(thread, threadId ?? thread.id);
      requireValue(thread.status.type === 'idle' && thread.canAcceptDirectInput !== false, 'codex_busy');
      requireValue(
        thread.threadSource === officeSource &&
          thread.originator === originator &&
          session.approvalPolicy === 'never' &&
          session.cwd === cwd &&
          roots.length === 1 &&
          roots[0] === cwd &&
          sandbox.networkAccess === false &&
          (access === 'read-only'
            ? sandbox.type === 'readOnly'
            : sandbox.type === 'workspaceWrite' &&
              sandbox.writableRoots?.every((path) => path === cwd) &&
              sandbox.excludeTmpdirEnvVar &&
              sandbox.excludeSlashTmp),
        'codex_access'
      );
      if (!threadId) await rpc.ask('thread/name/set', { threadId: thread.id, name });
      const worker: Worker = { rpc, access, expiry: setTimeout(() => void rpc.stop(), 60_000) };
      workers.set(thread.id, worker);
      void rpc.closed.then(() => {
        clearTimeout(worker.expiry);
        if (workers.get(thread.id) === worker) workers.delete(thread.id);
      });
      return thread.id;
    } catch (error) {
      await connection?.stop();
      throw error;
    } finally {
      if (threadId) preparing.delete(threadId);
    }
  }

  async function start(threadId: string, text: string, clientId: string) {
    const worker = workers.get(threadId);
    requireValue(worker && !closed, 'codex_access');
    requireValue(!worker.starting, 'codex_busy');
    worker.starting = true;
    clearTimeout(worker.expiry);
    const { rpc, access } = worker;
    let early: Turn | undefined;
    let final: { id: string; answer?: string } | undefined;
    let missingEnd: NodeJS.Timeout | undefined;
    const { promise, resolve } = Promise.withResolvers<Result>();
    const uncertain: Result = { status: 'failed', error: 'codex_uncertain' };
    function complete(turn: Turn) {
      if (!worker?.turnId) {
        early = turn;
        return;
      }
      if (turn.id !== worker.turnId) return;
      const item =
        Array.isArray(turn.items) &&
        turn.items.findLast((item) => item?.type === 'agentMessage' && item.phase === 'final_answer');
      resolve(outcome(turn, item ? finalAnswer(item, cwd) : final?.id === turn.id ? final.answer : undefined));
    }
    rpc.onEvent((method, params) => {
      const event = params as {
        threadId: string;
        turnId: string;
        turn?: Turn;
        item?: Message;
        status?: Thread['status'];
      };
      if (event?.threadId !== threadId) return;
      if (method === 'turn/completed') {
        if (event.turn && uuid.test(event.turn.id)) complete(event.turn);
        else resolve(uncertain);
      }
      if (method === 'item/completed' && event.item?.phase === 'final_answer') {
        final = { id: event.turnId, answer: finalAnswer(event.item, cwd) };
      }
      if (method === 'thread/closed' || method === 'thread/deleted') resolve(uncertain);
      if (method === 'thread/status/changed') {
        // A systemError commonly precedes the definitive turn/completed
        // (e.g. quota or login failure). Allow that receipt to arrive first.
        clearTimeout(missingEnd);
        if (event.status?.type === 'systemError' || (event.status?.type === 'idle' && worker.turnId)) {
          missingEnd = setTimeout(() => resolve(uncertain), 10_000).unref();
        }
      }
    });
    void rpc.closed.then(() => {
      clearTimeout(missingEnd);
      resolve(uncertain);
    });
    try {
      const sandboxPolicy =
        access === 'read-only'
          ? { type: 'readOnly', networkAccess: false }
          : {
              type: 'workspaceWrite',
              networkAccess: false,
              writableRoots: [],
              excludeTmpdirEnvVar: true,
              excludeSlashTmp: true,
            };
      const { turn } = await rpc.ask<{ turn: Turn }>('turn/start', {
        threadId,
        ...input(text, clientId),
        cwd,
        runtimeWorkspaceRoots: [cwd],
        approvalPolicy: 'never',
        sandboxPolicy,
      });
      requireValue(turn && uuid.test(turn.id), 'codex_uncertain');
      worker.turnId = turn.id;
      if (early) complete(early);
      if (turn.status !== 'inProgress') complete(turn);
      const done = promise.then(async (result) => {
        await rpc.stop();
        return result;
      });
      return { turnId: turn.id, done };
    } catch (error) {
      await rpc.stop();
      throw error;
    }
  }
  async function interrupt(threadId: string, turnId: string) {
    const worker = workers.get(threadId);
    requireValue(worker && turnId && worker.turnId === turnId, 'codex_access');
    await worker.rpc.ask('turn/interrupt', { threadId, turnId });
  }

  // Queue RPCs use the shared Codex queue, without loading the external
  // thread. Only its owning client may decide when to consume those items.
  async function inMailbox<T>(threadId: string, operation: (rpc: Rpc) => Promise<T>) {
    requireValue(!closed, 'codex_unavailable');
    clearTimeout(idle);
    queueRequests++;
    try {
      if (!mailbox) {
        const pending = (mailbox = connect());
        const discard = () => {
          if (mailbox === pending) mailbox = undefined;
        };
        void pending.then((rpc) => rpc.closed.then(discard), discard);
      }
      const rpc = await mailbox;
      await read(rpc, threadId);
      return await operation(rpc);
    } finally {
      if (--queueRequests === 0 && !closed)
        idle = setTimeout(() => {
          void mailbox?.then(
            (rpc) => rpc.stop(),
            () => {}
          );
          mailbox = undefined;
        }, 20_000).unref();
    }
  }
  function enqueue(threadId: string, text: string, clientId: string) {
    return inMailbox(threadId, async (rpc) => {
      const { queuedSubmission: row } = await rpc.ask<{ queuedSubmission: Submission }>('thread/queue/add', {
        threadId,
        ...input(text, clientId),
      });
      requireValue(row && uuid.test(row.id) && row.clientUserMessageId === clientId, 'codex_uncertain');
      return row.id;
    });
  }
  function queued(threadId: string) {
    return inMailbox(threadId, async (rpc) => {
      const rows: Array<{ id: string; clientId: string }> = [];
      let cursor: string | null = null;
      do {
        const page: { data: Submission[]; nextCursor: string | null } = await rpc.ask('thread/queue/list', {
          threadId,
          cursor,
          limit: 100,
        });
        for (const row of page.data) rows.push({ id: row.id, clientId: row.clientUserMessageId });
        requireValue(!page.nextCursor || (page.data.length && page.nextCursor !== cursor && rows.length < 10_000));
        cursor = page.nextCursor;
      } while (cursor);
      return rows;
    });
  }
  function withdraw(threadId: string, queueId: string) {
    return inMailbox(threadId, async (rpc) => {
      requireValue(uuid.test(queueId), 'codex_access');
      const result = await rpc.ask<{ deleted: boolean }>('thread/queue/delete', {
        threadId,
        queuedSubmissionId: queueId,
      });
      requireValue(typeof result.deleted === 'boolean', 'codex_uncertain');
      requireValue(result.deleted === true, 'codex_queue_missing');
    });
  }
  function close() {
    closed = true;
    clearTimeout(idle);
    for (const rpc of connections) void rpc.stop();
  }
  return { prepare, start, interrupt, enqueue, queued, withdraw, close };
}
