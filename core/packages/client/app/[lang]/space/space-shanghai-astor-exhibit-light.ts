import { pair, seq, shift, tau } from './space-bund-astor-kit';
import { onFace, type Face } from './space-shanghai-block';
import * as THREE from 'three';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';

// Small pendant arrays in the reading bays use the paired crowns of
// electric candles seen here, rather than the much wider foyer chandeliers.
export function crystal(k: ReadingKit, f: Face, ceiling: number, bottom: number, grand = false) {
  const { m, cyl, diamond, profile, tube, spark } = k;
  const s = grand ? 1.18 : .91;
  const at: Face = (x, y, z = 0) => f(x * s, bottom + y * s, z * s);
  cyl(f, 0, ceiling - .012, 0, .262, .027, m.ivory, .298, 12);
  cyl(f, 0, ceiling - .052, 0, .081, .063, m.bronze, .127, 8);
  k.g.beam(f(0, ceiling - .056), at(0, 1.198), .021, m.bronze);
  profile(at, [[1.21,.027],[1.1,.125],[.974,.133],[.912,.096],[.79,.128],[.666,.076],
    [.481,.056],[.336,.14],[.269,.221],[.184,.133],[.13,.041]], m.crystal, grand ? 9 : 7);
  for (const [y,r] of [[.163,.117],[.352,.149],[.769,.137],[1.086,.127]]) {
    cyl(at, 0, y, 0, r*s, .03*s, m.silver, r*s, 6);
  }
  diamond(at(0,.044), .056*s, .095*s, m.crystal);
  for (const [layer,n] of [grand?8:5,grand?5:3].entries()) {
    for (const i of seq(n)) {
      const t = (i + layer * .39) * tau / n;
      const arm = (a: number, r: number, y: number) => at(r*Math.cos(a),y,r*Math.sin(a));
      const r = layer ? .32 : .508, y = layer ? .859 : .536;
      const rim = (j: number) => arm(t + tau*j/n,r,y);
      tube([arm(t,.076,y-.135),arm(t,r*.64,y-.27),arm(t,r,y-.181),rim(0)], .016*s, m.crystal,3,3);
      const stem = shift(f,r*s*Math.cos(t),bottom+y*s,r*s*Math.sin(t));
      cyl(stem, 0, .012*s, 0, .046*s, .061*s, m.silver, .083*s, 6);
      diamond(stem(0,.101*s),.043*s,.086*s,m.light);
      // Slender crystal chains sag between the arms, with faceted drops.
      const mid = arm(t + Math.PI/n, r*.914, y-.197);
      tube([rim(0),mid,rim(1)],.008*s,m.crystal,2,3);
      diamond(mid,.024*s,.069*s,m.crystal);
      const drop=arm(t,r,y-.314);
      k.g.beam(rim(0),drop,.006*s,m.silver);
      diamond(drop,.035*s,.083*s,m.crystal);
      if (layer === 0) {
        tube([at(0,.762),arm(t,r*.57,.494),rim(0)],.01*s,m.silver,2,3);
        diamond(arm(t,.168,.151),.026*s,.092*s,m.crystal);
      }
    }
  }
  spark(at(0,.049),.234);
  spark(at(0,1.211),.488);
}

export function banker(k: ReadingKit, f: Face) {
  const {m,box,cyl,profile,spark} = k;
  box(f,0,.014,0,.198,.028,.149,m.bronze);
  profile(f,[[.287,.013],[.235,.018],[.092,.013],[.047,.034],[.026,.084,.062]],m.bronze,8);
  for (const s of pair) {
    k.g.beam(f(0,.204),f(s*.117,.29),.009,m.bronze);
    cyl(f,s*.111,.307,0,.008,.056,m.gilt,.008,6);
  }
  const shade = new THREE.CylinderGeometry(.076,.076,.22,10,1,false,-Math.PI/2,Math.PI);
  shade.rotateZ(Math.PI/2).rotateX(-Math.PI/2).translate(0,.31,0);
  onFace(k.g,f,shade,m.pine);
  k.g.beam(f(-.123,.307,0),f(.123,.307,0),.011,m.gilt);
  box(f,0,.298,0,.181,.018,.086,m.light);
  cyl(f,.079,.231,.026,.002,.133,m.gilt,.002,4);
  k.diamond(f(.079,.163,.026),.009,.012,m.gilt);
  spark(f(0,.257,.043),.053);
}
