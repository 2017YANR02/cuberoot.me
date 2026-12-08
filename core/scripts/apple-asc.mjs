import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const repo = resolve(dirname(script), '../..');

function localSetting(name) {
  const git = spawnSync('git', ['-C', repo, 'config', '--local', '--get', `cuberoot.${name}`], { encoding: 'utf8' });
  if (git.error) throw git.error;
  if (git.status === 1) return undefined;
  if (git.status !== 0) throw new Error(`Could not read CubeRoot's local ${name} setting.`);
  return git.stdout.trim();
}

export function appleAscCommand(args) {
  const profileIndex = args.indexOf('--profile');
  if (profileIndex !== -1 && args[profileIndex + 1] !== 'CubeRoot') return { args };
  const keyFile = localSetting('appStoreKeyFile');
  if (!keyFile) return { args };
  const issuer = localSetting('appStoreIssuerId');
  const keyID = /^AuthKey_([A-Z0-9]+)\.p8$/.exec(basename(keyFile))?.[1];
  const stat = statSync(keyFile);
  if (!keyID || !issuer || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(issuer)
    || !stat.isFile() || (stat.mode & 0o077) !== 0) {
    throw new Error('Expected a private Apple API key file with mode 0600 and its App Store Connect issuer ID.');
  }
  const selectedArgs = profileIndex === -1 ? args : args.filter((_, index) => index !== profileIndex && index !== profileIndex + 1);
  return { args: ['--strict-auth', ...selectedArgs], env: { ...process.env,
    ASC_KEY_ID: keyID, ASC_ISSUER_ID: issuer, ASC_PRIVATE_KEY_PATH: keyFile } };
}

if (process.argv[1] === script) {
  const command = appleAscCommand(process.argv.slice(2));
  const result = spawnSync('asc', command.args, { env: command.env, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
