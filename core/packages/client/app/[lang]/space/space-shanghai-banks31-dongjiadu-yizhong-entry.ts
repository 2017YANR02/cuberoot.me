import type { Material } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bundFlag } from './space-bund-flag';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  bollardDepth, bollards, entranceTreads, entryKey, gate, gatePiers, landing, plaque, plaqueWidth,
  podium, poleFoot, poleHeight, slope,
} from './space-shanghai-banks31-dongjiadu-yizhong-field-plan';
import { stair } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import { centre, grade, northWay, southWay } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, post, turn } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

function paints({ g, finish }: ReturnType<typeof block>) {
  const batch = (m: Material) => new Members(g, m);
  return {
    grey: batch(exteriorFinish(finish('Gateway stone', 0xb0afa9, .046, .683, .077), 'cladding')),
    tile: batch(exteriorFinish(finish('Pale paving', 0xd5d3c9, .041, .736, .141), 'square')),
    case: batch(finish('Black steel', 0x384044, .438, .435, .053)),
    rail: batch(finish('Bronze rail', 0x807365, .426, .464, .112)),
    red: batch(finish('Bollard red', 0xba392b, .114, .463, .195)),
    gold: batch(finish('Gold leaf', 0xe2c68e, .338, .377, .244)),
    blue: batch(finish('Blue enamel', 0x26638e, .128, .433, .076)),
    green: batch(finish('Green enamel', 0x72974e, .135, .442, .074)),
  };
}
type Paint = ReturnType<typeof paints>;
const project = ([x, z]: Point): Point => [x - centre[0], z - centre[1]];

// Stone screen, bronze name panel and three steps off Doushi Street.
// https://5b0988e595225.cdn.sohucs.com/images/20191205/1f32c065bac84d07a218dfb156bcfcd8.jpeg
function screen(m: Paint, f: Face) {
  const w = plaqueWidth;
  box(m.grey, plaque, 1.233, 0, w, 3.058, .563, f);
  box(m.case, plaque, .169, .051, w, .391, .656, f);
  box(m.grey, plaque, gate.h, 0, w + .093, .133, .681, f);
  box(m.case, plaque + .971, 1.623, .32, w - 2.898, 1.486, .115, f);
  box(m.rail, plaque + .971, 1.624, .392, w - 2.947, 1.435, .086, f);
  const flower = turn(f, plaque - 4.952, .373, 0);
  for (const [i, colour] of [m.green, m.blue, m.gold, m.red, m.rail].entries()) {
    const theta = 1.1 + i * Math.PI * .4;
    const arm = (u: number, v: number) =>
      flower(Math.cos(theta) * u - Math.sin(theta) * v, 1.535 + Math.sin(theta) * u + Math.cos(theta) * v, .033);
    colour.quad(arm(.057, -.098), arm(.692, -.154), arm(.819, .116), arm(.233, .183));
  }
}

function gatePassage(m: Paint, f: Face) {
  const axis = { ...gate, centre: project(gate.centre) };
  stair(m, { ...entranceTreads, axis });
  const r = gate.w / 2;
  m.tile.quad(f(-r, landing, 0), f(r, landing, 0), f(r, grade, -slope), f(-r, grade, -slope), 0, 0, gate.w, slope);
  for (const x of gatePiers) {
    box(m.grey, x, 1.226, 0, .532, 3.079, .576, f);
    box(m.case, x, .153, -.878, .379, .79, 5.451, f);
    for (const z of [-.341, .349])
      box(m.rail, x, 1.559, z, .304, 1.943, .119, f);
    // The leaves of the gate sit folded along the returning walls.
    box(m.case, x, 1.39, -1.721, .227, 1.841, 2.629, f);
    for (let j = 0; j < 15; j++)
      box(m.rail, x, 1.387, -2.925 + .172 * j, .271, 1.744, .051, f);
    for (const y of [.529, 2.281])
      box(m.case, x, y, -1.688, .33, .141, 2.724, f);
  }
  for (const u of bollards) {
    post(m.tile, u, .394, bollardDepth, .061, 1.034, 7, .062, f);
    for (const y of [.175, .495, .815]) post(m.red, u, y, bollardDepth, .065, .152, 7, .066, f);
  }
}

// The small flag terrace sits between the covered gallery and the
// finish line. Use the same wind and fabric construction as the Bund.
function dais(m: Paint, f: Face) {
  const { w, d, h } = podium;
  box(m.rail, 0, .174, 0, w, .789, d, f);
  box(m.grey, 0, h - .081, 0, w + .072, .162, d + .097, f);
  for (const s of both) {
    for (let i = 0; i < 3; i++) {
      const x = s * (w / 2 + .166 + .314 * i);
      const level = .421 - .153 * i;
      box(m.tile, x, level / 2 - .066, 0, .32, level + .132, d, f);
    }
    const a = f(s * w / 2, h + .904, -.674), b = f(s * (w / 2 + .803), 1.047, -.674);
    m.case.strut(a, b, .057, 6);
    m.case.strut(a, f(s * w / 2, h, -.674), .053, 6);
    m.case.strut(b, f(s * (w / 2 + .803), .112, -.674), .053, 6);
  }
  box(m.case, 0, .658, 0, .784, .176, .784, f);
}

export const primaryEntry: ShanghaiSite = {
  key: entryKey, ways: [], requires: [northWay, southWay],
  build(lots, material, font) {
    const k = block('Huangpu entrance', centre, lots, material);
    const m = paints(k);
    const f = localFace(...project(gate.centre), gate.angle);
    gatePassage(m, f);
    screen(m, f);
    printSign(k.g, f, font, '上海市黄浦区第一中心小学', [plaque + .958, 1.766, .471], 8.676, .578, m.gold.material);
    printSign(k.g, f, font, 'SHANGHAI HUANGPU NO.1 CENTRAL PRIMARY SCHOOL',
      [plaque + .952, 1.255, .468], 7.372, .19, m.tile.material);
    const a = localFace(...project(podium.centre), podium.angle);
    dais(m, a);
    bundFlag(k.g, k.finish, a(0, poleFoot, 0), poleHeight, 1.92, .066);
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
