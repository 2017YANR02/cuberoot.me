import { ShapeUtils, Vector2, Vector3 } from 'three';
import { loft } from './smartCore';
import { Mold, turn, Y, Z, axes, POM, SEAM, PAD, speedDimensions, type Profile } from './speedMold';

// Surface groups are also the rigid parts of the exploded view. A single
// template is shared by all six centres, eight corners or twelve edges.
export const GES = {
  springSeat: 14, lowerRing: 15, upperRing: 16, tension: 17, outerInk: 18,
  travel: 19, innerInk: 20, screw: 21, cross: 22, cornerRod: 23, rodTip: 24,
  edgeRod: 25, edgeTip: 26, clear: 27, pole: 28, cavity: 29, ramp: 30, polycarbonate: 31,
  tabs: 32, disc: 33, rodMagnet: 34,
  shaftX: 35, shaftY: 36, shaftZ: 37, socket: 38, sleeve: 39,
} as const;

// Centres of the recessed corner–edge magnets in the two adjacent pads.
// Shared with the shader that shows them through the contact skin.
export const sideMagnet = { center: 24.96, radius: 1.34, recess: .69 } as const;

const step = Math.PI / 6;
export const radial = (a: number, r: number, z = 0) => new Vector3(Math.sin(a) * r, Math.cos(a) * r, z);

// A polar cross-section with rounded shoulders. Around a tooth the normal
// follows the flank, including along the small chamfer on the top face.
export function relief(m: Mold, id: number, curve: Vector3[], bands: [number, number, number][], open = false,
                omit?: (z: number, j: number) => boolean) {
  const slopes = curve.map((p, j) => {
    const before = open && !j ? p : curve[(j + curve.length - 1) % curve.length];
    const after = open && j === curve.length - 1 ? p : curve[(j + 1) % curve.length];
    const t = p.clone().sub(before).normalize().add(after.clone().sub(p).normalize());
    return new Vector3(-t.y, t.x, 0).normalize();
  });
  let prev: number[] = [];
  for (const [z, offset, angle] of bands) {
    const row = curve.map((p, i) => m.vertex(p.clone().addScaledVector(slopes[i], offset).setZ(z),
      slopes[i].clone().multiplyScalar(Math.cos(angle)).setZ(Math.sin(angle)), id, .74));
    if (prev.length) m.link(prev, row, open || omit
      ? row.map((_, i) => (open && i === row.length - 1) || !!omit?.(z, i)) : undefined);
    prev = row;
  }
  return prev;
}

// Close both sides of a moulded feature. The lower face is visible when
// lifting the gear or looking under the cross in the exploded stack.
export function boss(m: Mold, id: number, rim: Vector3[], bands: [number, number, number][]) {
  const [z, inset] = bands[0];
  const roof = relief(m, id, rim, bands);
  const sole = relief(m, id, rim, [[z, inset, -Math.PI / 2]]);
  for (const [a, b, c] of ShapeUtils.triangulateShape(rim.map(p => new Vector2(p.x, p.y)), [])) {
    m.triangle(roof[a], roof[b], roof[c]);
    m.triangle(sole[a], sole[b], sole[c]);
  }
}

// The small printed numerals are geometry so that export and live WebGL
// agree at any zoom, without shipping a font texture or sampling a canvas.
const glyphs = [
  '206082866828060220', '134048', '02206082830888', '012060824486682807',
  '68600585', '800004346486682807', '7160200206286886642405',
  '008028', '24648260200224648668280624', '17688682602002246483',
];
// Round the printed bowls while keeping the corners on 1, 4 and 7.
// Subdivide these tiny paths once, not on every frame or dial change.
const inkPaths = glyphs.map((text, digit) => {
  const points = text.match(/../g)!.map(p => new Vector3(Number(p[0]), Number(p[1]), 0));
  const square = [1, 4, 7].includes(digit);
  return points.flatMap((p, i) => {
    if (!i || i === points.length - 1 || square ||
        (digit === 5 && i <= 2) || (digit === 2 && i === points.length - 2)) return [p];
    return [p.clone().lerp(points[i-1], .29), p.clone().lerp(points[i+1], .29)];
  });
});
// Paths in an 8×8 em square, x right and y down.
export function printDial(m: Mold, id: number, label: string, a: number, r: number, z: number, height: number) {
  const width = height * (label.length === 1 ? .66 : .49);
  const upright = radial(a, 1), right = radial(a + Math.PI / 2, 1);
  const origin = radial(a, r, z);
  for (let k = 0; k < label.length; k++) {
    let previous: Vector3 | undefined;
    for (const { x, y } of inkPaths[Number(label[k])]) {
      const p = origin.clone().addScaledVector(right, ((x - 4) / 8 + (k - (label.length - 1) / 2) * 1.36) * width)
        .addScaledVector(upright, (4 - y) * height / 8);
      if (previous) {
        const along = p.clone().sub(previous).setLength(.055);
        const perp = Z.clone().cross(along).setLength(label.length > 1 ? .071 : .084);
        const strip = [previous.clone().sub(along), p.clone().add(along)].flatMap(v =>
          [-1, 1].map(sign => m.vertex(v.clone().addScaledVector(perp, sign), Z, id, 1)));
        m.triangle(strip[0], strip[1], strip[2]);
        m.triangle(strip[2], strip[1], strip[3]);
      }
      previous = p;
    }
  }
}

// Later keyed shafts pass directly through the center nut. The smart
// assembly has four open service bores in its cap in place of blind pins.
type Shaft = 'cross' | 'keyed' | 'smart';

function dials(m: Mold, shaft: Shaft) {
  // CN219579845U figs. 1, 3–8 and 11 for the independent stepped seats.
  // The production GAN16 scale (manual, GES Pro+) has 12 and 3×6 marks.
  const outline: Vector3[] = [];
  const tooth = [[0, 7.26], [.055, 7.26], [.088, 7.17], [.101, 6.96],
    [.11, 6.16], [.14, 5.87], [.19, 5.7], [step / 2, 5.64]];
  for (let i = 0; i < 12; i++) {
    const a = i * step;
    for (const [t, r] of tooth.slice(1, -1).reverse()) outline.push(radial(a - t, r));
    for (const [t, r] of tooth) outline.push(radial(a + t, r));
    printDial(m, GES.outerInk, String(i === 0 ? 12 : 12 - i), a, 6.49, 23.83, .96);
  }
  const top = relief(m, GES.tension, outline, [
    [22.33, -.09, -1.57], [22.42, 0, 0], [23.64, 0, 0], [23.76, -.045, .8], [23.8, -.15, 1.57],
  ]);
  // Annular plate with a continuous bore. The dial overlaps the ring by
  // its inner lip, while the tool can enter any of the twelve scallops.
  const ring = (r: number, z: number, n: Vector3) =>
    outline.map(p => m.vertex(p.clone().setLength(r).setZ(z), n, GES.tension, .76));
  m.link(top, ring(5.48, 23.8, Z));
  m.link(ring(5.48, 22.33, Z.clone().negate()),
    relief(m, GES.tension, outline, [[22.33, -.09, -Math.PI / 2]]));
  turn(m, Z, GES.tension, [[23.8, 5.48], [19.71, 5.48], [19.71, 5.62], [22.33, 5.62]], 60);

  // A three-start stepped cam below the printed travel nut, after
  // CN220989608U figs. 6–7. Each ledge is one 20 degree click.
  turn(m, Z, GES.ramp, [[22.32, 2.06], [22.32, 5.03], [22.42, 5.2],
    [22.85, 5.2], [22.92, 5.1], [22.92, 2.06], [22.32, 2.06]], 72);
  // Close the cam on both radii. A top face alone leaves the high
  // detents hanging in mid-air when looking through the bore.
  const heightAt = (i: number) => 23.07 + (i % 6) * .14;
  const sector = Math.PI / 9;
  for (let i = 0; i < 18; i++) {
    const z = heightAt(i), last = heightAt(i + 17);
    const start = (i - .5) * sector;
    const point = (j: number, r: number, h: number) => radial(start + j * sector / 4, r, h);
    const join = (a: number[], b: number[]) => m.link(a, b, a.map((_, k) => k === a.length - 1));
    const ledge = (r: number, h: number, face: number) => Array.from({length: 5}, (_, j) => {
      const n = face ? point(j, face, 0) : Z;
      return m.vertex(point(j, r, h), n, GES.ramp, face ? .68 : .85);
    });
    join(ledge(3.05, z, 0), ledge(4.97, z, 0));
    join(ledge(3.05, 22.92, -1), ledge(3.05, z, -1));
    join(ledge(4.97, 22.92, 1), ledge(4.97, z, 1));
    const n = radial(start + Math.PI / 2, Math.sign(last - z));
    const riser = (h: number) => [3.05,4.97].map(r => m.vertex(point(0,r,h), n, GES.ramp, .65));
    join(riser(last), riser(z));
  }

  // The keyed MagDrive nut uses a separate slotted sleeve and printed
  // insert. Its retaining head passes through a shaped opening.
  if (shaft === 'keyed') return;
  turn(m, Z, GES.travel, [[23.91, 2.1], [23.91, 5.18], [24.04, 5.36],
    [24.61, 5.36], [24.73, 5.24], [24.73, 4.63], [25.17, 4.63],
    [25.32, 4.5], [25.32, 2.62], [25.21, 2.46], [24.98, 2.46], [24.98, 2.1], [23.91, 2.1]], 72);
  for (let i = 0; i < 18; i++) {
    printDial(m, GES.innerInk, String(6 - i % 6), i * Math.PI / 9, 3.53, 25.35, 1.03);
  }
  // Three tool slots with clockwise arrows aligned to the 6 marks.
  for (let i = 0; i < 3; i++) {
    const a = i * 4 * step;
    const rim = Array.from({ length: 19 }, (_, j) => radial(a + (j - 9) * .049, 5.32));
    const bevel = relief(m, GES.travel, rim, [[24.68, 0, 0], [25.16, 0, 0], [25.28, -.11, 1.57]], true);
    const inside = rim.map(p => m.vertex(p.clone().setLength(4.61).setZ(25.28), Z, GES.travel, .9));
    for (let j = 1; j < rim.length; j++) {
      m.triangle(bevel[j-1], bevel[j], inside[j]);
      m.triangle(bevel[j-1], inside[j], inside[j-1]);
    }
    const ink = (angle: number, radius: number) => m.vertex(radial(a + angle, radius, 25.31), Z, GES.innerInk, 1);
    const arc = Array.from({ length: 10 }, (_, j) => [ink(-.29 + j * .05, 4.84), ink(-.29 + j * .05, 5)]);
    for (let j = 1; j < arc.length; j++) {
      m.triangle(arc[j-1][0], arc[j-1][1], arc[j][0]);
      m.triangle(arc[j][0], arc[j-1][1], arc[j][1]);
    }
    m.triangle(ink(.15, 4.68), ink(.15, 5.15), ink(.31, 4.92));
  }
  if (shaft !== 'cross') return;
  // A recessed drive with a tapered floor and four bevelled flanks. Its
  // shadow stays inside the screw when viewed obliquely or pulled apart.
  turn(m, Z, GES.screw, [[23.82, 0], [23.82, 1.55], [24.91, 1.55], [25.02, 1.97],
    [25.25, 1.97], [25.37, 1.92], [25.46, 1.78], [25.5, 1.56]], 32);
  const contour: Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    for (const [x, y] of [[0,.82],[.12,.82],[.19,.75],[.21,.38],[.27,.27],
      [.38,.21],[.75,.19],[.82,.12]]) {
      contour.push(new Vector3(x, y, 0).applyAxisAngle(Z, -i * Math.PI / 2));
    }
  }
  const edge = contour.map((_, i) => m.vertex(radial(i * Math.PI / 16, 1.56, 25.5), Z, GES.screw, .86));
  const lip = contour.map(p => m.vertex(p.clone().setZ(25.5), Z, GES.screw, .84));
  m.link(edge, lip);
  const floor = relief(m, GES.cross, contour.slice().reverse(), [
    [25.5, 0, 1.23], [25.4, .057, .32], [25.07, .1, .05],
  ]);
  const center = m.vertex(new Vector3(0, 0, 25.01), Z, GES.cross, .16);
  floor.forEach((v, j) => m.triangle(center, v, floor[(j + 1) % floor.length]));
}

// Four centre magnets and two matching seats on each edge make the middle
// magnetic circuit. Their faces sit just below the translucent contact skin.
export function maglevPole(m: Mold, axis: Vector3, origin: Vector3, depth: number, r = 1.45, covered = false) {
  turn(m, axis, POM, [[depth - .86, r + .29], [depth - .12, r + .22], [depth, r + .11],
    [depth, r], [depth - .06, r - .05]], 24, origin);
  turn(m, axis, covered ? GES.pole : GES.disc, [[depth - .49, r], [depth - .06, r],
    [depth - .05, r - .1], [depth - .05, 0]], 24, origin);
}

export function centerSkirt(m: Mold, stem: number = POM, plate: number = PAD, stemBase = 10.1, cornerRadius = 5.91) {
  // Narrow shaft, stepped retaining foot, flared saucer and rounded-square rim.
  turn(m, Z, stem, [[stemBase, 1.68], [stemBase, 1.87], [13.61, 1.87], [13.98, 3.24],
    [14.38, 5.37], [14.57, 5.62], [14.76, 5.62], [14.96, 4.75],
    [16.12, 4.75], [16.39, 6.8], [16.55, 7.1], [16.8, 7.1]], 44);
  for (const z of [14.94, 15.56]) {
    turn(m, Z, stem, [[z, 4.68], [z, 5.28], [z + .14, 5.42],
      [z + .39, 5.42], [z + .53, 5.28], [z + .53, 4.68]], 32);
  }
  // Scalloped skirt. The crest on each flat leaves room for the edge track.
  const skirt: Profile = [[16.38, 6.6], [16.64, 8.02], [17.03, 9.35], [17.59, 10.47],
    [18.36, 11.01], [19.14, 11.28], [19.51, 11.29], [19.64, 11.14],
    [19.65, 10.6], [19.39, 9.56], [19.26, 7.91]];
  // Blend the scallop into the circular retaining foot. Extending the
  // wave all the way down would leave four gaps behind the magnet seats.
  const weight = (r: number) => {
    const t = Math.max(0, Math.min(1, (r - 6.8) / 4.2));
    return t * t * (3 - 2*t);
  };
  let prev: number[] = [];
  skirt.forEach(([z, r], i) => {
    const [h0, r0] = skirt[Math.max(0, i - 1)];
    const [h1, r1] = skirt[Math.min(skirt.length - 1, i + 1)];
    const row = Array.from({length: 80}, (_, j) => {
      const a = j * Math.PI / 40;
      // At the diagonal the edge rides across the low point of the
      // skirt. Ease its underside over the third bearing land and retain
      // the same peak and skirt diameter on the four flats.
      const valley = stem === POM ? .56 : 0;
      const rise = valley + (1 + Math.cos(4*a)) * (.71 - valley * .5);
      const dz = h1 - h0 + rise * (weight(r1) - weight(r0));
      const n = radial(a, dz, r0 - r1)
        .addScaledVector(radial(a + Math.PI / 2, 1), (r0-r1) * 2.84 * weight(r) * Math.sin(4*a) / r);
      return m.vertex(radial(a, r, z + rise * weight(r)), n.normalize(), plate, .73);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  });
  const lip = speedDimensions[3].half - speedDimensions[3].cap - .1;
  const wall = Array.from({ length: 80 }, (_, i) => {
    const a = i * Math.PI / 40;
    const p = radial(a, 1);
    // Intersect the radial line with a filleted square.
    const s = Math.abs(p.x) + Math.abs(p.y);
    const offset = cornerRadius === 5.91 ? 2.9 : 8.81 - cornerRadius;
    const flat = 8.81 / Math.max(Math.abs(p.x), Math.abs(p.y));
    const r = Math.min(Math.abs(p.x), Math.abs(p.y)) * flat <= offset ? flat
      : offset * s + Math.sqrt(cornerRadius ** 2 - offset ** 2 * (2 - s * s));
    return p.multiplyScalar(r);
  });
  return { lip, wall };
}

export function centerMechanism(m: Mold, shaft: Shaft = 'cross', middleMagnets = true) {
  const smart = shaft === 'smart';
  const { lip, wall } = centerSkirt(m);
  // Thin roll at the opening. Recess the pin sockets into the shelf below
  // it. The wall stays thin at the four corners to clear the lid pegs.
  const shelf = lip - .96;
  // Both skins have matching openings. The latch belongs to the lid,
  // so lifting it exposes the gears through all four windows.
  const lower = 22.25, upper = 24.71;
  const opening = (z: number, j: number) => z === upper && j % 20 >= 8 && j % 20 < 12;
  const roll = relief(m, GES.clear, wall, [[17.63, -1.17, -.8], [19.22, -.73, 0],
    [lower, -.42, 0], [upper, -.17, 0], [lip - .34, 0, 0], [lip - .12, -.04, .45],
    [lip, -.13, Math.PI / 2]], false, opening);
  const ledge = (id: number, z: number, inset: number, tilt: number) => wall.map(p => {
    const n = p.clone().normalize();
    const depth = inset * (1 - .48 * (2 * n.x * n.y) ** 2);
    return m.vertex(p.clone().addScaledVector(n, -depth).setZ(z),
      n.multiplyScalar(-Math.sin(tilt)).setZ(Math.cos(tilt)), id, .72);
  });
  const rim = ledge(GES.clear, lip, .45, .1);
  const bevel = ledge(GES.clear, lip - .13, .56, 1.44);
  m.link(roll, rim);
  m.link(rim, bevel);
  const top = ledge(GES.cavity, shelf, .57, .55);
  m.link(ledge(GES.cavity, lip - .13, .56, 1.44), top);
  // On the smart mould the lid holes are slightly closer to the axis.
  // Widen the ledge locally to leave a rim all the way around each bore.
  const ledgeRadius = (j: number) => smart
    ? 7.57 - .72 * Math.max(0, 1 - Math.abs(j % 20 - 10) / 2)
    : 7.57;
  const inside = wall.map((p, j) => m.vertex(p.clone().setLength(ledgeRadius(j)).setZ(shelf), Z, GES.cavity, .77));
  m.link(top, inside, wall.map((_, j) => j % 20 >= 8 && j % 20 < 12));
  relief(m, GES.cavity, wall.map((p, j) => p.clone().setLength(ledgeRadius(j))),
    [[19.29, 0, Math.PI], [lower, 0, Math.PI], [upper, 0, Math.PI], [shelf, 0, Math.PI]], false, opening);
  turn(m, Z, GES.cavity, [[19.29, 7.57], [19.29, 1.67], [10.1, 1.67]], 80);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const diagonal = a + Math.PI / 4;
    const pin = radial(diagonal, smart ? 5.82 * Math.SQRT2 : 8.76);
    const first = 20 * i + 8, last = first + 4;
    const mid = (j: number) => m.vertex(wall[j].clone().setLength(8.76).setZ(shelf), Z, GES.cavity, .77);
    const frame = [...top.slice(first, last + 1), mid(last),
      ...inside.slice(first, last + 1).reverse(), mid(first)];
    const bore = (r: number, z: number, id: number, tilt: number) => frame.map((_, j) => {
      const dir = radial(diagonal + (j - 2) * step, 1);
      const n = dir.clone().multiplyScalar(-Math.sin(tilt)).setZ(Math.cos(tilt));
      return m.vertex(pin.clone().addScaledVector(dir, r).setZ(z), n, id, .55);
    });
    const socket = bore(smart ? 1.21 : .98, shelf, GES.cavity, .3);
    m.link(frame, socket);
    if (smart) {
      // Keep the short tubes with the lid. The underside of each bore
      // is in deep shadow even in the assembled, uncapped centre.
      const throat = bore(1.1, shelf - .19, GES.cavity, 1.52);
      m.link(socket, throat);
      m.link(throat, bore(1.1, 24.19, GES.cavity, Math.PI / 2));
      turn(m, Z, SEAM, [[24.18, 1.1], [24.18, 0]], 24, pin, .42);
      turn(m, Z, 2, [[shelf, 1.025], [shelf, 1.18], [lip + .18, 1.18],
        [lip + .18, 1.025], [shelf, 1.025]], 24, pin);
    } else {
      const mouth = bore(.86, shelf - .15, GES.cavity, 1.52);
      m.link(socket, mouth);
      m.link(mouth, bore(.82, upper + .08, GES.cavity, Math.PI / 2));
      turn(m, Z, GES.cavity, [[upper + .08, .82], [upper + .08, 0]], 12, pin, .23);
      turn(m, Z, 2, [[upper + .12, 0], [upper + .12, .57], [upper + .21, .73], [upper + .38, .73],
        [upper + .54, .6], [lip + .26, .6]], 18, pin);
    }
    // Join the two cut edges across the thickness of the rounded wall.
    const rimPoint = (j: number, high: boolean, inner: boolean) => {
      const p = wall[j].clone();
      if (inner) p.setLength(7.57);
      else {
        const normal = wall[j + 1].clone().sub(p).normalize().add(p.clone().sub(wall[j - 1]).normalize());
        p.addScaledVector(new Vector3(-normal.y, normal.x, 0).normalize(), high ? -.17 : -.42);
      }
      return p.setZ(high ? upper : lower);
    };
    // Roll a small fillet around each through-window. Start on the two
    // existing wall contours so no light leaks out around the rounded lip.
    const windowRim = (inner: boolean) => {
      const skin: number[] = [], lip: number[] = [], throat: number[] = [];
      for (const high of [false, true]) for (let k = 0; k <= 4; k++) {
        const j = high ? last - k : first + k;
        const point = rimPoint(j, high, inner);
        const end = j === first || j === last;
        const along = radial(j * Math.PI / 40 + Math.PI / 2, j === first ? 1 : -1);
        const up = Z.clone().multiplyScalar(high ? -1 : 1);
        const face = radial(j * Math.PI / 40, inner ? -1 : 1);
        const start = m.vertex(point, face, inner ? GES.cavity : GES.clear, .68);
        for (let s = 0; s <= (end ? 4 : 0); s++) {
          const angle = end ? (k ? s : 4 - s) * Math.PI / 8 : 0;
          const normal = up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(along, Math.sin(angle));
          const p = point.clone();
          if (end) p.addScaledVector(up, .41).addScaledVector(along, .41).addScaledVector(normal, -.41);
          skin.push(start);
          lip.push(m.vertex(p, face.clone().add(normal).normalize(), GES.clear, .42));
          throat.push(m.vertex(p.addScaledVector(normal, .09).addScaledVector(face, -.1), normal, GES.clear, .26));
        }
      }
      m.link(skin, lip);
      m.link(lip, throat);
      return throat;
    };
    m.link(windowRim(false), windowRim(true));
    if (middleMagnets) maglevPole(m, radial(a, .69, -.724).normalize(), radial(a, 7.41, 17.44), .34, .98);
  }
  // Fixed index marks for the two independently rotating scales.
  for (const [a, r, z] of [[0, 2.13, 25.57], [4 * step, 7.82, shelf + .03]]) {
    if (!a && shaft !== 'cross') continue;
    const point = (t: number, d: number) => m.vertex(radial(a + t, d, z), Z, a ? SEAM : GES.cross, .95);
    if (a) m.triangle(point(0, r - .24), point(-.065, r + .73), point(.065, r + .73));
    else m.triangle(point(0, r + .22), point(-.19, r - .89), point(.19, r - .89));
  }
  // The colour-matched catches click into square recesses. Extend each
  // latch all the way to the underside of its lid so it lifts with the pegs.
  const rounded = Array.from({ length: 16 }, (_, j) => {
    const quadrant = Math.floor(j / 4);
    return radial(quadrant * Math.PI / 2 + Math.PI / 4, .91)
      .add(radial((quadrant + j % 4 / 3) * Math.PI / 2, .26));
  });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const out = radial(a, 1), side = radial(a + Math.PI / 2, 1);
    const seat = radial(a, Math.SQRT2 * 2.9, 23.48);
    const row = (id: number, depth: number, scale: number, base: number, height: number) =>
      rounded.map(q => {
        // Follow the mould radius in both directions. A planar catch sinks
        // into the wall at one end and hangs in mid-air at the other.
        const x = scale * q.x, h = base + height * q.y;
        const r = 5.62 + .1 * h, y = Math.sqrt(r * r - x * x);
        const normal = out.clone().multiplyScalar(y).addScaledVector(side, x).normalize();
        return m.vertex(seat.clone().addScaledVector(out, y + depth)
          .addScaledVector(side, x).addScaledVector(Z, h), normal, id, .65);
      });
    const ring = row(2, .094, 1.38, 0, 1.08);
    const mid = m.vertex(seat.clone().addScaledVector(out, 5.714), out, 2, .69);
    ring.forEach((p, j) => m.triangle(mid, p, ring[(j + 1) % ring.length]));
    const edge = row(2, .013, 1.46, 0, 1.17);
    m.link(ring, edge);
    m.link(edge, row(2, -.84, 1.46, 0, 1.17));
    const front = row(2, -.74, 1.18, 1.77, 2.02);
    m.link(front, row(2, -1.29, 1.18, 1.77, 2.02));
    for (let j = 2; j < front.length; j++) m.triangle(front[0], front[j-1], front[j]);
  }
  // Opposed magnetic rings (CN214512655U fig. 1, parts 6). The lower seat
  // advances up the ramp with tension. The upper seat rides the travel nut.
  turn(m, Z, GES.springSeat, [[19.31, 2.03], [19.31, 5.31], [19.48, 5.51],
    [19.68, 5.51], [19.76, 5.42], [19.76, 2.03], [19.31, 2.03]], 48);
  for (const [id, base] of [[GES.lowerRing, 19.78], [GES.upperRing, 21.54]]) {
    const band: Profile = [[base, 2.54], [base, 5.03], [base + .045, 5.13],
      [base + .14, 5.17], [base + .59, 5.17], [base + .685, 5.13],
      [base + .73, 5.03], [base + .73, 2.54], [base + .68, 2.44],
      [base + .58, 2.4], [base + .15, 2.4], [base + .05, 2.44], [base, 2.54]];
    turn(m, Z, id, band, 60);
  }
  dials(m, shaft);
}

export function cornerRod(m: Mold, axis: Vector3) {
  // The face of the press-fit magnet is exposed inside the coloured rim.
  turn(m, axis, GES.rodMagnet, [[8.88, 0], [8.88, 1.51], [8.93, 1.62], [9.16, 1.62]], 36);
  turn(m, axis, GES.rodTip, [[9.08, 1.62], [8.91, 1.62], [8.84, 1.71], [8.84, 1.98],
    [8.93, 2.21], [9.08, 2.38], [9.32, 2.48], [9.6, 2.48], [9.67, 2.44],
    [9.74, 2.48], [11.71, 2.46], [11.97, 2.4], [12.17, 2.27], [12.32, 2.05],
    [12.41, 1.72], [12.43, 1.32], [12.37, 1.1], [12.29, 1.02]], 36);
  turn(m, axis, GES.cornerRod, [[12.29, 1.16], [12.51, 1.02], [16.85, 1.02],
    [17.02, .93], [18.49, .93], [18.75, 1.13], [19.03, 1.13], [19.21, .8], [19.21, 0]], 24);
  // The keyed end locks with a sixth of a turn (manual, step 3).
  const u = new Vector3(1, -1, 0).normalize();
  for (const sign of [-1, 1]) {
    const along = u.clone().multiplyScalar(sign);
    turn(m, axis, GES.tabs, [[13.49, 0], [13.49, .21], [13.66, .32],
      [15.09, .32], [15.21, .21], [15.21, 0]], 12, along.clone().multiplyScalar(.99));
    turn(m, along, GES.cornerRod, [[.72, .34], [1.34, .34],
      [1.45, .22], [1.45, 0]], 12, axis.clone().multiplyScalar(17.84));
  }
  // The opposed lugs turn freely in the rear recess. After the 60°
  // unlock, they line up with two grooves running out to the mouth.
  // Radii are estimated from the rod and lug envelopes.
  const release = u.clone().applyAxisAngle(axis, -Math.PI / 3);
  const bore = (z: number, radius: number, groove = radius) =>
    Array.from({ length: 36 }, (_, i) => {
      const d = release.clone().applyAxisAngle(axis, -i * Math.PI / 18);
      const slot = Math.min(i % 18, 18 - i % 18) <= 2;
      return d.multiplyScalar(slot ? groove : radius).addScaledVector(axis, z);
    });
  loft(m, POM, [bore(13.11, 1.61), bore(13.17, 1.45, 1.55), bore(13.59, 1.4, 1.55),
    bore(17.32, 1.4, 1.55), bore(17.44, 1.57)], .46);
  turn(m, axis, GES.cavity, [[19.45, 0], [19.45, 1.1], [19.29, 1.24], [18.46, 1.24],
    [18.26, 1.57], [17.44, 1.57]], 36);
  const collar = 2.26;
  turn(m, axis, POM, [[13.11, 1.61], [13.11, 1.95], [13.16, 2.04], [13.34, 2.21],
    [13.54, collar], [14.04, collar]], 36);
  return collar;
}

export function edgeRod(m: Mold, axis: Vector3) {
  // The 0.91-radius spigot reaches 15.0. Leave a smaller pilot bore
  // through the shoulder and match the first 72-point rail ring.
  turn(m, axis, GES.cavity, [[15.17, 0], [15.17, .97], [15.11, 1.04], [14.38, 1.04],
    [14.31, 1.11], [14.31, 1.34], [13.56, 1.34]], 72);
  // Both parts of this rod detach together without removing the socket.
  turn(m, axis, GES.edgeTip, [[9.01, 0], [9.04, .75], [9.11, 1.24], [9.23, 1.59],
    [9.39, 1.91], [9.61, 2.12], [9.86, 2.23], [10.23, 2.26], [10.84, 2.26],
    [11, 2.2], [11.15, 2.05], [11.24, 1.83], [11.27, 1.38]], 32);
  turn(m, axis, GES.edgeRod, [[11.21, 1.56], [11.46, 1.4], [12.56, 1.4],
    [12.66, 1.32], [12.76, 1.32], [12.84, 1.44], [13.26, 1.46],
    [13.43, 1.36], [13.58, 1.29], [13.65, .91], [15, .91], [15, 0]], 24);
}

const split = speedDimensions[3].cut;

// The corner locks behind all three neighbours. Each side of its spherical
// triangle follows a slice plane. The tips reach between adjacent edge stems.
// Visual proportions after the GAN16 booklet, pp. 6–9 (not measured parts).
// An open capsule is fitted through the contact pad. It supplies its own
// magnet and sleeve, so do not put a second, concealed pole behind it.
type Capsule = 'covered' | 'open';

type CornerInsert = (m: Mold, axis: Vector3) => number | void;

export function ganCornerFoot(m: Mold, insert: CornerInsert = cornerRod, shortSlots = false, capsule: Capsule = 'covered') {
  const axis = new Vector3(1, 1, 1).normalize();
  const ring = (radius: number, inset: number) => {
    const points: Vector3[] = [];
    // The corners roll into the side arcs well before the slot. The seam
    // between consecutive arcs stays tangent to the spherical contact face.
    const fillet = (radius / Math.sqrt(3) - inset) * .82;
    const side = Math.sqrt(radius ** 2 - inset ** 2);
    const start = Math.asin((inset + fillet) / side);
    for (let i = 0; i < 3; i++) {
      const u = axes[i], v = axes[(i + 1) % 3], w = axes[(i + 2) % 3];
      // Blend the two cut planes with a quarter-round, then follow the
      // small circle on the sphere to the start of the next tip.
      for (let j = 0; j <= 6; j++) {
        const t = j * Math.PI / 12;
        const y = inset + fillet * (1 - Math.cos(t));
        const z = inset + fillet * (1 - Math.sin(t));
        const x = Math.sqrt(radius ** 2 - y ** 2 - z ** 2);
        points.push(u.clone().multiplyScalar(x).addScaledVector(v, y).addScaledVector(w, z));
      }
      for (let j = 1; j < 8; j++) {
        const t = start + (Math.PI / 2 - 2 * start) * j / 8;
        points.push(u.clone().multiplyScalar(side * Math.cos(t))
          .addScaledVector(v, side * Math.sin(t)).addScaledVector(w, inset));
      }
    }
    return points;
  };

  // Spherical radius and clearance from each slice plane. The lip curls
  // back towards the core, with one open window in each of its three tips.
  const profile: Profile = [
    [13.44, 6.54], [13.45, 5.45], [13.36, 5.09], [13.21, 4.24],
    [13.12, 3.76], [13.04, 2.90], [12.95, 2.13], [13.01, 1.94],
    [13.25, 1.91], [13.51, 2.05], [13.72, 2.53], [13.75, 3.03],
    [13.84, 3.94], [14.01, 4.60], [14.18, 5.37], [14.29, 5.56],
    [14.49, 5.89], [14.69, 6.21], [14.92, 6.57], [15.09, 7.35],
  ];
  const rings = profile.map(([r, inset]) => ring(r, inset));
  // The three vents are round in the axial close-up (GAN-16-08.jpg).
  // Project the rims onto both spherical skins, instead of cutting a slit
  // along a latitude. Keep the rolling tip and slice clearance unchanged.
  const loop = [[3,1],[3,2],[3,3],[3,4],[3,5],[4,5],[5,5],[5,4],[5,3],[5,2],[5,1],[4,1]];
  const vent = shortSlots ? .82 : 1.02;
  for (const tip of [0, 14, 28]) {
    const radial = axes[tip / 14].clone().projectOnPlane(axis).normalize();
    const tangent = rings[4][tip + 5].clone().sub(rings[4][tip + 1]).normalize();
    for (const back of [false, true]) {
      loop.forEach(([i, j], index) => {
        const row = back ? 16 - i : i;
        const t = (index - 2) * Math.PI / 6;
        const x = (back ? 5.74 : 5.49) - vent * Math.cos(t);
        const y = vent * 1.04 * Math.sin(t);
        const h = Math.sqrt(profile[row][0] ** 2 - x * x - y * y);
        rings[row][tip + j].copy(axis).multiplyScalar(h).addScaledVector(radial, x).addScaledVector(tangent, y);
      });
    }
  }
  let previous: number[] = [];
  rings.forEach((points, i) => {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    const count = points.length;
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % count].clone().sub(points[(j + count - 1) % count]);
      const slope = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      return m.vertex(p, tangent.cross(slope).normalize(), POM, .56);
    });
    const window = (i > 3 && i <= 5) || (i > 11 && i <= 13);
    if (previous.length) m.link(previous, row, window
      ? row.map((_, j) => j % 14 >= 1 && j % 14 < 5) : undefined);
    previous = row;
  });
  // The narrow bevel catches the light on both sides of each through-hole.
  for (const tip of [0, 14, 28]) {
    const wall = (along: number, inset: number, tilt: number) => {
      const centre = rings[4][tip + 3].clone().lerp(rings[12][tip + 3], along);
      return loop.map(([i, j]) => {
        const p = rings[i][tip + j].clone().lerp(rings[16 - i][tip + j], along);
        const toward = centre.clone().sub(p).projectOnPlane(axis).normalize();
        const n = toward.clone().addScaledVector(axis, tilt).normalize();
        return m.vertex(p.addScaledVector(toward, inset), n, POM, inset ? .21 : .56);
      });
    };
    const front = wall(.12, .073, -.13), back = wall(.88, .073, .13);
    m.link(wall(0, 0, -.86), front);
    m.link(front, back);
    m.link(back, wall(1, 0, .86));
  }

  // Fixed smart inserts retain the solid floor. Removable inserts
  // provide their own socket down to the shoulder of the collar.
  const collar = insert(m, axis) ?? 0;
  turn(m, axis, POM, [[14.04, collar], [14.04, 3.38], [14.52, 2.82], [14.94, 2.47],
    [15.51, 2.24], [16.2, 2.17], [21.58, 2.17], [22.32, 2.18], [22.91, 2.2],
    [23.31, 2.28], [23.62, 2.69], [23.87, 3.49], [24.29, 4.46], [24.56, 0]], 36);
  if (capsule === 'open') return;
  for (let i = 0; i < 3; i++) {
    const offset = new Vector3().setScalar(sideMagnet.center).setComponent(i, 0);
    maglevPole(m, axes[i].clone().negate(), offset, -split - sideMagnet.recess, sideMagnet.radius, true);
  }
}

export function ganEdgeFoot(m: Mold, insert = edgeRod, version: 'gan16' | 'gan17' | 'gan16-ui' = 'gan16',
    middleMagnets = true, capsule: Capsule = 'covered') {
  const axis = new Vector3(1, 0, 1).normalize();
  const across = new Vector3(1, 0, -1).normalize();
  // Successively wider lands leave the short inner rail room to pass
  // the next edge at 45° without hooking the ends up into the carriage.
  // Each section gives height along the stem and the two semi-axes.
  const sections: [number, number, number][] = [
    [13.56, 1.34, 1.34], [13.56, 1.58, 1.58], [13.62, 1.76, 1.8],
    [13.91, 1.93, 2.03], [14.1, 2.12, 2.28], [14.29, 2.43, 2.76],
    [14.36, 2.96, 3.75], [14.42, 3.88, 5.14], [14.45, 4.6, 6.18],
    [14.52, 5.09, 6.46], [14.64, 5.22, 6.69],
  ];
  // Three rounded bearing lands with narrow valleys, including the ends
  // and inner walls. Keeping a continuous surface avoids floating rings.
  for (let i = 0; i < 3; i++) {
    const h = 15.08 + i * .75, r = 5.31 + i * .216, w = 7.72 + i * .37;
    sections.push([h, r - .22, w - .35], [h + .05, r - .08, w - .12],
      [h + .16, r, w], [h + .26, r, w], [h + .38, r - .08, w - .09],
      [h + .43, r - .39, w - .38], [h + .51, r - .63, w - .68],
      [h + .59, r - .57, w - .61]);
  }
  sections.push([17.54, 5.47, 8.05], [17.96, 5.18, 7.46], [18.32, 4.68, 6.55], [18.32, 0, 0]);
  const count = 72;
  const rings = sections.map(([h, r, w]) => Array.from({ length: count }, (_, j) => {
    const t = j * 2 * Math.PI / count, y = w * Math.sin(t);
    const tail = Math.max(0, (Math.abs(y) - 5.7) / 3);
    const flare = version === 'gan16' ? 0 : .19 * Math.sin(t) ** 4;
    const x = r * Math.cos(t) * (1 - .39 * tail ** 2 + flare);
    // The arch rises in the middle of each track (booklet p. 6). Blend
    // it out below the first land to keep the two magnet seats flat.
    const shoulder = Math.min(1, Math.max(0, (h - 14.52) / .56));
    const lift = 1.54 * shoulder * (1 - y * y / 64);
    return axis.clone().multiplyScalar(h + lift).addScaledVector(across, x).addScaledVector(Y, y);
  }));
  let previous: number[] = [];
  rings.forEach((points, i) => {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    // Bake the two sheltered grooves into the curved profile instead of
    // reconstructing the arch per fragment.
    const h = sections[i][0];
    const groove = Math.min(Math.abs(h - 15.62), Math.abs(h - 16.37));
    const light = .65 - .24 * Math.max(0, 1 - groove / .23);
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % count].clone().sub(points[(j + count - 1) % count]);
      const slope = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      const n = i === rings.length - 1 ? axis : tangent.cross(slope).normalize();
      return m.vertex(p, n, POM, light);
    });
    if (previous.length) m.link(previous, row);
    previous = row;
  });
  if (capsule === 'covered') for (const sign of [-1, 1]) {
    const offset = new Vector3(sideMagnet.center, 0, sideMagnet.center);
    maglevPole(m, Y.clone().multiplyScalar(sign), offset, split - sideMagnet.recess, sideMagnet.radius, true);
  }
  // The MAX carries two silver discs on the underside of the edge foot.
  for (const sign of [-1, 1]) {
    if (middleMagnets) maglevPole(m, axis.clone().negate(), across.clone().multiplyScalar(sign * 4.19), -14.32, 1.04, version !== 'gan16');
    // The two end bosses house the extra wing magnets on the MagDrive.
    const center = axis.clone().multiplyScalar(14.51).addScaledVector(Y, sign * 5.12);
    const out = axis.clone().negate().addScaledVector(Y, sign * .11).normalize();
    if (version === 'gan17') maglevPole(m, out, center, .19, .94, true);
    else turn(m, out, POM, [[-.4, 1.03], [.09, .94], [.18, .83], [.18, .74],
      [.12, .66], [.12, 0]], 24, center);
  }
  insert(m, axis);
}
