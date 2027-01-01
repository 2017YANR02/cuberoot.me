/** Shared native entry point for the local Node and Python review hosts. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { chmodSync, constants, copyFileSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const crate = join(import.meta.dirname, 'reader');
const cache = resolve(import.meta.dirname, '../../../../../.tmp/cache/video-recon-reader');
const programs = new Set([
  'nxn-reader', 'nxn-camera', 'nxn-photometry', 'nxn-probe', 'four-tracker', 'four-reverse',
]);

export function buildNative(program, destination = join(cache, 'bin')) {
  if (!programs.has(program)) throw Error('Unknown native video reader ' + program);
  // The reader selects the calibrated colour profile from argv[0].
  const bin = program === 'nxn-camera' ? 'nxn-reader' : program;
  const cargoHome = process.env.CARGO_HOME || join(homedir(), '.cargo');
  const env = {
    ...process.env,
    PATH: [process.env.PATH, join(cargoHome, 'bin')].filter(Boolean).join(delimiter),
    RUSTFLAGS: '-C llvm-args=-fp-contract=fast -C target-cpu=native',
  };
  delete env.CARGO_ENCODED_RUSTFLAGS;
  delete env.CARGO_BUILD_TARGET;
  // Cargo locks the shared target and checks sources, features and flags.
  // Accept only the artifact reported by this successful build, including
  // cache hits. Never fall back to a previous executable after a build error.
  const messages = execFileSync('cargo', [
    'build', '--release', '--locked', '--bin', bin,
    '--no-default-features', '--features', bin.split('-')[0],
    '--target-dir', env.CARGO_TARGET_DIR || join(cache, 'target'),
    '--message-format=json-render-diagnostics',
  ], { cwd: crate, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const artifact = messages.trim().split('\n').map(line => JSON.parse(line))
    .find(row => row.reason === 'compiler-artifact' && row.target.name === bin && row.executable);
  if (!artifact) throw Error('Cargo did not produce ' + bin);

  // Keep each job independent of later rebuilds, including simultaneous tabs.
  mkdirSync(destination, { recursive: true });
  const executable = resolve(destination, program + (process.platform === 'win32' ? '.exe' : ''));
  const part = executable + '.' + randomUUID() + '.part';
  try {
    copyFileSync(artifact.executable, part, constants.COPYFILE_EXCL);
    chmodSync(part, 0o700);
    renameSync(part, executable);
  } finally {
    rmSync(part, { force: true });
  }
  return executable;
}

// stdout carries only the path. Cargo diagnostics go to the review log.
if (process.argv[1] === import.meta.filename) console.log(buildNative(process.argv[2], process.argv[3]));
