import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { expoBay, expoBays, expoDeckKeys, expoPiers, expoPoint,
  expoStairs } from './space-shanghai-banks31-jiangnan-deck-plan';
import { deckKit, deckOrigin, deckTop, fascia, gate, halfDeck, position, restReach, rests, rim,
  type DeckKit } from './space-shanghai-banks31-jiangnan-deck-kit';
import { membraneRows } from './space-shanghai-banks31-jiangnan-deck-roof';
import { staircase } from './space-shanghai-banks31-jiangnan-deck-stairs';

function supports(k: DeckKit) {
  for (const { point, radius, height } of expoPiers) {
    const p = (y: number) => position(point, y);
    k.pier.strut(p(footing), p(height + .021), radius * 2, 8);
    k.steel.strut(p(-.182), p(.138), radius * 2.036, 8);
    k.beam.strut(p(height - .198), p(height + .02), radius * 2.393, 8);
  }
}

// Exposed steel grid below the concrete slab. Keep the transverse
// members shallower than the long beams over the two pier lines.
function structure(k: DeckKit, i: number) {
  const at = i * expoBay;
  const p = (t: number, d: number, h = 0) => position(rim(at + expoBay * t, d), deckTop + h);
  const w = halfDeck;
  k.soffit.quad(p(0, -w, -.253), p(1, -w, -.253), p(1, w, -.253), p(0, w, -.253));
  for (const s of signs) {
    const a = expoPoint(at, s * w), b = expoPoint(at + expoBay, s * w);
    fascia(k.beam, s < 0 ? a : b, s < 0 ? b : a, deckTop - .253, deckTop);
    k.beam.strut(p(0, s * 11.8, -.377), p(1, s * 11.8, -.377), .258, 4, .322);
    for (const d of [2.121, 6.32, 10.519]) {
      const depth = d === 6.32 ? .88 : .684;
      const h = -(.221 + depth) / 2;
      k.beam.strut(p(0, s * d, h), p(1, s * d, h), .122, 4, depth - .221);
      k.beam.strut(p(0, s * d, -depth + .029), p(1, s * d, -depth + .029), .404, 4, .058);
    }
  }
  for (const t of [0, .5]) {
    k.beam.strut(p(t, -11.83, -.449), p(t, 11.83, -.449), .114, 4, .476);
    k.beam.strut(p(t, -11.83, -.676), p(t, 11.83, -.676), .319, 4, .048);
  }
  if (i % 2 === 0) k.light.strut(p(.274, 0, -.318), p(.274, 2.093, -.318), .114);
}

function surface(k: DeckKit, i: number) {
  const at = i * expoBay;
  const p = (t: number, d: number, h = 0) => position(rim(at + expoBay * t, d), deckTop + h);
  const bounds = [-halfDeck, -5.722, -5.476, 5.476, 5.722, halfDeck];
  const bands = [k.paving, k.pier, k.stone, k.pier, k.paving];
  for (let j = 0; j < bands.length; j++) {
    const a = bounds[j], b = bounds[j + 1];
    bands[j].quad(p(0, a), p(0, b), p(1, b), p(1, a));
  }
  for (const s of signs) {
    const w = halfDeck * s;
    const u = s < 0 ? w : 5.722, v = s < 0 ? -5.722 : w;
    k.joint.quad(p(0, u, .009), p(0, v, .009), p(.007, v, .009), p(.007, u, .009));

    // Limit the guard and low curb to the stretches between stair mouths.
    let start = at, end = at + expoBay, stop = i === expoBays - 1;
    for (const stair of expoStairs) {
      if (stair.side !== s) continue;
      const gap = Math.abs(gate(stair, stair.width / 2) - stair.at);
      if (at === stair.at) start += gap;
      if (end === stair.at) { end -= gap; stop = true; }
    }
    const d=w-s*.139;
    const rest=rests.some(([bay,side])=>i===bay&&s===side);
    const rail=rest?[rim(start,d),rim(start+.683,d+s*restReach),
      rim(end-.683,d+s*restReach),rim(end,d)]:[rim(start,d),rim(end,d)];
    if(rest) {
      const a=p(0,w),b=p(1,w),c=p(1,w+s*restReach),d=p(0,w+s*restReach);
      if(s>0)k.paving.quad(a,d,c,b);
      else k.paving.quad(a,b,c,d);
      k.beam.strut(p(0,w+s*restReach/2,-.126),p(1,w+s*restReach/2,-.126),restReach,4,.214);
      for(const t of [.113,.356,.644,.887])
        k.steel.strut(p(t,w-s*.266,-.478),p(t,w+s*.505,-.211),.129);
    }
    for(let j=1;j<rail.length;j++) {
      const a=rail[j-1],b=rail[j];
      k.guard(a,b,deckTop,deckTop,stop&&j===rail.length-1,true);
      k.rail.strut(position(a,deckTop+.033),position(b,deckTop+.033),.267,4,.075);
      k.beam.strut(position(a,deckTop+.093),position(b,deckTop+.093),.255,4,.121);
    }
    if (i % 6 === 4 && start === at && end === at + expoBay) {
      const arm = (h: number, d: number) => p(.162, s * d, h);
      k.tube.chain([arm(0, 11.912), arm(7.425, 11.912), arm(7.814, 11.747),
        arm(8.037, 11.396), arm(8.639, 8.918)], .128);
      k.steel.strut(arm(8.586, 9.211), arm(8.702, 8.252), .325, 4, .126);
      k.light.strut(arm(8.489, 9.154), arm(8.601, 8.322), .304, 4, .097);
    }
  }
}

function ends(k: DeckKit) {
  const a = expoPoint(0, -halfDeck), b = expoPoint(0, halfDeck), length = expoBay * expoBays;
  fascia(k.beam, b, a, deckTop - .887, deckTop);
  for (const s of signs) k.guard(expoPoint(0, s * halfDeck), expoPoint(0, s * expoStairs[0].width / 2),
    deckTop, deckTop, true);
  const l = expoPoint(length, -halfDeck), r = expoPoint(length, halfDeck);
  fascia(k.beam, l, r, deckTop - .887, deckTop);
  k.guard(l, r, deckTop, deckTop, true);
}

export const expoWalk: ShanghaiSite = {
  key: expoDeckKeys[0], ways: [], requires: [441878350, 441878356, 1459898017],
  build(lots, material) {
    const y = yard('Jiangnan Expo Elevated Walk', deckOrigin, lots, material);
    const { build } = y.axes([0, 0], [1, 0]);
    const k = deckKit(y);
    supports(k);
    for (let i = 0; i < expoBays; i++) {
      structure(k, i);
      surface(k, i);
    }
    ends(k);
    membraneRows(k);
    for (const stair of expoStairs) staircase(k, stair);
    return build();
  },
};
