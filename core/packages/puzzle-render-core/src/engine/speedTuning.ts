import { Color, Matrix4, Quaternion, type ShaderMaterial, Vector3, Vector4 } from 'three';
import { factoryDegrees, type FactoryHardware } from './turnFeel';
import type { SpeedPart } from './speedAssembly';
import { GRAPHITE, Mold, SEAM, STEEL, turn, X, Y, Z } from './nxn/speedMold';
import { boss, printDial, radial } from './nxn/gan16';

// Non-cubic hardware uses the same ABS, metal and clear-wall shading pass as
// NxN. Keep pigment IDs away from the paint channels and the generic mould IDs.
export const resin = {
  ivory: 40, black: 41, ice: 42, teal: 43, blue: 44, violet: 45, green: 46,
  orange: 47, lime: 48, red: 49, grey: 50, white: 51, transparent: 52,
  nickel: 53, brass: 54, indigo: 55, mint: 56, amber: 57, purple: 58,
  ruby: 59, sapphire: 60, emerald: 61, ges: 62, frame: 63, core: 64,
  amethyst: 65, rose: 66, powderBlue: 67, lemon: 68, clearBlue: 69,
} as const;
const palette = [
  0xeee7d6, 0x15171d, 0x70dff6, 0x05b7c6, 0x1b6db6, 0x6e3e9d, 0x42b53b,
  0xf67920, 0x9be03a, 0xc8242e, 0x728592, 0xf9fafb, 0xeaf8ff,
  0xbac2c9, 0xddab52, 0x35335c, 0x71dac0, 0xe5b735, 0x49337e, 0xc01831, 0x3151b9, 0x32ca51, 0x2dcd32,
  0xeee7d6, 0xeee7d6,
  0x692994, 0xf4aec6, 0x9cd5fc, 0xf1d331, 0x91c5ff,
];

/** The product photos are lit, compressed sRGB images, not ABS albedo.
 * Blend checked face regions into the corresponding studio colour without
 * introducing a second lighting pass or sampling neighbouring box art. */
export function sampledPaint<K extends string>(
  solved: Readonly<Record<string, number>>, stock: Partial<Record<K, number>>, samples?: Partial<Record<K, number>>,
) {
  const out = new Map<number, Color>();
  for (const key of Object.keys(stock) as K[]) {
    const color = new Color(stock[key]);
    const reference = samples?.[key];
    if (reference !== undefined) color.lerp(new Color(reference), .56);
    out.set(solved[key], color);
  }
  return out;
}

export function applyPigments(material: ShaderMaterial) {
  const first = resin.ivory;
  material.defines.PART_FIRST = first;
  material.defines.PART_COUNT = palette.length;
  material.uniforms.partPaint = { value: palette.map((hex, i) => {
    const c = new Color(hex), id = i + first;
    const clear = id === resin.transparent || id === resin.amethyst || id === resin.clearBlue ||
      (id >= resin.ruby && id <= resin.ges);
    const finish = clear ? 2 : id === resin.nickel || id === resin.brass ? 1 : 0;
    return new Vector4(c.r, c.g, c.b, finish);
  }) };
}

const gesColors = [0xa719d6, 0x1444cc, 0x2dcd32, 0xeecd00].map(value => new Color(value));

export function tunePigment(material: ShaderMaterial, hw: FactoryHardware) {
  // The frame mould and the hub are independent. A clear core should
  // never make an adjacent opaque track or magnetic seat see-through.
  const s = hw.surface;
  if (s) {
    const tint = (id: number, rgb?: number, clear?: boolean) => {
      if (rgb === undefined && !clear) return;
      const color = new Color(rgb ?? 0xf1f9ff);
      material.uniforms.partPaint.value[id - resin.ivory].set(color.r, color.g, color.b, clear ? 2 : 0);
    };
    tint(resin.frame, s.frame, s.frameClear);
    tint(resin.core, s.core, s.coreClear);
  }
  if (hw.id !== 'pyram-gan') return;
  const value = hw.controls.tension ? Math.max(0, Math.min(3, hw.tension - 1)) : 2;
  const i = Math.floor(value), color = gesColors[i].clone().lerp(gesColors[Math.ceil(value)], value - i);
  material.uniforms.partPaint.value[resin.ges - resin.ivory].set(color.r, color.g, color.b, 2);
}

// True adhesive film on the flat bodies of the Volt and Bell. The cut line
// follows an inset of every edge (including the acute tip of a 30° wedge).
// Keep the rolled edge visible in a side view without painting the plastic.
export function vinyl(m: Mold, axis: Vector3, id: number, corners: Vector3[], border: number, radius: number) {
  const center = corners.reduce((p, v) => p.add(v), new Vector3()).multiplyScalar(1 / corners.length);
  const u = corners[0].clone().sub(center).normalize(), v = axis.clone().cross(u);
  const bearing = (p: Vector3) => Math.atan2(p.dot(v) - center.dot(v), p.dot(u) - center.dot(u));
  const points = [...corners].sort((a, b) => bearing(a) - bearing(b));
  const sides = points.map((p, i) => points[(i + 1) % points.length].clone().sub(p).cross(axis).normalize());
  const outline = points.flatMap((p, i) => {
    const a = sides[(i + points.length - 1) % points.length], b = sides[i];
    const o = p.clone().addScaledVector(a.clone().add(b), -(border + radius) / (1 + a.dot(b)));
    return Array.from({ length: 9 }, (_, k) => ({ o, d: a.clone().lerp(b, k / 8).normalize() }));
  });
  let last: number[] = [];
  for (const [h, inset, roll] of [[-.018, 0, 1], [.086, 0, .96], [.128, .034, .48], [.146, .094, .04], [.146, .25, 0]]) {
    const row = outline.map(({ o, d }) => {
      const normal = axis.clone().lerp(d, roll).normalize();
      const point = o.clone().addScaledVector(d, radius - inset).addScaledVector(axis, h);
      return m.vertex(point, normal, id, 1 - roll * .42, inset);
    });
    if (last.length) m.link(last, row);
    last = row;
  }
  const face = m.vertex(center.addScaledVector(axis, .146), axis, id, 1, 6);
  last.forEach((a, i) => m.triangle(face, a, last[(i + 1) % last.length]));
}

export type Adjustment = {
  channel: 'travel' | 'tension' | 'magnet' | 'edge' | 'cap' | 'screw';
  axis: Vector3;
  center?: Vector3;
  lift?: number;
};

// Angles are continuous during a drag. The illustrated dials are viewed from
// outside, so positive clockwise steps rotate around the negative local axis.
export function adjustMatrix(out: Matrix4, tuning: Adjustment, hw: FactoryHardware) {
  const { channel, axis, center, lift } = tuning;
  const screw = channel === 'screw';
  const value = screw ? hw.screwTurns ?? 0 : hw[channel] - 1;
  const angle = screw ? 360 : factoryDegrees(hw)[channel];
  out.makeRotationAxis(axis, -value * angle * Math.PI / 180);
  const p = center ? center.clone().sub(center.clone().applyMatrix4(out)) : new Vector3();
  return out.setPosition(p.addScaledVector(axis, value * (lift ?? 0)));
}

type RegulatorPart = Pick<SpeedPart, 'geometry' | 'adjust' | 'name' | 'clear'>;

// The indexed rings are actual parts. Each has a through-bore, a chamfered
// outer lip, numbered positions and raised lugs. Round cams on axis have a
// stationary index in the surrounding seat.
function wheel(inner: number, outer: number, color: number, steps: number,
               pitch: number, toothed: boolean, digits: boolean) {
  const m = new Mold(), width = outer - inner;
  const tip = toothed ? Math.min(.62, width * .25) : 0;
  const lip = outer - tip;
  turn(m, Z, color, [[-.76, inner], [-.76, lip - .12], [-.63, lip],
    [-.13, lip], [-.02, lip - .09], [0, lip - .16],
    [0, inner + .09], [-.1, inner], [-.76, inner]], 48, undefined, .98);
  const count = Math.round(360 / Math.abs(pitch));
  const letters = color === resin.black || color === resin.indigo || color === resin.blue ||
    color === resin.purple || color === resin.violet ? resin.white : resin.black;
  for (let k = 0; k < count; k++) {
    const a = -k * pitch * Math.PI / 180;
    if (toothed) {
      const s = Math.PI / count;
      const outline = [[-.7, lip - .25], [-.51, lip + .04], [-.39, outer - .05],
        [-.29, outer], [.29, outer], [.39, outer - .05], [.51, lip + .04], [.7, lip - .25]];
      boss(m, color, outline.map(([d, r]) => radial(a + d * s, r)),
        [[-.72, -.05, -1.2], [-.63, 0, 0], [-.13, 0, 0], [-.042, -.05, 1.42]]);
    }
    const r = (inner + lip) * .5;
    if (digits) {
      printDial(m, letters, String(k % steps + 1), a, r, .022, Math.min(width * .54, .9, 4 * r / count));
    } else {
      const point = radial(a, r);
      const radius = Math.min(width * .24, k ? .32 : .49);
      turn(m, Z, k ? letters : resin.brass, [[0, radius], [.05, radius * .85], [.05, 0]], 12, point, .91);
    }
  }
  return m.build();
}

export function phillipsHead(m: Mold, axis: Vector3, top: number, r: number) {
  const depth = Math.min(1.1, r * .57);
  const recess = depth * .66;
  // Cut the cross into the head. The outer ring matches turn's 32 samples.
  turn(m, axis, STEEL, [[top - depth, 0], [top - depth, .89 * r], [top - depth * .81, r],
    [top - depth * .32, r], [top - depth * .07, .88 * r], [top, .78 * r]], 32, undefined, .92);
  const u = axis.clone().cross(Math.abs(axis.y) < .9 ? Y : X).normalize();
  const center = axis.clone().multiplyScalar(top);
  const mid = m.vertex(axis.clone().multiplyScalar(top - recess), axis, SEAM, .25);
  const rim: number[] = [], opening: number[] = [], bottom: number[] = [];
  const wall: Vector3[] = [];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const d = u.clone().applyAxisAngle(axis, a);
    const extent = r * Math.min(.64, .127 / Math.min(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    const offset = d.clone().multiplyScalar(extent);
    wall.push(offset);
    rim.push(m.vertex(center.clone().addScaledVector(d, .78 * r), axis, STEEL, .89));
    opening.push(m.vertex(center.clone().add(offset), axis, STEEL, .68));
    bottom.push(m.vertex(center.clone().addScaledVector(offset, .61).addScaledVector(axis, -recess), axis, SEAM, .3));
  }
  m.link(rim, opening);
  for (const [i, p] of wall.entries()) {
    const j = (i + 1) % wall.length;
    const slope = p.clone().multiplyScalar(-.39).addScaledVector(axis, -recess);
    const n = wall[j].clone().sub(p).cross(slope).normalize();
    const pair = (v: Vector3) => [
      m.vertex(center.clone().add(v), n, STEEL, .41),
      m.vertex(center.clone().addScaledVector(v, .61).addScaledVector(axis, -recess), n, STEEL, .17),
    ];
    const [a, b] = pair(p), [c, d] = pair(wall[j]);
    m.triangle(a, b, c);
    m.triangle(b, c, d);
    m.triangle(mid, bottom[i], bottom[j]);
  }
}

export function crossRecess(r: number) {
  const m = new Mold();
  phillipsHead(m, Z, 0, r);
  return m.build();
}

export function regulators(hw: FactoryHardware, axis: Vector3, center: Vector3, radius: number,
                           outer: number, inner: number, digits = true): RegulatorPart[] {
  const { controls: c } = hw, pitch = factoryDegrees(hw), result: RegulatorPart[] = [];
  const face = new Quaternion().setFromUnitVectors(Z, axis);
  const mount = (geometry: SpeedPart['geometry'], height: number) => {
    const p = center.clone().addScaledVector(axis, height);
    return geometry.applyQuaternion(face).translate(p.x, p.y, p.z);
  };
  const shaft = radius * .32, split = (c.travel && c.tension) ? radius * .643 : shaft;
  if (c.tension) result.push({
    name: 'compression-ring', adjust: { axis, center, channel: 'tension', lift: -.018 },
    geometry: mount(wheel(split + .07, radius, outer, c.tension, pitch.tension, true, digits), 0),
  });
  if (c.travel) result.push({
    name: 'travel-ring', adjust: { axis, center, channel: 'travel', lift: .012 },
    geometry: mount(wheel(shaft + .07, c.tension ? split : radius, inner, c.travel, pitch.travel, false, digits), .06),
  });
  if (c.screw || !c.travel) result.push({
    name: 'screw', adjust: c.screw ? { axis, center, channel: 'screw', lift: -.16 } : undefined,
    geometry: mount(crossRecess(c.tension ? shaft : radius * .52), .12),
  });
  else {
    const m = new Mold();
    turn(m, Z, inner, [[-.94, 0], [-.94, shaft], [0, shaft], [.12, shaft * .84], [.12, 0]], 24, undefined, .98);
    turn(m, Z, GRAPHITE, [[.121, shaft * .64], [.135, shaft * .59], [.135, 0]], 6);
    result.push({ name: 'shaft-socket', geometry: mount(m.build(), .08) });
  }
  // The stationary pointer stays with the carrier as the numbers pass it.
  if (c.travel || c.tension) {
    const m = new Mold();
    boss(m, GRAPHITE, [new Vector3(-.42, radius + .46, 0), new Vector3(.42, radius + .46, 0),
      new Vector3(0, radius - .12, 0)], [[-.41, 0, 0], [.063, -.035, 1.35]]);
    result.push({ name: 'fixed-index', geometry: mount(m.build(), 0) });
  }
  return result;
}

// The GAN Pyraminx uses interchangeable nuts, not two concentric dials.
// Two settings and one removal position occupy the three sides of the stem.
export function gesNut(axis: Vector3, center: Vector3): RegulatorPart[] {
  const m = new Mold(), q = new Quaternion().setFromUnitVectors(Z, axis);
  turn(m, Z, resin.ges, [[-2.41, 2.19], [-2.41, 4.88], [-2.17, 5.26],
    [-.52, 5.26], [-.11, 5.07], [0, 4.86], [0, 2.36], [-.18, 2.19], [-2.41, 2.19]], 12, undefined, .97);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    turn(m, Z, resin.ges, [[-2.31, .46], [-.47, .46], [-.2, .31], [-.2, 0]], 8, radial(a, 5.04));
    if (i % 4) continue;
    const text = i === 0 ? '06' : i === 8 ? '08' : '0';
    printDial(m, resin.white, text, a, 3.57, .028, 1.25);
    if (text.length === 2) turn(m, Z, resin.white, [[0, .082], [.044, .082], [.044, 0]], 8, radial(a, 3.02));
  }
  const geometry = m.build().applyQuaternion(q).translate(center.x, center.y, center.z);
  return [{ geometry, name: 'ges-nut', clear: true, adjust: { axis, center, channel: 'travel', lift: .2 } }];
}

/** One independently indexed cam at a corner stalk or a pair of adjacent
 * magnets. The centre is measured in the builder's local (unposed) frame. */
export function magnetCam(hw: FactoryHardware, axis: Vector3, center: Vector3, radius: number,
                          color: number): RegulatorPart[] {
  const count = hw.controls.magnet;
  if (!count) return [];
  const q = new Quaternion().setFromUnitVectors(Z, axis);
  const geometry = wheel(radius * .38, radius, color, count, factoryDegrees(hw).magnet,
    false, radius >= 2.5).applyQuaternion(q).translate(center.x, center.y, center.z);
  return [{ geometry, name: 'magnet-cam', adjust: { channel: 'magnet', axis, center } }];
}

// A wire helix and opposition rings use the same bearing seat. Dimensions
// are estimates fitted between the washers in each individual mechanism.
export function suspension(m: Mold, axis: Vector3, start: number, end: number, r: number,
                           maglev: boolean, wire = .29, coils = 4) {
  if (maglev) {
    const h = Math.min((end - start) * .31, .93);
    for (const z of [start, end - h]) turn(m, axis, resin.nickel, [
      [z, r * .55], [z, r * .97], [z + .105, r], [z + h - .105, r],
      [z + h, r * .97], [z + h, r * .55], [z, r * .55],
    ], 32, undefined, .94);
    return;
  }
  const v = axis.clone().cross(Math.abs(axis.y) > .9 ? X : Y).normalize();
  const count = coils * 18;
  let previous: number[] = [];
  for (let i = 0; i <= count; i++) {
    const d = v.clone().applyAxisAngle(axis, i * Math.PI / 9);
    const p = d.clone().multiplyScalar(r - wire).addScaledVector(axis, start + wire + i * (end - start - 2 * wire) / count);
    const row = Array.from({ length: 8 }, (_, k) => {
      const a = k * Math.PI / 4;
      const n = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis, Math.sin(a));
      return m.vertex(p.clone().addScaledVector(n, wire), n, STEEL, .82);
    });
    if (i) m.link(previous, row);
    previous = row;
  }
}
