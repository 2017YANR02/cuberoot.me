import { localFace, type Face } from './space-shanghai-block';
import { both, club, drumRadius, pi, roof, street, type Merchants } from './space-shanghai-merchants-tower-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const facets = 64;
const radial = (i: number, r: number, y: number): Vec3 =>
  [r * Math.sin(i * pi * 2 / facets), y, r * Math.cos(i * pi * 2 / facets)];

// Each tier has its own projection. In particular the dark gap below the
// cone is recessed, leaving the silver cowl and cleaning rail in silhouette.
function course(mat: Members, y: number, r: number, top: number, upper = r) {
  for (let i = 0; i < facets; i++)
    mat.quad(radial(i + 1, r, y), radial(i + 1, upper, top), radial(i, upper, top), radial(i, r, y),
      i, 38.024, i + 1, 38.976);
}

function rotunda({ m, cylinder }: Merchants) {
  cylinder(m.silver, 0, (club + roof) / 2, 0, drumRadius + .032, club - roof, facets);
  const sill = club + .28, lintel = club + 3.82;
  course(m.opaque, club, drumRadius, sill);
  course(m.white, sill, drumRadius - .068, club);
  course(m.glass, sill, drumRadius, lintel);
  course(m.opaque, lintel, drumRadius, 148.81);
  course(m.silver, 148.81, drumRadius, 148.95, 15.84);
  course(m.silver, 148.95, 15.84, 150.31);
  course(m.steel, 150.31, 15.84, 150.42, 14.99);
  course(m.jade, 150.42, 14.99, 152.91);
  course(m.silver, 152.91, 14.99, 153.74);
  course(m.steel, 153.74, 14.99, 153.79, 13.21);
  course(m.vent, 153.79, 13.21, 155.36);
  course(m.ink, 155.36, 13.21, 155.47, 12.66);
  for (let i = 0; i < facets; i++) {
    m.steel.strut(radial(i, drumRadius - .044, sill), radial(i, drumRadius - .044, lintel), .091);
    m.ink.strut(radial(i, 14.979, 150.39), radial(i, 14.979, 152.96), .072);
    if (!(i % 2)) m.steel.strut(radial(i, 14.72, 153.754), radial(i, 14.72, 154.85), .066);
    for (const y of [154.27, 154.829]) m.steel.strut(radial(i, 14.72, y), radial(i + 1, 14.72, y), .049);
  }
  // The lower stainless handrail and floor are separate from the glass.
  cylinder(m.cream, 0, club + .009, 0, drumRadius - .057, .018, facets);
  cylinder(m.white, 0, lintel + .109, 0, drumRadius - .024, .234, facets);
  for (const y of [club + .292, club + 1.017, lintel - .045]) {
    for (let i = 0; i < facets; i++) {
      m.steel.strut(radial(i, drumRadius - .105, y), radial(i + 1, drumRadius - .105, y), .061);
    }
  }
}

function truss({ m }: Merchants, f: Face) {
  // The abutments splay out towards the ends of the two inclined chords.
  const leg = (y: number, inner: number, outer: number, w: number) =>
    [f(-w, y, inner), f(w, y, inner), f(w, y, outer), f(-w, y, outer)];
  const rings = [leg(roof - .03, 15.8, 18.67, 1.46), leg(151.3, 15.8, 18.67, 1.46),
    leg(154.163, 15.72, 19.53, 1.978)];
  for (let i = 0; i < 2; i++) {
    const a = rings[i], b = rings[i + 1];
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4;
      m.silver.quad(a[j], b[j], b[next], a[next]);
    }
  }
  const top = rings[2];
  m.steel.quad(top[0], top[3], top[2], top[1]);
  m.steel.chain(top, .143, 4, true);
  for (const s of both) {
    m.glow.quad(f(1.33 * s, roof, 18.684), f(1.33 * s, 151.3, 18.684),
      f(1.14 * s, 151.3, 18.684), f(1.14 * s, roof, 18.684));
  }

  // Open web space truss with a pair of vertical Warren webs and braces
  // running diagonally through the upper plane. The cone remains visible.
  const chord = (s: number, i: number, upper: boolean) => {
    const t = i / 9, lift = upper ? 1.93 - .76 * t : 0;
    return f(s * (.932 - .627 * t), 153.64 + 14.27 * t + lift, 17.88 - 16.97 * t);
  };
  for (const s of both) {
    for (const high of [false, true]) m.strut.strut(chord(s, 0, high), chord(s, 9, high), .177, 6);
    for (let i = 0; i < 9; i++) {
      m.strut.strut(chord(s, i, i % 2 === 0), chord(s, i + 1, i % 2 !== 0), .116, 6);
    }
    for (const i of [0, 9]) m.strut.strut(chord(s, i, false), chord(s, i, true), .154, 6);
    m.glow.strut(chord(s, 0, true), chord(s, 9, true), .205, 6);
  }
  for (let i = 0; i <= 9; i++) {
    m.strut.strut(chord(-1, i, true), chord(1, i, true), .114, 6);
    if (i === 9) break;
    const s = i % 2 ? 1 : -1;
    m.steel.strut(chord(s, i, true), chord(-s, i + 1, true), .088);
  }
}

function spire({ m, cylinder }: Merchants) {
  course(m.silver, 155.47, 12.66, 166.94, .995);
  course(m.glow, 155.48, 12.696, 166.95, 1.031);
  for (let i = 0; i < facets; i++) m.steel.strut(radial(i, 12.691, 155.474), radial(i, 1.026, 166.945), .087);
  // Structural spire to 186 m above the apron, including the tip beacon.
  cylinder(m.grey, 0, 168.51, 0, 1.034, 3.28, 24, 1.261);
  for (const y of [167.18, 168.38, 169.58, 170.116])
    cylinder(m.gold, 0, y, 0, 1.33 - .057 * (y - 167), .218, 24);
  cylinder(m.strut, 0, 174.154, 0, .279, 8.06, 12, .48);
  cylinder(m.strut, 0, 181.338, 0, .146, 6.34, 10, .253);
  cylinder(m.steel, 0, 185.225, 0, .057, 1.469, 8, .089);
  cylinder(m.red, 0, street + 185.865, 0, .127, .27, 10);
  for (const y of [170.36, 173.1, 175.79, 178.199, 181.24, 184.5])
    cylinder(m.steel, 0, y, 0, .556 - (y - 170) * .024, .107, 12);
}

function machinery({ m, rect }: Merchants, f: Face) {
  // Compact cooling plant stays clear of the drum and of the splay feet.
  for (const s of both) {
    rect(m.grey, f, 9.94 * s, roof + .197, 20.17, 5.84, .394, 3.46);
    rect(m.vent, f, 9.94 * s, roof + .881, 20.17, 5.433, 1.034, 2.91);
    rect(m.steel, f, 9.94 * s, roof + 1.43, 20.17, 5.487, .109, 2.965);
    for (const u of [8.619, 11.261]) {
      const c = u * s;
      const p = (n: number, r: number) =>
        f(c + r * Math.cos(n * pi / 10), roof + 1.51, 20.17 + r * Math.sin(n * pi / 10));
      for (let i = 0; i < 20; i++) {
        m.ink.triangle(f(c, roof + 1.495, 20.17), p(i + 1, 1.045), p(i, 1.045));
        if (!(i % 4)) m.steel.triangle(p(i, .13), p(i + 2, .97), p(i + 1, .91));
        m.steel.strut(p(i, 1.071), p(i + 1, 1.071), .069);
      }
    }
  }
}

export function crown(k: Merchants) {
  rotunda(k);
  for (let i = 0; i < 4; i++) truss(k, localFace(0, 0, (i + .5) * pi / 2));
  for (const s of both) machinery(k, localFace(0, 0, s * pi / 2));
  spire(k);
}
