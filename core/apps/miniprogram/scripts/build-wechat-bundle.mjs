import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { build, transform } from 'esbuild';
import { normalizedRelativePath } from './build-state.mjs';

// Factor shared dependencies once, then lower each chunk to the native
// Mini Program CommonJS loader. No ESM or browser script loader is shipped.
export async function buildWechatBundle({ subpackageRoot, ...options }) {
  const result = await build({
    ...options,
    format: 'esm',
    splitting: true,
    write: false,
    chunkNames: 'shared/[name]-[hash]',
    sourcemap: options.sourcemap ? 'inline' : false,
  });
  const outputs = result.metafile.outputs;
  const workdir = options.absWorkingDir;
  // esbuild reports output keys relative to the physical working directory
  // even when the caller uses a symlink (e.g. /var on macOS).
  const outputBase = await realpath(workdir);
  const packageDirectory = subpackageRoot && resolve(options.outdir, subpackageRoot);
  // esbuild can emit split chunks for dynamic imports in tree-shaken functions.
  // Follow both static and dynamic imports from the actual native entry points.
  function reachable(entries) {
    const roots = new Set(entries.map(entry =>
      normalizedRelativePath(workdir, resolve(workdir, typeof entry === 'string' ? entry : entry.in))));
    const pending = Object.keys(outputs).filter(path => roots.has(outputs[path].entryPoint));
    if (pending.length !== roots.size) throw new Error('Missing native bundle entry point');
    const seen = new Set();
    while (pending.length > 0) {
      const path = pending.pop();
      if (seen.has(path)) continue;
      seen.add(path);
      pending.push(...outputs[path].imports.filter(item => !item.external).map(item => item.path));
    }
    return seen;
  }
  const used = reachable(options.entryPoints);
  result.outputFiles = result.outputFiles.filter(file => used.has(normalizedRelativePath(outputBase, file.path)));
  const mainOutputs = packageDirectory ? reachable(options.entryPoints
    .filter(entry => !entry.startsWith(resolve(options.outbase, subpackageRoot) + sep))) : used;
  // Keep modules used by the main package there so both packages share one instance.
  const outputPaths = new Map(Object.keys(outputs).map((path) => {
    const output = resolve(outputBase, path);
    const chunkPath = normalizedRelativePath(options.outdir, output);
    return [path, packageDirectory && !mainOutputs.has(path) && chunkPath.startsWith('shared/')
      ? resolve(packageDirectory, chunkPath)
      : output];
  }));
  const writtenOutputs = await Promise.all(result.outputFiles.map(async (file) => {
    const key = normalizedRelativePath(outputBase, file.path);
    if (!outputs[key]) throw new Error(`Missing esbuild metadata for ${file.path}`);
    const destination = outputPaths.get(key);
    let source = file.text;
    for (const item of outputs[key].imports) {
      if (item.external) continue;
      const original = moduleSpecifier(file.path, resolve(outputBase, item.path));
      const relocated = moduleSpecifier(destination, outputPaths.get(item.path));
      if (original !== relocated) {
        source = source.replaceAll(JSON.stringify(original), JSON.stringify(relocated));
      }
    }
    const transformed = await transform(source, {
      format: 'cjs',
      // Both native loaders use require; Chromium's dynamic import support
      // does not make import() available in the Mini Program service sandbox.
      supported: { 'dynamic-import': false },
      target: options.target,
      charset: options.charset,
      sourcefile: destination,
      sourcemap: options.sourcemap ? 'inline' : false,
      minify: !options.sourcemap,
    });
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, transformed.code);
    return [normalizedRelativePath(workdir, destination), outputs[key]];
  }));
  result.metafile.outputs = Object.fromEntries(writtenOutputs);
  return result;
}

function moduleSpecifier(from, to) {
  const path = normalizedRelativePath(dirname(from), to);
  return path.startsWith('../') ? path : `./${path}`;
}
