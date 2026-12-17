import { Vector3 } from 'three';
import { LC, LayerMold, warriorShell } from './layerMold';
import { capSockets, clear251, clearNut, hasWingCore, wingSpider } from './layer251';
import { layerOutline } from './layerOutlines';
import { hubBraces, numberedRing, sphere, screw, spring } from './layerDrive';
import { chargingCup, cornerSleeves } from './layerCharge';
import { isSolarS2, solarCarrier } from './layerSolar2';
import { printDial, radial } from './gan16';
import { block, facePoles } from './smartCore';
import { axes, speedDimensions, GRAPHITE, MAGNET, type Mold, PAD, POM, SEAM, STEEL, TEAL, turn, X, Y, Z } from './speedMold';

// The 51 mm pocket cube hides twelve unpainted runners and six small fixed
// tension housings under the spherical backs of the eight exposed corners.
// Layout references: GAN 251 M exploded views and CN221846022U, fig. 5.
// Dimensions in mm are visual estimates, with clearance for the moving parts.
const { half, cap, corner: defaultRadius } = speedDimensions[2];
const shellSeat = half - cap + .04;
const inside = 20.36;
const track = 19.92;
const cornerAxis = new Vector3(1, 1, 1).normalize();
const guideAxis = new Vector3(1, 0, 1).normalize();
const guideCross = new Vector3(1, 0, -1).normalize();

// Successive rounded sections of one injection. For the guide, the height is
// a radius: its whole top, including both long edges, lies on a single sphere.
function sections(m: Mold, axis: Vector3, u: Vector3, material: number,
                  origin = new Vector3(), spherical = false) {
  const v = axis.clone().cross(u);
  let prev: number[] = [];
  return (height: number, width: number, depth: number, radius: number, slope: number) => {
    const row: number[] = [];
    function sample(x: number, y: number, nx: number, ny: number) {
      const z = spherical ? Math.sqrt(height * height - x * x - y * y) : height;
      const local = axis.clone().multiplyScalar(z).addScaledVector(u, x).addScaledVector(v, y);
      const up = spherical ? local.clone().normalize() : axis;
      const out = u.clone().multiplyScalar(nx).addScaledVector(v, ny);
      const n = out.multiplyScalar(Math.sin(slope)).addScaledVector(up, Math.cos(slope)).normalize();
      row.push(m.vertex(local.add(origin), n, material, .59));
    }
    for (let c = 0; c < 4; c++) {
      const x = (c === 0 || c === 3 ? 1 : -1) * (width - radius);
      const y = (c < 2 ? 1 : -1) * (depth - radius);
      for (let i = 0; i <= 4; i++) {
        const a = (c + i / 4) * Math.PI / 2;
        const nx = Math.cos(a), ny = Math.sin(a);
        sample(x + nx * radius, y + ny * radius, nx, ny);
      }
      if (spherical) {
        const nx = c === 1 ? -1 : c === 3 ? 1 : 0;
        const ny = c === 0 ? 1 : c === 2 ? -1 : 0;
        for (const t of [.5, 0, -.5]) sample(nx ? nx * width : t * x, ny ? ny * depth : t * y, nx, ny);
      }
    }
    if (prev.length) m.link(prev, row);
    prev = row;
  };
}

// Sweep a third of the corner from the diagonal across the concave socket
// and around the lip to the rear of the cap. Neighbouring thirds share their
// two radial boundaries. This leaves a real opening around the adjustment nut.
function cornerSector(m: Mold, w: Vector3, u: Vector3, v: Vector3) {
  const radius = m instanceof LayerMold ? layerOutline(m.hw)?.corner ?? defaultRadius : defaultRadius;
  const h = m instanceof LayerMold ? half - m.plateDepth + .04 : shellSeat, low = .34;
  let prev: number[] = [];
  function sweep(t: number, inset: number, r: number, angle: number, material: number) {
    const row: number[] = [];
    function sample(a: number, b: number, nx: number, ny: number) {
      const p = w.clone().multiplyScalar(h).addScaledVector(u, h + t * (a - h)).addScaledVector(v, h + t * (b - h));
      const d = p.clone().normalize();
      const edge = u.clone().multiplyScalar(nx).addScaledVector(v, ny)
        .addScaledVector(w, -(nx * a + ny * b) / h).normalize();
      const n = d.clone().multiplyScalar(-Math.cos(angle)).addScaledVector(edge, Math.sin(angle));
      if (r) p.copy(d).multiplyScalar(r);
      row.push(m.vertex(p, n.normalize(), material, .49));
    }
    for (let j = 0; j < 7; j++) sample(h + (low + radius - h) * j / 7, low + inset, 0, -1);
    for (let j = 0; j <= 10; j++) {
      const angle = j * Math.PI / 20;
      const nx = -Math.sin(angle), ny = -Math.cos(angle);
      sample(low + radius + nx * (radius - inset), low + radius + ny * (radius - inset), nx, ny);
    }
    for (let j = 1; j <= 7; j++) sample(low + inset, low + radius + (h - low - radius) * j / 7, -1, 0);
    if (prev.length) for (let j = 1; j < row.length; j++) {
      m.triangle(prev[j - 1], row[j - 1], row[j]);
      m.triangle(prev[j - 1], row[j], prev[j]);
    }
    prev = row;
  }
  if (m instanceof LayerMold && warriorShell(m.hw)) {
    // The curved running edge is the lip of a hollow coloured shell.
    // Keep its rounded opening concentric with the hidden guides.
    const side = axes.indexOf(w);
    sweep(1, 0, 0, Math.PI / 2, side);
    sweep(1, 0, inside + .33, Math.PI / 2, side);
    sweep(1, .12, inside + .09, .72, side);
    sweep(1, .36, inside, 0, side);
    sweep(1, .88, inside, 0, side);
    sweep(1, 1.05, inside + .18, -.84, side);
    sweep(1, 1.12, inside + .39, -Math.PI / 2, side);
    sweep(1, 1.12, 0, -Math.PI / 2, side);
    warriorWall(m, side, w, u, v, h);
    warriorWall(m, side, w, v, u, h);
    // The loose blue panel shows a thin rib running down the bisector.
    const along = u.clone().add(v).normalize();
    const root = w.clone().multiplyScalar(h - 1.43).addScaledVector(along, (h + 2.2) / Math.SQRT2);
    block(m, side, root, w, along, (h - 4.2) * Math.SQRT2, .67, 2.93);
    return;
  }
  const open = m instanceof LayerMold && clear251(m);
  const milky = m instanceof LayerMold && m.hw.surface?.frameClear;
  if (milky) {
    // The thin, translucent PC skin sits over a milky backing. The backing
    // keeps the opposite coloured panels from showing straight through.
    for (let j = 0; j <= 8; j++) sweep(j / 8, .47, inside + .33, 0, LC.body);
    if (open) {
      sweep(1, .39, inside + .4, .72, LC.body);
      sweep(1, .29, inside + .64, Math.PI / 2, LC.body);
      sweep(1, .29, 0, Math.PI / 2, LC.body);
      sweep(1, .88, 0, Math.PI, LC.body);
    }
    prev = [];
  }
  for (let j = 0; j <= 8; j++) sweep(j / 8, .47, inside, 0, milky ? LC.shell : POM);
  for (let j = 1; j <= 3; j++) {
    const a = j * Math.PI / 6;
    sweep(1, .47 * (1 - Math.sin(a)), inside + .44 * (1 - Math.cos(a)), a, milky ? LC.shell : POM);
  }
  prev = [];
  const lip = open ? LC.shell : PAD;
  sweep(1, 0, inside + .44, Math.PI / 2, lip);
  sweep(1, 0, 0, Math.PI / 2, lip);
  if (open || isSolarS2(m)) {
    // Return around the edge of the cup. A full disk here would mask
    // the latch recesses and screw bosses beneath the tinted covers.
    sweep(1, .12, 0, 2.63, lip);
    sweep(1, .88, 0, Math.PI, lip);
    sweep(1, .96, inside + 1.12, -Math.PI / 2, lip);
    prev = [];
    sweep(1, .96, inside + 1.12, -Math.PI / 2, PAD);
    for (let j = 8; j >= 0; j--) sweep(j / 8, .96, inside + .98, Math.PI, PAD);
    if (open) capSockets(m, w, u, v, h);
  } else sweep(0, 0, 0, Math.PI, PAD);
}

// QY-Warrior-222-04 / 13 and Halcube 3317. Both diagonal walls are
// moulded into the coloured shell. Each holds one inward-facing disc
// on the magnetic editions. Wall gauge and seat depth are estimated.
function warriorWall(m: LayerMold, side: number, w: Vector3, u: Vector3, v: Vector3, h: number) {
  const normal = w.clone().sub(u).normalize();
  let last: number[] = [];
  for (let j = 0; j <= 12; ++j) {
    const across = 1.11 + (h - 1.91) * j / 12;
    const a = w.clone().multiplyScalar(h).addScaledVector(u, h - .018).addScaledVector(v, across);
    const b = a.clone().addScaledVector(u, -.76);
    const c = b.clone().setLength(inside + .26), d = a.clone().setLength(inside);
    const row = [
      m.vertex(a, normal.clone().negate(), side, .45),
      m.vertex(d, normal.clone().negate(), side, .45),
      m.vertex(d, d.clone().normalize().negate(), side, .56),
      m.vertex(c, c.clone().normalize().negate(), side, .64),
      m.vertex(c, normal, side, .61),
      m.vertex(b, normal, side, .52),
    ];
    if (last.length) for (const k of [0, 2, 4]) {
      m.triangle(last[k], row[k], row[k + 1]);
      m.triangle(last[k], row[k + 1], last[k + 1]);
    }
    last = row;
  }
  if (!m.magnetic) return;
  const seat = w.clone().multiplyScalar(h - 3.88).addScaledVector(u, 14.72);
  turn(m, v, side, [[.96, 1.63], [2, 1.63], [2.15, 1.48], [2.15, 1.27], [1.97, 1.21]], 20, seat);
  turn(m, v, LC.steel, [[1.05, 1.23], [2.05, 1.23], [2.13, 1.14], [2.13, 0]], 20, seat);
}

// Ends of the tabs locking the face caps to the corner body. Their colour
// comes from the actual cap so it follows painting and blindfold masking.
function cornerTabs(m: LayerMold, side: number) {
  if (m.hw.surface?.form !== 'tile') return;
  const weipo = m.hw.id.startsWith('222-weipo');
  const paired = m.hw.id === '222-mgc2-beta' || m.hw.id === '222-yufeng';
  const w = axes[side], u = axes[(side + 1) % 3], v = axes[(side + 2) % 3];
  if (m.hw.id === '222-solar' || m.hw.id === '222-gan251-v2') {
    // Three clip ends sit behind the tilted lip of the socket.
    const numerical = m.hw.id === '222-gan251-v2';
    const k = numerical ? .23 : .48;
    const d = w.clone().addScaledVector(u, k).addScaledVector(v, k).normalize();
    const tangent = u.clone().sub(v).normalize();
    const width = numerical ? 2.79 : 3.18;
    const height = numerical ? .79 : 2.16;
    block(m, LC.post, d.clone().multiplyScalar(inside - .03), d, tangent, width + .25, height + .15, .15);
    block(m, side, d.clone().multiplyScalar(inside - .13), d, tangent, width, height, .16);
    return;
  }
  if (weipo) {
    // Three round locking pins follow the inside radius at each wide lip.
    for (const step of [-1, 0, 1]) {
      const d = w.clone().addScaledVector(u, .38 + step * .105)
        .addScaledVector(v, .38 - step * .105).normalize().negate();
      turn(m, d, LC.post, [[-inside - .21, .87], [-inside + .04, .86], [-inside + .08, .74],
        [-inside + .08, .63]], 16);
      turn(m, d, side, [[-inside - .03, .66], [-inside + .06, .62], [-inside + .1, .53],
        [-inside + .1, 0]], 16);
    }
    return;
  }
  // The MoSheng and YuPo cutaways show a continuous natural-colour cup.
  if (m.hw.id === '222-mosheng' || isYuPo(m)) return;
  for (const sign of paired ? [-1, 1] : [1]) {
    const h = sign > 0 ? u : v, t = sign > 0 ? v : u;
    const d = w.clone().addScaledVector(h, .42).addScaledVector(t, .138).normalize();
    const tangent = h.clone().projectOnPlane(d).normalize();
    const n = d.clone().negate();
    block(m, LC.post, d.clone().multiplyScalar(inside - .028), n, tangent, 2.96, .98, .13, .46);
    block(m, side, d.clone().multiplyScalar(inside - .09), n, tangent, 2.71, .77, .12, .59);
  }
}

// A small adjustment window between the two painted flanks. The underlying
// slider is recessed relative to the parting plane so opposite pieces clear it.
function slider(m: Mold, w: Vector3, u: Vector3, v: Vector3) {
  const axis = w.clone().negate(), along = u.clone().sub(v).normalize();
  const center = u.clone().add(v).multiplyScalar(16.78);
  const clear = m instanceof LayerMold && clear251(m);
  const bed = sections(m, axis, along, clear ? LC.post : GRAPHITE, center);
  bed(-.35, 3.48, 1.08, .5, Math.PI / 2);
  bed(-.201, 3.4, 1, .44, .64);
  bed(-.201, 0, 0, 0, 0);
  const tab = () => {
    const key = sections(m, axis, along, clear ? LC.frost : m instanceof LayerMold ? LC.green : TEAL,
      center.clone().addScaledVector(along, m instanceof LayerMold ? 0 : 1.73));
    key(-.205, 1.46, .83, .39, Math.PI / 2);
    key(-.15, 1.36, .73, .31, .45);
    key(-.15, 0, 0, 0, 0);
  };
  if (m instanceof LayerMold) m.moving('slider', along, tab);
  else {
    tab();
    turn(m, axis, MAGNET, [[-.21, .67], [-.18, .64], [-.18, 0]], 14, center.addScaledVector(along, -2.25));
  }
}

function guidePole(m: Mold, n: Vector3, face: number) {
  turn(m, n, POM, [[face - .38, 1.87], [face - .11, 1.87], [face, 1.75],
    [face, 1.42], [face - .08, 1.36]], 16);
  turn(m, n, m instanceof LayerMold ? LC.steel : MAGNET, [[face - .14, 1.39], [face - .022, 1.31], [face - .022, 0]], 16);
}

// On Flare the three pairs of switches all live on a single corner.
// The middle detent has one slider in and its mate out on each contact.
function flareSwitches(m: LayerMold, w: Vector3, u: Vector3, v: Vector3) {
  const normal = w.clone().negate();
  for (const sign of [-1, 1]) {
    const direction = u.clone().sub(v).normalize().multiplyScalar(sign);
    const center = u.clone().add(v).multiplyScalar(16.28).addScaledVector(direction, 2.92);
    const bed = sections(m, normal, direction, LC.absBlack, center);
    bed(-.4, 2.84, 1.27, .71, Math.PI / 2);
    bed(-.196, 2.73, 1.15, .6, .38);
    bed(-.196, 0, 0, 0, 0);
    m.moving('slider', direction, () => {
      const key = sections(m, normal, direction, LC.seam, center);
      key(-.22, 1.21, .99, .39, Math.PI / 2);
      key(-.115, 1.15, .91, .36, .36);
      key(-.115, 0, 0, 0, 0);
      for (const k of [-1, 0, 1]) {
        const grip = center.clone().addScaledVector(normal, -.09).addScaledVector(direction, .45 * k);
        block(m, LC.sleeveRed, grip, normal, direction, .28, 1.46, .077);
      }
    }, sign < 0 ? 0 : 1, 2.68);
  }
}

// GAN251 ui manual, magnetic adjustment, and CN221206747U fig. 11.
// A single conical dial reaches the three side windows at 120° intervals.
// Its 18 printed positions repeat the six settings three times. The rotating
// skirt lies just inside the parting plane, with the pole on a separate cam.
function magneticSelector(m: LayerMold) {
  const d = new Vector3(-2, 1, 1).normalize();
  const h = 20.58, r = (h - .31) / Math.SQRT2;
  const height = 1.18, dr = height / Math.SQRT2;
  m.moving('selector', cornerAxis, () => {
    turn(m, cornerAxis, LC.body, [[h - height, r - dr], [h + height, r + dr]], 90);
    for (const side of [-1, 1]) {
      const z = h + side * height, radius = r + side * dr;
      turn(m, cornerAxis, LC.post, [[z - .09, radius - .06], [z + .05, radius + .07],
        [z + .11, radius - .07]], 90);
    }
    for (let i = 0; i < 18; ++i) {
      const ray = d.clone().applyAxisAngle(cornerAxis, i * Math.PI / 9);
      const right = cornerAxis.clone().cross(ray);
      const n = ray.clone().multiplyScalar(Math.SQRT2).sub(cornerAxis).normalize();
      const mid = ray.clone().multiplyScalar(r).addScaledVector(cornerAxis, h);
      m.along(n, () => {
        printDial(m, LC.ink, String(i % 6 + 1), 0, 0, .029, 1.91);
        for (const s of [-1, 1]) {
          const grip = sections(m, Z, X, LC.post, new Vector3(1.67 * s, 0, 0));
          grip(-.19, .62, .89, .29, Math.PI / 2);
          grip(-.026, .53, .76, .2, .34);
          grip(-.026, 0, 0, 0, 0);
        }
      }, mid, right);
    }
  });
  for (let i = 0; i < 3; ++i) {
    const normal = axes[i].clone().negate();
    const right = axes[(i + 2) % 3].clone().sub(axes[(i + 1) % 3]).normalize();
    const point = axes[(i + 1) % 3].clone().add(axes[(i + 2) % 3])
      .multiplyScalar((h * Math.sqrt(3) - .31 / Math.sqrt(3)) / 2);
    const rim = sections(m, normal, right, LC.body, point);
    rim(-.46, 3.42, 1.91, .66, Math.PI / 2);
    rim(-.117, 3.19, 1.72, .49, .59);
    rim(-.117, 2.44, 1.44, .31, .06);
    rim(-.34, 2.31, 1.35, .29, -.95);
  }
}

export function pocketCorner(m: Mold): void {
  const solar = isSolarS2(m);
  for (let i = 0; i < 3; i++) {
    const w = axes[i], u = axes[(i + 1) % 3], v = axes[(i + 2) % 3];
    cornerSector(m, w, u, v);
    if (solar || (m instanceof LayerMold && warriorShell(m.hw))) continue;
    if (m instanceof LayerMold) {
      cornerTabs(m, i);
      factoryContact(m, w, u, v);
      continue;
    }
    slider(m, w, u, v);
    const pole = u.clone().add(v).normalize().addScaledVector(w, .171).normalize();
    guidePole(m, pole.negate(), -20.22);
  }
  // A single broad retaining skirt fits behind the runner, with a magnet
  // facing one of the eight diagonal ports in the central hub.
  if (m instanceof LayerMold) {
    if (solar) solarCarrier(m, inside, half - m.plateDepth);
    factoryHeel(m);
    if (m.hw.id === '222-gan251-ui' && !m.anchor) magneticSelector(m);
    if (m.chargeAxis !== undefined) cornerSleeves(m, m.chargeAxis, LC.body, half - m.plateDepth);
    return;
  }
  turn(m, cornerAxis, POM, [[7.28, 1.58], [7.28, 2.04], [7.5, 2.24], [8.83, 2.24],
    [9.64, 3.58], [9.85, 3.78], [10.27, 3.78], [10.53, 3.56], [11.5, 2.45],
    [12.1, 2.25], [17.85, 2.25], [18.26, 2.51], [18.58, 3.86], [20.46, 4.56]], 28);
  turn(m, cornerAxis, STEEL, [[7.22, 0], [7.22, 1.47], [7.35, 1.61]], 18);
}

export function pocketGuide(m: Mold): void {
  const body = sections(m, guideAxis, guideCross, POM, undefined, true);
  body(12.8, 0, 0, 0, Math.PI);
  body(12.8, 3.75, 3.04, 1.25, 2.82);
  body(13.38, 4.2, 3.42, 1.39, 1.92);
  body(17.82, 6.4, 4.87, 1.64, 2.02);
  body(19.32, 7.22, 5.65, 1.85, 1.72);
  body(19.72, 7.16, 5.58, 1.75, .81);
  body(track, 6.88, 5.32, 1.53, .16);
  if (m instanceof LayerMold && (warriorShell(m.hw) || m.hw.id === '222-qiyi-m-pro' || m.hw.id === '222-flare'
    || m.hw.id === '222-yufeng' || m.hw.id === '222-solar' || m.hw.id === '222-mosheng')) {
    // The QiYi runner has a hollow face with two reinforcing ribs.
    // YuFeng carries a single web locating the two internal magnets.
    const yufeng = m.hw.id === '222-yufeng';
    body(track, 6.02, 4.51, 1.35, -.21);
    body(track - .26, 5.77, 4.26, 1.34, -1.41);
    body(track - 3.49, 4.6, 3.11, 1.34, -1.59);
    body(track - 3.7, 4.26, 2.85, 1.2, -.21);
    body(track - 3.7, 0, 0, 0, 0);
    const singleRib = yufeng || m.hw.id === '222-mosheng' || warriorShell(m.hw);
    for (const h of singleRib ? [guideCross] : [guideCross, Y]) {
      const width = h === Y ? 4.54 : 6.04;
      const rib = sections(m, guideAxis, h, LC.body, undefined, true);
      rib(track - 3.81, width * .74, .43, .32, Math.PI / 2);
      rib(track - .19, width, .42, .27, Math.PI / 2);
      rib(track, width, .31, .24, .19);
      rib(track, 0, 0, 0, 0);
    }
    if (yufeng) for (const sign of [-1, 1]) {
      const center = guideCross.clone().multiplyScalar(sign * 2.9);
      turn(m, guideAxis, LC.body, [[16.18, 1.31], [19.32, 1.28], [19.53, 1.14], [19.53, .97]], 18, center);
      turn(m, guideAxis, LC.pole, [[18.08, 1.03], [19.52, 1.01], [19.57, .95], [19.57, 0]], 18, center);
    }
  } else if (m instanceof LayerMold && m.hw.id === '222-tengyun-plus') {
    // The internal edges in the sealed ball have rounded, closed lids.
    body(track + .08, 6.81, 5.24, 1.87, .77);
    body(track + .13, 6.68, 5.16, 2.17, .12);
    body(track + .13, 6.36, 4.91, 2.27, -.09);
    body(track + .04, 6.28, 4.84, 2.27, -.87);
    body(track + .13, 6.16, 4.73, 2.41, .93);
    for (const r of [.9, .69, .51, .28, 0]) body(track + .15, 6.1 * r, 4.68 * r, 2.45 * r, 0);
  } else {
    for (const r of [.78, .56, .32, 0]) body(track, 6.88 * r, 5.32 * r, 1.53 * r, 0);
  }
  if (m instanceof LayerMold) return factoryKey(m);
  for (const sign of [-1, 1]) {
    const pole = guideAxis.clone().addScaledVector(Y, sign * .171).normalize();
    guidePole(m, pole, track + .103);
  }
  turn(m, guideAxis, POM, [[9.44, 0], [9.44, 2.19], [9.63, 2.48], [10.55, 2.48],
    [10.93, 1.69], [12.64, 1.69], [13.2, 2.71]], 18);
}

function tensionHousing(m: Mold, n: Vector3, u: Vector3) {
  const cup = sections(m, n, u, POM);
  cup(11.45, 0, 0, 0, Math.PI);
  cup(11.45, 3.92, 3.92, 2.48, 2.75);
  cup(11.98, 4.58, 4.58, 2.6, 1.89);
  cup(17.62, 6.13, 6.13, 3.48, 1.77);
  cup(18.03, 6.06, 6.06, 3.4, .72);
  cup(18.22, 5.82, 5.82, 3.22, 0);
  cup(18.22, 0, 0, 0, 0);
  turn(m, n, GRAPHITE, [[18.19, 5.5], [18.39, 5.31], [18.39, 0]], 28);
  turn(m, n, TEAL, [[18.33, 4.92], [18.84, 4.92], [19, 4.7], [19, 3.1], [18.84, 2.97]], 12);
  for (let i = 0; i < 3; i++) {
    const offset = u.clone().multiplyScalar(3.81).applyAxisAngle(n, i * Math.PI * 2 / 3);
    turn(m, n, i ? SEAM : MAGNET, [[18.96, .39], [19.05, .34], [19.05, 0]], 10, offset);
  }
  // The socket remains visible through the four-way gap in an assembled cube.
  // Seat the hexagonal insert below the round head and recess the socket floor.
  turn(m, n, STEEL, [[18.26, 2.78], [19.11, 2.78], [19.35, 2.57],
    [19.35, 1.98], [19.19, 1.86], [19.19, 1.48]], 24);
  turn(m, n, STEEL, [[19.16, 1.78], [19.31, 1.78], [19.31, 1.46], [19.2, 1.31]], 6);
  turn(m, n, SEAM, [[19.2, 1.31], [18.72, 1.31], [18.72, 0]], 6);
}

export function pocketCore(m: Mold): void {
  if (m instanceof LayerMold) return factoryCore(m);
  // Six narrow spokes leave the hub and its oblique magnetic poles visible.
  const globe: [number, number][] = [];
  for (let i = 0; i <= 15; i++) {
    const angle = i * Math.PI / 15;
    globe.push([-4.86 * Math.cos(angle), 4.86 * Math.sin(angle)]);
  }
  turn(m, Y, TEAL, globe, 28);
  for (let i = 0; i < 3; i++) for (const sign of [-1, 1]) {
    const n = axes[i].clone().multiplyScalar(sign);
    turn(m, n, STEEL, [[4.02, 1.92], [5.7, 1.92], [6.05, 1.53], [11.6, 1.53]], 20);
    turn(m, n, GRAPHITE, [[9.52, 1.5], [9.52, 2.35], [10.72, 2.35], [11.51, 3.3]], 20);
    tensionHousing(m, n, axes[(i + 1) % 3]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const n = new Vector3(x, y, z).normalize();
    turn(m, n, TEAL, [[3.7, 2.16], [6.35, 2.16], [6.63, 1.91], [6.63, 1.59]], 18);
    turn(m, n, STEEL, [[6.42, 1.63], [6.71, 1.55], [6.71, 0]], 18);
  }
}

// Compare GAN251 ui (CN221206747U, figs. 10–11), WeiPo V5, QiYi M Pro
// and MGC2 Beta teardowns. Step spacing and plastic thickness are estimates.
function directMagnets(m: LayerMold) {
  return warriorShell(m.hw) || isSolarS2(m) || m.hw.id === '222-mgc2-beta' || m.hw.id.startsWith('222-weipo')
    || m.hw.id === '222-flare' || m.hw.id === '222-tengyun-plus' || m.hw.id === '222-yufeng'
    || m.hw.id === '222-solar' || m.hw.id === '222-mosheng' || isYuPo(m)
    || m.hw.id === '222-stellar' && m.hw.edition === 'ultra';
}

// DaYan's lubricant grooves are on each flat corner contact. Trace the
// two curved channels and the short notch at the tip around the seam.
function waveTrack(m: LayerMold, w: Vector3, u: Vector3, v: Vector3) {
  const h = half - m.plateDepth + .04;
  const normal = w.clone().negate();
  for (const [span, start, bend] of [[1.41, 1.95, .56], [4.33, 3.33, 1.07], [6.44, 5.15, 1.08]]) {
    let prev: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = (i / 10 - 1) * span;
      const y = Math.max(Math.abs(t) + .72, start - bend * Math.cos(t * .72));
      const g = i === 0 || i === 20 ? .56 : 1;
      const row = [-.38, -.24, .24, .38].map((s, j) => {
        const a = h - (y + s * g + t) / Math.SQRT2, b = h - (y + s * g - t) / Math.SQRT2;
        const outer = j === 0 || j === 3;
        const z = .34 * Math.max(a, b) / h - (outer ? .065 : .043);
        const p = u.clone().multiplyScalar(a).addScaledVector(v, b).addScaledVector(w, z);
        const n = normal.clone().addScaledVector(u, outer ? Math.sign(s) : 0)
          .addScaledVector(v, outer ? Math.sign(s) : 0).normalize();
        return m.vertex(p, n, outer ? LC.seam : LC.absBlack, outer ? .94 : .28);
      });
      if (prev.length) for (let k = 1; k < row.length; k++) {
        m.triangle(prev[k - 1], row[k - 1], row[k]);
        m.triangle(prev[k - 1], row[k], prev[k]);
      }
      prev = row;
    }
  }
}

// On the two Solar 2M finishes the lubricant channels overlap in rows.
// Clip each arc to the land between the spherical seat and the coloured
// lip. The pitch and depth are estimated from the UV side view.
function scaleChannels(m: LayerMold, w: Vector3, u: Vector3, v: Vector3) {
  const h = half - m.plateDepth + .04;
  const pitch = 4.2;
  for (let j = 0; j < 5; ++j) for (let i = -3; i <= 3; ++i) {
    const along = (i + (j % 2) / 2) * pitch;
    const depth = 1.72 + j * 2.94;
    let prev: number[] = [];
    for (let k = 0; k <= 10; ++k) {
      const a = (k - 5) * Math.PI / 12;
      const x = along + 2.17 * Math.sin(a), y = depth + 2.17 * Math.cos(a);
      const s = h - (y + x) / Math.SQRT2, t = h - (y - x) / Math.SQRT2;
      if (Math.max(s, t) > h - .16 || Math.min(s, t) < 6.22 || Math.hypot(s, t) < inside + .61) {
        prev = [];
        continue;
      }
      const radial = u.clone().multiplyScalar(-Math.cos(a - Math.PI / 4))
        .addScaledVector(v, -Math.cos(a + Math.PI / 4));
      const p = u.clone().multiplyScalar(s).addScaledVector(v, t)
        .addScaledVector(w, .34 * Math.max(s, t) / h - .04);
      const row = [-1, 0, 1].map(sign => {
        const normal = w.clone().negate().addScaledVector(radial, sign * .71).normalize();
        return m.vertex(p.clone().addScaledVector(radial, .095 * sign).addScaledVector(w, sign ? -.02 : 0),
          normal, sign ? LC.body : LC.post, sign ? .66 : .39);
      });
      if (prev.length) for (let l = 1; l < row.length; ++l) {
        m.triangle(prev[l - 1], row[l - 1], row[l]);
        m.triangle(prev[l - 1], row[l], prev[l]);
      }
      prev = row;
    }
  }
}

function factoryContact(m: LayerMold, w: Vector3, u: Vector3, v: Vector3) {
  const pole = u.clone().add(v).normalize().addScaledVector(w, .171).normalize();
  if (m.gan && !m.anchor && m.hw.id === '222-gan251-m' && m.hw.controls.magnet) slider(m, w, u, v);
  if (m.hw.id === '222-flare' && m.anchor) return flareSwitches(m, w, u, v);
  if (m.hw.id === '222-tengyun-plus') waveTrack(m, w, u, v);
  if (m.hw.id === '222-solar' && m.magnetic) scaleChannels(m, w, u, v);
  if (!m.magnetic || m.anchor) return;
  if (m.hw.id === '222-vin-v2') {
    // VIN2 V2 puts the four locators on each hidden edge. A small
    // steel receiver sits flush with the inside of each corner.
    turn(m, pole, LC.steel, [[20.26, 0], [20.26, 1.05], [20.51, 1.12]], 16);
  } else if (!directMagnets(m)) guidePole(m, pole.negate(), -20.22);
  else {
    // Two corner-to-corner discs behind each coloured edge, visible
    // through the milky contact skin when the halves are taken apart.
    const clear = m.hw.surface?.frameClear;
    for (const sign of [-1, 1]) {
      const flare = m.hw.id === '222-flare';
      const start = flare ? 16.28 : 16.68;
      const offset = flare ? 2.92 / Math.SQRT2 : 1.85;
      const center = u.clone().multiplyScalar(start + sign * offset)
        .addScaledVector(v, start - sign * offset);
      if (flare) {
        turn(m, w, LC.sleeveRed, [[.136, 0], [.136, 1.32], [.255, 1.46], [.52, 1.46]], 20, center);
        continue;
      }
      if (m.hw.id === '222-stellar') {
        // XY001, one pair per contact wall. The blue-grey outer ring
        // and a fine dark reveal surround a smaller silvery disc.
        turn(m, w, LC.sleeveBlue, [[.38, 1.06], [.218, 1.13], [.197, 1.48],
          [.249, 1.62], [.61, 1.63], [.83, 1.57]], 24, center);
        turn(m, w, LC.iron, [[.27, .88], [.23, 1.04], [.31, 1.15]], 24, center);
        turn(m, w, LC.steel, [[.219, 0], [.219, .84], [.29, .98], [1.75, .98]], 24, center);
        continue;
      }
      const plane = clear ? .244 : .46;
      turn(m, w, LC.steel, [[plane, 0], [plane, 1.36], [1.75, 1.36]], 20, center);
      if (clear) {
        const seat = m.hw.id === '222-yufeng' || m.hw.id === '222-solar' || clear251(m) ? LC.body : LC.seam;
        turn(m, w, seat, [[.29, 1.08], [.211, 1.14], [.223, 1.54], [.46, 1.63]], 20, center);
        turn(m, w, LC.shell, [[.39, 1.82], [.151, 1.67], [.151, 0]], 20, center);
      }
    }
  }
}

// Rounded three-sided retaining flange. Each lobe fits the groove under a
// neighbouring guide. The central face is recessed behind the outer rim.
function factoryHeel(m: LayerMold) {
  const numerical = m.hw.id === '222-gan251-v2';
  const warrior = warriorShell(m.hw);
  if ((m.hw.id === '222-solar' && m.magnetic) || m.hw.id === '222-mosheng' || numerical || warrior) {
    // T22002M, 7502A and GAN251 V2 all have a rounded triangular opening.
    // The keyed corner on the GAN carries the location pin in its centre.
    const tangent = new Vector3(2, -1, -1).normalize();
    const ends = [0, 1, 2].map(i => tangent.clone().applyAxisAngle(cornerAxis, Math.PI * 2 * i / 3));
    let last: number[] = [];
    // The Warrior has a flared, hollow triangular foot on a narrow stem.
    // Its rim sits below the curved shoulder of the adjacent hidden edge.
    const lip = warrior ? [
      [12.28, 0, 0, Math.PI], [12.11, 1.19, .5, -2.89], [11.71, 2.17, .81, -2.47],
      [10.13, 3.51, 1.29, -1.98], [9.84, 3.65, 1.32, -2.35], [9.74, 3.82, 1.37, Math.PI],
      [9.74, 4.68, 1.58, Math.PI], [9.89, 4.93, 1.66, 2.16], [10.09, 4.94, 1.68, Math.PI / 2],
      [10.54, 4.91, 1.65, 1.27], [10.83, 4.58, 1.51, .85], [12.8, 1.79, .72, .6],
      [13.39, 1.33, .66, 1.08], [17.82, 1.33, .66, Math.PI / 2], [18.65, 1.58, .69, 2.2],
      [20.83, 2.53, 1.14, 2.26], [21.24, 2.53, 1.14, Math.PI / 2], [21.24, 0, 0, 0],
    ] : [
      [11.23, 0, 0, Math.PI], [11.11, 1.67, .39, Math.PI], [8.49, 1.75, .41, -Math.PI / 2],
      [8.31, 1.87, .46, -2.17], [8.28, 3.81, 1.19, Math.PI], [8.42, 3.93, 1.29, 2.15],
      [8.66, 3.96, 1.34, Math.PI / 2], [9.92, 3.87, 1.32, Math.PI / 2], [10.4, 2.31, .93, 1.05],
      [11.33, 1.88, .74, .91], [16.72, 1.99, .84, 1.57], [17.95, 2.65, 1.27, 2.42], [20.57, 3.65, 1.96, 2.26],
    ];
    for (const [z, r, fillet, tilt] of lip) {
      const row = ends.flatMap(v => Array.from({ length: 9 }, (_, i) => {
        const n = v.clone().applyAxisAngle(cornerAxis, Math.PI * (i - 4) / 12);
        const p = cornerAxis.clone().multiplyScalar(z).addScaledVector(v, r).addScaledVector(n, fillet);
        return m.vertex(p, n.multiplyScalar(Math.sin(tilt)).addScaledVector(cornerAxis, Math.cos(tilt)), LC.body, .62);
      }));
      if (last.length) m.link(last, row);
      last = row;
    }
    if (numerical && m.anchor) {
      turn(m, cornerAxis, LC.body, [[5.46, 0], [5.46, .83], [5.78, 1.05], [11.51, 1.05]], 12);
      block(m, LC.body, cornerAxis.clone().multiplyScalar(7.61), cornerAxis, tangent, 3.32, 2.05, 1.53);
    }
    return;
  }
  if (m.hw.id === '222-yufeng') {
    // The 112 magnets are distributed over the contact faces (48), the
    // hidden runners and corner feet (24 + 24), and the eight core pairs.
    turn(m, cornerAxis, LC.body, [[5.81, 1.49], [5.81, 4.89], [5.92, 5.27], [6.23, 5.49],
      [7.09, 5.49], [7.27, 5.21], [7.71, 3.37], [7.93, 2.74], [15.14, 2.74],
      [15.7, 3.45], [17.31, 5.16], [18.16, 6.12], [19.98, 6.7]], 36);
    turn(m, cornerAxis, LC.body, [[5.78, 1.12], [5.71, 1.28], [5.73, 1.54], [5.91, 1.72]], 22);
    turn(m, cornerAxis, LC.pole, [[5.74, 0], [5.74, 1.11], [5.83, 1.23], [6.26, 1.23]], 22);
    for (const a of axes) {
      const seat = a.clone().projectOnPlane(cornerAxis).setLength(3.78);
      turn(m, cornerAxis, LC.body, [[5.72, .86], [5.68, .99], [5.73, 1.09], [5.93, 1.18]], 18, seat);
      turn(m, cornerAxis, LC.steel, [[5.64, 0], [5.64, .78], [5.7, .89], [6.42, .89]], 18, seat);
    }
    return;
  }
  if (m.hw.id === '222-tengyun-plus') {
    // The two blue rails in the TengYun Plus cutaway have small webs
    // between the lips. Their spacing here is taken from the visible arc.
    turn(m, cornerAxis, LC.body, [[8.19, 0], [8.19, 3.96], [8.29, 4.75], [8.56, 4.88],
      [9.54, 4.88], [9.61, 4.77], [10.21, 3.07], [10.72, 2.58], [16.26, 2.58],
      [17.11, 3.38], [18.24, 5.32], [19.22, 6.7], [20.65, 6.46]], 32);
    for (const z of [8.24, 9.46]) turn(m, cornerAxis, LC.rim, [[z, 4.73], [z, 5.41],
      [z + .061, 5.49], [z + .2, 5.49], [z + .28, 5.38], [z + .28, 4.69]], 32);
    const tangent = new Vector3(1, -1, 0).normalize();
    for (let i = 0; i < 22; i++) {
      const n = tangent.clone().applyAxisAngle(cornerAxis, Math.PI * i / 11);
      block(m, LC.rim, n.clone().multiplyScalar(5.11).addScaledVector(cornerAxis, 9),
        n, cornerAxis, 1.04, .29, .61);
    }
    return;
  }
  if (m.hw.id === '222-vin-v2') {
    // The one-piece corner in the VIN exploded view ends in a circular
    // foot. There is no three-lobe retainer or central socket on Lite.
    turn(m, cornerAxis, LC.body, [[8.11, m.core ? 1.49 : 0], [8.11, 4.54], [8.29, 4.92],
      [8.56, 5.12], [9.29, 5.09], [9.56, 4.89], [10.01, 3.71], [10.45, 2.69],
      [10.77, 2.36], [16.97, 2.36], [17.83, 2.73], [18.61, 3.38], [20.76, 5.31]], 32);
    if (m.core) {
      turn(m, cornerAxis, LC.green, [[8.51, 1.68], [7.98, 1.6], [7.94, 1.31], [8.53, 1.26]], 24);
      turn(m, cornerAxis, LC.pole, [[7.98, 0], [7.98, 1.2], [8.11, 1.32], [8.62, 1.32]], 24);
    }
    return;
  }
  const beta = m.hw.id === '222-mgc2-beta';
  const deep = m.hw.smart || m.hw.brand === 'MoYu' && m.core || m.hw.id === '222-qiyi-m-pro' && m.core;
  const h = deep ? 11.14 : beta ? 9.17 : 8.2;
  const a = new Vector3(2, -1, -1).normalize();
  const b = cornerAxis.clone().cross(a);
  const rays = Array.from({ length: 36 }, (_, i) => {
    const t = i * Math.PI / 18;
    return a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t))
      .multiplyScalar(.95 + .167 * Math.cos(3 * t) + .045 * Math.cos(6 * t));
  });
  const profile = [
    [h + .65, .86], [h + .65, 2.61], [h + .43, 3.36], [h + .15, 3.96],
    [h, 4.27], [h, 4.74], [h + .11, 4.93], [h + .31, 5.04],
    [h + 1.06, 4.99], [h + 1.56, 4.54], [h + 2.03, 2.68], [h + 2.39, 2.41],
    [17.14, 2.41], [17.97, 2.75], [18.56, 4.06], [20.46, 5.15],
  ];
  const rows = profile.map(([z, r]) => rays.map(d => d.clone().multiplyScalar(r).addScaledVector(cornerAxis, z)));
  for (let i = 1; i < rows.length; ++i) {
    const edge = (ring: Vector3[]) => ring.map((p, j) => {
      const tangent = ring[(j + 1) % ring.length].clone().sub(ring[(j + ring.length - 1) % ring.length]);
      const n = tangent.cross(rows[i][j].clone().sub(rows[i - 1][j])).normalize();
      return m.vertex(p, n, LC.body, .65);
    });
    m.link(edge(rows[i - 1]), edge(rows[i]));
  }
  for (let i = 0; i < 3; ++i) {
    const spoke = rays[i * 12].clone().normalize();
    const center = spoke.clone().multiplyScalar(3.69);
    turn(m, cornerAxis, LC.body, [[h + .14, .52], [h + .09, .68], [h + .16, .82], [h + .62, .9]], 14, center);
    turn(m, cornerAxis, LC.post, [[h + .25, 0], [h + .25, .54], [h + .15, .54]], 14, center, .39);
    if (beta) {
      const mid = cornerAxis.clone().multiplyScalar(h + .4);
      for (const sign of [-1, 1]) {
        const arm = spoke.clone().applyAxisAngle(cornerAxis, sign * .3);
        block(m, LC.body, mid.clone().addScaledVector(arm, 2.69), cornerAxis, arm, 2.46, .25, .64);
      }
    }
  }
  turn(m, cornerAxis, LC.body, [[h + .58, .81], [h - .04, .85], [h - .06, 1.48],
    [h + .01, 1.67], [h + .67, 1.85]], 24);
  if (m.core && !m.anchor) {
    const r = m.hw.edition.startsWith('leap') ? 1.91 : 1.36;
    const magnet = () => turn(m, cornerAxis, beta || m.hw.id === '222-weipo-v5' ? LC.seam : LC.pole,
      [[h - .16, 0], [h - .16, r - .09], [h - .05, r], [h + .46, r]], 24);
    if (m.gan) m.moving('magnet', cornerAxis, magnet);
    else magnet();
  } else {
    turn(m, cornerAxis, LC.post, [[h + .56, 0], [h + .56, .84], [h + .38, .9]], 18, undefined, .33);
    if (m.anchor && m.gan) {
      // This is the fixed corner. The location key has no magnetic selector.
      block(m, LC.body, cornerAxis.clone().multiplyScalar(h - .87), cornerAxis, a, 3.46, 2.26, 2.39);
    }
  }
}

function factoryKey(m: LayerMold) {
  const beta = m.hw.id === '222-mgc2-beta';
  if (m.magnetic && !directMagnets(m)) for (const sign of [-1, 1]) {
    const pole = guideAxis.clone().addScaledVector(Y, sign * .171).normalize();
    guidePole(m, pole, track + .103);
  }
  const start = m.hw.smart || m.hw.brand === 'MoYu' || m.hw.id === '222-qiyi-m-pro' ? 11.01 : 8.18;
  const material = beta ? LC.cam : LC.body;
  if (m.hw.id === '222-warrior' || m.hw.id === '222-gan251-v2') {
    // The shorter button clears the adjacent broad corner lip.
    const z = m.hw.edition === 'black' ? 10.28 : 8.59;
    turn(m, guideAxis, material, [[z, 0], [z, 1.68], [z + .16, 1.82],
      [z + .84, 1.82], [z + 1.12, 1.44], [12.45, 1.44], [13.26, 2.66]], 20);
    return;
  }
  if (m.hw.id === '222-mosheng') {
    // The inner lips at the ends of the double feet are hollow. The
    // broader outside profile follows the white keeper in the cutaway.
    const pad = sections(m, guideAxis, guideCross, LC.body);
    pad(11.92, 0, 0, 0, Math.PI);
    pad(11.92, 1.12, .85, .72, Math.PI);
    pad(8.37, 1.37, 1.08, .84, -Math.PI / 2);
    pad(8.21, 1.47, 1.19, .93, -2.5);
    pad(8.21, 2.64, 1.91, 1.54, Math.PI);
    pad(8.42, 2.84, 2.11, 1.73, 2.12);
    pad(9.52, 2.84, 2.11, 1.73, Math.PI / 2);
    pad(9.85, 2.21, 1.62, 1.43, .82);
    pad(12.59, 2.21, 1.62, 1.43, Math.PI / 2);
    pad(13.29, 2.92, 2.41, 1.63, 2.35);
    return;
  }
  turn(m, guideAxis, material, [[start, 0], [start, 2.02], [start + .16, 2.23],
    [start + .96, 2.23], [start + 1.32, 1.71], [12.45, 1.71], [13.26, 2.66]], 20);
  if (beta && m.core) {
    const plate = sections(m, guideAxis, guideCross, LC.cam);
    plate(7.88, 2.01, 1.53, .69, Math.PI);
    plate(8.08, 2.23, 1.69, .72, Math.PI / 2);
    plate(9.39, 2.23, 1.69, .72, Math.PI / 2);
    plate(9.56, 2.03, 1.5, .72, .19);
    turn(m, guideAxis, LC.pole, [[7.69, 0], [7.69, 1.17], [8.05, 1.17]], 18);
  }
  if (m.hw.id === '222-vin-v2' || m.hw.id === '222-tengyun-plus') {
    // A transverse pair faces the cams on the two adjacent centres.
    for (const sign of [-1, 1]) {
      const up = guideCross.clone().multiplyScalar(sign);
      const center = guideAxis.clone().multiplyScalar(17.16);
      if (m.hw.id === '222-vin-v2') {
        turn(m, up, LC.body, [[5.72, 1.67], [6.39, 1.67], [6.56, 1.54], [6.56, 1.29]], 18, center);
        turn(m, up, LC.pole, [[5.76, 1.3], [6.55, 1.26], [6.55, 0]], 18, center);
      } else {
        // The magnets stay under the sealed shell, even at the rolled edge.
        turn(m, up, LC.pole, [[4.12, 1.15], [5.29, 1.14], [5.29, 0]], 16, center);
      }
    }
  }
}

// The red 1–3 scale is fixed to a square base. Only the inner collar
// and its pointers move clockwise when the magnetic pull is reduced.
function tengYunDial(m: LayerMold) {
  const z = 18.71, ink = LC.sleeveRed;
  const plate = sections(m, Z, X, LC.body);
  plate(18.38, 5.19, 5.19, 2.32, Math.PI / 2);
  plate(z - .09, 5.11, 5.11, 2.23, .92);
  plate(z, 4.94, 4.94, 2.17, .21);
  plate(z, 3.41, 3.41, 3.41, 0);
  plate(z - .16, 3.34, 3.34, 3.34, -.77);
  for (let i = -1; i <= 1; i++) {
    const a = i * Math.PI / 4;
    printDial(m, ink, String(i + 2), a, i ? 4.47 : 4.14, z + .03, 1.07);
  }
  for (let i = 1; i <= 3; i++) {
    const mid = i * Math.PI / 2;
    for (let j = 0; j < 12; j++) {
      const a = mid + (j - 5.5) * .077;
      block(m, ink, radial(a, 4.34, z + .01), Z, radial(a, 1), .18, .39, .051);
    }
    const end = mid + .43;
    for (const d of [-1, 1]) {
      block(m, ink, radial(end, 4.34 + .135 * d, z + .04), Z, radial(end - d * .78, 1), .55, .17, .04);
    }
  }
  m.moving('magnet', Z, () => {
    turn(m, Z, LC.body, [[18.15, 2.57], [18.15, 3.24], [18.94, 3.24],
      [19.11, 3.15], [19.11, 2.75], [18.89, 2.63], [18.28, 2.63]], 32);
    for (let i = 0; i < 4; i++) {
      const a = (i - .5) * Math.PI / 2;
      const point = (t: number, r: number) => m.vertex(radial(t, r, 19.13), Z, ink, 1);
      const radius = i ? 3.16 : 3.45;
      m.triangle(point(a - .103, 2.77), point(a + .103, 2.77), point(a, radius));
    }
    for (const sign of [-1, 1]) turn(m, X.clone().multiplyScalar(sign), LC.pole,
      [[3.66, 1.39], [4.24, 1.32], [4.24, 0]], 16, new Vector3(0, 0, 16.46));
  });
}

function isYuPo(m: LayerMold) {
  return m.hw.id === '222-yupo-ii';
}

// The YuPo II M teardown shows four open wells between the straight
// ribs, with the spring hidden in a round boss flush with the square rim.
function yuPoHousing(m: LayerMold) {
  turn(m, Z, LC.hub, [[2.52, 1.94], [7.14, 1.94], [7.39, 1.62], [7.39, .92]], 20);
  turn(m, Z, LC.steel, [[7.14, .91], [17.5, .91], [17.5, 0]], 18);
  const cup = sections(m, Z, X, LC.body);
  cup(11.54, 1.16, 1.16, 1.16, Math.PI);
  cup(11.54, 3.35, 3.35, 2.67, Math.PI);
  cup(12.21, 4.59, 4.59, 2.34, 2.13);
  cup(17.92, 5.95, 5.95, 2.19, 1.71);
  cup(18.16, 5.88, 5.88, 2.13, .68);
  cup(18.26, 5.73, 5.73, 2.01, .08);
  cup(18.26, 5.53, 5.53, 1.84, -.14);
  cup(18.07, 5.37, 5.37, 1.72, -1.25);
  cup(12.84, 4.02, 4.02, 1.89, -1.74);
  cup(12.55, 3.69, 3.69, 1.86, -.52);
  cup(12.55, 1.18, 1.18, 1.18, 0);
  for (const n of [X, Y]) for (const sign of [-1, 1]) {
    // The bases follow the draft of the inside wall.
    const origin = n.clone().multiplyScalar(3.48 * sign);
    const rib = sections(m, Z, n, LC.body, origin);
    rib(12.42, .64, .34, .19, 1.78);
    origin.copy(n).multiplyScalar(4.19 * sign);
    rib(17.98, 1.31, .32, .17, 1.78);
    rib(18.17, 1.27, .23, .14, .35);
    rib(18.17, 0, 0, 0, 0);
  }
  turn(m, Z, LC.body, [[12.29, 3.01], [18.37, 3.01], [18.53, 2.88], [18.53, 2.56],
    [12.88, 2.56], [12.69, 2.28], [12.69, 1.13]], 28);
  spring(m, 12.89, 17.62, 2.12, .18);
  screw(m, 18.64, 2.42);
}

function pocketAdjuster(m: LayerMold) {
  const { controls, id } = m.hw;
  if (isYuPo(m)) return yuPoHousing(m);
  if (id === '222-yufeng') {
    // The flat centre has a recessed cross head with the spring visible
    // through the four relieved pockets around the screw boss.
    turn(m, Z, LC.hub, [[4.02, 2.06], [6.19, 2.06], [6.51, 1.86], [6.51, .92]], 20);
    turn(m, Z, LC.steel, [[6.28, .91], [17.52, .91], [17.52, 0]], 18);
    const cup = sections(m, Z, X, LC.body);
    cup(11.78, 1.21, 1.21, 1.21, Math.PI);
    cup(11.78, 3.17, 3.17, 2.6, Math.PI);
    cup(12.14, 4.56, 4.56, 2.61, 2.53);
    cup(12.53, 5.13, 5.13, 2.47, 1.95);
    cup(13.95, 5.13, 5.13, 2.47, 1.62);
    cup(14.24, 5.01, 5.01, 2.29, .65);
    cup(14.24, 4.43, 4.43, 2.24, -.15);
    cup(12.91, 4.28, 4.28, 2.22, -1.39);
    cup(12.87, 1.17, 1.17, 1.17, 0);
    turn(m, Z, LC.body, [[12.68, 3.05], [18.45, 3.05], [18.61, 2.9], [18.61, 2.58],
      [13.28, 2.58], [13.05, 2.46], [13.05, 1.13]], 26);
    for (const n of [X, Y]) for (const sign of [-1, 1]) {
      block(m, LC.body, n.clone().multiplyScalar(3.6 * sign).addScaledVector(Z, 13.4), Z, n, 1.57, .45, 1.22);
    }
    spring(m, 13.24, 17.72, 2.16, .17);
    screw(m, 18.61, 2.48);
    return;
  }
  const gan = m.gan, ui = id === '222-gan251-ui';
  const clear = clear251(m);
  const swing = id === '222-tengyun-plus';
  // The Phillips head can be seen at the four rounded corners, but must
  // stay underneath their spherical running surface during a turn.
  const raised = id === '222-warrior' && m.hw.edition === 'black';
  // Leave .34 mm for one full turn of screw lift.
  const warriorTop = 19.76;
  const depth = gan ? 16.63 : 15.1;
  const base = m.hw.smart ? 10.49 : m.core && (m.hw.brand === 'MoYu' || id === '222-qiyi-m-pro') ? 10.36 : 7.14;
  if (!m.hw.smart) {
    const post = gan && id !== '222-gan251-v2' ? LC.glass : id === '222-qiyi-m-pro' ? LC.nut : LC.hub;
    if (hasWingCore(m)) {
      turn(m, Z, post, [[.72, 1.58], [2.2, 1.55], [5.75, 1.27], [6.59, 1.35],
        [base, 1.17], [base, 1.02]], 12);
    } else turn(m, Z, post, [[2.47, 2.08], [base - .17, 2.08], [base, 1.84], [base, 1.02]], 20);
    // Stop the shaft below the floor of the countersunk cross.
    const end = raised ? warriorTop - 1.1 : gan ? 18.74 : id === '222-vin-v2' ? 17.79 : 18.19;
    turn(m, Z, gan ? post : LC.steel, [[base - .33, 1.03], [end, 1.03], [end, 0]], 20);
  }
  // Expose the shaft below the cup and leave room for the triangular
  // corner skirt. The Warrior and MoSheng show a steel screw here.
  if (clear) {
    turn(m, Z, LC.frost, [[base + .16, 1.12], [base + .16, 1.82], [base + .62, 2.03],
      [10.63, 2.03], [11.21, 2.89], [11.71, 3.78], [12.19, 3.86]], 24);
  } else if (id !== '222-mosheng' && id !== '222-warrior' && id !== '222-gan251-v2') {
    turn(m, Z, LC.body, [[base + .12, 1.23], [base + .12, 2.76], [base + .51, 3.38],
      [11.67, 3.38], [11.96, 4.11], [12.28, 4.02]], 24);
  } else if (!warriorShell(m.hw)) {
    turn(m, Z, LC.body, [[11.71, 1.16], [11.71, 2.91], [12.27, 3.61]], 20);
  }
  const cup = sections(m, Z, X, LC.body);
  if (warriorShell(m.hw)) {
    // Recess the underside above the path of the three-sided flange.
    cup(12.76, 1.11, 1.11, 1.11, Math.PI);
    cup(12.76, 2.96, 2.96, 1.86, Math.PI);
    cup(12.93, 3.82, 3.82, 2.21, 2.64);
    cup(13.29, 4.45, 4.45, 2.24, 1.93);
  } else {
    cup(11.86, 2.75, 2.75, 1.86, Math.PI);
    cup(11.99, 4.03, 4.03, 2.21, 2.64);
    cup(12.55, 4.65, 4.65, 2.24, 1.93);
  }
  cup(17.82, 5.61, 5.61, 2.57, 1.74);
  cup(18.41, 5.52, 5.52, 2.53, .69);
  cup(18.55, 5.32, 5.32, 2.35, .12);
  cup(18.55, 4.96, 4.96, 3.75, 0);
  cup(18.32, 4.73, 4.73, 4.45, -1.13);
  cup(15.66, 4.53, 4.53, 4.32, -1.53);
  cup(depth - .43, 3.69, 3.69, 3.69, -1.22);
  cup(depth - .43, 1.62, 1.62, 1.62, 0);
  turn(m, Z, LC.steel, [[depth - .42, 1.45], [depth - .42, 3.54],
    [depth - .29, 3.61], [depth - .17, 3.46], [depth - .17, 1.45]], 24);
  spring(m, depth + .02, raised ? warriorTop - 1.29 : gan ? 18.26 : 18.36, 2.17, gan ? .165 : .19);
  if (ui) {
    numberedRing(m, 'tension', 18.72, 3.17, 4.6, LC.cap, LC.ink);
    numberedRing(m, 'travel', 19.26, 1.61, 3.37, LC.cap, LC.ink);
    turn(m, Z, LC.body, [[19.06, 1.39], [19.21, 1.55], [19.32, 1.46],
      [19.32, .93], [19.27, .8], [18.98, .8]], 24);
  } else if (id === '222-gan251-v2') {
    // GAN's disassembly view shows three green grips around a frosted
    // numerical nut. The centre is a plain keyed boss, with no magnet.
    m.moving('travel', Z, () => {
      turn(m, Z, LC.glass, [[16.99, 2.65], [16.99, 4.12], [17.3, 4.42], [18.88, 4.42],
        [19.15, 4.21], [19.15, 2.39], [18.9, 2.19], [18.45, 2.19], [18.34, 2.63], [16.99, 2.65]], 12);
      turn(m, Z, LC.frost, [[18.39, 1.05], [18.39, 2.41], [19.12, 2.41], [19.26, 2.2],
        [19.26, 1.4], [19.08, 1.24], [18.4, 1.24]], 20);
      for (let i = 0; i < 3; i++) {
        const along = X.clone().applyAxisAngle(Z, i * Math.PI * 2 / 3);
        const center = Z.clone().multiplyScalar(19.14).addScaledVector(along, 3.57);
        block(m, LC.sleeveGreen, center, Z, along, .39, 1.84, .14);
      }
      turn(m, Z, LC.body, [[18.68, 1.27], [19.28, 1.19], [19.32, 1.03], [19.32, 0]], 8);
    });
  } else if (gan) {
    const windowed = id === '222-gan251-m';
    m.moving('nut', Z, () => {
      const bore = windowed ? 3.19 : 1.61;
      turn(m, Z, LC.frost, [[16.94, 2.74], [16.94, 4.04], [17.26, 4.41], [18.81, 4.41],
        [19.24, 4.05], [19.24, bore], [18.53, bore], [18.53, 2.74], [16.94, 2.74]], 8);
      if (windowed) turn(m, Z, LC.frost, [[18.82, .91], [19.02, .94], [19.11, .86],
        [19.11, 0]], 8, undefined, .98);
    });
    m.moving('travel', Z, () => {
      if (windowed) return clearNut(m);
      for (const sign of [-1, 1]) block(m, LC.ink, new Vector3(0, sign * 2.14, 19.28), Z, X, .91, 1.22, .09);
      turn(m, Z, LC.seam, [[18.75, 1.19], [19.29, 1.09], [19.29, 0]], 8);
    });
  } else {
    if (swing) {
      tengYunDial(m);
    } else if (id === '222-weipo-v5-ai') {
      numberedRing(m, 'tension', 18.71, 3.72, 4.69, LC.body, LC.ink);
    } else if (controls.tension) {
      numberedRing(m, 'tension', 18.88, 2.94, 4.6, LC.body, LC.ink);
    }
    if (id === '222-weipo-v5-ai') {
      // Blue keyed plug visible through the four yellow corners. The eight
      // clicks belong to the surrounding ring, not to an adjustable screw.
      turn(m, Z, LC.seam, [[18.18, 3.45], [19.02, 3.72], [19.1, 3.66], [19.1, 3.35]], 44);
      screw(m, 19.33, 3.46, LC.body);
    } else if (id === '222-vin-v2') {
      // The Phillips fastener stays put while the numbered collar moves.
      screw(m, 19.01, 2.56);
      for (const axis of [X, Y]) for (const sign of [-1, 1]) {
        const n = axis.clone().multiplyScalar(sign);
        turn(m, n, LC.steel, [[4.89, 1.24], [5.58, 1.19], [5.58, 0]], 16, new Vector3(0, 0, 16.73));
      }
    } else if (raised) {
      screw(m, warriorTop, 2.42);
    } else if (controls.screw || !controls.tension || id === '222-qiyi-m-pro') screw(m, 19.37, 2.49);
    else turn(m, Z, LC.cap, [[18.58, 2.53], [19.12, 2.53], [19.21, 2.36], [19.21, 1.57]], 12);
  }
}

function factoryCore(m: LayerMold) {
  const { id } = m.hw;
  const beta = id === '222-mgc2-beta';
  const moyu = id === '222-weipo-v5';
  const qiyi = id === '222-qiyi-m-pro';
  if (m.hw.smart) m.smartHub();
  else {
    const globe = m.core && (moyu || qiyi);
    const radius = globe ? 9.89 : qiyi ? 3.09 : id === '222-yufeng' ? 5.18 : 4.32;
    const plastic = LC.hub;
    if (m.core) {
      const r = (m.hw.edition.startsWith('leap') ? 2.5 : 1.5) * m.scale;
      const d = globe ? 10.26 : beta ? 8.73 : id === '222-yufeng' ? 5.26 : 7.65;
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
        const axis = new Vector3(x, y, z).normalize();
        if (m.gan && x < 0 && y < 0 && z < 0) {
          turn(m, axis, plastic, [[radius - .82, 1.97], [d - .4, 1.98],
            [d, 1.62], [d, .84], [d - .62, .84]], 18);
          continue;
        }
        if (id === '222-yufeng') {
          turn(m, axis, LC.body, [[4.79, 1.42], [5.22, 1.37], [5.33, 1.24], [5.33, 1.05]], 20);
          turn(m, axis, x * y * z > 0 ? LC.seam : LC.steel,
            [[4.92, 1.09], [5.33, 1.09], [5.37, .96], [5.37, 0]], 20);
          continue;
        }
        if (id === '222-vin-v2') {
          turn(m, axis, plastic, [[radius - 1.46, 2.19], [d - 1.18, 2.09], [d - .99, 1.83], [d - .99, 1.43]], 22);
          turn(m, axis, LC.green, [[d - 1.16, 1.68], [d - .15, 1.68], [d, 1.53], [d, 1.32], [d - .61, 1.32]], 22);
          turn(m, axis, LC.pole, [[d - .91, 1.33], [d - .07, 1.33], [d, 1.23], [d, 0]], 22);
          continue;
        }
        if (clear251(m)) {
          turn(m, axis, LC.glass, [[radius - 1.32, r + .27], [d - 1.45, r + .54],
            [d - .61, r + .49], [d - .16, r + .32], [d + .08, r + .03],
            [d + .11, r - .24], [d + .11, 0]], 20);
        } else turn(m, axis, qiyi ? LC.nut : plastic, [[radius - 1.31, r + .48], [d - .52, r + .41], [d - .27, r + .36],
          [d - .14, r + .22], [d - .14, r], [d - .54, r]], 24);
        turn(m, axis, LC.pole, [[d - .79, r], [d - .07, r], [d, r - .12], [d, 0]], 24);
      }
      if (moyu) for (let k = 0; k < 3; ++k) for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const axis = axes[(k + 1) % 3].clone().multiplyScalar(a).addScaledVector(axes[(k + 2) % 3], b).normalize();
        turn(m, axis, LC.seam, [[8.92, 1.23], [9.72, 1.23], [9.72, 0]], 16);
      }
    }
    if (hasWingCore(m)) wingSpider(m);
    else sphere(m, plastic, radius, undefined, 36);
    if ((qiyi || id === '222-flare' || isYuPo(m) || id === '222-mosheng') && !globe) hubBraces(m, 6.19);
    if (globe) turn(m, Y, plastic, [[-.14, radius - .04], [-.09, radius + .075],
      [.09, radius + .075], [.14, radius - .04]], 48);
  }
  for (const n of facePoles) m.along(n, () => pocketAdjuster(m));
  if (id === '222-weipo-v5-ai') chargingCup(m, LC.body);
}
