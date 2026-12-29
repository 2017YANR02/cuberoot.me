import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

function source(path: string) {
  return readFileSync(new URL('../' + path, import.meta.url), 'utf8');
}

it('uses the complete bundled Watch algorithm manifest for replay and its cache, including unindexed F2L', () => {
  const bundle = source('scripts/build-review-algorithms.ts');
  const runtime = source('scripts/build-watch-runtime.ts');
  const scene = source('ios/App/CubeRootWatch/WatchCubeScene.swift');
  expect(bundle).toMatch(/for \(const set of \[[^\]]*'f2l'/);
  expect(bundle).toContain("files['3x3/' + set] = file");
  expect(bundle).toContain('algorithmKeys: Object.keys(files)');
  expect(runtime).toMatch(/analysisVersion\s*=\s*createHash[^;]*\.update\(JSON.stringify\(algorithmKeys\)\)/);
  expect(runtime).toMatch(/writeFile\(algorithmFile, JSON.stringify\(\{[^}]*algorithmKeys/);
  expect(scene).toContain('let keys = metadata?["algorithmKeys"] as? [String]');
  expect(scene).toContain('algorithmKeys = Set(keys)');
  expect(scene).toContain('algorithmKeys.contains(key) ? Bundle.main.url(forResource: set');
});
