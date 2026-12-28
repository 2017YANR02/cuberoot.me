import * as THREE from 'three';
import { localFace, wordmark, type Plan } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { belly, pair, park, type Terminal } from './space-shanghai-bund-terminal-kit';
import type { Vec3 } from './space-state';

// The daylight lenses over the underground check-in hall are set into the
// planted bank. Each arch has staggered transverse joints like the full dome.
function lens(k: Terminal, x: number, z: number, angle: number, length: number, width: number) {
  const { m, slab, rod, batch } = k;
  const f = localFace(x,z,angle);
  const rim = (d: number): Plan => Array.from({length:32},(_,i) => {
    const t = Math.PI*i/16;
    const [u,,v] = f((length+d)*Math.cos(t),0,(width+d)*Math.sin(t));
    return [u,v];
  });
  slab(rim(.49),park+.23,.32,m.hedge);
  slab(rim(.19),park+.31,.099,m.silver);
  slab(rim(0),park+.319,.026,m.cap);
  const at = (i: number, j: number) => {
    const a = Math.PI*(i/10-.5), b = Math.PI*(j/8-.5), r = Math.cos(a);
    return f(length*Math.sin(a),park+.33+.552*width*r*Math.cos(b),width*r*Math.sin(b));
  };
  for (let i=0; i<10; i++) {
    for (let j=0; j<8; j++) {
      const a = at(i,j), b = at(i,j+1), c = at(i+1,j+1), d = at(i+1,j);
      if (i===0) batch(m.skin).triangle(a,c,d);
      else if (i===9) batch(m.skin).triangle(a,b,c);
      else batch(m.skin).quad(a,b,c,d,i,j,i+1,j+1);
      if (i) rod(a,b,.046,m.gasket);
      if (j===0 || (j+i)%3===1) rod(a,d,.025,m.gasket);
    }
  }
}

function planting(k: Terminal) {
  const { g, m, slab } = k;
  // Keep the west kerb east of Taiping Road. At the nose of the building
  // the path meets the existing approach to the Rainbow Bridge.
  const lawn: Plan = [
    [-45.2,-17],[-43.2,-21.3],[-36.1,-24],[-6,-24.5],[18.3,-23.8],[38,-21.6],
    [43.2,-16],[44.4,-8.3],[43.6,-2.5],[39.6,5.4],[31.8,12.8],[21.3,18.7],
    [9.3,23.7],[-7.2,26.2],[-25.7,26.7],[-37.7,23.9],[-43.8,18.4],[-44.6,12],
  ];
  const inset = (scale: number): Plan => lawn.map(([x,z]) => [x*scale,z*scale]);
  slab(lawn,park-.068,.235,m.grass);
  slab(inset(.977),park-.015,.11,m.stone,[inset(.887)]);
  slab([[-46.8,-4.4],[-37.6,-4.4],[-25.6,-8.8],[4.2,-9.6],[32,-12.5],[42.3,-11.9],
    [43.4,-8.9],[33.4,-8.6],[8.9,-5.7],[-25.8,-5.4],[-37.7,-1.2],[-46.8,-1.2]],
    park-.009,.093,m.stone);
  const entry: Plan = [
    [-.35,-6.4],[22.5,-6.51],[22.2,-1.7],[18.8,2.4],[12.2,5.9],
    [10.2,8.1],[9.1,13.9],[12.8,21.3],[6.3,23.4],[3.45,16.1],[3.3,8.8],
    [.54,6.74],[-1.64,2.92],[-2.38,-2.86],
  ];
  slab(entry,park,.108,m.stone);
  lens(k,-25.8,19.66,-.066,4.51,2.036);
  lens(k,-11.9,19.87,-.197,5.33,2.31);
  lens(k,20.26,11.65,-.395,4.07,1.913);
  for (const [x,z,h,r] of [
    [-36,10.4,5.8,2.1],[-16.8,14.75,6.45,2.41],[-2.81,16.21,5.27,1.97],
    [26,5.65,5.81,2.17],[32,-15.54,6.27,2.37],[-30.1,-16.51,7.24,2.65],
  ]) {
    tree(g,[x,park-.11,z],h,r,m.bark,m.leaf);
    for (let j=0; j<5; j++) {
      const t = j*2.4;
      g.add(new THREE.IcosahedronGeometry(.66,1).scale(1.42,.87,1.08),m.hedge,
        [x+1.06*Math.cos(t),park+.11,z+.86*Math.sin(t)]);
    }
  }
  for (const [x,z] of [[3.16,10.7],[9.96,10.7],[2.69,15.6],[10.44,15.6],[-34.4,17.61],[14.95,12.3]]) {
    k.drum(x,park-.08,z,.119,.717,m.dark,10);
    k.drum(x,park+.614,z,.113,.161,m.lamp,10);
    k.drum(x,park+.766,z,.139,.049,m.dark,10);
  }
}

function legs(k: Terminal) {
  const { m, drum, rod } = k;
  // The inclination changes around the triangular grid. Each pair springs
  // from a small shared foundation, leaving open lawns under the belly.
  for (const [x,z,dx,dz] of [
    [-33.5,1.31,.88,3.79],[-26.6,9.78,4.12,.86],[-15.4,11.42,4.65,-.29],
    [-3.52,9.88,4.56,-1.08],[20.3,3.62,4.32,-1.26],[31.1,-4.67,2.41,-2.13],
    [19.4,-11.51,4.52,.33],[4.18,-11.48,4.84,.12],[-13.92,-11.21,4.77,-.61],
    [-29.18,-8.79,3.83,-.73],
  ]) {
    drum(x,park-.091,z,.782,.313,m.stone,14,.676);
    drum(x,park+.202,z,.583,.157,m.gasket,12,.555);
    for (const side of pair) {
      const centre = (t: number): Vec3 => [x+dx*t*side,park+.32+t*(belly-park-.32),z+dz*t*side];
      rod(centre(.006),centre(1),.671,m.steel,12);
      rod(centre(.031),centre(.064),.713,m.silver,12);
      rod(centre(.963),centre(1.014),.784,m.gasket,12);
      drum(x+dx*side,belly-.104,z+dz*side,.539,.174,m.silver,12,.609);
    }
  }
}

function door(k: Terminal) {
  const { font, m, g, pane, rod, slab } = k;
  const roof: Plan = [[-.42,-5.64],[12.6,-5.64],[12.6,3.4],[11.43,5.01],[9.83,6.24],
    [8.02,6.81],[4.5,6.81],[2.39,6.06],[.78,4.98],[-.42,3.47]];
  slab(roof,park+3.72,.237,m.silver);
  slab(roof.map(([x,z])=>[6+(x-6)*.984,z*.986]),park+3.494,.136,m.walnut);
  for (const z of [4.34,5.66,6.27]) rod([3.41,park+3.333,z],[9.18,park+3.333,z],.056,m.lamp);
  for (const [a,b] of [[.34,2.31],[2.31,4.39],[8.21,10.29],[10.29,11.94]]) {
    pane([a,4.77],[b,4.77],park,3.35,m.glass);
    g.box([b-a,.072,.094],[(a+b)/2,park+.79,4.77],m.gold);
  }
  for (const x of [.34,2.31,4.39,8.21,10.29,11.94])
    g.box([.094,3.36,.142],[x,park+1.68,4.77],m.dark);
  for (const x of [.34,11.94]) {
    pane([x,4.77],[x,2.32],park,3.35,m.glass);
    pane([x,-2.32],[x,-4.77],park,3.35,m.glass);
    if (x>1) pane([x,-2.32],[x,2.32],park,3.35,m.glass);
    for (const v of [-4.77,-2.32,2.32]) g.box([.093,3.36,.12],[x,park+1.68,v],m.dark);
  }
  pane([.34,-4.77],[4.5,-4.77],park,3.35,m.glass);
  pane([8.13,-4.77],[11.94,-4.77],park,3.35,m.glass);
  for (const side of pair) {
    const z = side*4.77;
    g.box([4.12,.763,.225],[6.3,park+2.99,z],m.dark);
    g.box([4.08,.039,.265],[6.3,park+2.616,z],m.gold);
    for (const sign of pair) {
      const x = 6.3+sign*1.754;
      g.box([.186,2.623,.28],[x,park+1.311,z],m.dark);
      rod([x-sign*.048,park+.14,z+.147],[x-sign*.048,park+2.56,z+.147],.027,m.gold);
      g.box([1.28,.046,.076],[x+sign*.686,park+1.01,z-.175],m.gold);
      pane([x,z-.175],[x+sign*1.319,z-.175],park,2.59);
    }
  }
  // The current tenant uses the upper decks. Keep the names local to the
  // public entrance instead of placing a historical terminal sign on the roof.
  wordmark(g,localFace(6.3,4.892,0),font,'SUN CHATEAU',[0,park+2.99,0],3.32,.249,m.lamp,
    {weight:0,depth:.038,curveSegments:3,spacing:.108});
  const sign = localFace(10.51,7.51,-.25);
  g.box([1.46,.127,.61],[10.51,park+.01,7.51],m.stone);
  k.wall([9.907,7.663],[11.113,7.357],park+.045,2.11,m.dark,.22);
  wordmark(g,sign,font,'尚9',[0,park+1.66,.117],.873,.404,m.gold,{weight:0,depth:.031});
  wordmark(g,sign,font,'500',[0,park+.482,.117],.482,.145,m.lamp,{weight:0,depth:.021,curveSegments:2});
  for (const y of [.817,1.201]) rod(sign(-.44,park+y,.119),sign(.44,park+y,.119),.018,m.gold);
  k.rod(sign(.19,park+1.014,.12),sign(-.21,park+1.014,.12),.03,m.lamp);
  for (const side of pair) k.rod(sign(-.1,park+1.014+side*.108,.12),sign(-.214,park+1.014,.12),.028,m.lamp);
}

// Set the greeting desk against the east window. Both doors share the
// same clear centre aisle to the escalators, even past the planters.
function reception(k: Terminal) {
  const { m, g, rod, drum } = k;
  g.box([.748,.851,3.481],[9.41,park+.54,0],m.walnut);
  g.box([.688,.144,3.342],[9.41,park+.072,0],m.gold);
  g.box([.953,.11,3.664],[9.41,park+1.015,0],m.marble);
  rod([9.018,park+.91,-1.73],[9.018,park+.91,1.73],.026,m.lamp);
  for (let i=-9; i<=9; i++)
    g.box([.035,.741,.017],[9.031,park+.51,i*.179],m.gold);
  g.box([.232,.04,.349],[9.32,park+1.086,-.213],m.dark);
  g.box([.052,.224,.061],[9.32,park+1.217,-.213],m.gold);
  g.box([.038,.299,.471],[9.32,park+1.361,-.213],m.dark);
  g.box([.289,.033,.421],[9.249,park+1.086,.513],m.velvet);
  for (const s of pair) {
    const z = 3.353*s;
    drum(10.61,park,z,.287,.618,m.ivory,12,.415);
    drum(10.61,park+.605,z,.418,.038,m.gold,12);
    drum(10.61,park+.636,z,.406,.014,m.walnut,12);
    for (let j=0; j<7; j++) {
      const angle = j*2.4;
      const a = Math.cos(angle), b = Math.sin(angle), t = (j%3)*.117;
      const end: Vec3 = [10.61+a*.312,park+1.18+t,z+b*.312];
      rod([10.61+a*.059,park+.64,z+b*.059],end,.029,m.hedge);
      g.add(new THREE.IcosahedronGeometry(.224,0).scale(.571,1.88,.66)
        .rotateZ(-.579).rotateY(-angle),m.hedge,end);
    }
    rod([1.241,park+3.344,s*1.248],[10.84,park+3.344,s*1.248],.062,m.lamp);
    rod([2.83,park+3.344,s*3.626],[9.73,park+3.344,s*3.626],.043,m.lamp);
    const u=9.38;
    rod([u,park+2.158,s],[u,park+3.36,s],.031,m.gold);
    drum(u,park+1.976,s,.168,.262,m.lamp,10,.089);
    drum(u,park+1.996,s,.171,.041,m.gold,10,.159);
  }
}

export function terminalPark(k: Terminal) {
  planting(k);
  legs(k);
  door(k);
  reception(k);
}
