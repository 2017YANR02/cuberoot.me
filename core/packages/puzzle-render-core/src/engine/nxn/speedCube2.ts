import { Vector3 } from 'three';
import { axes, speedDimensions, GRAPHITE, MAGNET, type Mold, PAD, POM, SEAM, STEEL, TEAL, turn, Y } from './speedMold';

// The 51 mm pocket cube hides twelve unpainted runners and six small fixed
// tension housings under the spherical backs of the eight exposed corners.
// Layout references: GAN 251 M exploded views and CN221846022U, fig. 5.
// Dimensions in mm are visual estimates, with clearance for the moving parts.
const { half, cap, corner: radius } = speedDimensions[2];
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
  const h = shellSeat, low = .34;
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
  for (let j = 0; j <= 8; j++) sweep(j / 8, .47, inside, 0, POM);
  for (let j = 1; j <= 3; j++) {
    const a = j * Math.PI / 6;
    sweep(1, .47 * (1 - Math.sin(a)), inside + .44 * (1 - Math.cos(a)), a, POM);
  }
  prev = [];
  sweep(1, 0, inside + .44, Math.PI / 2, PAD);
  sweep(1, 0, 0, Math.PI / 2, PAD);
  sweep(0, 0, 0, Math.PI, PAD);
}

// A small adjustment window between the two painted flanks. The underlying
// slider is recessed relative to the parting plane so opposite pieces clear it.
function slider(m: Mold, w: Vector3, u: Vector3, v: Vector3) {
  const axis = w.clone().negate(), along = u.clone().sub(v).normalize();
  const center = u.clone().add(v).multiplyScalar(16.78);
  const bed = sections(m, axis, along, GRAPHITE, center);
  bed(-.35, 3.48, 1.08, .5, Math.PI / 2);
  bed(-.201, 3.4, 1, .44, .64);
  bed(-.201, 0, 0, 0, 0);
  const key = sections(m, axis, along, TEAL, center.clone().addScaledVector(along, 1.73));
  key(-.205, 1.46, .83, .39, Math.PI / 2);
  key(-.15, 1.36, .73, .31, .45);
  key(-.15, 0, 0, 0, 0);
  turn(m, axis, MAGNET, [[-.21, .67], [-.18, .64], [-.18, 0]], 14, center.addScaledVector(along, -2.25));
}

function guidePole(m: Mold, n: Vector3, face: number) {
  turn(m, n, POM, [[face - .38, 1.87], [face - .11, 1.87], [face, 1.75],
    [face, 1.42], [face - .08, 1.36]], 16);
  turn(m, n, MAGNET, [[face - .14, 1.39], [face - .022, 1.31], [face - .022, 0]], 16);
}

export function pocketCorner(m: Mold): void {
  for (let i = 0; i < 3; i++) {
    const w = axes[i], u = axes[(i + 1) % 3], v = axes[(i + 2) % 3];
    cornerSector(m, w, u, v);
    slider(m, w, u, v);
    const pole = u.clone().add(v).normalize().addScaledVector(w, .171).normalize();
    guidePole(m, pole.negate(), -20.22);
  }
  // A single broad retaining skirt fits behind the runner, with a magnet
  // facing one of the eight diagonal ports in the central hub.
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
  for (const r of [.78, .56, .32, 0]) body(track, 6.88 * r, 5.32 * r, 1.53 * r, 0);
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
