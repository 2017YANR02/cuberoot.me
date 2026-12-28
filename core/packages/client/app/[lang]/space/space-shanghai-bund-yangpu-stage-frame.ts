import { grade, sides, type Yard } from './space-shanghai-bund-yangpu-stage-kit';
import type { Plan } from './space-shanghai-block';

// Five open bays are visible from above. Only the three eastern ones sit
// over the enclosed block. The two gables facing across the quay are solid
// webs, the inner rafters have a row of circular openings below the flanges.
const portals = [-16.36, -11.46, -6.56, -1.66, 3.24, 8.14];
const span = 6.57;
const ridge = 9.97;
const rise = (z: number) => ridge - Math.abs(z) * .098;
const haunch = (z: number) => .686 + .204 * Math.max(0, Math.abs(z) - 4.84);

export function portalFrames(yard: Yard) {
  const { m, frame } = yard;
  const { bar, box, head, plate } = frame;

  function stanchion(x: number, side: number) {
    const z = side * span;
    const foot = grade + .242;
    const shoulder = rise(span) - haunch(span);
    box(m.stone, x, grade + .082, z, .786, .178, .959);
    box(m.graphite, x, grade + .176, z, .672, .022, .868);
    box(m.brace, x, grade + .211, z, .704, .062, .887);
    // Anchors are set out along both toes, clear of the column flanges.
    for (const a of sides) {
      for (const b of sides) {
        box(m.steel, x + .284 * a, foot + .009, z + b * .322, .107, .019, .093);
        head(m.graphite, [x + .284 * a, foot + .018, z + b * .322], 'y', 1, .042);
      }
      plate(m.brace, x + .141 * a, .023, [
        [z - .277, foot], [z + .277, foot], [z + .277, foot + .117],
        [z + .123, foot + .19], [z - .123, foot + .19], [z - .277, foot + .117],
      ]);
    }
    // Tapered I column, with the outside flange held plumb.
    const outer = z + side * .287, inner = z - side * .271, elbow = z - side * .48;
    plate(m.steel, x, .027, [
      [inner, foot], [outer, foot], [outer, shoulder + .01], [elbow, shoulder + .052], [inner, 5.21],
    ]);
    box(m.edge, x, (foot + shoulder) / 2, outer, .373, shoulder - foot + .008, .037);
    box(m.edge, x, (foot + 5.21) / 2, inner, .365, 5.21 - foot + .009, .032);
    bar(m.edge, [x, 5.207, inner], [x, shoulder + .061, elbow], .364, .035);
    for (const [y, width] of [[.91, .554], [4.52, .56], [5.173, .56], [7.74, .732]]) {
      box(m.brace, x, y, outer - side * width * .5, .317, .021, width);
    }
    for (const a of sides) {
      box(m.steel, x + .108 * a, .846, z - side * .274, .119, .49, .041);
      for (const y of [.679, 1.02]) head(m.brace, [x + .108 * a, y, z - side * .294], 'z', -side);
    }
    // Seat and knee plates under the longitudinal runway.
    const seat = z - side * .493;
    box(m.brace, x, 5.124, seat, .47, .05, .578);
    for (const a of sides) {
      plate(m.steel, x + a * .129, .024, [
        [z - side * .24, 4.51], [z - side * .708, 5.055],
        [z - side * .708, 5.111], [z - side * .24, 5.111],
      ]);
    }
    box(m.brace, x, shoulder + .083, z - side * .103, .396, .032, .784);
    for (const a of sides) {
      box(m.steel, x + a * .023, shoulder + .274, z - side * .056, .027, .716, .528);
      for (const dz of [-.21, .086]) for (const dy of [.013, .52]) {
        head(m.graphite, [x + .036 * a, shoulder + dy, z + side * dz], 'x', a, .024);
      }
    }
  }

  function rafter(x: number, pierced: boolean) {
    const end = span + .302;
    if (pierced) {
      // Detail each web panel between its own stiffeners. This also keeps
      // the cap triangulator from linking collinear points on successive
      // holes into thin triangles that collapse after the site rotation.
      for (let i = -7; i < 7; i++) {
        const left = i === -7 ? -end : i * .855 + .001;
        const right = i === 6 ? end : (i + 1) * .855 - .001;
        const panel: Plan = [[left, rise(left)], [right, rise(right)], [right, rise(right) - haunch(right)]];
        for (const v of [-4.84, 4.84]) {
          if (left < v && v < right) panel.push([v, rise(v) - haunch(v)]);
        }
        panel.push([left, rise(left) - haunch(left)]);
        const z = (i + .5) * .855;
        plate(m.steel, x, .028, panel, [[z, rise(z) - .345, .168]]);
      }
    } else {
      plate(m.steel, x, .028, [
        [-end, rise(end)], [0, ridge], [end, rise(end)], [end, rise(end) - haunch(end)],
        [4.84, rise(4.84) - haunch(4.84)], [0, ridge - haunch(0)],
        [-4.84, rise(4.84) - haunch(4.84)], [-end, rise(end) - haunch(end)],
      ]);
    }
    for (const side of sides) {
      bar(m.edge, [x, ridge, 0], [x, rise(end), side * end], .376, .041);
      bar(m.edge, [x, ridge - haunch(0), 0], [x, rise(4.84) - haunch(4.84), side * 4.84], .348, .035);
      bar(m.edge, [x, rise(4.84) - haunch(4.84), side * 4.84],
        [x, rise(end) - haunch(end), side * end], .353, .036);
      box(m.brace, x, rise(end) - haunch(end) * .5, side * end, .386, haunch(end) + .04, .036);
      const z = side * 3.42, mid = rise(z) - .343;
      for (const a of sides) {
        box(m.brace, x + a * .024, mid, z, .023, .572, .264);
        for (const b of sides) for (const h of [-.187, .187]) {
          head(m.edge, [x + a * .035, mid + h, z + .071 * b], 'x', a, .024);
        }
      }
    }
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) === 4) continue;
      const z = i * .855;
      box(m.brace, x, rise(z) - haunch(z) * .5, z, .294, haunch(z) - .014, .019);
    }
    for (const a of sides) {
      box(m.brace, x + a * .102, ridge - .559, 0, .122, .071, .45);
    }
  }

  portals.forEach((x, index) => {
    for (const side of sides) stanchion(x, side);
    rafter(x, index > 0 && index < portals.length - 1);
  });
  const west = portals[0], east = portals[portals.length - 1];
  const length = east - west + .333, mid = (west + east) / 2;
  for (let i = -8; i <= 8; i++) {
    const z = i * .855, y = rise(z) + .082;
    // Rolled channels with two unequal lips. No spanning roof sheet.
    box(m.brace, mid, y, z, length, .126, .025);
    box(m.steel, mid, y + .057, z + .031, length + .016, .023, .082);
    box(m.edge, mid, y - .051, z - .021, length + .017, .027, .067);
    for (const x of portals) {
      box(m.brace, x, y - .018, z - .054, .108, .097, .014);
      if (i % 2 === 0) head(m.edge, [x, y - .016, z - .061], 'z', -1, .022);
    }
  }
  for (const side of sides) {
    const z = side * (span - .526);
    box(m.brace, mid, 5.366, z, length, .422, .029);
    box(m.steel, mid, 5.168, z, length + .024, .037, .289);
    box(m.edge, mid, 5.58, z, length + .04, .049, .31);
    box(m.iron, mid, 5.632, z, length - .086, .068, .072);
    box(m.rail, mid, 5.675, z, length - .084, .027, .085);
    box(m.steel, mid, 8.862, side * (span + .308), length, .195, .116);
    for (let i = 0; i < portals.length; i++) {
      const x = portals[i];
      for (const offset of [-.124, .124]) {
        box(m.brace, x + offset, 5.367, z, .018, .39, .268);
      }
      if (!i || i === portals.length - 1) {
        box(m.graphite, x, 5.751, z, .099, .31, .238);
        box(m.iron, x + (i ? -.084 : .084), 5.806, z, .07, .104, .157);
      }
      if (i === portals.length - 1) continue;
      const next = portals[i + 1];
      // Visible X braces on the land side. Both west bays facing the river
      // remain open at walking height.
      if ((side < 0 && i < 2) || i === 4) {
        const off = side * (span + .05);
        bar(m.brace, [x + .023, .79, off], [next - .023, 5.064, off], .087, .059);
        bar(m.steel, [x + .023, 5.064, off + .089], [next - .023, .79, off + .089], .087, .059);
        box(m.brace, (x + next) / 2, 2.927, off + .044, .216, .213, .083);
        for (const end of i === 1 ? [next] : [x, next]) {
          for (const y of [.79, 5.064]) box(m.steel, end, y, off + .047, .42, .304, .062);
        }
      }
      if (i === 0 || i === 4) {
        bar(m.brace, [x, 8.441, side * 6.54], [next, 5.535, side * 6.54], .058, .044);
        bar(m.steel, [next, 8.441, side * 6.61], [x, 5.535, side * 6.61], .058, .044);
      }
    }
  }
}

// The deep member seen from below is suspended between the two runways.
// No travelling hook, temporary entertainment truss or rigged stage.
export function traversingBridge({ m, frame }: Yard) {
  const { box, bar, head } = frame;
  const x = -14.42;
  for (const side of sides) {
    const z = side * 6.044;
    box(m.graphite, x, 5.92, z, 1.986, .338, .272);
    for (const s of sides) {
      const a = x + s * .714;
      box(m.iron, a, 5.788, z, .308, .21, .154);
      head(m.rail, [a, 5.851, z + .134 * side], 'z', side, .077);
      box(m.brace, a, 5.951, z + .151 * side, .104, .093, .047);
    }
  }
  box(m.graphite, x, 6.484, 0, .784, .838, 12.23);
  for (const y of [6.082, 6.895]) box(m.iron, x, y, 0, .86, .053, 12.31);
  for (let i = -6; i <= 6; i++) {
    const z = i * .956;
    for (const side of sides) {
      box(m.iron, x + side * .417, 6.489, z, .064, .77, .049);
      head(m.rail, [x + side * .447, 6.69, z], 'x', side);
      head(m.brace, [x + side * .447, 6.27, z], 'x', side);
    }
    box(m.brace, x + .709, 6.229, z, .598, .072, .08);
    bar(m.graphite, [x + .399, 6.759, z], [x + .94, 6.222, z], .052);
    if (i % 2 === 0) {
      box(m.graphite, x + .98, 6.789, z, .038, 1.072, .038);
      box(m.oxide, x + .98, 6.308, z, .074, .114, .072);
    }
  }
  for (let i = 0; i < 5; i++) box(m.brace, x + .521 + i * .104, 6.274, 0, .079, .032, 11.74);
  for (const h of [6.865, 7.304]) box(m.graphite, x + .979, h, 0, .035, .042, 11.51);
  box(m.graphite, x - .039, 6.031, 0, .145, .113, 11.836);
  box(m.rail, x - .049, 5.973, 0, .207, .019, 11.833);
}
