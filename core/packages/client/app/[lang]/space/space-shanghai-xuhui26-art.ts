import { Mesh } from 'three';
import { block, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { east, fill, spans, west } from './space-shanghai-west-art-centre-kit';
import { bearing, plaza } from './space-xuhui-survey';

// Cut both runs vertically at the ridge. The caps share their mitre and
// terminate within the end posts, so the four folded surfaces suffice.
function capStrip(m: Members, at: Face, l: number, r: number, yl: number, yr: number,
  back: number, front: number, thickness: number) {
  const h = thickness / 2;
  const a = at(l, yl - h, back), b = at(r, yr - h, back);
  const c = at(r, yr - h, front), d = at(l, yl - h, front);
  const A = at(l, yl + h, back), B = at(r, yr + h, back);
  const C = at(r, yr + h, front), D = at(l, yl + h, front);
  m.quad(a, b, c, d);
  m.quad(A, D, C, B);
  m.quad(a, A, B, b);
  m.quad(c, C, D, d);
}

// Hall A, east elevation. The West Bund photograph shows the closer spacing
// of the lower piers and the exposed diagonals beneath the glazed rake.
// https://www.westbund.com/cn/index/KEY-PROJECTS/detail_41bE6.html
// https://www.westbund.com/cn/index/NEWS-CENTER/2023-0501.html
// Retain the workshop's pitch and 6 m bays. Section sizes are estimates.
function riverGable(frame: Members, steel: Members, glass: Members) {
  const [north, south] = spans[0];
  const left = -south, right = -north, ridge = (left + right) / 2;
  const bay = (right - left) / 4;
  const lift = (u: number) => 1.536 * (1 - Math.abs(u - ridge) / (ridge - left));
  const rake: Face = (u, y, d) => east(u, y + lift(u), d);

  // The original four large lights remain visible above the middle beam.
  // Seat the secondary piers against the central mullion of each lower bay.
  for (let i = 0; i < 4; i++) {
    const u = left + (i + .5) * bay;
    fill(frame, u - .16, u + .16, .421, 8.329, -.082, .194, east);
    fill(frame, u - .211, u + .211, .132, .47, -.051, .226, east);
    fill(frame, u - .207, u + .207, 8.253, 8.496, -.091, .213, east);
  }

  // Glaze the outside of the existing opaque roof closure. Keep the truss
  // between the old ribs (out to .082) and glass, and the caps in front.
  const sill = 13.073, head = 13.226;
  for (const a of [left, ridge]) {
    const b = a + 2 * bay;
    glass.quad(east(b, sill, .185), rake(b, head, .185),
      rake(a, head, .185), east(a, sill, .185), a, 0, b, 1);
    capStrip(steel, rake, a, b, 13.232, 13.232, .136, .252, .091);
  }
  fill(steel, left, right, 13.056, 13.137, .091, .256, east);
  for (let i = 0; i <= 16; i++) {
    const u = left + i * bay / 4;
    const hi = head + lift(u);
    if (i % 4 === 0) {
      fill(frame, u - .15, u + .15, 13.027, hi + .027, .047, .295, east);
    } else {
      steel.strut(east(u, sill + .04, .197), east(u, hi, .197), .066, 4, .073);
    }
    if (i < 16 && i % 2 === 0) {
      const v = u + bay / 2;
      const start = u < ridge ? u : v, end = u < ridge ? v : u;
      const stop = end === ridge ? end + Math.sign(start - ridge) * .08 : end;
      steel.strut(east(start, sill + .033, .131), rake(stop, head - .029, .131), .061, 4, .104);
    }
  }
}

// Return the sill and jambs into both strips of old factory glazing. The
// lower edge clears the porch roof and its separately modelled signage.
function factoryLights(frame: Members, steel: Members) {
  const [north, south] = spans[1];
  const bay = (south - north) / 5, pane = (bay - 2 * .163) / 6;
  // Match the two equal-height strips by taking the new spandrel up to
  // the first transom of the taller factory window. The unequal end
  // cheeks land on its mullions and clear the projecting crane rail.
  const l = -south + .163 + 3 * pane, r = -north - .163 - 2 * pane;
  const upperSill = 8.112 + (11.613 - 8.112) / 3;
  const lintel = 11.643;
  fill(frame, -south + .172, l + .014, 4.451, lintel, -.052, .208, east);
  fill(frame, r - .014, -north - .172, 4.451, lintel, -.052, .208, east);
  fill(frame, l - .036, r + .036, 7.378, upperSill + .012, -.055, .17, east);
  for (const [low, high] of [[5.058, 7.39], [upperSill, 11.613]]) {
    fill(steel, l - .048, r + .048, low - .067, low + .049, -.054, .268, east);
    fill(steel, l - .046, r + .046, high - .052, high + .036, -.063, .254, east);
    for (const x of [l, r]) {
      fill(steel, x - .043, x + .043, low + .017, high - .029, -.049, .239, east);
    }
  }

  // The southern gable has a plain rendered face above the upper strip.
  // Return the cap to the old roof edge without covering the adjacent glass.
  const peak = -(south + north) / 2, half = (south - north) / 2;
  const top = (u: number) => 13.36 + 1.536 * (1 - Math.abs(u - peak) / half);
  for (const [a, b] of [[-south + .112, peak], [peak, -north - .112]]) {
    const high = (u: number, d: number) => east(u, top(u), d);
    frame.quad(east(b, lintel, .208), high(b, .208), high(a, .208), east(a, lintel, .208));
    frame.quad(high(a, .099), high(a, .208), high(b, .208), high(b, .099));
    capStrip(steel, east, a, b, top(a), top(b), .146, .237, .052);
  }
}

// Shanghai Municipal Administration of Culture and Tourism, 2025, fig. 12.
// https://whlyj.sh.gov.cn/gqfc/20250521/6cd8a6e351814965b9b5f1cd515994d6.html
// Continue the last row of the existing west lattice. Only the end of the
// raised roof is visible in the photograph. Limit its return to one purlin.
function westLantern(frame: Members, steel: Members, glass: Members) {
  const l = -2.708, r = 26.708, mid = (l + r) / 2;
  const step = (r - l) / 20, node = (i: number) => l + i * step;
  const last = 12.899, rise = (last - .154) / 6;
  const eave = (u: number) => 14.936 - Math.abs(u - mid) * 1.536 / 15;
  const cap = (u: number) => 16.48 - Math.abs(u - mid) * .061;
  for (const [a, b] of [[0, 7], [7, 10], [10, 13], [13, 20]]) {
    const raised = a === 7 || a === 10;
    const top = raised ? cap : eave;
    const u = node(a), v = node(b);
    // Back the translucent panes ahead of the existing roof flashing.
    // The side returns end at that flashing and meet without a centre cap.
    for (const [material, d] of [[frame, .194], [glass, .238]] as const) {
      material.quad(west(v, 13.033, d), west(v, top(v), d),
        west(u, top(u), d), west(u, 13.033, d), u, 0, v, 1);
    }
    capStrip(steel, west, u, v, top(u), top(v), .096, .416, .143);
    if (raised) {
      const high = (x: number, d: number) => west(x, cap(x) - .032, d);
      const low = (x: number, d: number) => west(x, eave(x) - .034, d);
      frame.quad(low(u, -1.48), high(u, -1.48), high(v, -1.48), low(v, -1.48));
      steel.quad(high(u, -1.48), high(u, .214), high(v, .214), high(v, -1.48));
      const left = a === 7, x = left ? u : v;
      const p = left ? .212 : -1.48, q = left ? -1.48 : .212;
      steel.quad(low(x, p), high(x, p), high(x, q), low(x, q));
    }
    // Each diagonal lies on a single straight roof segment. Intersect it
    // with that segment before sweeping so no steel sticks through the cap.
    for (let i = a; i < b; i++) {
      for (let row = 0; row < (raised ? 2 : 1); row++) {
        const forward = (i + row) % 2 === 1;
        const x = node(forward ? i : i + 1), end = node(forward ? i + 1 : i);
        const y = last + row * rise;
        const t = Math.min(1, (top(x) - y) / (rise + top(x) - top(end)));
        const inset = .112 / rise;
        const point = (f: number) => west(x + (end - x) * f, y + rise * f, .312);
        steel.strut(point(inset), point(t === 1 ? 1 - inset : t), .174, 4, .151);
      }
    }
  }
  for (const i of [8, 10, 12]) {
    const u = node(i), y = last + rise;
    fill(steel, u - .128, u + .128, y - .144, y + .144, .214, .427, west);
  }
  for (const i of [0, 7, 13, 20]) {
    const u = node(i);
    const outer = i === 0 || i === 20;
    fill(steel, u - .092, u + .092, outer ? 12.945 : eave(u) - .068,
      (outer ? eave(u) : cap(u)) + .064, .074, .431, west);
  }
}

// The 2026 entrance photograph shows a warm soffit inside the dark steel
// canopy. Split each panel at the existing strip light and leave a reveal.
// https://whlyj.sh.gov.cn/gqfc/20260727/484ab375060141e790dc96545aeb7393.html
function entrance(steel: Members, lining: Members) {
  for (let i = 3; i < 6; i++) {
    const r = 26.771 - i * 5.949 - .104, l = r - 5.741;
    for (const [a, b] of [[.267, 3.941], [4.18, 6.147]]) {
      lining.quad(east(l, 4.158, a), east(r, 4.158, a), east(r, 4.158, b), east(l, 4.158, b),
        0, 0, b - a, r - l);
    }
  }
  // BundWalk follows the original jambs at 6.293 + .121. Keep a shallow
  // folded cover inside the walker's radius, including the camera near plane.
  const jamb = 6.293 + .121;
  for (const u of [-5.38, .68]) fill(steel, u - .107, u + .107, -.017, 4.047, jamb - .043, jamb + .056, east);
  fill(steel, -5.514, .814, 3.862, 4.082, 6.341, 6.516, east);
}

export const xuhuiArtGables: ShanghaiSite = {
  key: 'xuhuiArtGables', ways: [], requires: [307455604],
  build(lots, material) {
    const site = block('West Bund Art Center A gable detailing', [-4005.95, 9359.825], lots, material);
    const frame = new Members(site.g, site.finish('concrete piers', 0xbeb9ad, .043, .795, .032));
    const steel = new Members(site.g, site.finish('folded steel reveals', 0x555f63, .564, .419, .031));
    const glass = new Members(site.g, site.finish('raking transom glass', 0x708c98, .207, .234, .06));
    const lining = new Members(site.g, site.finish('porch lining', 0x976c49, .047, .651, .042));
    frame.material.userData.spaceShaderKey = 'xuhui-concrete-v1';
    glass.material.userData.spaceShaderKey = 'xuhui-curtain-v1';
    glass.material.transparent = true;
    glass.material.depthWrite = false;
    glass.material.opacity = .61;
    // Each pane has an opaque backing. Drawing both sides separately
    // after the shared curtain shader is bound would repeat the same pass.
    glass.material.forceSinglePass = true;
    lining.material.userData.spaceShaderKey = 'xuhui-wood-v1';

    riverGable(frame, steel, glass);
    factoryLights(frame, steel);
    westLantern(frame, steel, glass);
    entrance(steel, lining);
    for (const batch of [frame, steel, glass, lining]) {
      batch.flush(g => g.translate(-3.35, plaza - site.g.group.position.y, 0).rotateY(-bearing));
    }
    const group = site.group();
    for (const mesh of group.children) {
      if (mesh instanceof Mesh && (mesh.material === glass.material || mesh.material === lining.material)) {
        mesh.castShadow = false;
      }
    }
    return group;
  },
};
