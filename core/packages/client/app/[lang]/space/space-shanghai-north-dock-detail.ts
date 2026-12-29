import { block, type Face } from './space-shanghai-block';
import { first, flank, local, section, signs } from './space-shanghai-bund-yangpu-dock-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Dock 1, Shanghai Shipyard. CETC describes three telescopic instrument
// stages, industrial cameras and a fine-mist system in the archaeology hall.
// https://www.chinanews.com/cul/2024/10-01/10295828.shtml
// Sizes and mounting points are estimates fitted to the existing 48 m
// caisson, closed lids and parked bridge in bund-yangpu-dock-dig.
const at = first.at;
const bridge = -20.88;
const chamber = -1.45;
const halfLength = 24;

// Recess the lens behind a bevel. The rear of the barrel ends in its case.
function lens(steel: Members, dark: Members, face: Face, radius: number) {
  const rim = (i: number) => {
    const angle = i * Math.PI / 4;
    const x = radius * Math.cos(angle), y = radius * Math.sin(angle);
    return {
      back: face(x, y, -.006),
      lip: face(x, y, radius * .8),
      inner: face(x * .76, y * .76, radius * .67),
    };
  };
  const centre = face(0, 0, radius * .67);
  let prev = rim(0);
  for (let i = 1; i <= 8; i++) {
    const next = rim(i);
    steel.quad(prev.back, next.back, next.lip, prev.lip);
    steel.quad(prev.lip, next.lip, next.inner, prev.inner);
    dark.triangle(centre, prev.inner, next.inner);
    prev = next;
  }
}

function instrumentStages(steel: Members, enamel: Members, dark: Members) {
  // Two runners seat against the underside of the existing ivory bridge.
  // Keep the stages retracted above even the taller nested lid (1.16 m).
  for (const side of signs) {
    const z = bridge + side * .47;
    section(steel, at, -7.72, 7.72, 2.465, 2.545, z - .048, z + .048);
  }
  for (const x of [-4.2, 0, 4.2]) {
    const z = bridge;
    section(dark, at, x - .32, x + .32, 2.397, 2.479, z - .564, z + .564);
    section(enamel, at, x - .262, x + .262, 2.125, 2.402, z - .29, z + .29);
    section(steel, at, x - .187, x + .187, 1.893, 2.137, z - .19, z + .19, 'y');
    section(dark, at, x - .211, x + .211, 1.854, 1.902, z - .212, z + .212);
    section(steel, at, x - .133, x + .133, 1.68, 1.862, z - .14, z + .14, 'y');
    section(enamel, at, x - .287, x + .287, 1.628, 1.691, z - .234, z + .234);
    section(dark, at, x - .21, x + .21, 1.469, 1.636, z - .164, z + .164);
    for (const side of signs) {
      const u = x + side * .102;
      lens(steel, dark, (p, q, d = 0) => at(u + p, 1.469 - d, z + q), .069);
    }
    // Slack loop returns to the carriage, clear of the glass.
    dark.chain([at(x + .247, 2.24, z), at(x + .417, 2.17, z), at(x + .461, 1.84, z),
      at(x + .39, 1.706, z), at(x + .271, 1.665, z)], .036, 6);
  }
}

function chamberMonitoring(steel: Members, enamel: Members, dark: Members) {
  // The fixed inner curb starts at 7.498 m. Place fittings underneath it,
  // inside the glass, leaving both the sliding tracks and walkway free.
  for (const side of signs) {
    const f = flank(at, side, 0);
    const start = -side * chamber - halfLength;
    const end = start + 2 * halfLength;
    steel.strut(f(start + .04, -.377, 7.396), f(end - .04, -.377, 7.396), .046, 6);
    for (const u of [start + .04, end - .04]) {
      section(dark, f, u - .034, u + .034, -.415, -.338, 7.351, 7.573);
    }
    // A branch below each of the eight lid bays on either side.
    const pitch = (end - start) / 8;
    for (let i = 0; i < 8; i++) {
      const u = start + (i + .5) * pitch;
      section(steel, f, u - .049, u + .049, -.404, -.346, 7.367, 7.578);
      steel.strut(f(u, -.377, 7.38), f(u, -.451, 7.23), .042, 6);
      section(dark, f, u - .031, u + .031, -.485, -.417, 7.19, 7.254);
    }
    // Inward-facing recording cameras near the two ends of each wall.
    for (const u of [start + .76 * pitch, end - .76 * pitch]) {
      section(steel, f, u - .054, u + .054, -.302, -.246, 7.191, 7.517);
      section(enamel, f, u - .112, u + .112, -.257, -.096, 7.079, 7.424);
      section(enamel, f, u - .129, u + .129, -.101, -.08, 7.012, 7.39);
      section(dark, f, u - .089, u + .089, -.238, -.112, 7.051, 7.083);
      lens(steel, dark, (p, q, d = 0) => f(u - p, -.175 + q, 7.051 - d), .052);
    }
  }
}

export const dockDetail: ShanghaiSite = {
  key: 'bundYangpuDockInstruments',
  ways: [],
  requires: [1370141325],
  build(lots, material) {
    const [dx, dz] = local([0, 0]);
    const { g, finish, group } = block('Yangpu Dock 1 instruments', [-dx, -dz], lots, material);
    const steel = new Members(g, finish('Stainless fittings', 0xb2b7b7, .553, .338, .113));
    const enamel = new Members(g, finish('Ivory casing', 0xe1c99e, .288, .474, .104));
    const dark = new Members(g, finish('Optics and sleeves', 0x1f252c, .269, .435, .028));
    instrumentStages(steel, enamel, dark);
    chamberMonitoring(steel, enamel, dark);
    for (const batch of [steel, enamel, dark]) batch.flush();
    return group();
  },
};
