import { section, radius, azimuth, polar } from './space-shanghai-tower-layout';
import { fromTower, lift, mid, slab, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';

// Only the western portion of the 121F maintenance gallery that can be
// seen through the entrance, stairs and glass floor. The slab and roof
// chords themselves are in the original tower.
export function serviceWalk(k: SkyKit) {
  const { m, pen } = k;
  const ring = section(slab, .629), stile = section(slab + 1.72, .613);
  const rubber = pen(m.iron), marking = pen(m.pad), stainless = pen(m.frame);
  const tile = (i: number, r: number, h: number) => fromTower(polar(r, azimuth(ring[i])), h);
  const point = (i: number, width: number, h: number) => tile(i, radius(ring[i]) - width, h);
  for (let i = 80; i <= 108; i++) {
    const a = fromTower(ring[i], .013), b = fromTower(stile[i], 1.72);
    const edge = (h: number) => mid(a, b, (h - .013) / 1.707);
    rubber.strut(a, b, .062, 4, .137);
    rubber.strut(edge(1.721), edge(3.914), .048, 4, .084);
    const rail = edge(1.097);
    const inner = point(i, .238, 1.097);
    stainless.strut(rail, inner, .036, 8);
    const boss = point(i, .041, 1.517);
    for (const side of [-1, 1]) {
      const step = fromTower(ring[i + side], 1.517);
      const end = mid(boss, step, .33);
      stainless.strut(boss, end, .044, 6);
      rubber.strut(lift(end, -.071), lift(end, .071), .051, 8);
    }
    if (i === 108) break;
    const j = i + 1;
    const p = fromTower(ring[j], .013), q = fromTower(stile[j], 1.72);
    const bar = (h: number) => mid(p, q, (h - .013) / 1.707);
    pen(m.laminate).quad(a, p, bar(1.507), edge(1.507));
    rubber.strut(edge(.061), bar(.061), .117, 4, .097);
    rubber.strut(edge(1.577), bar(1.577), .073, 4, .078);
    rubber.strut(edge(3.89), bar(3.89), .064);
    pen(m.gold).strut(inner, point(j, .238, 1.097), .058, 10);
    // Lightweight infill behind the upper safety grille.
    for (let n = 1; n < 7; n++) {
      rubber.strut(mid(edge(1.625), bar(1.625), n / 7), mid(edge(3.88), bar(3.88), n / 7), .007);
    }
    const mat = (n: number, d: number) => point(n, d, .012);
    rubber.quad(tile(i,17.897,.01), tile(j,17.897,.01), point(j,0,.01), point(i,0,.01));
    if (i >= 83 && i < 106) {
      for (const [lo, hi] of [[3.376,3.411],[3.469,5.131],[5.191,5.224]]) {
        marking.quad(mat(i,hi), mat(j,hi), mat(j,lo), mat(i,lo));
      }
    }
    const seam = pen(m.soot);
    seam.strut(tile(i,17.929,.014), point(i,.047,.014), .009, 4, .003);
    for (const d of [1.312, 2.786, 4.257, 5.753]) seam.strut(point(i,d,.014),point(j,d,.014),.007,4,.003);
  }
}
