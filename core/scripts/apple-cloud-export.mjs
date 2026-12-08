import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appleCloudExportHost, exportOverSsh } from './apple-cloud-ssh.mjs';

const macStoreKeychain = join(homedir(), '.config/cuberoot/app-store-connect/macos-signing/CubeRoot-Mac-App-Store.keychain-db');
const systemKeychain = '/Library/Keychains/System.keychain';
const security = (...args) => execFileSync('/usr/bin/security', args, { encoding: 'utf8' });
const script = fileURLToPath(import.meta.url);
const repo = resolve(dirname(script), '../..');
const scratch = join(repo, '.tmp/scratch');

export function exportWithAppleCloud(archive, exportDir, product, team) {
  const options = join(dirname(exportDir), 'Options.plist');
  const settings = { method: 'app-store-connect', destination: 'export', signingStyle: 'automatic',
    manageAppVersionAndBuildNumber: false, ...(team ? { teamID: team } : {}) };
  writeFileSync(options, execFileSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', '-', '-'], { input: JSON.stringify(settings) }));
  mkdirSync(scratch, { recursive: true });
  const host = appleCloudExportHost(repo);
  if (host) {
    exportOverSsh(host, archive, options, exportDir);
  } else {
    const recoveryFile = join(scratch, 'apple-cloud-export-keychains.json');
    execFileSync('/usr/bin/lockf', ['-k', '-t', '0', join(scratch, 'apple-cloud-export.lock'), process.execPath,
      script, archive, options, exportDir, recoveryFile], { stdio: 'inherit' });
  }
  const certificate = execFileSync('/usr/libexec/PlistBuddy', ['-c', `Print :${product}:0:certificate:type`,
    join(exportDir, 'DistributionSummary.plist')], { encoding: 'utf8' }).trim();
  if (certificate !== 'Cloud Managed Apple Distribution') throw new Error('Xcode did not report an Apple cloud distribution signature.');
  return certificate;
}

function searchList() {
  return security('list-keychains', '-d', 'user').trim().split('\n').filter(Boolean).map(line => {
    const path = /^\s*"(.*)"\s*$/.exec(line)?.[1];
    if (!path) throw new Error('Could not read the user keychain search list.');
    return path;
  });
}

function exportSearchList(original) {
  const setting = spawnSync('git', ['-C', repo, 'config', '--local', '--bool', '--get',
    'cuberoot.appleCloudExportIsolateKeychains'], { encoding: 'utf8' });
  if (setting.error) throw setting.error;
  if (setting.status !== 0 && setting.status !== 1) throw new Error('Could not read the Apple cloud signing keychain setting.');
  return setting.stdout.trim() === 'true' ? [systemKeychain] : original.filter(path => path !== macStoreKeychain);
}

const sameSearchList = (left, right) => left.join('\0') === right.join('\0');

function restoreSearchList(recoveryFile) {
  const saved = JSON.parse(readFileSync(recoveryFile, 'utf8'));
  // The earlier export helper stored only the original list and removed the Mac App Store keychain.
  const { original, temporary } = Array.isArray(saved)
    ? { original: saved, temporary: saved.filter(path => path !== macStoreKeychain) } : saved;
  const current = searchList();
  // Reverse this export's changes while preserving unrelated changes to the list.
  const restored = current.filter(path => original.includes(path) || !temporary.includes(path));
  for (const [index, path] of original.entries()) {
    if (!temporary.includes(path) && !restored.includes(path)) restored.splice(index, 0, path);
  }
  if (!sameSearchList(current, restored)) {
    security('list-keychains', '-d', 'user', '-s', ...restored);
    if (!sameSearchList(searchList(), restored)) throw new Error('Could not restore the user keychain search list.');
  }
  unlinkSync(recoveryFile);
}

async function exportArchive(archive, exportOptions, exportDir) {
  const child = spawn('/usr/bin/xcodebuild', ['-exportArchive', '-archivePath', archive,
    '-exportPath', exportDir, '-exportOptionsPlist', exportOptions, '-allowProvisioningUpdates'],
  { stdio: ['ignore', 'inherit', 'inherit'], timeout: 300_000 });
  const signals = ['SIGHUP', 'SIGINT', 'SIGTERM'];
  const interrupt = () => child.kill('SIGTERM');
  for (const signal of signals) process.on(signal, interrupt);
  try {
    await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code, signal) => {
        if (code === 0) resolve();
        else reject(new Error(`Xcode App Store export failed (${signal ?? code}).`));
      });
    });
  } finally {
    for (const signal of signals) process.off(signal, interrupt);
  }
}

// Both platforms hold the same lock while changing this user's search list.
if (process.argv[1] === script) {
  const [archive, exportOptions, exportDir, recoveryFile] = process.argv.slice(2);
  if (existsSync(recoveryFile)) restoreSearchList(recoveryFile);
  try {
    const original = searchList();
    const temporary = exportSearchList(original);
    if (!sameSearchList(original, temporary)) {
      if (!temporary.length) throw new Error('Cloud signing needs a keychain search list for Xcode.');
      writeFileSync(recoveryFile, JSON.stringify({ original, temporary }), { mode: 0o600, flag: 'wx' });
      security('list-keychains', '-d', 'user', '-s', ...temporary);
    }
    const identities = security('find-identity', '-v', '-p', 'basic');
    if (/"(?:(?:Apple|iPhone|Mac App|Mac Installer) Distribution|3rd Party Mac Developer (?:Application|Installer)):/.test(identities)) {
      throw new Error('A local distribution identity is still visible to Xcode. Use the cloud signing release Mac to avoid a Keychain prompt.');
    }
    await exportArchive(archive, exportOptions, exportDir);
  } finally {
    if (existsSync(recoveryFile)) restoreSearchList(recoveryFile);
  }
}
