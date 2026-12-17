import { accessSync, constants, existsSync, lstatSync, readFileSync, realpathSync, appendFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { binPath, configPath, install, launcherPath, projects, register } from '@app-foundation/devsite';

const core = resolve(import.meta.dirname, '..');
if (!['darwin', 'win32'].includes(process.platform)) throw Error('This setup supports macOS and Windows.');
if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Install Node.js 24 or newer first.');
if (!existsSync(join(core, 'packages/client/node_modules/next'))) throw Error('Run pnpm install in core first.');
const shortcut = join(binPath, process.platform === 'win32' ? 'cuberoot.cmd' : 'cuberoot');
const existing = projects().cuberoot;
if (existing) {
  if (realpathSync(existing.directory) !== realpathSync(core)) {
    throw Error(`cuberoot 已登记到 ${existing.directory}。请核对目录，现有登记已保留。`);
  }
  accessSync(shortcut, constants.X_OK);
}
if (!process.env.CI && existsSync(join(core, '../.git'))) {
  execFileSync(process.execPath, [join(core, 'scripts/recon-ground-truth-gate.mjs'), 'install'], { cwd: core, stdio: 'inherit' });
  execFileSync(process.execPath, [join(core, 'scripts/git-identity.mjs'), 'setup'], { cwd: core, stdio: 'inherit' });
}
if (existing) {
  console.log(`cuberoot is already registered: ${existing.url}\nExisting settings were preserved.`);
  process.exit(0);
}

const devsite = join(binPath, process.platform === 'win32' ? 'devsite.cmd' : 'devsite');
try { lstatSync(shortcut); throw Error(`Command already exists: ${shortcut}. No settings changed.`); }
catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
const project = { directory: core, url: 'http://127.0.0.1:3000/zh', command: [process.execPath, join(core, 'scripts/local-dev.mts')] };

if (existsSync(devsite)) {
  // Use the existing host tool's registration API, including the Python launcher.
  const args = ['add', 'cuberoot', core, project.url, '--', ...project.command];
  if (process.platform === 'win32') {
    // Only reuse a managed launcher, never execute an unknown .cmd through a shell.
    install();
    execFileSync(process.execPath, [launcherPath, ...args], { stdio: 'inherit' });
  } else {
    execFileSync(devsite, args, { stdio: 'inherit' });
  }
} else {
  install();
  register('cuberoot', project);
}

if (process.platform === 'darwin') {
  const profile = join(homedir(), '.zshrc');
  const line = 'export PATH="$HOME/.local/bin:$PATH"';
  if (!(existsSync(profile) && readFileSync(profile, 'utf8').includes(line))) appendFileSync(profile, `\n# devsite shortcuts\n${line}\n`);
  console.log('Open a new Terminal window, then run: cuberoot');
} else {
  console.log(`Open a new terminal and run: cuberoot\nIf the command is not found, add this folder to your user Path in Windows Environment Variables:\n${binPath}`);
}
console.log(`Registry: ${configPath}\nNo DNS, tunnel or database was configured. Keep the terminal open while developing.`);
