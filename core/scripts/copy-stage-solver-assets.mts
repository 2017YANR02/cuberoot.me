import { copyFileSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../tools/solver/rust-cross');
const scrambleSource = path.resolve(source, '../../cstimer-scramble');
// Top-level repository docs are not runtime assets; keep them out of public/ (and the installed bundles).
const SCRAMBLE_DOC_FILES = new Set(['LICENSE', 'README.md']);
const isScrambleRuntimeFile = (file: string) => !SCRAMBLE_DOC_FILES.has(path.relative(scrambleSource, file));
export const STAGE_SOLVER_ASSETS = ['cross-solver-worker.js', 'xcross-table-worker.js', 'cross_solver.js', 'cross_solver_bg.wasm', 'tables/pt_cross.bin.gz'] as const;
export function copyStageSolverAssets(publicDir: string): void {
  const destination = path.join(publicDir, 'tools/solver/rust-cross');
  mkdirSync(destination, { recursive: true });
  for (const name of STAGE_SOLVER_ASSETS) {
    const target = path.join(destination, name);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(source, name), target);
  }
  // Same vendored SQ1 solver as Web; never fetch executable code remotely.
  cpSync(scrambleSource, path.join(publicDir, 'tools/cstimer-scramble'), { recursive: true, filter: isScrambleRuntimeFile });
  console.log(`[stage-solver] copied ${STAGE_SOLVER_ASSETS.length} runtime assets to ${destination}`);
}

// The three Vite hosts serve copied worker scripts, WASM and solver tables from public/.
export function watchStageSolverAssets(publicDir: string, watcher: {
  add(paths: string[]): unknown;
  on(event: 'all', listener: (event: string, file: string) => void): unknown;
}): void {
  const sources = new Map(STAGE_SOLVER_ASSETS.map(name => [
    path.join(source, name), path.join(publicDir, 'tools/solver/rust-cross', name),
  ]));
  watcher.add([...sources.keys(), scrambleSource]);
  watcher.on('all', (event, file) => {
    if (!['add', 'change', 'unlink'].includes(event)) return;
    const absolute = path.resolve(file);
    const dest = sources.get(absolute) ?? (absolute.startsWith(scrambleSource + path.sep)
      ? path.join(publicDir, 'tools/cstimer-scramble', path.relative(scrambleSource, absolute)) : undefined);
    if (!dest || !isScrambleRuntimeFile(absolute) && absolute.startsWith(scrambleSource + path.sep)) return;
    if (event === 'unlink') rmSync(dest, { force: true });
    else {
      mkdirSync(path.dirname(dest), { recursive: true });
      copyFileSync(absolute, dest);
    }
  });
}
