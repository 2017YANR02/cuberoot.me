// Explicit first installation on the rendering Mac. No changes to existing agents or jobs.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

if (process.platform !== 'darwin' || process.arch !== 'arm64' || !process.getuid?.()) {
  throw new Error('Run as the logged-in user on an Apple Silicon Mac');
}
process.umask(0o077);
const label = 'me.cuberoot.trail-film';
const domain = 'gui/' + process.getuid();
const node = '/opt/homebrew/opt/node@24/bin/node';
const file = join(homedir(), 'Library/LaunchAgents', label + '.plist');
const repo = resolve(import.meta.dirname, '../../..');
const home = join(repo, '.local-data/trail-worker');
if (existsSync(file) || existsSync(join(home, 'worker.lock')) || existsSync(join(home, 'STOP'))) {
  throw new Error('Check the existing agent, worker lock and protection state first');
}
execFileSync('/bin/launchctl', ['print', domain], { stdio: 'ignore' });
const git = (...args: string[]) => execFileSync('git', args, { cwd: repo });
const revision = git('rev-parse', 'HEAD').toString().trim();
const service = join(home, 'service-' + revision.slice(0, 12));
const entry = join(service, 'worker.mts');
const sources = ['worker.mts', 'engine.mts', 'engine.patch', 'queue.mts', 'mini-media.mts', 'render.mts', 'resources.mts'];
const files = sources.map(name => [name, git('show', revision + ':core/jobs/trail-film/' + name)] as const);
for (const [name, content] of files) {
  if (!content.equals(await readFile(join(import.meta.dirname, name)))) throw new Error('Uncommitted worker source: ' + name);
}
await mkdir(service, { recursive: true, mode: 0o700 });
for (const [name, content] of files) {
  const target = join(service, name);
  if (!existsSync(target)) await writeFile(target, content, { flag: 'wx', mode: 0o400 });
  if (!content.equals(await readFile(target))) throw new Error('Unexpected installed file: ' + name);
}
execFileSync(node, [entry, 'check-service'], { cwd: home, stdio: 'inherit' });
const plist = execFileSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', '-', '--', '-'], {
  input: JSON.stringify({
    Label: label, ProgramArguments: [node, '--max-old-space-size=192', entry, 'service'],
    WorkingDirectory: home, RunAtLoad: true, StartInterval: 60, ThrottleInterval: 30,
    ProcessType: 'Background', LowPriorityIO: true, Nice: 10, ExitTimeOut: 30,
  }),
});
await mkdir(join(homedir(), 'Library/LaunchAgents'), { recursive: true });
await writeFile(file, plist, { flag: 'wx', mode: 0o600 });
execFileSync('/usr/bin/plutil', ['-lint', file], { stdio: 'inherit' });
execFileSync('/bin/launchctl', ['bootstrap', domain, file], { stdio: 'inherit' });
console.log('Registered', label, revision.slice(0, 12));
