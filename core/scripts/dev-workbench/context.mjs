import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { managedSessionPid } from '../dev-preview/restart.ts';
import { discoverDevices } from '../device-preview-server.mjs';
import { latestLaunch, launchActivity } from './launch-record.mjs';

export const core = resolve(import.meta.dirname, '../..');
export const localSite = 'http://127.0.0.1:3000';
const exec = promisify(execFile);

export async function probeSite() {
  try {
    const r = await fetch(localSite + '/api/local-ready', { headers: { Origin: 'https://cuberoot.me' },
      redirect: 'error', signal: AbortSignal.timeout(2000) });
    return r.ok && await r.text() === 'cuberoot-local-ready' ? 'online' : 'unavailable';
  } catch (error) { return error.cause?.code === 'ECONNREFUSED' ? 'offline' : 'unavailable'; }
}

// Sum resident bytes for the launcher and its descendants, including Turbo and Next.
let memorySample;
export async function serverMemoryBytes() {
  try {
    const root = managedSessionPid(core);
    if (!root) return null;
    if (memorySample?.pid === root && Date.now() - memorySample.time < 5000) return memorySample.bytes;
    const windows = process.platform === 'win32';
    const [command, args] = windows
      ? ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
          'Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,WorkingSetSize,Name | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId) $($_.WorkingSetSize) $($_.Name)" }']]
      : ['ps', ['-axo', 'pid=,ppid=,rss=,comm=']];
    const { stdout } = await exec(command, args, { windowsHide: true, timeout: 2000 });
    const children = new Map(), rss = new Map();
    for (const line of stdout.split('\n')) {
      const row = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/);
      if (!row) continue;
      const pid = Number(row[1]), parent = Number(row[2]);
      if (pid === root && !/(^|\/)node(\.exe)?$/i.test(row[4])) return null;
      rss.set(pid, Number(row[3]) * (windows ? 1 : 1024));
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(pid);
    }
    if (!rss.has(root)) return null;
    const family = new Set([root]);
    let bytes = 0;
    for (const pid of family) {
      bytes += rss.get(pid);
      for (const child of children.get(pid) ?? []) family.add(child);
    }
    memorySample = { pid: root, time: Date.now(), bytes };
    return bytes;
  } catch { return null; } // A missing sample must not disable server controls.
}

export async function gitStatus() {
  const { stdout } = await exec('git', ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=normal'],
    { cwd: core, timeout: 10000, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
  const git = { branch: null, head: null, upstream: null, ahead: null, behind: null, staged: 0, modified: 0, untracked: 0, conflicts: 0 };
  const entries = stdout.split('\0');
  for (let i = 0; i < entries.length; i++) {
    const line = entries[i];
    if (line.startsWith('# branch.')) {
      const [key, value, behind] = line.slice(9).split(' ');
      if (key === 'head') git.branch = value;
      if (key === 'oid') git.head = value;
      if (key === 'upstream') git.upstream = value;
      if (key === 'ab') { git.ahead = Number(value); git.behind = Math.abs(Number(behind)); }
    } else if (line.startsWith('? ')) git.untracked++;
    else if (line.startsWith('u ')) git.conflicts++;
    else if (/^[12] /.test(line)) {
      const xy = line.split(' ', 3)[1];
      if (xy[0] !== '.') git.staged++;
      if (xy[1] !== '.') git.modified++;
      if (line[0] === '2') i++; // Original path follows a rename or copy.
    }
  }
  return git;
}

// Separate the observed tool error from suggested checks. No external model or network request.
export function failureReport(job) {
  if (!job) return null;
  const checks = {
    androidSdk: ['在 Android Studio 的 SDK Manager 检查许可和镜像。', 'Check SDK Manager licenses and the Android image.'],
    harmonyImage: ['在 DevEco Studio 的 Device Manager 检查镜像和下载状态。', 'Check the image and download status in DevEco Studio.'],
    harmonyTools: ['检查 DevEco Studio 的首次模拟器许可。', 'Review first-use emulator agreements in DevEco Studio.'],
    boot: ['在设备管理器检查设备是否在线，并确认操作系统已启动。', 'Check device availability and OS boot status in the device manager.'],
    build: ['从错误输出里的第一条构建或安装错误入手，核对目标平台和工具链。', 'Inspect the first build or install error and check the target platform and toolchain.'],
    launch: ['核对设备上的开发版是否能启动，以及本地预览服务是否就绪。', 'Check the installed development app and local preview service.'],
    interrupted: ['确认工作台和启动进程是否在操作完成前退出。', 'Check whether the workspace or launcher exited before completion.'],
  };
  const next = checks[job.reason] || checks[job.state] || checks[job.stage] ||
    ['核对所选设备和错误输出，再重试这次启动。', 'Check the selected device and diagnostic output before retrying.'];
  return { launchId: job.id, device: job.name, stage: job.stage, state: job.state,
    at: new Date(job.finished || job.started).toISOString(), evidence: job.detail || null,
    suggestedCheck: { zh: next[0], en: next[1] } };
}

export async function workspaceSnapshot() {
  const [server, git, devices] = await Promise.all([probeSite(),
    gitStatus().catch(error => ({ error: error.message })),
    discoverDevices(core).then(items => items.map(({ name, needsSetup }) => ({ name, needsSetup: !!needsSetup })))
      .catch(error => ({ error: error.message }))]);
  const { recent, problems, ...activity } = launchActivity(core);
  return { schemaVersion: 1, observedAt: new Date().toISOString(), server, git, devices, latest: latestLaunch(core), activity, failure: failureReport(activity.lastFailure) };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(await workspaceSnapshot(), null, 2));
}
