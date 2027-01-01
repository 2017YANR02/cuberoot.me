import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { panel, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Brick, pale mouldings, dark iron casements and dormer roofs recur on
// both hotels at 1888 Puming Road. Scale individual openings to each bay.
export function hotelKit(k: RiverLot, font: Font, color: number) {
  const { m, g, frame } = k;
  const brick = new Members(g, exteriorFinish(k.finish('Warm brick',color,.039,.812,.028),'brick'));
  const stone = new Members(g, exteriorFinish(k.finish('Limestone trim',0xe1d8c7,.055,.686,.057),'ashlar'));
  const tile = new Members(g, exteriorFinish(k.finish('Clay roof tile',0x964e3b,.072,.711,.029),'tile'));
  function surface(f: Face, a: number, b: number, y: number, z: number, d: number, finish: Members) {
    sheet(finish, f, y, z, a, b, d);
  }
  function bay(f: Face, centre: number, y: number, w: number, h: number, offset = 0, panes = 2) {
    const a = centre - w / 2, b = centre + w / 2;
    const edge = (x: number, u: number, lo: number, hi: number, d: number, mat: Members) =>
      surface(f,x,u,lo,hi,offset+d,mat);
    edge(a-.139,b+.139,y-.135,y+h+.174,.067,stone);
    edge(a-.074,b+.074,y-.088,y+h+.091,.094,m.accent);
    sheet(m.skin, f, y, y+h, a, b, offset+.124, 0, 0, panes, 1);
    edge(a,b,y+h*.717,y+h*.717+.091,.151,m.accent);
    for (let i = 1; i < panes; i++) {
      const x = a + i * w / panes;
      edge(x-.042,x+.042,y,y+h,.162,m.accent);
    }
    edge(a-.218,b+.218,y-.168,y-.049,.18,stone);
  }
  // A radial stone band remains opaque above the fanlight. The lower part
  // of the window uses the same frame profile as the rectangular bays.
  function roundHead(f: Face, centre: number, y: number, r: number, d = 0) {
    const at = (t: number, radius: number, z: number) =>
      f(centre + radius * Math.cos(t),y + radius * Math.sin(t),d+z);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 10, b = Math.PI * (i+1) / 10;
      m.clear.triangle(f(centre,y,d+.213),at(a,r,.213),at(b,r,.213));
      stone.quad(at(a,r,.223),at(a,r+.242,.223),at(b,r+.242,.223),at(b,r,.223));
      if (i === 3 || i === 7) m.accent.strut(f(centre,y,d+.239),at(a,r,.239),.041);
    }
  }
  function gable(f: Face, u: number, y: number, r: number, rise: number, offset: number) {
    const a = f(u-r,y,offset), b = f(u+r,y,offset), c = f(u,y+rise,offset);
    stone.triangle(a,b,c);
    for (const p of [a,b]) m.trim.strut(p,c,.141,4,.167);
    sheet(m.trim,f,y-.067,y+.074,u-r,u+r,offset+.034);
  }
  function dormer(f: Face, u: number, y: number, offset: number, w: number, h: number) {
    const a = u-w/2, b = u+w/2, high = y+h, tip = high+.447;
    const p = (x: number, z: number, d: number) => f(x,z,offset+d);
    stone.quad(p(a,y,0),p(b,y,0),p(b,high,0),p(a,high,0));
    for (const x of [a,b]) {
      const sign = x === a ? -1 : 1;
      const e = x + sign*.15;
      const roof = [p(e,high,.12),p(e,high,-2.6),p(u,tip,-2.6),p(u,tip,.12)] as const;
      if (x === a) {
        brick.triangle(p(x,y,0),p(x,high,0),p(x,high,-2.6));
        m.accent.quad(roof[3],roof[2],roof[1],roof[0]);
      } else {
        brick.triangle(p(x,high,-2.6),p(x,high,0),p(x,y,0));
        m.accent.quad(...roof);
      }
    }
    bay(f,u,y+.17,w-.52,h-.41,offset);
    gable(f,u,high,w/2+.16,.447,offset+.176);
  }
  function railing(f: Face, u: number, y: number, w: number, offset: number, n = 9) {
    panel(g,f,[w,.176,offset+.21],[u,y,offset/2],stone.material);
    panel(g,f,[w,.091,.102],[u,y+.876,offset],m.accent.material);
    for (let i = 0; i <= n; i++)
      sheet(m.accent,f,y+.06,y+.86,u+w*(i/n-.5)-.024,u+w*(i/n-.5)+.024,offset);
    for (const s of [-1,1]) m.accent.strut(f(u+s*w/2,y+.876,0),f(u+s*w/2,y+.876,offset),.063);
  }
  function terrace(plan: Plan, y: number, top: Plan, z: number) {
    for (let i = 0; i < plan.length; i++) {
      const j = (i+1)%plan.length;
      const v = (r: Plan,k: number,h: number) => frame(r[k][0],h,r[k][1]);
      tile.quad(v(plan,i,y),v(top,i,z),v(top,j,z),v(plan,j,y));
    }
    k.slab(m.shade,top,z-.174,z+.034);
  }

  function hotelSign(f: Face, text: string, x: number, y: number, d: number, size: number) {
    const pitch = size * 1.31;
    Array.from(text).forEach((c,i) => {
      const u = x + (i-(text.length-1)/2) * pitch;
      printSign(g,f,font,c,[u,y,d],size,size,m.glow.material);
    });
  }
  function finish() {
    stone.flush();
    brick.flush();
    tile.flush();
    return k.group();
  }
  return { bay, roundHead, gable, dormer, railing, terrace, brick, stone, hotelSign, finish };
}
