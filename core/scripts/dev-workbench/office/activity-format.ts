import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { Activity, Member } from './contract.ts';

// Only the following fields are projected from the event store. Command prefixes
// stay on the server and are converted to a fixed list of executable names.
export interface Item {
  at: number;
  type: string;
  status?: string;
  value?: string;
  action?: string;
  paths?: string;
  cwd?: string;
  exitCode?: number;
  durationMs?: number;
}

const privateText =
  /password|passwd|passphrase|credential|api[_. -]?key|access[_. -]?key|private[_. -]?key|secret|authorization|bearer\s|token\s*[:=]|cookie|keychain|\.(?:env|ssh|aws|npmrc|codex)\b|\.local-data\/(?!video\/)|密码|密钥|口令|凭证|令牌|验证码|身份证|银行卡|手机号/i;
const privateValue =
  /[a-z\d+=]{40,}|\b(?:sk|gh[pousr]|github_pat|xox[baprs])[-_][\w-]{8,}|(?:AKIA|ASIA)[A-Z\d]{16}|AIza[\w-]{35}|eyJ[\w-]+\.[\w-]+\.[\w-]+|[\w.+-]{1,64}@[\w.-]+\.[a-z]{2,}|\b\d{11,}\b/i;

// Preserve identifiers, file names and small formulas such as "y + 64".
// A shell invocation, assignment or arbitrary snippet isn't safe for a handoff.
function inlineText(_: string, part: string) {
  const value = part.trim();
  if (/^[\p{L}\p{N}_./\[\]-]+(?:\(\))?$/u.test(value)) return value;
  if (
    value.length <= 120 &&
    !value.includes('--') &&
    /^[\w.\[\]]+(?:\s*[+*/%×÷-]\s*[\w.\[\]]+){1,8}$/.test(value) &&
    !commands.has(value.split(/\s/, 1)[0] ?? '')
  )
    return value;
  return '…';
}

/** Visible assistant updates and sidebar labels only. Suppress suspect text in full. */
export function excerpt(text: string | undefined | null, root: string, limit: number): string | undefined {
  if (typeof text !== 'string' || !text) return;
  const clean = text
    .slice(0, 8192)
    .replace(/<oai-mem-citation>[\s\S]*$/, '')
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/!?\[([^\]\n]{0,200})\]\([^\n)]*\)/g, '$1')
    .replace(/(?:https?|file|codex):\/\/[^\s)。，！？]+/gi, ' ')
    .replaceAll(root + sep, '')
    .replace(/`([^`\n]+)`/g, inlineText)
    .replace(/\*\*|^#+\s*|[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (
    !clean ||
    clean === '…' ||
    privateText.test(clean) ||
    privateValue.test(clean) ||
    /(?:\/(?:Users|home|private|Volumes)\/|~\/|:\/\/|&&|BEGIN [A-Z ]+ KEY)/i.test(clean)
  )
    return;
  return clean.length > limit ? clean.slice(0, limit - 1) + '…' : clean;
}

/** Keep paths scoped to the checkout. File serving must also verify the real path. */
export function projectPath(root: string, value?: string, cwd = root): string | undefined {
  if (typeof value !== 'string' || !value || value.length > 1024 || /[\u0000-\u001f\u007f<>|?*]|:\/\/|^~/.test(value))
    return;
  const path = relative(root, resolve(cwd || root, value));
  if (!path || isAbsolute(path) || path === '..' || path.startsWith('..' + sep)) return;
  const file = path.split(sep).join('/');
  const visible = file.replace(/^(?:\.tmp\/(?:png|scratch|cache)|\.local-data\/video)\//, '');
  if (
    privateText.test(file) ||
    privateValue.test(file) ||
    /(?:^|\/)\.|\\|(?:^|\/)(?:auth\.json|id_rsa|id_ed25519|private)(?:\/|$)|\.(?:pem|p12|key|sqlite|db)$/i.test(
      visible
    )
  )
    return;
  return file;
}

const commands = new Set([
  'cat',
  'head',
  'tail',
  'sed',
  'awk',
  'rg',
  'grep',
  'ls',
  'find',
  'stat',
  'wc',
  'diff',
  'file',
  'du',
  'df',
  'pwd',
  'mkdir',
  'cp',
  'mv',
  'rm',
  'git',
  'gh',
  'pnpm',
  'npm',
  'node',
  'tsx',
  'tsc',
  'tsgo',
  'npx',
  'bun',
  'python',
  'python3',
  'cargo',
  'rustc',
  'make',
  'cmake',
  'xcodebuild',
  'xcrun',
  'swift',
  'swiftc',
  'gradle',
  'blender',
  'ffmpeg',
  'ffprobe',
  'sips',
  'magick',
  'convert',
  'shasum',
  'curl',
  'wget',
  'playwright',
  'vitest',
]);
function commandName(prefix = '') {
  const command = prefix
    .replace(/^(?:\S+\/)?(?:zsh|sh|bash)\s+-l?c\s+['"]?/, '')
    .replace(/^cd\s+[^;&\n]+(?:&&|;)\s*/, '')
    .replace(/^(?:env\s+)?(?:\w+=\S+\s+)*/, '');
  const name = command.match(/^(?:[^\s;]+\/)?([\w-]+)(?=\s|$|['";])/u)?.[1]?.toLowerCase();
  return name && commands.has(name) ? name : 'Shell';
}

function outcome(item: Item): Activity['status'] {
  switch (item.status) {
    case 'inProgress':
    case 'running':
      return 'running';
    case 'completed':
    case 'succeeded':
      return item.exitCode ? 'error' : 'ok';
    case 'failed':
    case 'error':
      return 'error';
    case 'cancelled':
    case 'declined':
    case 'interrupted':
      return 'cancelled';
  }
}

export function asActivity(
  item: Item,
  root: string,
  rootId: string,
  members: ReadonlyMap<string, Member>
): Activity | undefined {
  const { at, value, action } = item;
  const status = outcome(item);
  const stamp = status ? { at, status } : { at };
  switch (item.type) {
    case 'agentMessage': {
      const text = excerpt(value, root, 1200);
      if (text) return { at, kind: action === 'final_answer' ? 'answer' : 'progress', text };
      break;
    }
    case 'imageView': {
      const path = projectPath(root, value);
      if (path && /\.(?:png|webp|jpe?g)$/i.test(path)) return { at, kind: 'image', text: path };
      break;
    }
    case 'commandExecution':
    case 'fileChange': {
      const paths: string[] = item.paths ? JSON.parse(item.paths) : [];
      const files = [
        ...new Set(paths.map((path) => projectPath(root, path, item.cwd)).filter((path) => path !== undefined)),
      ];
      if (item.type === 'fileChange') {
        if (files[0]) return { ...stamp, kind: 'edit', text: files[0], files };
        break;
      }
      const event: Activity = { ...stamp, kind: 'command', text: commandName(value ?? '') };
      if (files.length) event.files = files;
      if (typeof item.exitCode === 'number') event.exitCode = item.exitCode;
      if (typeof item.durationMs === 'number') event.durationMs = item.durationMs;
      return event;
    }
    case 'webSearch':
      return { at, kind: 'search', text: action === 'openPage' ? 'web.open' : 'web.search' };
    case 'subAgentActivity': {
      const target = value && members.get(value);
      if (target && target.rootId === rootId)
        return { ...stamp, kind: 'delegate', text: target.name, teammateId: target.id };
      break;
    }
    case 'mcpToolCall': {
      const name =
        action && value && /^[a-z0-9_-]{1,40}$/i.test(action) && /^[a-z0-9_-]{1,64}$/i.test(value)
          ? action + '/' + value
          : 'MCP';
      return { ...stamp, kind: 'tool', text: privateText.test(name) || privateValue.test(name) ? 'MCP' : name };
    }
  }
}
