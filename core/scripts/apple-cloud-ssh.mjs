import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export function appleCloudExportHost(repo) {
  const result = spawnSync('git', ['-C', repo, 'config', '--local', '--get', 'cuberoot.appleCloudExportHost'], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status === 1) return undefined;
  if (result.status !== 0) throw new Error('Could not read the Apple cloud signing host configuration.');
  const host = result.stdout.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(host)) throw new Error('Use an existing SSH host alias for Apple cloud signing.');
  return host;
}

export function exportOverSsh(host, archive, options, output) {
  const sshArgs = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', host];
  const scpArgs = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5'];
  const remoteRepo = 'cd "$HOME/Developer/cuberoot.me"';
  const remote = execFileSync('/usr/bin/ssh', [...sshArgs,
    `${remoteRepo} && umask 077 && mkdir -p .tmp/scratch && mktemp -d "$PWD/.tmp/scratch/apple-cloud-remote.XXXXXX"`], { encoding: 'utf8' }).trim();
  if (!/^\/Users\/[A-Za-z0-9._-]+\/Developer\/cuberoot\.me\/\.tmp\/scratch\/apple-cloud-remote\.[A-Za-z0-9]+$/.test(remote)) {
    throw new Error('The signing host returned an unexpected temporary path.');
  }
  const archiveName = basename(archive);
  if (!/^[a-zA-Z0-9.-]+\.xcarchive$/.test(archiveName)) throw new Error('Unexpected Xcode archive name.');
  const packed = join(dirname(output), 'SigningInput.tar');
  mkdirSync(dirname(output), { recursive: true });
  try {
    execFileSync('/usr/bin/tar', ['-cf', packed, '-C', dirname(archive), archiveName, '-C', dirname(options), basename(options)]);
    execFileSync('/usr/bin/scp', [...scpArgs, packed, `${host}:${remote}/input.tar`], { stdio: 'inherit' });
    const scratch = '"$PWD/.tmp/scratch"';
    const helper = '/opt/homebrew/opt/node@24/bin/node core/scripts/apple-cloud-export.mjs';
    execFileSync('/usr/bin/ssh', [...sshArgs, `${remoteRepo} && /usr/bin/tar -xf ${remote}/input.tar -C ${remote}`
      + ` && /usr/bin/lockf -k -t 0 ${scratch}/apple-cloud-export.lock ${helper}`
      + ` ${remote}/${archiveName} ${remote}/Options.plist ${remote}/output ${scratch}/apple-cloud-export-keychains.json`], { stdio: 'inherit' });
    execFileSync('/usr/bin/scp', [...scpArgs, '-rp', `${host}:${remote}/output`, output], { stdio: 'inherit' });
  } finally {
    rmSync(packed, { force: true });
    try {
      execFileSync('/usr/bin/ssh', [...sshArgs, `/bin/rm -rf -- ${remote}`]);
    } catch {
      console.error(`Could not clean up the temporary export directory on ${host}.`);
    }
  }
}
