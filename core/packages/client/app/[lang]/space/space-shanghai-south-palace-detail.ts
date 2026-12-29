import { localFace, type Face } from './space-shanghai-block';
import { pavilion, piers, type Paint, type Pavilion } from './space-shanghai-china-pavilion-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Lower beam ends, recesses and perimeter fascia in crown.soffit() and
// cornice(). Each pair gives the outer plan radius and underside elevation.
const soffit = [
  [18.9, 27.88], [21.6, 30.56], [24.3, 27.88], [27, 30.56],
  [29.7, 27.88], [30.6, 30.56], [36.45, 27.9],
] as const;
const plinth = 9.145 + .247 / 2;

function fold(k: Pavilion, face: Face, paint: Paint, centre: number, width: number,
  back: number, front: number, bottom = plinth) {
  const a = centre - width / 2, b = centre + width / 2;
  const radius = (u: number) => {
    const [x, , z] = face(u, 0, front);
    return Math.max(Math.abs(x), Math.abs(z));
  };
  const ra = radius(a), rb = radius(b);
  const [edgeA, topA] = soffit.find(([r]) => ra <= r)!;
  const [edgeB, topB] = soffit.find(([r]) => rb <= r)!;
  k.quad(paint, face(a, bottom, back), face(a, bottom, front), face(a, topA, front), face(a, topA, back));
  k.quad(paint, face(b, bottom, front), face(b, bottom, back), face(b, topB, back), face(b, topB, front));
  if (topA === topB) k.plane(face, a, b, bottom, topA, front, paint);
  else {
    // A fold can straddle a beam edge. Step just the face at that edge.
    const cut = a + Math.abs(Math.min(edgeA, edgeB) - ra);
    k.plane(face, a, cut, bottom, topA, front, paint);
    k.plane(face, cut, b, bottom, topB, front, paint);
  }
  // The last few millimetres at either corner overhang the 18.6 m plinth.
  if (a < -9.3 || b > 9.3) {
    const l = a < 0 ? a : Math.max(a, 9.3), r = b > 0 ? b : Math.min(b, -9.3);
    k.quad(paint, face(l, bottom, back), face(r, bottom, back), face(r, bottom, front), face(l, bottom, front));
  }
}

// He Jingtang on the castellated metal cladding, 30 mm wide and 28 mm
// deep on the four piers. https://expo2010.sina.com.cn/site/reports/20100510/18098631.shtml
// Fit three raised folds per existing joint interval. The clear spacing and
// the folded silver jambs flanking each louvre bank are estimated.
function pierCladding(k: Pavilion, face: Face) {
  const skin = 9.29 + .246 / 2;
  for (const [a, b] of [[-9.34, -4.76], [-2.07, 2.07], [4.76, 9.34]]) {
    // Match cores() in space-shanghai-china-pavilion-crown. Each dark
    // joint starts on its grid line, so centre the trough 9.5 mm beyond it.
    const count = 3 * Math.round((b - a) / .176);
    for (let i = 0; i < count; i++) {
      const u = a + (i + .5) * (b - a) / count + .019 / 2;
      fold(k, face, k.m.reds[0], u, .03, skin, skin + .028);
    }
  }
  for (const bank of [-3.415, 3.415]) {
    for (const offset of [-1.31, 0, 1.31]) {
      // The centre stile starts above the recessed strip light.
      fold(k, face, k.m.silver, bank + offset, .046, 9.26, 9.405, offset === 0 ? 9.511 : plinth);
    }
  }
}

export const southPalaceDetail: ShanghaiSite = {
  key: 'chinaPavilionPierCladding',
  ways: [],
  requires: [206382288],
  build(lots, material) {
    // Reuse the mapped roof axis, +0.24 m paving datum and night response.
    const k = pavilion(lots, material);
    for (const x of piers) for (const z of piers) {
      for (let side = 0; side < 4; side++) {
        pierCladding(k, localFace(x, z, side * Math.PI / 2));
      }
    }
    const group = k.build();
    group.name = 'China Art Museum | Fluted pier cladding';
    return group;
  },
};
