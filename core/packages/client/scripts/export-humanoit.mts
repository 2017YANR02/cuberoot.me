/**
 * node scripts/export-humanoit.mts <Humanoit checkout> <momentum.fmr>
 * Humanoit 8930d80a, scripts/body/pack.py with MHR v1.2.2 common + lod0.
 * Only the neutral character goes into the web asset. Do not include editor
 * packages, identity blend shapes or the simulator's hand controller assets.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [root, source] = process.argv.slice(2);
const { loadBody, defaults } = await import(pathToFileURL(resolve(root, 'src/body/index.js')).href);
const body = await loadBody({ bytes: await readFile(source) });
const { positions, normals, joints } = body.evaluate(defaults, 't');
const { jointNames, vertexCount, parents, skinWeights, indices, uv } = body;
function id(name: string) {
  const i = jointNames.indexOf(name);
  if (i < 0) throw Error('Missing MHR bone ' + name);
  return i;
}
// Align the waist, eyes and shoes with the simulator's garment masks.
for (const buffer of [positions, joints]) {
  for (let i = 0; i < buffer.length; i += 3) {
    buffer[i + 1] -= 1.32;
    buffer[i + 2] -= .034;
  }
}
const encode = (buffer: ArrayBufferView) =>
  Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength).toString('base64');
const named: Record<string, number> = { head: id('c_head'), neck: id('c_neck') };
const remap = jointNames.map((_: string, i: number) => i);
function hand(side: 'right' | 'left') {
  const bone = (name: string) => id(side[0] + '_' + name);
  const wrist = bone('wrist');
  for (const [key, name] of Object.entries({ shoulder: 'uparm', elbow: 'lowarm', wrist: 'wrist', index1: 'index1', pinky1: 'pinky1' })) {
    named[side + '_' + key] = bone(name);
  }
  // MHR distributes twist and nail weights across helper joints. The runtime
  // supplies one absolute forearm transform and three controls per digit.
  for (let i = 0; i <= 4; i++) {
    remap[bone('uparm_twist' + i + '_proc')] = bone('uparm');
    if (i) remap[bone('lowarm_twist' + i + '_proc')] = bone('lowarm');
  }
  for (const helper of ['wrist_twist', 'pinky0', 'thumb0']) remap[bone(helper)] = wrist;
  const jointIdx = [wrist], tips: number[] = [];
  for (const name of ['index', 'middle', 'pinky', 'ring', 'thumb']) {
    jointIdx.push(bone(name + '1'), bone(name + '2'), bone(name + '3'));
    tips.push(bone(name + '_null'));
    remap[bone(name + '_null')] = bone(name + '3');
  }
  return { jointIdx, tips };
}
const hands = { left: hand('left'), right: hand('right') };
const asset = {
  format: 'cuberoot-humanoit@1', heightM: 1.73, hands, named, parents: Array.from(parents),
  counts: { verts: vertexCount, faces: indices.length / 3, joints: jointNames.length },
  position: encode(positions), normal: encode(normals), joints: encode(joints), uv: encode(uv), index: encode(indices),
  skinWeight: encode(skinWeights), skinIndex: encode(Uint8Array.from(body.skinIndices, (i: number) => remap[i])),
};
const bytes = gzipSync(JSON.stringify(asset), { level: 9 });
await writeFile(new URL('../public/sim/hands/humanoit/neutral.v1.gz', import.meta.url), bytes);
console.log(asset.counts, bytes.length);
