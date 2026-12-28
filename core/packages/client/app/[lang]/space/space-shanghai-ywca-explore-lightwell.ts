import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, east, type Bakery } from './space-shanghai-ywca-explore-kit';

// The first floor only spans the court. The glass has a real opening
// through the old roof, with a kerb and small raised weathering ridge.
function lantern(k: Bakery) {
  const { m, box, quad, rod } = k;
  const height = (x:number) => 4.39 - Math.abs(x)*.089;
  for (const s of both) {
    const x=s*2.55;
    box(m.plaster,[x,4.046,8.07],[.192,.202,9.571]);
    box(m.black,[x,4.157,8.07],[.208,.047,9.613]);
    box(m.steel,[0,4.055,8.07+s*4.65],[5.32,.223,.127]);
    const v=8.07+s*4.65;
    const geo=new THREE.ShapeGeometry(new THREE.Shape([
      new THREE.Vector2(-2.539,4.156), new THREE.Vector2(2.539,4.156), new THREE.Vector2(0,4.391)]));
    k.put(geo,m.glass,[0,0,v]);
  }
  for (let i=0;i<10;i++) {
    const a=3.42+i*.93, b=a+.93;
    for (let j=-3;j<3;j++) {
      const x=j*.85, u=x+.85;
      quad(m.glass,[x,height(x),a],[u,height(u),a],[u,height(u),b],[x,height(x),b]);
    }
  }
  for (let i=-3; i<=3; i++) {
    const x=i*.85;
    box(m.black,[x,height(x),8.07],[i===0?.106:.048,.075,9.441]);
  }
  for (let i=0;i<=10;i++) for (const s of both) {
    const v=3.42+i*.93;
    rod(m.steel,[0,4.381,v],[2.572*s,4.152,v],.047);
  }
  // The inner edge is open to the daylight above the original painted
  // timberwork. It stays inside the court, below the projecting oriel.
  for (const s of both) {
    box(m.ox,[3.313*s,3.909,8.07],[1.566,.081,9.339]);
    box(m.ox,[0,3.903,8.07+s*5.863],[8.084,.097,2.438]);
    box(m.malachite,[2.524*s,3.752,8.07],[.227,.437,9.667]);
    for (const [y,w,h] of [[3.545,.289,.071],[3.503,.215,.038],[3.877,.276,.027]]) {
      box(y>3.54?m.ochre:m.ox,[s*2.524,y,8.07],[w,h,9.673]);
    }
  }
  box(m.ox,[0,3.907,.531],[8.561,.092,1.063]);
  box(m.ox,[0,3.901,15.248],[8.152,.091,.26]);
}

// Painted fillets sit on both faces of each exposed beam. The polychrome
// squares, stepped lozenges and pendant borders interpret the photos,
// without repeating the portal inscription or adding a made-up crest.
function transverse(k: Bakery, v: number, i: number) {
  const { m, box, quad, tile } = k;
  box(m.ox,[0,3.736,v],[8.104,.426,.268]);
  box(m.malachite,[0,3.515,v],[8.141,.068,.302]);
  box(m.ochre,[0,3.473,v],[8.164,.038,.289]);
  box(m.ox,[0,3.433,v],[8.144,.049,.235]);
  for (const sign of both) {
    const z=v-sign*.136;
    const face=(x:number,h:number,out=0):Vec3=>[x*sign,h,z-sign*out];
    for (const [h,b] of [[3.584,.026],[3.823,.018],[3.861,.01]]) {
      quad(m.ochre,face(-4,h-b),face(4,h-b),face(4,h+b),face(-4,h+b));
    }
    for (let j=-5;j<=5;j++) {
      const x=j*.72;
      const diamond=(w:number,h:number,d:number) => [
        face(x-w,3.713,d),face(x,3.713-h,d),face(x+w,3.713,d),face(x,3.713+h,d)] as const;
      quad(m.malachite,...diamond(.319,.101,.001));
      quad(m.ochre,...diamond(.216,.072,.003));
      quad(m.ox,...diamond(.117,.052,.005));
      for (const s of both) {
        const u=x+s*.182;
        quad(m.ochre,face(u-.026,3.699,.007),face(u+.026,3.699,.007),
          face(u+.026,3.727,.007),face(u-.026,3.727,.007));
      }
    }
  }
  for (let n=-10; n<=10; n++) {
    const x=n*.364;
    tile(m.malachite,[x,3.407,v],.126,.126,Math.PI/4,true);
    tile((i+n)%2?m.ochre:m.enamel,[x,3.405,v],.074,.074,0,true);
  }
  for (const s of both) {
    box(m.malachite,[s*3.692,3.293,v],[.647,.223,.221]);
    box(m.ox,[s*3.815,3.158,v],[.374,.105,.274]);
    box(m.ochre,[s*3.829,3.099,v],[.388,.032,.313]);
    box(m.walnut,[s*3.921,3.058,v],[.244,.066,.293]);
  }
}

function lights(k: Bakery) {
  const { m, put, disk, box, shaft, rod } = k;
  // Diffusers, not additional scene lights. These also mark the sources
  // used by the shared single-light indoor selector.
  for (const s of both) {
    const x=s*3.043;
    box(m.black,[x,3.286,8.068],[.043,.06,11.58]);
    for (let i=0;i<7;i++) {
      const v=2.49+i*1.86;
      if (i%2===0) rod(m.black,[x,3.293,v],[x,3.912,v],.023);
      shaft(m.black,[x,3.139,v],.085,.239,.086,10);
      disk(m.bulb,[x,3.017,v],.069,10,true);
    }
  }
  // A contrasting modern, open ceiling over the granite salon. Run
  // the transverse ducts over the openings, not through the casements.
  for (const v of [1.626,10.833]) {
    put(new THREE.CylinderGeometry(.144,.144,11.324,12).rotateZ(east),m.steel,[10.256,3.445,v]);
    for (let i=0;i<8;i++) {
      const x=4.801+i*1.558;
      put(new THREE.CylinderGeometry(.153,.153,.041,12).rotateZ(east),m.black,[x,3.445,v]);
      for (const s of both) rod(m.steel,[x,3.445,v+s*.142],[x,3.822,v+s*.142],.014);
    }
    for (let i=0;i<3;i++) {
      const x=6.078+i*4.041;
      box(m.steel,[x,3.297,v],[.698,.174,.237]);
      for (let j=-3;j<=3;j++) box(m.black,[x+j*.081,3.203,v],[.03,.016,.19]);
    }
  }
  for (const v of [4.063,8.123]) {
    box(m.black,[10.235,3.259,v],[10.956,.051,.052]);
    for (const x of [5.006,7.516,10.026,12.536,15.046]) {
      rod(m.black,[x,3.258,v],[x,3.84,v],.017);
      for (const s of both) {
        shaft(m.black,[x+.197*s,3.144,v],.062,.193,.077,10);
        disk(m.bulb,[x+.197*s,3.045,v],.064,10,true);
      }
    }
  }
  // The five spherical lamps in the east windows belong to the old shell.
  // A few larger ribbed shades continue that rhythm across the room.
  for (const [x,v,y,r] of [[6.273,2.661,2.668,.354],[10.925,2.728,2.505,.378],
    [7.112,9.191,2.586,.297],[10.967,9.258,2.74,.382],[14.386,6.123,2.534,.326]]) {
    rod(m.black,[x,y+r*.833,v],[x,3.821,v],.013);
    shaft(m.black,[x,y+r*.942,v],r*.169,.104);
    put(new THREE.SphereGeometry(r,16,10).scale(1,.924,1),m.lamp,[x,y,v]);
    for (let j=-3;j<=3;j++) {
      const theta=j*Math.PI/10;
      const band = r*Math.cos(theta);
      put(new THREE.CylinderGeometry(band+.003,band+.003,.011,16,1,true),m.linen,[x,y+.924*r*Math.sin(theta),v]);
    }
    disk(m.enamel,[x,y-r*.922,v],.059,10,true);
  }
}

export function lightwell(k: Bakery) {
  lantern(k);
  for (let i=0;i<=5;i++) transverse(k,3.42+i*1.86,i);
  lights(k);
}
