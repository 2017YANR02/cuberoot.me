import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { CFOP_SHA, applyCfop } from '../engine/preference.ts';

const release = new URL(
  '../engine/releases/b085f498da8f32959316285f686a3fe95b1df10980f7397e71b24fef8f06a7d4/dist/',
  import.meta.url
);
const parent = await readFile(new URL('bundle.json', release), 'utf8');
const bytes = await readFile(new URL('../engine/models/cfop-' + CFOP_SHA + '.bin', import.meta.url));
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

test('ranker export is pinned to the expected web model and complete', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), CFOP_SHA);
  assert.throws(() => applyCfop(JSON.parse(parent), buffer.slice(4)), /Incompatible/);
  const model = applyCfop(JSON.parse(parent), buffer);
  assert.equal(model.model_version.preference_model, CFOP_SHA);
  assert.throws(() => applyCfop(model, buffer), /Incompatible/);
});

test('CFOP and BLD select different legal finger tricks with the same WASM search', async () => {
  const { default: init, Engine } = await import(
    '../engine/releases/b085f498da8f32959316285f686a3fe95b1df10980f7397e71b24fef8f06a7d4/dist/yubi_engine.js'
  );
  await init({ module_or_path: await readFile(new URL('yubi_engine_bg.wasm', release)) });
  function first(text: string) {
    const engine = new Engine(text);
    try {
      return JSON.parse(engine.search(JSON.stringify({ alg: "R' U" }))).routes[0];
    } finally {
      engine.free();
    }
  }
  const bld = first(parent),
    cfop = first(JSON.stringify(applyCfop(JSON.parse(parent), buffer)));
  assert.equal(bld.initial_holds.R, 'F');
  assert.match(bld.path[1], /MIDDLE_SLIDE/);
  assert.equal(cfop.initial_holds.R, 'U');
  assert.match(cfop.path[1], /INDEX_FLICK/);
  assert.equal(cfop.model_version.preference_model, CFOP_SHA);
  assert.notEqual(bld.model_version.preference_model, CFOP_SHA);
  assert.equal(bld.model_version.actions, cfop.model_version.actions);
  assert.deepEqual(first(parent).path, bld.path);
});
