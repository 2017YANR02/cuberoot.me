import { DoubleSide, Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { axis, pair } from './space-shanghai-bund-cssc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { yaohuaWharf } from './space-vessel-quays';

// Yaohua's retained four-bar portal crane, in the folded position. Scale
// the counterweight link from the gap above the shed in the river view.
// The pin, flange and glazing sections are estimates. Keep bankQ01's ropes,
// knuckles, existing work lamps and empty nose.
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// https://imagepphcloud.thepaper.cn/pph/image/84/736/444.jpg
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2025/363/349084.html
const origin: Point = [-3080, 9640];
type Paint = { gold: Members; amber: Members; steel: Members };

// Interpolate the two existing tapered webs in the turntable frame.
function boom(h: number) {
  if (h <= 32.4) {
    const t = (h-14.69)/(32.4-14.69);
    return { x:3.47+5.15*t, half:1.245-.3*t, side:1.665-.675*t };
  }
  const t = (h-32.4)/(39.97-32.4);
  return { x:8.62+2.42*t, half:.945-.285*t, side:.99-.385*t };
}

function boomFlanges(f: Face, s: number, {gold,amber}: Paint) {
  const web: Face = (u,h,d=0) => {
    const {x,half,side} = boom(h);
    return f(x+u*half,h,s*(side+d));
  };
  for (const edge of pair) {
    const rim = (h: number, q: number, d: number) => web(q*edge,h,d);
    for (const [lo,hi] of [[17.88,32.4],[32.4,39.12]]) {
      const fold = (m: Members,u: number,d: number,v: number,z: number) =>
        m.quad(rim(lo,u,d),rim(hi,u,d),rim(hi,v,z),rim(lo,v,z));
      fold(amber,.76,0,.82,.085);
      fold(gold,.82,.085,.967,.085);
      fold(amber,.967,.085,1,0);
    }
  }
  for (const seam of [24.77,32.4]) {
    const edge = (m: Members,h: number,d: number,y: number,z: number) =>
      m.quad(web(-.76,h,d),web(.76,h,d),web(.76,y,z),web(-.76,y,z));
    edge(amber,seam-.106,0,seam,.077);
    edge(gold,seam,.077,seam+.084,0);
  }
}

function balance(f: Face, s: number, {gold,amber,steel}: Paint) {
  const left = -5.86, h = 20.48, right = boom(h).x;
  const cheek: Face = (u,y,d=0) => f(u,y,s*d);
  // A narrow projecting ear bears on the counterweight. The inner face
  // of the link passes outside the inclined backstay and the two cables.
  const ends = [[-6.69,-6.16],[-5.04,-5.56]];
  for (const z of [3.01,3.17]) {
    gold.quad(cheek(ends[0][0],19.52,z),cheek(ends[1][0],19.52,z),
      cheek(ends[1][1],20.71,z),cheek(ends[0][1],20.71,z));
  }
  for (const [a,b] of ends) {
    amber.quad(cheek(a,19.52,3.01),cheek(a,19.52,3.17),cheek(b,20.71,3.17),cheek(b,20.71,3.01));
  }
  gold.quad(cheek(-6.16,20.71,3.01),cheek(-5.56,20.71,3.01),cheek(-5.56,20.71,3.17),cheek(-6.16,20.71,3.17));
  const depth = (x: number) => 3.36-1.5*(x-left)/(right-left);
  const link: Face = (x,y,d=0) => cheek(x,h+y,depth(x)+d);
  const gates = [[left-.32,.13],[left-.13,.32],[left+.13,.32],[left+.83,.17],
    [right-.83,.17],[right-.13,.32],[right+.13,.32],[right+.32,.13]];
  for (let i=1; i<gates.length; i++) {
    const [a,b]=gates[i-1], [c,d]=gates[i];
    for (const k of pair) {
      gold.quad(link(a,-b,k*.11),link(c,-d,k*.11),link(c,d,k*.11),link(a,b,k*.11));
      amber.quad(link(a,k*b,-.11),link(a,k*b,.11),link(c,k*d,.11),link(c,k*d,-.11));
    }
  }
  for (const x of [left-.32,right+.32]) {
    amber.quad(link(x,-.13,-.11),link(x,.13,-.11),link(x,.13,.11),link(x,-.13,.11));
  }
  // Each inner hub ends on its own support. Leave the old web uncovered
  // between the eyes, and form the outer heads with a separate bevel.
  for (const x of [left,right]) {
    const pin = (i: number,d: number,r=.207) => {
      const t = i*Math.PI/4;
      const u = x+r*Math.cos(t), y = h+r*Math.sin(t);
      return cheek(u,y,d===0 ? (x===left ? 3.17 : boom(y).side) : depth(u)+d);
    };
    for (let i=0; i<8; i++) {
      const j = i+1;
      steel.quad(pin(i,0),pin(j,0),pin(j,-.11),pin(i,-.11));
      steel.quad(pin(i,.11),pin(j,.11),pin(j,.193,.16),pin(i,.193,.16));
      amber.triangle(link(x,0,.193),pin(i,.193,.16),pin(j,.193,.16));
    }
  }
}

function windshield(f: Face, {gold,amber}: Paint, glass: Members) {
  // The box front faces downriver. Turn the frame into the shell of the
  // existing cab, stopping beneath the canopy and between the side lights.
  const front = axis(f,4.89,2.78,-Math.PI/2);
  for (const s of pair) {
    const at: Face = (x,y,d=0) => front(s*x,y,d);
    const a=at(.052,15.875,.134), b=at(.795,15.875,.134);
    const c=at(.795,17.373,.074), d=at(.052,17.373,.074);
    // Keep the V coordinate upright on both halves, as on the side windows.
    if (s>0) glass.quad(b,c,d,a);
    else glass.quad(a,d,c,b);
    gold.quad(b,at(.915,15.766),at(.915,17.5),c);
    amber.quad(a,d,at(0,17.5,.119),at(0,15.766,.18));
    amber.quad(a,at(0,15.766,.18),at(.915,15.766),b);
    gold.quad(d,c,at(.915,17.5),at(0,17.5,.119));
  }
}

function bearing(base: Face, {amber,gold,steel}: Paint) {
  // The inherited 18-sided slewing drum has an open lower rim. Seen up
  // through the portal this shows sky behind the legs. Fit the diaphragm
  // to that rim and notch it around all four inclined legs at 10.61 m.
  const lo = 10.61, hi = 11.42, radius = 2.55, angle = Math.PI/18;
  const lift = (11.36-lo)/(11.36-6.23);
  const x = 1.67-.475 + (1.9-.1)*lift;
  const z = 1.56-.535 + (1.86-.05)*lift;
  const at = (i: number) => radius*Math.sin(angle*i);
  const apothem = radius*Math.cos(angle);
  const edge = (h: number,a: number) => (apothem-h*Math.sin(angle*a))/Math.cos(angle*a);
  const notch = (apothem-x*Math.cos(5*angle))/Math.sin(5*angle);
  const a = .74, b = 2.04, gap = .755;
  for (const s of pair) {
    const plate = (u: number,d: number) => base(u,lo,s*d);
    const strip = (back: number,front: number,l: number,r: number,u: number,v: number) =>
      amber.quad(plate(l,back),plate(r,back),plate(v,front),plate(u,front));
    strip(0,gap,-radius,a,-edge(gap,1),a);
    strip(0,gap,b,radius,b,edge(gap,1));
    const spans = [[gap,edge(gap,1)],[at(2),edge(at(2),1)],[z,edge(z,3)],
      [z,x],[notch,x],[at(6),edge(at(6),5)],[at(8),edge(at(8),7)]];
    for (let i=1; i<spans.length; i++) {
      const [p,l]=spans[i-1], [q,r]=spans[i];
      if (p!==q) strip(p,q,-l,l,-r,r);
    }
    // Keep the stair and both continuous rails inside a returned hatch.
    steel.quad(plate(a,gap),plate(b,gap),base(b,hi,s*gap),base(a,hi,s*gap));
    const end = s>0 ? b : a;
    steel.quad(plate(end,-gap),plate(end,gap),base(end,hi,s*gap),base(end,hi,-s*gap));
  }
  // Thin radial webs support only the projecting portions of the deck.
  // Its yaw differs from the stationary portal, as do the two ring radii.
  for (let i=0; i<18; i++) {
    const t = (2*i+1)*angle, dx = Math.cos(t-.148), dz = Math.sin(t-.148);
    const ledge = Math.min((dx>0 ? 5.16 : -7.08)/dx,4.275/Math.abs(dz))-.47;
    if (ledge<4.65) continue;
    const radial = axis(base,0,0,t);
    const start = (y: number) => (3.91+.31*(y-11.99)/.81)*Math.cos(angle);
    const foot = (d: number) => radial(start(12.04),12.04,d);
    const out = (d: number) => radial(ledge,12.775,d);
    for (const d of [-.105,.105]) gold.triangle(foot(d),out(d),radial(start(12.775),12.775,d));
    amber.quad(foot(-.105),foot(.105),out(.105),out(-.105));
  }
}

// Connect the existing eight wheel centres to the underside of their
// housings. The rear faces stop on the old hub caps, above the rails.
function axleBoxes(base: Face, {gold,amber,steel}: Paint) {
  for (const i of pair) for (const j of pair) for (const k of pair) for (const side of pair) {
    const at: Face = (x,y,d=0) => base(i*5.04+j*.91+x,y,k*5.15+side*d);
    for (const d of [.431,.513]) {
      gold.quad(at(-.266,.79,d),at(-.21,.453,d),at(.21,.453,d),at(.266,.79,d));
      amber.quad(at(-.21,.453,d),at(-.118,.314,d),at(.118,.314,d),at(.21,.453,d));
    }
    for (const s of pair) {
      const a = s*.266, b = s*.21, c = s*.118;
      amber.quad(at(a,.79,.431),at(a,.79,.513),at(b,.453,.513),at(b,.453,.431));
      amber.quad(at(b,.453,.431),at(b,.453,.513),at(c,.314,.513),at(c,.314,.431));
    }
    amber.quad(at(-.118,.314,.431),at(-.118,.314,.513),at(.118,.314,.513),at(.118,.314,.431));
    const boss = (n: number,r: number,d: number) =>
      at(r*Math.cos(n*Math.PI/4),.54+r*Math.sin(n*Math.PI/4),d);
    for (let n=0; n<8; n++) {
      const m = n+1;
      steel.quad(boss(n,.159,.36),boss(n,.159,.431),boss(m,.159,.431),boss(m,.159,.36));
      steel.quad(boss(n,.163,.513),boss(n,.111,.62),boss(m,.111,.62),boss(m,.163,.513));
      amber.triangle(at(0,.54,.62),boss(n,.111,.62),boss(m,.111,.62));
    }
  }
}

export const yaohuaCraneDetails: ShanghaiSite = {
  key: 'yaohuaCraneDetails', ways: [], requires: [865188873,865188874],
  build(lots,material) {
    const {g,finish,group} = block('Yaohua crane',origin,lots,material);
    const p = yaohuaWharf.map(([x,z]): Point => [x-origin[0],z-origin[1]]);
    const quay = axis(front(p[6],p[5]),-length(p[5],p[6])/2,0);
    const base = axis(quay,87.48,-6.8,0,2.72+.066);
    const arm = axis(base,0,0,.148);
    const paint = {
      gold: new Members(g,finish('Rolled enamel',0xffc332,.28,.34,.47)),
      amber: new Members(g,finish('Ochre returns',0xaf671c,.4,.39,.255)),
      steel: new Members(g,finish('Blue steel',0x385b69,.44,.21,.158)),
    };
    const glass = new Members(g,heritageFinish(finish('Cab windscreen',0x355363,.28,.19,.244),'window'));
    for (const side of pair) {
      balance(arm,side,paint);
      boomFlanges(arm,side,paint);
    }
    windshield(arm,paint,glass);
    bearing(base,paint);
    axleBoxes(base,paint);
    for (const part of Object.values(paint)) {
      part.material.side = DoubleSide;
      part.flush();
    }
    glass.flush();
    const result = group();
    for (const mesh of result.children) {
      if (mesh instanceof Mesh && mesh.material===glass.material) mesh.castShadow = false;
    }
    return result;
  },
};
