// Repository observations use the current checkout; no fetch, checkout or workflow dispatch.
import { execFile } from 'node:child_process';
import { access } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { promisify } from 'node:util';
import { activity } from './code-activity.mjs';
import { checkoutIdentity } from '../../vendor/app-foundation/repository-activity-0.9.1.mjs';
import { core } from './context.mjs';

const run = promisify(execFile);
const options = { cwd: core, windowsHide: true, timeout: 15000, maxBuffer: 12 * 1024 * 1024 };
export { project } from './code-activity.mjs';

const identityProfiles = ['yuan', 'huizhi', 'ruimin'];
const identityScript = '.local-data/git-identity/switch';

async function configuredIdentityProfiles() {
  try { await access(join(core, '..', identityScript)); }
  catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const available = await Promise.all(identityProfiles.map(async profile => {
    try {
      const args = ['--get', 'alias.' + profile];
      const expected = '!' + identityScript + ' ' + profile;
      const { stdout: local } = await run('git', ['config', '--local', ...args], options);
      const { stdout: effective } = await run('git', ['config', ...args], options);
      return local.trim() === expected && effective.trim() === expected ? profile : null;
    } catch (error) {
      if (error.code === 1) return null;
      throw error;
    }
  }));
  return available.filter(Boolean);
}

export async function gitIdentity() {
  const [profiles, { author, canonicalAuthor }, globalAuthor] = await Promise.all([
    configuredIdentityProfiles(),
    checkoutIdentity(core),
    run('git', ['config', '--global', '--includes', '--get', 'user.name'], options)
      .then(({ stdout }) => stdout.trim()).catch(() => ''),
  ]);
  return { author, canonicalAuthor, profiles: profiles.filter(p => p !== 'ruimin' || globalAuthor), globalAuthor };
}

let switchingIdentity = false;
export async function switchGitIdentity(profile) {
  if (switchingIdentity) return null;
  switchingIdentity = true;
  try {
    if (!(await configuredIdentityProfiles()).includes(profile)) return null;
    await run('git', [profile], options);
    return await gitIdentity();
  } finally {
    switchingIdentity = false;
  }
}

export function repositoryActivity(days) {
  return activity.repositoryActivity(days, cliEnvironment());
}

function localIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function repositorySyncSnapshot() {
  const now = new Date();
  const todayDate = localIsoDate(now);
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89);
  const [identity, result] = await Promise.all([
    gitIdentity().catch(() => ({ canonicalAuthor: '' })),
    run('git', ['log', '--no-show-signature', '--no-decorate', '--since-as-filter=' + first.toISOString(),
      '--until=' + now.toISOString(), '-z', '--format=%H%x00%ct%x00%aN%x00%s', 'HEAD'], options)
      .catch(error => {
        if (/bad revision 'HEAD'|does not have any commits yet|unknown revision/i.test(error.stderr || '')) return { stdout: '' };
        throw error;
      }),
  ]);
  const fields = result.stdout.split('\0');
  const byAuthor = new Map();
  for (let index = 0; index + 3 < fields.length; index += 4) {
    const [hash, seconds, author, title] = fields.slice(index, index + 4);
    const trimmedAuthor = (author || '').trim();
    if (!trimmedAuthor || /\[bot\]$|^dependabot\b|^github-actions\b/i.test(trimmedAuthor)) continue;
    const timestamp = Number(seconds) * 1000;
    if (!Number.isFinite(timestamp) || timestamp > now.getTime()) continue;
    const day = localIsoDate(new Date(timestamp));
    const prefix = /^(\w+)(?:\([^)]*\))?!?:/.exec(title)?.[1]?.toLowerCase();
    const type = prefix === 'feat' ? 'feature' : prefix === 'fix' ? 'fix' : prefix === 'docs' ? 'docs' : 'other';
    let entry = byAuthor.get(trimmedAuthor);
    if (!entry) {
      entry = {
        author: trimmedAuthor.slice(0, 80),
        dailyCounts: {},
        typeCounts: { feature: 0, fix: 0, docs: 0, other: 0 },
        todayDate,
        todayCommits: [],
        total90d: 0,
        lastCommitAt: null,
      };
      byAuthor.set(trimmedAuthor, entry);
    }
    entry.dailyCounts[day] = (entry.dailyCounts[day] || 0) + 1;
    entry.typeCounts[type]++;
    entry.total90d++;
    if (entry.lastCommitAt == null || timestamp > entry.lastCommitAt) entry.lastCommitAt = timestamp;
    if (day === todayDate && entry.todayCommits.length < 30) {
      entry.todayCommits.push({
        hash: hash.slice(0, 10),
        title: (title || '').trim().slice(0, 200) || hash.slice(0, 10),
        at: timestamp,
      });
    }
  }
  const authors = Array.from(byAuthor.values()).sort((a, b) => b.total90d - a.total90d || a.author.localeCompare(b.author));
  return { authors, activeAuthor: identity.canonicalAuthor || '' };
}

// Finder and already-running Windows apps may have a shorter or older PATH than a terminal.
export function cliEnvironment() {
  const env = { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' };
  const pathKey = process.platform === 'win32'
    ? Object.keys(env).find(key => key.toUpperCase() === 'PATH') || 'PATH'
    : 'PATH';
  const paths = (env[pathKey] || '').split(delimiter).filter(Boolean);
  if (process.platform === 'darwin') {
    if (env.HOME) paths.push(join(env.HOME, '.local', 'bin'));
    if (env.HOMEBREW_PREFIX) paths.push(join(env.HOMEBREW_PREFIX, 'bin'));
    paths.push('/opt/homebrew/bin', '/usr/local/bin');
  } else if (process.platform === 'win32') {
    for (const prefix of [env.ProgramW6432, env.ProgramFiles]) {
      if (prefix) paths.push(join(prefix, 'GitHub CLI'));
    }
    if (env.LOCALAPPDATA) paths.push(join(env.LOCALAPPDATA, 'Programs', 'GitHub CLI'),
      join(env.LOCALAPPDATA, 'Microsoft', 'WindowsApps'), join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links'));
  }
  env[pathKey] = [...new Set(paths)].join(delimiter);
  return env;
}

let installation;
export function installGitHubCLI() {
  installation ??= ensureCLI().finally(() => { installation = null; });
  return installation;
}

async function ensureCLI() {
  const settings = { ...options, env: cliEnvironment() };
  try {
    await run('gh', ['--version'], settings);
    return { state: 'ready' };
  } catch (error) {
    if (error.code !== 'ENOENT') return { state: 'failed' };
  }
  try {
    const installSettings = { ...settings, timeout: 10 * 60000 };
    if (process.platform === 'darwin') {
      await run('brew', ['install', 'gh'], installSettings);
    } else if (process.platform === 'win32') {
      await run('winget.exe', ['install', '--id', 'GitHub.cli', '--exact', '--source', 'winget', '--disable-interactivity'], installSettings);
    } else {
      return { state: 'manual' };
    }
  } catch (error) {
    return { state: error.code === 'ENOENT' ? 'manual' : 'failed' };
  }
  try {
    await run('gh', ['--version'], settings);
    return { state: 'ready' };
  } catch {
    return { state: 'failed' };
  }
}

export function ciRuns() {
  return activity.ciRuns(cliEnvironment());
}
