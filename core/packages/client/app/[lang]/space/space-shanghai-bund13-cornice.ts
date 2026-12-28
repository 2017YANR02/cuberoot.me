import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, onFace, panel, ribbon, type Face, type Plan } from './space-shanghai-block';

// Customs House. Shanghai Daily's 2025 front view and Acred's oblique
// show five broad brackets at each end, nine across the recessed centre.
// Keep the 42 existing bronze tablets on their own finer pitch. The warm
// edge over a dark soffit follows DvTor8303's 2026-04-17 night view.
export function customsCornice(site: ReturnType<typeof block>, f: Face, authored: boolean) {
  const { g, finish } = site;
  const granite = heritageFinish(finish('frieze ground', 0xb8aa95, .029, .81, .16), 'granite');
  const stone = heritageFinish(finish('bracket stone', 0xd2c5af, .022, .76, .29), 'trim');
  const wash = heritageFinish(finish('lit cornice edges', 0xd7bb8e, .034, .71, .78), 'trim');
  const section = (left: number, right: number, profile: Plan, mat: THREE.Material) => {
    const shape = new THREE.Shape(profile.map(p => new THREE.Vector2(...p)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: right - left, bevelEnabled: false });
    onFace(g, (d, y, u = 0) => f(right - u, y, d), geo, mat);
  };

  if (authored) {
    // Old reeds start at d=.862 but the underlying bed varies from .2
    // to .87. Rake the bed with the reeds so they meet it along their run.
    section(-18.93, 18.93, [
      [.102, 29.142], [.449, 29.142], [.874, 29.249], [.891, 29.307],
      [.945, 29.752], [.922, 29.791], [.922, 30.379], [.102, 30.379],
    ], granite);
    section(-18.971, 18.971, [
      [.143, 29.094], [.617, 29.094], [.953, 29.178], [.953, 29.242], [.143, 29.242],
    ], wash);
    for (let i = 0; i < 42; i++) {
      const x = -18.05 + 36.1 * i / 41;
      // Support the inner frame behind its original 1.018 m front edge.
      panel(g, f, [.463, .409, .085], [x, 30.05, .94], stone);
      panel(g, f, [.252, .189, .066], [x, 30.05, .991], granite);
    }
  } else {
    // The five-bay shell already has large vertical blocks. Keep their
    // front faces and bridge only the empty backing and the lower lip.
    panel(g, f, [37.23, .677, .453], [-.6, 30.115, .263], granite);
    panel(g, f, [37.42, .081, .725], [-.6, 29.733, .401], wash);
  }

  // The two saved attic balconies differ by 25 cm in depth. Carry the
  // cornice out over their returns. The upper lip stops below the railing.
  const zones = authored
    ? [[-19.53, -11.55, 1.613, 5], [-11.55, 12.66, 1.364, 9], [12.66, 20.09, 1.461, 5]]
    : [[-19.21, 18.01, 1.246, 19]];
  // Loft each moulding through both offsets with a 30 mm bevel. Only
  // the two outside ends have caps, including where the section is flat.
  const stations = zones.flatMap(([left, right, d], i) => [
    [left + (i ? .015 : 0), d], [right - (i < zones.length - 1 ? .015 : 0), d],
  ]);
  const moulding = (profile: (d: number) => Plan, mat: THREE.Material) => {
    const rings = stations.map(([x, d]) => {
      const shape = profile(d);
      return [...shape, shape[0]].map(([out, y]) => f(x, y, out));
    });
    for (let i = 1; i < rings.length; i++) ribbon(g, rings[i - 1], rings[i], mat);
    for (const sign of [-1, 1]) {
      const [x, d] = sign < 0 ? stations[0] : stations[stations.length - 1];
      const shape = new THREE.Shape(profile(d).map(([out, y]) => new THREE.Vector2(-sign * out, y)));
      onFace(g, (out, y) => f(x, y, -sign * out), new THREE.ShapeGeometry(shape), mat);
    }
  };
  moulding(d => [
    [-.146, 30.371], [.964, 30.371], [.978, 30.492], [d - .117, 30.793],
    [d, 30.851], [d, 31.089], [-.146, 31.089],
  ], granite);
  moulding(d => [
    [d - .132, 30.787], [d + .023, 30.787], [d + .046, 30.846],
    [d + .046, 30.913], [d - .132, 30.913],
  ], wash);
  moulding(d => [
    [d - .217, 31.044], [d + .037, 31.044], [d + .087, 31.117],
    [d + .087, 31.199], [d - .217, 31.199],
  ], stone);
  for (const [left, right, d, count] of zones) {
    // Space each run separately. A single pitch straddles the offsets
    // of this shell, leaving the outer brackets unsupported at one side.
    for (let i = 0; i < count; i++) {
      const x = left + (i + .5) * (right - left) / count;
      section(x - .371, x + .371, [
        [.827, 30.287], [1.031, 30.287], [d - .089, 30.542],
        [d - .063, 30.717], [.827, 30.717],
      ], stone);
      panel(g, f, [.876, .103, .42], [x, 30.736, d - .211], stone);
    }
  }
}
