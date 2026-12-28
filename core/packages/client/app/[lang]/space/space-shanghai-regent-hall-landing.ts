import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { landing, passage, type Hall } from './space-shanghai-regent-hall-kit';

const { window: pane, ceiling: h, pier, sill, wall, throat } = landing;
const entry = passage.north;
const centre = (pier + wall) / 2;

// One indexed surface for all the graphite cabochons. The larger white
// stone underneath remains continuous for movement between the lifts.
function floor(k: Hall) {
  const { m, plane, add } = k;
  const w = wall - sill, d = entry - pane;
  plane(m.shell, (sill + wall) / 2, 0, (pane + entry) / 2, w, d, 'up', .189);
  const xyz: number[] = [], index: number[] = [];
  const nx = 44, nz = 81;
  const a = .0214;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = sill + (i + .5) * w / nx, z = pane + (j + .5) * d / nz;
    if (x < pier && ![-2.151, 0, 2.152].some(u => Math.abs(z - landing.middle + u) < .501)) continue;
    const p = xyz.length / 3;
    xyz.push(x - a, .0011, z - a, x - a, .0011, z + a, x + a, .0011, z + a, x + a, .0011, z - a);
    index.push(p, p + 1, p + 2, p, p + 2, p + 3);
  }
  const stone = new THREE.BufferGeometry();
  stone.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  stone.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(xyz.length / 3 * 2), 2));
  stone.setIndex(index);
  stone.computeVertexNormals();
  add(m.shale, stone);
}

function gateway(k: Hall) {
  const { m, place, bar, plane, box, lantern } = k;
  const side = .716, trim = .033, span = wall - pier;
  const mid = (throat + entry) / 2, ht = 2.345;
  for (const s of both) {
    const edge = s < 0 ? pier : wall;
    const x = edge + s * .196;
    if (s > 0) plane(m.shell, x, 0, mid, .392, entry - throat, 'up');
    bar(m.washed, x, 1.238, throat + .015, .394, 2.473, .034);
    box(m.washed, x, 1.925, mid, .393, 1.405, entry - throat, .028);
    bar(m.umber, x, 2.612, mid, .394, .056, entry - throat + .031);
    for (const t of both) {
      bar(m.shell, x + s * .177 * t, .618, mid, .038, 1.237, .288);
      bar(m.bronze, x + s * .177 * t, .588, mid, .042, .007, .292);
    }
    bar(m.gold, x, 1.213, entry - .023, .366, .009, .023);
    lantern(x, mid + .006, 0);
    place(edge - side / 2 * s, 0, mid, 0, () => {
      // Two fixed six-millimetre reeded panes across, four tiers high,
      // with separate rebates on the hall and lift sides.
      for (let i = 0; i < 4; i++) {
        for (const j of both) {
          const u = side / 4 * j, y = (i + .5) * ht / 4;
          box(m.frost, u, y, 0, side / 2 - trim, ht / 4 - trim, .006);
          for (const f of both) {
            for (const t of both) {
              bar(m.umber, u + t * (side / 4 - .022), y, .007 * f, .012, ht / 4 - trim, .013);
              bar(m.umber, u, y + t * (ht / 8 - .022), .007 * f, side / 2 - .052, .011, .013);
            }
          }
        }
      }
      for (const u of [-side / 2, 0, side / 2]) bar(m.piano, u, ht / 2, 0, trim, ht, .061);
      for (let i = 0; i <= 4; i++) bar(m.piano, 0, ht * i / 4 + (i === 0 ? .016 : 0), 0, side, trim, .06);
    });
  }
  const depth = entry - throat;
  bar(m.umber, centre, 2.5, mid, span, .309, depth + .044);
  for (let i = 0; i < 7; i++) {
    bar(m.piano, centre, ht - .005, mid + (i - 3) * .042, span - .023, .018, .027);
  }
  bar(m.bronze, centre, passage.ceiling - .01, entry + .019, span, .014, .022);
}

function pendant(k: Hall, z: number) {
  const { m, place, disc, turn, ring } = k;
  place(centre, h, z, 0, () => {
    disc(m.umber, 0, -.011, 0, .066, .022);
    disc(m.bronze, 0, -.058, 0, .014, .082);
    disc(m.gold, 0, -.104, 0, .054, .016);
    turn(m.glass, 0, 0, 0, [[.039, -.414], [.054, -.391], [.087, -.315],
      [.116, -.26], [.128, -.216], [.125, -.177], [.103, -.143], [.057, -.118],
      [.047, -.094], [.047, -.046]], 1, 18);
    ring(m.crystal, 0, -.412, 0, .038, .004, .038, false, 16);
    disc(m.wick, 0, -.259, 0, .013, .277);
    disc(m.crystal, 0, -.116, 0, .022, .022);
    disc(m.crystal, 0, -.402, 0, .021, .011);
  });
}

function ceiling(k: Hall) {
  const { m, bar, plane, strip, vent, disc, ball } = k;
  const run = throat - pane, midpoint = (pane + throat) / 2, half = (wall - pier) / 2;
  const radius = .239;
  plane(m.plaster, centre, h, midpoint, 2 * (half - radius), run, 'down', .286);
  for (const s of both) {
    strip(m.plaster, 12, (u, far) => {
      const t = (s < 0 ? 1 - u : u) * pi / 2;
      return [centre + s * (half - radius + radius * Math.sin(t)),
        h - radius + radius * Math.cos(t), far ? throat : pane];
    });
    bar(m.glow, centre + s * (half - .011), 2.529, midpoint, .019, .012, run);
    bar(m.umber, centre + s * (half - .009), 2.506, midpoint, .043, .033, run);
    // Flush service hatches flank the first pendant. Use a dark reveal
    // around the plaster leaf, with no second layer above the ceiling.
    const x = centre + s * .628, z = -6.014;
    const size = s > 0 ? .795 : .494;
    for (const t of both) {
      bar(m.umber, x, h - .001, z + t * .185, size, .0015, .003);
      bar(m.umber, x + t * size / 2, h - .001, z, .003, .0015, .367);
    }
  }
  disc(m.washed, -.071, h - .021, -10.766, .081, .043);
  disc(m.umber, -.071, h - .039, -10.766, .064, .013);
  ball(m.piano, -.071, h - .043, -10.766, .054, .046, .054, 10);
  bar(m.plaster, centre, 2.634, pane + .054, 2 * half, .28, .119);
  bar(m.plaster, centre, 2.646, throat - .043, 2 * half, .262, .089);
  for (const z of [-10.524, -8.41, -6.296]) pendant(k, z);
  for (const z of [-9.467, -7.353]) vent(centre, h, z, 1.733, 4);
}

function sides(k: Hall) {
  const { m, bar, place, plane } = k;
  const run = throat - pane, mid = (throat + pane) / 2;
  place(wall, 0, mid, pi / 2, () => {
    bar(m.umber, 0, 1.255, -.04, run, 2.51, .079);
    for (const [low, top] of [[.062, .588], [.594, 2.503]]) {
      plane(m.reed, 0, (top + low) / 2, .004, run, top - low, 'front', .184);
    }
    bar(m.bronze, 0, .591, .005, run, .006, .005);
    bar(m.bronze, 0, .017, .01, run, .031, .023);
    bar(m.glow, 0, .044, .008, run, .011, .011);
    // Red alarm and narrow lens above the crossed lamp frame.
    const alarm = -10.169 - mid;
    bar(m.ochre, alarm, 2.218, .043, .132, .157, .072);
    bar(m.bronze, alarm, 2.182, .082, .123, .071, .009);
    bar(m.crystal, alarm, 2.185, .099, .091, .046, .038);
    for (let i = 0; i < 4; i++) bar(m.umber, alarm, 2.24 + i * .011, .081, .092, .003, .004);
    bar(m.ochre, alarm + .053, 1.621, .026, .095, .094, .041);
    bar(m.washed, alarm + .053, 1.621, .046, .055, .04, .004);
  });
  // The north glazing and rear curtain are part of streetElevation.
  // Hang a sheer on a second track in front of them without cutting a pane.
  const width = wall - pier;
  bar(m.shell, centre, .038, pane + .033, width, .075, .201);
  bar(m.umber, centre, 2.489, pane + .048, width, .014, .087);
  bar(m.bronze, centre, 1.014, pane + .013, width, .022, .031);
  const sheer = new THREE.PlaneGeometry(width, 2.391, 146, 5);
  const p = sheer.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / width + .5, v = p.getY(i) / 2.391 + .5;
    const phase = u * 42 * pi + .39 * Math.sin(39.71 * u + 1.6 * v);
    p.setXYZ(i, centre + p.getX(i), .107 + v * 2.391 + (1 - v) * .012 * Math.cos(phase),
      pane + .083 + (.027 + .006 * (1 - v)) * Math.sin(phase) + .018 * Math.cos(12 * u - v));
  }
  sheer.computeVertexNormals();
  k.add(m.gauze, sheer);
}

export function landingShell(k: Hall) {
  floor(k);
  gateway(k);
  ceiling(k);
  sides(k);
}
