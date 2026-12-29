import { spawn } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// Only these requests can cross the local stdio boundary. Never pass RPC methods,
// server-side commands, raw errors or event bodies through the HTTP interface.
type Request =
  | 'initialize'
  | 'config/read'
  | 'thread/read'
  | 'thread/turns/list'
  | 'thread/start'
  | 'thread/resume'
  | 'thread/name/set'
  | 'turn/start'
  | 'turn/steer'
  | 'turn/interrupt'
  | 'thread/queue/add'
  | 'thread/queue/list'
  | 'thread/queue/delete';
type Reply = (failure?: string, value?: unknown) => void;
export type ToolCall = {
  callId: string;
  threadId: string;
  turnId: string;
  namespace: string | null;
  tool: string;
  arguments: unknown;
};
type ToolHandler = (call: ToolCall) => Promise<string>;
type Message = {
  id?: number | string;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { message?: string };
};

export const originator = 'cuberoot_agent_office';

function executable() {
  const candidates = [
    '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex',
    '/Applications/Codex.app/Contents/Resources/codex',
    join(homedir(), '.local', 'bin', 'codex'),
  ];
  for (const file of candidates) {
    try {
      accessSync(file, constants.X_OK);
      return file;
    } catch {
      /* Use the installed CLI below. */
    }
  }
  return process.platform === 'win32' ? 'codex.exe' : 'codex';
}

function decision(method: string) {
  switch (method) {
    case 'item/commandExecution/requestApproval':
    case 'item/fileChange/requestApproval':
      return { decision: 'decline' };
    case 'item/permissions/requestApproval':
      return { permissions: {}, scope: 'turn' };
    case 'mcpServer/elicitation/request':
      return { action: 'decline', content: null, _meta: null };
    case 'execCommandApproval':
    case 'applyPatchApproval':
      return { decision: 'abort' };
  }
}

export function openRpc(cwd: string) {
  // A launcher invoked in an agent's terminal must not impersonate its parent
  // thread, reuse its MCP pipes or inherit its permissions profile.
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith('CODEX_') && key !== 'CODEX_HOME' && !key.startsWith('CODEX_SANDBOX')) delete env[key];
  }
  const child = spawn(
    executable(),
    [
      'app-server',
      '--listen',
      'stdio://',
      '--disable',
      'apps',
      '--disable',
      'plugins',
      '--disable',
      'skill_mcp_dependency_install',
      '-c',
      'sandbox_mode="read-only"',
      '-c',
      'approval_policy="never"',
    ],
    { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }
  );
  const replies = new Map<number, Reply>();
  let sequence = 0;
  let stopping = false;
  let notify: (method: string, params: unknown) => void = () => {};
  let tool: ToolHandler | undefined;
  const closed = new Promise<void>((resolve) =>
    child.once('close', () => {
      stop();
      resolve();
    })
  );

  function stop() {
    if (!stopping) {
      stopping = true;
      for (const end of replies.values()) end('codex_unavailable');
      child.stdin.end();
      // Wait for persistence to flush before releasing responsibility for a turn.
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        const grace = setTimeout(() => child.kill(), 3500);
        const force = setTimeout(() => child.kill('SIGKILL'), 7000);
        void closed.then(() => {
          clearTimeout(grace);
          clearTimeout(force);
        });
      }
    }
    return closed;
  }
  child.once('error', stop);
  child.stdin.on('error', stop);
  child.stdout.on('error', stop);
  function write(message: unknown) {
    child.stdin.write(JSON.stringify(message) + '\n');
  }
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  lines.once('error', stop);
  lines.once('close', stop);
  lines.on('line', (line) => {
    if (stopping) return;
    let data: Message;
    try {
      data = JSON.parse(line);
    } catch {
      return void stop();
    }
    if (!data || typeof data !== 'object') return void stop();
    if (data.method && data.id != null) {
      // Only isolated meeting connections install a handler. No tool requests
      // are delegated to the browser or to a pre-existing desktop thread.
      if (tool && data.method === 'item/tool/call') {
        const reply = (success: boolean, text: string) => {
          if (!stopping) write({ id: data.id, result: { success, contentItems: [{ type: 'inputText', text }] } });
        };
        void tool(data.params as ToolCall).then(
          (text) => reply(true, text),
          () => reply(false, 'Request rejected by this room.')
        );
        return;
      }
      const result = decision(data.method);
      write(
        result ? { id: data.id, result } : { id: data.id, error: { code: -32601, message: 'Unsupported request' } }
      );
    } else if (data.method) {
      notify(data.method, data.params);
    } else if (typeof data.id === 'number') {
      let failure: string | undefined;
      if (data.error) {
        const raw = data.error.message ?? '';
        failure = /active writer|already running|already active|in progress|busy/i.test(raw)
          ? 'codex_busy'
          : /sandbox|access denied|permission|approval/i.test(raw)
            ? 'codex_access'
            : 'codex_protocol';
      }
      replies.get(data.id)?.(failure, data.result);
    }
  });

  function ask<T>(method: Request, params: object): Promise<T> {
    if (stopping) return Promise.reject(new Error('codex_unavailable'));
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => replies.get(id)?.('codex_timeout'), 30_000);
      replies.set(id, (failure, value) => {
        replies.delete(id);
        clearTimeout(timeout);
        // A lost acknowledgement must never cause automatic resubmission.
        const needsAck =
          method === 'turn/start' ||
          method === 'turn/steer' ||
          method === 'thread/queue/add' ||
          method === 'thread/queue/delete';
        if (needsAck && (failure === 'codex_unavailable' || failure === 'codex_timeout')) failure = 'codex_uncertain';
        if (!failure && (!value || typeof value !== 'object'))
          failure = needsAck ? 'codex_uncertain' : 'codex_protocol';
        if (failure) reject(new Error(failure));
        else resolve(value as T);
      });
      write({ id, method, params });
    });
  }
  async function initialize() {
    await ask('initialize', {
      clientInfo: { name: originator, title: 'CubeRoot AI Office', version: '1.0' },
      capabilities: {
        experimentalApi: true,
        requestAttestation: false,
        optOutNotificationMethods: [
          'item/reasoning/summaryTextDelta',
          'item/reasoning/textDelta',
          'item/reasoning/summaryPartAdded',
          'item/commandExecution/outputDelta',
          'item/fileChange/outputDelta',
          'item/agentMessage/delta',
          'item/fileChange/patchUpdated',
          'turn/diff/updated',
          'rawResponseItem/completed',
          'rawResponse/completed',
        ],
      },
    });
    write({ method: 'initialized' });
  }
  return {
    ask,
    initialize,
    stop,
    closed,
    onToolCall(fn: ToolHandler) {
      tool = fn;
    },
    onEvent(fn: typeof notify) {
      notify = fn;
    },
  };
}
