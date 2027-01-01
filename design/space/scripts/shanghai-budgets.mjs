#!/usr/bin/env node
// Limits are set independently of the candidate export. A tile can move up
// a class only when approved against the previous budget, or on a new site.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const profiles = read(join(root, 'core/packages/client/app/[lang]/space/space-shanghai-budgets.json'));
const mib = 1024 * 1024;
const rows = [
  [32000, 8000, 3, 1],
  [100000, 24000, 10, 3],
  [300000, 60000, 32, 9],
  [700000, 100000, 64, 18],
  [1600000, 200000, 128, 28],
].map(([triangles,far,decoded,bytes])=>({triangles,far,decoded:decoded*mib,bytes:bytes*mib,textures:0}));
export function cityBudgets(pack, prior=pack) {
  const approved = new Map((prior.budgets?.tiles ?? []).map(t => [t.id,t]));
  const tiles = [...pack.tiles, ...pack.increment?.tiles ?? []].map(t => {
    // All replacement GLBs are geometry-only. Texture transfers are charged
    // once to the shared base. This is not a second budget per material.
    const fits = b => t.full<=b.triangles && t.far<=b.far && t.decoded<=b.decoded && t.bytes<=b.bytes;
    const budget = approved.get(t.id) ?? rows.find(fits);
    assert(budget && fits(budget), 'Out of budget: ' + t.id);
    return {id:t.id, ...budget};
  });
  const textures = (pack.textures ?? []).reduce((s,t)=>s+t.bytes,0);
  for (const p of Object.values(profiles)) {
    const base = (pack.meshoptBase ?? pack.base).bytes + ((pack.increment?.meshoptBase ?? pack.increment?.base)?.bytes ?? 0);
    assert(base + textures + Buffer.byteLength(JSON.stringify(pack)) <= p.baseBytes && textures <= p.textureBytes,
      'Out of budget: base city or shared textures');
    assert(tiles.every(t=>t.decoded<=p.loadingBytes && t.decoded<=p.residentBytes), 'Single landmark exceeds device cap');
  }
  return {version:1,source:pack.source,profiles,tiles};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [input, output, previous] = process.argv.slice(2);
  assert(input && output, 'Usage: node design/space/scripts/shanghai-budgets.mjs <index.json> <budgets.json> [previous index.json]');
  const pack = read(input);
  const result = cityBudgets(pack, previous ? read(previous) : pack);
  const {tiles} = result;
  const textures = (pack.textures ?? []).reduce((s,t)=>s+t.bytes,0);
  assert(resolve(output)!==resolve(input) && (!previous || resolve(output)!==resolve(previous)));
  writeFileSync(output, JSON.stringify(result)+'\n');
  console.log(tiles.length, 'Shanghai detail budgets',new Set(tiles.map(t=>t.id)).size,'unique;',textures,'shared texture bytes');
}
