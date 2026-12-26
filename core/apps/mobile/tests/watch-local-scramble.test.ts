import { expect, it } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { buildWatchScramble } from '../scripts/build-watch-scramble';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';

it('bundles the watch 333 provider without browser transport and keeps generating past ten slots', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'watch-scramble-'));
  try {
    const bundle = join(directory, 'WatchScramble.js');
    await buildWatchScramble(bundle);
    const context: any = { __watchRandomUInt32: () => randomBytes(4).readUInt32LE() };
    // Node versions without QuickJS's native decoder must exercise the same
    // snapshot path instead of silently rebuilding tables during this test.
    let loads = 0;
    context.decodeTables = (encoded: string) => {
      loads++;
      return Buffer.from(encoded, 'base64');
    };
    runInNewContext("Uint8Array.fromBase64 = decodeTables", context);
    const script = await readFile(bundle, 'utf8');
    runInNewContext(script, context);
    expect(loads).toBe(0);
    const scrambles = new Set<string>();
    for (let n = 0; n < 12; n++) {
      context.WatchScramble.start();
      let value: any;
      for (let i = 0; i < 1000 && !value; i++) {
        await Promise.resolve();
        value = JSON.parse(context.WatchScramble.result());
      }
      expect(value).not.toBeNull();
      expect(value.error).toBeUndefined();
      expect(value.scramble).toMatch(/^[URFDLB](?:2|')?(?: [URFDLB](?:2|')?)*$/);
      expect(value.facelets).toBe(smartCubeTargetFacelets(value.scramble));
      for (const face of 'URFDLB') expect([...value.facelets].filter(c => c === face)).toHaveLength(9);
      scrambles.add(value.scramble);
    }
    expect(scrambles.size).toBe(12);
    expect(loads).toBe(1);

    for (const event of ['ll', 'coll', 'cmll', 'zbll']) {
      context.WatchScramble.start(event);
      const value = JSON.parse(context.WatchScramble.result());
      expect(value.facelets).toHaveLength(54);
      expect(value.facelets).toBe(smartCubeTargetFacelets(value.scramble));
      expect(value.caseId).toBeTruthy();
    }
    for (const [event, steps] of [['555', 60], ['666', 80], ['777', 100]] as const) {
      context.WatchScramble.start(event);
      expect(JSON.parse(context.WatchScramble.result()).scramble.split(' ')).toHaveLength(steps);
    }
    expect(loads).toBe(1);

    // Compare to the original builders with identical entropy, switching back
    // to each puzzle to catch reloading on event changes.
    const original: any = {};
    for (const runtime of [original, context]) runInNewContext('Math.random = () => 0.45', runtime);
    runInNewContext('Uint8Array.fromBase64 = undefined', original);
    runInNewContext(script, original);
    for (const event of ['222', 'pyra', 'skewb', '222', 'pyra', 'skewb']) {
      const generate = (runtime: typeof context) => {
        let seed = 399;
        runtime.__watchRandomUInt32 = () => ++seed;
        runtime.WatchScramble.start(event);
        return JSON.parse(runtime.WatchScramble.result()).scramble;
      };
      const scramble = generate(context);
      expect(scramble).toBeTruthy();
      expect(scramble).toBe(generate(original));
    }
    expect(loads).toBe(4);
  } finally { await rm(directory, { recursive: true, force: true }); }
}, 30_000);
