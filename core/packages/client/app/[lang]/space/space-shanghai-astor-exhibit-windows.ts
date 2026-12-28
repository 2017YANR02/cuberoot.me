import { DoubleSide } from 'three';
import { pair, seq, shift } from './space-bund-astor-kit';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';
import { floorY, room } from './space-shanghai-astor-exhibit-plan';

export const half = .693;
const sill = 1.124 - floorY;
const crown = 4.739 - floorY;
const rise = .661;
const spring = crown - rise;
// The curvature and the sixteen segments match the old exterior sash.
// The new four-sided reveals also join the nonparallel turret surfaces.
export function field(w: number, y: number, h: number, offset = 0): Point[] {
  const r = (w*w + h*h) / (2*h), a = Math.asin(w/r);
  return seq(17).map(i => {
    const t = a * (i / 8 - 1);
    return [(r+offset) * Math.sin(t), y + h - r + (r+offset) * Math.cos(t)];
  });
}

function drapes(k: ReadingKit, f: Face, w: number, turret: boolean) {
  const {m,box,g}=k;
  const height = turret ? 3.905 : spring;
  box(f, 0, height+.032, .114, 2*w+.243, .089, .097, turret ? m.ivory : m.oak);
  for (const side of pair) {
    for (const back of (turret ? [true] : [true, false])) {
      const pleats = turret ? 16 : 12;
      const points = (h: number, width: number, loose: number) => seq(pleats+1).map(n => {
        const t = n/pleats, wave = n*Math.PI*.79 + loose;
        const dx = w + (back?.033:.123) - width * t;
        return f(side * dx, h - .013 * Math.cos(wave), (back?.064:.153)+.029*Math.sin(wave));
      });
      const span = turret ? .383 : back ? .29 : .347;
      const rows = [points(height,span+.08,0),points(height-.83,span+.043,.21),
        points(2.019,span*.45,.63),points(sill+.114,span*.91,.21)];
      const cloth = back ? m.white : m.curtains;
      cloth.side = DoubleSide;
      for (let i=1; i<rows.length; i++) {
        const a = rows[i-1], b = rows[i];
        if (side > 0) ribbon(g,b,a,cloth);
        else ribbon(g,a,b,cloth);
      }
      if (!back) box(f,side*(w+.044),2.013,.185,.221,.078,.034,m.bronze);
    }
  }
}

export function readingWindow(k: ReadingKit, sash: Face, inside: Face, w = half) {
  const {box, m, cutout, section, g}=k;
  const turret = w !== half;
  // The inner turret chord is narrower than the exterior sash. Keep
  // the crown aligned and raise its spring so both arches stay minor.
  const insideRise = Math.min(rise, w * .978);
  const base = crown - insideRise;
  const interior = (e: number) => field(w,base,insideRise,e);
  const arc = interior(0);
  const frame = (span: number, top: Point[]): Point[] => [
    [-span,sill], ...top, [span,sill],
  ];
  const inner = frame(w,arc);
  const outer = frame(half,field(half,spring,rise));
  const old = shift(sash,0,floorY,-.37);
  cutout(old,outer,0,m.glass);
  const a=inner.map(([x,y]) => inside(x,y,0));
  const b=outer.map(([x,y]) => old(-x,y,0));
  ribbon(g,[...a,a[0]],[...b,b[0]],m.cool);
  const finish = turret ? m.marble : m.plaster;
  section(inside,[...arc,[w,room.top],[-w,room.top]],-.21,.21,finish);
  k.arch(inside,interior(-.018),interior(.04),0,.037,m.wood);
  k.arch(inside,interior(.045),interior(.091),-.002,.062,m.ivory);
  box(inside,0,sill/2,-.095,w*2,sill,.19,finish);
  box(inside,0,sill+.019,.047,w*2+.163,.068,.254,m.marble);
  for (const side of pair) {
    box(inside,side*(w-.016),(sill+base)/2,.023,.064,base-sill,.058,m.wood);
    box(inside,side*(w+.051),(sill+base)/2,.041,.057,base-sill,.072,m.ivory);
  }
  drapes(k,inside,w,turret);
  k.spark(inside(0,2.64,.471),turret?.172:.246);
}
