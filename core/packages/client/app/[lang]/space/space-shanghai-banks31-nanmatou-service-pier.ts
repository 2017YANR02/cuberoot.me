import { plinthBottom, serviceBank, serviceCabins, serviceInner as inner, serviceOuter as outer } from './space-shanghai-banks31-nanmatou-plan';
import { landing } from './space-shanghai-banks31-nanmatou-docks';
import { planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Public pier outline 980157905, south of the ferry. Keep the actual five
// corners where the inboard and outboard edges change their bearings.
// No new vessel. The original shoreline and its two crossing paths remain.
const mooring: Plan = [[167.1,5484.8],[150.4,5514.3],[133.4,5550],[140.1,5553.9],[174.3,5488.8]];
const anchor: Point = [158,5519];

export const servicePierSite: ShanghaiSite = {
  key: 'nanmatouServicePier', ways: [],
  build(lots, material) {
    const k = landing('Nanmatou service pier', lots, material, ...serviceBank, anchor, true);
    const { g, frame, face, m, guard, box, bridge } = k;
    const points = mooring.map(([x,z]): Point => [x - anchor[0], z - anchor[1]]);
    g.extrude({ points }, -.407, 1.23, m.dark.material);
    g.extrude({ points }, .82, .194, m.deck.material);
    for (const [a,b] of [[6.91,45.8],[45.8,79.03]]) {
      const at = (u: number, v: number) => frame(u, 1.036, outer(u) + v);
      m.edge.quad(at(a,.42), at(a,.585), at(b,.585), at(b,.42));
    }
    for (let i = 0; i <= 12; i++) {
      const u = 7.53 + i * 5.88, v = outer(u);
      box(m.dark, u, v, .691, .72, .517, 1.02);
      box(m.trim, u, v + .92, 1.184, .296, .286, .378);
      box(m.dark, u, v + .92, 1.394, .578, .243, .079);
      if (i % 2 === 0) {
        m.dark.strut(frame(u + 1.41,.084,v - .14),frame(u + 1.41,1.01,v - .14),.513,8);
        m.trim.strut(frame(u + 1.41,1.09,v - .14),frame(u + 1.41,1.09,v + .661),.063);
      }
    }
    for (const [a,b] of [[6.77,43.1],[46.3,66.06],[69.28,79.32]]) guard(a,inner(a)-.18,b,inner(b)-.18,1.014);
    for (const u of [6.54,79.36]) guard(u,inner(u)-.21,u,outer(u)+.69,1.014);
    // Low white deckhouse and the two shorter pale covers near the head.
    // The extent is estimated from the roof footprint in the aerial.
    for (const {a,b,h,u:c,v,width,depth} of serviceCabins) {
      box(m.white,c,v,(h+1.01)/2,width,depth,h - 1.01);
      box(m.blue,c,v,1.34,width + .12,4.53,.227);
      box(m.white,c,v,h + .13,width + .39,4.84,.269);
      box(m.trim,c,v,h + .279,width - .183,4.18,.075);
      const river = face(a,v-2.21,b,v-2.21);
      const shore = face(b,v+2.21,a,v+2.21);
      const n = Math.floor(width / 1.39);
      for (const f of [river, shore]) {
        for (let i = 0; i < n; i++) {
          const x = (i + .5) * width / n - width / 2;
          sheet(m.glass, f, i === 2 ? 1.12 : 1.93, h - .34, x - .53, x + .53, .044);
        }
      }
      for (const s of [-1,1]) box(m.deck,c + s * width * .298,v,h + .477,1.91,1.41,.319);
    }
    for (const u of [44.72, 67.73]) {
      bridge(u, 2.41, inner(u) - .37, .206);
      for (const sign of [-1,1]) {
        const x = u + sign * 1.13;
        m.trim.strut(frame(x,.257,-.14),frame(x,2.221,-.14),.137);
        m.trim.strut(frame(x,2.221,-.14),frame(x,.763,inner(u)/2),.078);
        box(m.light,x,-.14,2.163,.184,.177,.185);
      }
    }
    // Bank revetment and the paved apron seen between the two public paths.
    box(m.deck, 43.29, .15, -.538, 86.52, .371, 1.331);
    k.footing(43.31, 2.173, 86.59, 4.31, .2075);
    for (const [a,b] of [[.39,43.26],[46.15,66.29],[69.27,86.16]]) guard(a,.311,b,.311,.209);
    const plaza = (ring: Plan) =>
      g.extrude({ points: ring.map(([u,v]) => planPoint(frame,u,v)) }, plinthBottom, .115 - plinthBottom, m.floor.material);
    plaza([[11.1,9.17],[36.41,8.31],[36.41,25.77],[26.8,22.95],[11.1,15.35]]);
    plaza([[41.71,8.11],[73.25,8.11],[73.26,33.13],[67.24,35.9],[41.71,28.27]]);
    for (const [a,b] of [[14.26,33.73],[44.18,69.23]]) {
      for (const v of [11.36, 14.77]) {
        box(m.trim, (a+b)/2,v,.12,b-a,.046,.027);
      }
      for (let u = a; u < b; u += 3.57) box(m.trim,u,12.67,.124,.037,7.882,.033);
    }
    for (const [u,v] of [[15.18,14.15],[35.42,21.71],[52.11,28.71],[69.06,26.71]]) {
      m.trim.strut(frame(u,.113,v),frame(u,4.73,v),.096,5);
      box(m.dark,u,v,4.75,.691,.249,.139);
      box(m.light,u,v,4.674,.541,.16,.077);
      box(m.floor,u + .57,v - 1.37,.292,3.54,.641,.415);
      for (const j of [-1,0,1]) box(m.garden,u + .57,v - 1.37 + .187 * j,.551,3.61,.171,.091);
    }
    return k.group();
  },
};
