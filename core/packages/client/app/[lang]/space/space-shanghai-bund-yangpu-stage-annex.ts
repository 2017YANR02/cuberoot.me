import { grade, sides, type Yard } from './space-shanghai-bund-yangpu-stage-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const blockWest = -8.16;
const stairX = -9.144;
const tread = .306;
const riser = .168;
const steps = 10;
const start = .542;
const headZ = start + steps * tread;
export const platform = grade + riser * steps;
const landingEnd = 5.32;

// The two short exposed stairs return to the service block. The outer
// handrail is continuous across each landing, with an open foot to the west.
function stairs({ frame, m }: Yard, side: number) {
  const { plate, box, tube, bar, head } = frame;
  const section: Plan = [[side * start, grade - .016]];
  for (let i = 0; i < steps; i++) {
    const y = grade + (i + 1) * riser, z = side * (start + i * tread);
    section.push([z, y], [z + side * tread, y]);
    box(m.brace, stairX, y - .004, z + .022 * side, 1.795, .015, .039);
    box(m.lining, stairX, y - .024, z - .003 * side, 1.826, .04, .012);
  }
  section.push([side * headZ, platform - .337], [side * (start + .566), grade - .016]);
  plate(m.stone, stairX, 1.884, section);
  const end = landingEnd, span = end - headZ;
  box(m.stone, stairX, platform - .127, side * (end + headZ) / 2, 1.893, .254, span + .022);
  box(m.brace, stairX, platform - .265, side * (end + headZ) / 2, 1.811, .074, span - .058);
  for (const x of [stairX - .8, stairX + .8]) {
    box(m.stone, x, (grade + platform - .293) * .5, side * (end - .21), .165, platform - grade - .286, .378);
    bar(m.brace, [x, grade + .336, side * (end - .214)], [x, platform - .303, side * (headZ + .146)], .077);
  }
  const inner = stairX + .841, outer = stairX - .839;
  const low = start + .044, high = headZ - tread + .044, beyond = end - .09;
  for (const x of [outer, inner]) {
    for (let i = 0; i < steps; i++) {
      const z = (low + i * tread) * side, base = grade + (i + 1) * riser;
      box(m.brace, x, base + .013, z + side * .02, .099, .026, .092);
      bar(m.zinc, [x, base + .012, z], [x, base + .96, z], .033, .033, 8);
    }
    const heights = [.496, .956];
    for (const h of heights) {
      const y = grade + riser + h;
      const path: Vec3[] = [
        [x, y - .091, side * (low - .147)], [x, y, side * (low - .137)],
        [x, y, side * low], [x, platform + h, side * high],
      ];
      if (x === outer) {
        path.push([x, platform + h, beyond * side], [inner, platform + h, beyond * side]);
      } else {
        path.push([x, platform + h, (high + .169) * side], [blockWest, platform + h, side * (high + .169)]);
      }
      tube(m.zinc, path, h > .7 ? .054 : .024);
    }
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const px = x === outer ? x : outer + t * (inner - outer);
      const pz = (x === outer ? high + t * (beyond - high) : beyond) * side;
      box(m.zinc, px, platform + .482, pz, .031, .96, .036);
      if (i % 4 === 0) {
        box(m.brace, px, platform + .013, pz, .104, .026, .105);
        head(m.graphite, [px + .034, platform + .025, pz], 'y', 1, .012);
      }
    }
  }
}

function serviceLanding({ frame: { box, tube, head }, m }: Yard, side: number) {
  const z = side * 4.407;
  const middle = platform + 1.064;
  // Recessed painted utility leaves remain closed. The service space is
  // visible only as an existing annex, with no invented visitor route.
  box(m.void, blockWest + .052, middle, z, .082, 2.159, 1.497);
  for (const s of sides) {
    const u = z + s * .344;
    box(m.brace, blockWest + .003, middle, u, .048, 2.078, .672);
    box(m.steel, blockWest - .019, middle + .239, u, .031, 1.456, .593);
    box(m.graphite, blockWest - .021, middle - .718, u, .036, .331, .541);
    for (let i = 0; i < 6; i++) {
      box(m.steel, blockWest - .053, middle - .841 + i * .051, u, .041, .033, .534);
    }
    box(m.lining, blockWest - .033, middle, z + .73 * s, .136, 2.204, .084);
    for (const dy of [-.756, .723]) box(m.zinc, blockWest - .047, middle + dy, z + .686 * s, .045, .13, .039);
    const handle = z + s * .086;
    tube(m.graphite, [
      [blockWest - .014, middle - .19, handle], [blockWest - .129, middle - .19, handle],
      [blockWest - .129, middle + .102, handle], [blockWest - .014, middle + .102, handle],
    ], .026);
  }
  box(m.lining, blockWest - .033, middle + 1.096, z, .149, .087, 1.555);
  box(m.graphite, blockWest - .013, platform + .022, z, .169, .039, 1.413);
  for (const s of sides) head(m.brace, [blockWest - .099, middle + .997, z + s * .731], 'x', -1, .017);
}

export function annex(yard: Yard) {
  const { m, frame: { box, bar, tube } } = yard;
  const east = 7.93, west = blockWest, mid = (east + west) * .5;
  const depth = 5.541;
  const top = 6.998;
  // The setback below the upper skin leaves a deep light line at the
  // head of the stairs. Openings in the west apron wall are modelled in
  // the wall section, rather than adding doors to a solid elevation.
  box(m.render, mid + .138, (grade + top) * .5, 0, east - west - .276, top - grade + .009, depth * 2);
  box(m.render, west + .123, (grade + platform) * .5, 0, .334, platform - grade, depth * 2 - .025);
  box(m.render, west + .134, platform + 1.066, 0, .311, 2.144, 7.322);
  for (const side of sides) {
    box(m.render, west + .125, platform + 1.066, 5.354 * side, .325, 2.141, .38);
    stairs(yard, side);
    serviceLanding(yard, side);
  }
  box(m.render, west + .124, 5.529, 0, .338, 2.931, depth * 2 - .038);
  box(m.brace, west - .068, 4.167, 0, .174, .131, depth * 2 + .044);
  box(m.zinc, west - .181, 4.333, 0, .398, .093, depth * 2 + .073);
  for (let i = 0; i < 8; i++) {
    const z = (i - 3.5) * 1.365;
    const overhang = i >= 5 ? .422 : .262;
    box(m.lining, west - overhang * .5, 5.654, z, overhang, 2.56, 1.351);
    box(m.render, west - overhang - .008, 5.668, z - .659, .018, 2.486, .026);
  }
  // Projecting hood, paired wall lights and slender conduit trunks.
  box(m.brace, west - .274, 6.989, 0, .633, .094, depth * 2 + .116);
  box(m.edge, west - .592, 6.961, 0, .04, .14, depth * 2 + .121);
  for (const side of sides) {
    const z = 4.409 * side;
    box(m.graphite, west - .252, 4.271, z, .137, .066, 1.19);
    box(m.lamp, west - .254, 4.232, z, .108, .031, 1.133);
    tube(m.zinc, [
      [west - .337, 4.354, z], [west - .337, 4.234, z],
      [west - .339, 4.234, 3.583 * side], [west - .083, 4.234, 3.583 * side],
    ], .031);
    box(m.iron, mid + .044, grade + .132, depth * side, 16.057, .263, .035);
    const zWall = side * depth;
    for (const x of [-7.441, .095, 7.405]) {
      const zPipe = zWall + .127 * side;
      tube(m.zinc, [
        [x, 7.071, zWall], [x, 6.87, zPipe], [x, .576, zPipe],
        [x, .421, zPipe + .095 * side], [x, .27, zPipe + .095 * side],
      ], .114, 10);
      for (let i = 0; i < 4; i++) {
        box(m.brace, x, .836 + i * 1.713, zWall + .094 * side, .141, .047, .205);
      }
    }
    box(m.brace, mid, top + .021, zWall, 16.226, .174, .128);
    box(m.zinc, mid, top + .122, zWall, 16.258, .044, .166);
    box(m.lining, mid, 4.284, zWall, 16.119, .152, .129);
    for (let i = 0; i < 12; i++) {
      const x = mid + (i - 5.5) * 1.323;
      box(m.lining, x, 5.649, zWall + .019 * side, 1.309, 2.56, .062);
    }
    // The tall wall stays mostly unbroken. Recessed service vents only
    // occupy the end bays, under the steel runway.
    for (const x of [-5.534, 5.342]) {
      const zVent = zWall + .044 * side;
      box(m.void, x, 3.212, zVent, 2.231, .753, .114);
      for (let i = 0; i < 9; i++) {
        box(m.brace, x, 2.907 + i * .076, zVent + .069 * side, 2.15, .045, .099);
      }
      for (const end of [-1.105, 0, 1.105]) box(m.steel, x + end, 3.215, zVent + .096 * side, .053, .765, .066);
      box(m.lining, x, 3.602, zVent + .052 * side, 2.425, .052, .226);
      for (const w of [-1.051, 1.051]) {
        bar(m.zinc, [x + w, 3.431, zWall], [x + w, 3.591, zVent + .121 * side], .032);
      }
    }
  }
  box(m.roof, mid, top + .028, 0, 16.041, .067, 11.031);
  box(m.lining, east, 4.289, 0, .135, .132, depth * 2 + .065);
  box(m.zinc, east, top + .091, 0, .106, .097, depth * 2 - .09);
  for (let i = 0; i < 8; i++) {
    box(m.lining, east + .033, 5.653, (i - 3.5) * 1.376, .072, 2.557, 1.364);
  }
  for (let i = 0; i < 15; i++) {
    box(m.brace, mid + (i - 7) * 1.037, top + .068, 0, .03, .023, 10.941);
  }
}
