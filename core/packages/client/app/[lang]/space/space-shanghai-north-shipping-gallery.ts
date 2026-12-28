import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, front, length, localFace, type Lot, type Point } from './space-shanghai-block';
import { gallery, both, pi, seq, type Gallery } from './space-shanghai-north-shipping-gallery-kit';
import { bay, cap, foot, high } from './space-shanghai-north-shipping-gallery-window';
import { bridge } from './space-shanghai-north-shipping-gallery-bridge';
import { cinema } from './space-shanghai-north-shipping-gallery-cinema';
import { logistics } from './space-shanghai-north-shipping-gallery-logistics';
import { network } from './space-shanghai-north-shipping-gallery-network';

// COSCO SHIPPING Lines headquarters, East Daming Road 378.
// https://www.stuaff.fudan.edu.cn/e1/cf/c53574a778703/page.htm
// https://www.sohu.com/a/982384858_265147
// Visit photos establish the displays, finishes and curtain wall. The
// relationships between the exhibit, screening room and simulator are inferred.
export function northShippingGallery(lots: Lot, material: MaterialFactory, font: Font) {
  const room = gallery(lots,material,font);
  envelope(room);
  entry(room);
  ceiling(room);
  network(room);
  logistics(room);
  cinema(room);
  bridge(room);
  return room.build();
}

// Local coordinates follow the existing tower axes. Six full-height panes
// frame the river, with the two original exterior jambs left untouched.
function envelope({ m, box, patch, drum, light }: Gallery) {
  // Recess the thick angled returns behind the two flanking silver columns.
  const jambBack = bay[0][1]-.206;
  for (const i of seq(bay.length-1)) {
    const a = bay[i], b = bay[i+1], f = front(a,b), r = length(a,b)/2;
    m.glass.quad(f(r,foot), f(r,cap), f(-r,cap), f(-r,foot));
    // Both the inner sill and the luminous return follow the individual
    // chords, leaving room for the existing outward projecting spandrels.
    box(m.cyan,[0,.293,-.206],[2*r+.022,.586,.119],f);
    box(m.line,[0,.074,-.277],[2*r+.021,.028,.027],f);
    box(m.abyss,[0,.613,-.247],[2*r+.027,.066,.203],f);
    box(m.alloy,[0,.69,-.157],[2*r+.016,.094,.044],f);
    box(m.pale,[0,4.12,-.229],[2*r+.019,.509,.224],f);
    box(m.alloy,[0,3.879,-.264],[2*r+.022,.068,.163],f);
    if (i>0) {
      const [x,z] = a;
      box(m.gun,[x,2.287,z-.048],[.038,3.274,.074]);
      box(m.alloy,[x,2.287,z-.089],[.025,3.277,.018]);
    }
  }
  // From the two curved-window columns to the blue route walls.
  for (const s of both) {
    const x = s*bay[0][0];
    const path: Point[] = [[x,jambBack],[s*5.65,14.598],[s*9.95,8.55]];
    for (let i=0;i<2;i++) {
      const a = path[i], b = path[i+1];
      const f = s===1 ? front(a,b) : front(b,a);
      const w = length(a,b);
      box(m.abyss,[0,high/2,-.065],[w+.063,high,.13],f);
      box(m.blue,[0,.137,.042],[w+.02,.274,.088],f);
      box(m.line,[0,.287,.088],[w-.023,.025,.046],f);
      box(m.ink,[0,high-.102,.087],[w-.01,.203,.177],f);
      box(m.white,[0,high-.21,.133],[w-.024,.024,.057],f);
      for (const t of [-.31,0,.31]) light(f(t*w,high-.292,.27),.217);
    }
    drum(m.ink,[x,high*.5,15.989],.351,high,24);
    for (const j of seq(4)) {
      const pitch = high/4, y = pitch*(j+.5);
      drum(m.alloy,[x,y,15.989],.364,pitch-.014,28);
      for (const side of both) box(m.gun,[x,y,15.989+side*.364],[.009,pitch-.022,.008]);
    }
    drum(m.gun,[x,.047,15.989],.375,.094,24);
    box(m.pale,[s*10.01,high/2,.575],[.122,high,16.098]);
    box(m.gun,[s*9.93,.081,.576],[.044,.162,15.974]);
  }
  box(m.dark,[0,high/2,-7.462],[20.08,high,.126]);
  // Curving teal, mauve and grey inlays meet edge to edge. The sand-coloured
  // floor below the exhibit plinth leads right through to the two side rooms.
  const width = (z:number) => z<8.55 ? 9.951 : z<14.598 ? 9.95-(z-8.55)*(4.3/6.048) :
    5.65-(z-14.598)*(5.65-bay[0][0])/(jambBack-14.598);
  const limits = [8.55,14.598,jambBack];
  const ribbon = (x:number) => .44*Math.cos(x*1.078+.618)+.233*Math.sin(x*.688);
  const bands = [
    () => limits[0], (t:number) => 11.568+ribbon(t*7.826),
    (t:number) => 11.973+ribbon(t*7.826), (t:number)=>12.614+ribbon(t*7.826),
    () => limits[1], () => limits[2],
  ];
  for (const [j,surface] of [m.tile,m.cloud,m.rose,m.cyan,m.cyan].entries()) {
    patch(surface,48, j===0 ? 7 : j===3 ? 5 : 3,(u,v)=>{
      const t = 2*u-1, z = v*bands[j](t)+(1-v)*bands[j+1](t);
      return [width(z)*t,0,z];
    });
  }
  const station = (u:number) => {
    const t = 6*(1-u), i = Math.min(5,Math.floor(t));
    return between(bay[i],bay[i+1],t-i);
  };
  patch(m.cyan,24,2,(u,v)=>{
    const [x,z] = station(u);
    return [x,0,z-.042+v*(limits[2]-z+.042)];
  });
  patch(m.pale,24,4,(u,v)=>{
    const [x,z] = station(u);
    return [x,high,limits[1]+v*(z-.126-limits[1])];
  });
  for (const s of both) {
    const a = [s*bay[0][0],high,limits[2]] as const;
    const x = s*5.65;
    const p: [number,number,number] = [x,high,limits[1]], q: [number,number,number] = [a[0],high,limits[1]];
    if (s>0) m.pale.triangle(q,p,[...a]);
    else m.pale.triangle(q,[...a],p);
  }
  patch(m.tile,40,32,(u,v) => [19.904*u-9.952,0,8.55-v*15.956]);
  patch(m.pale,36,7,(u,v)=>{
    const z = 8.55+6.048*v;
    return [(2*u-1)*width(z),high,z];
  });
  patch(m.pale,32,16,(u,v)=>[19.904*u-9.952,high,-7.41+v*15.961]);
}

function entry({ m, box, drum, text, light }: Gallery) {
  // Both thresholds face the central passage, leaving an uninterrupted
  // walking loop around the glass-protected container terminal model.
  for (const [x,outer] of [[-2.387,-9.947],[.253,9.947]]) {
    const centre = (x+outer)*.5;
    box(m.pale,[centre,high/2,4.117],[Math.abs(x-outer)+.125,high,.16]);
    for (const [a,b] of [[-7.407,1.212],[3.482,4.12]]) {
      box(m.dark,[x,high/2,(a+b)/2],[.136,high,b-a]);
      box(m.blue,[x+(x<0?.079:-.079),1.502,(a+b)/2],[.029,3.004,b-a-.01]);
    }
    box(m.ink,[x,high-.824,2.347],[.165,1.648,2.27]);
    for (const z of [1.224,3.469]) {
      box(m.alloy,[x,1.326,z],[.242,2.653,.097]);
      box(m.line,[x+(x<0?.126:-.126),1.319,z],[.011,2.593,.022]);
    }
    box(m.alloy,[x,2.634,2.347],[.242,.098,2.241]);
    box(m.white,[x,2.577,2.348],[.039,.017,2.125]);
  }
  const lift = localFace(-1.065,-7.367,0);
  box(m.blue,[0,1.656,.053],[2.512,3.311,.155],lift);
  box(m.gun,[0,1.197,.149],[1.894,2.393,.112],lift);
  for (const s of both) {
    box(m.alloy,[.416*s,1.137,.207],[.821,2.263,.038],lift);
    box(m.ink,[1.077*s,1.269,.162],[.142,.492,.037],lift);
    drum(m.white,lift(1.077*s,1.29,.191),.029,.013,8);
  }
  box(m.ink,[0,2.691,.158],[1.716,.386,.108],lift);
  text(m.white,lift,'COSCO',[0,2.683,.217],1.082,.169);
  for (const i of seq(6)) {
    const z=-6.323+1.821*i;
    box(m.gun,[-1.065,3.09,z],[2.512,.157,1.784]);
    box(m.white,[-1.065,3,z],[1.766,.031,.047]);
    light([-1.065,2.928,z],.342);
  }
  for (const [x,heading,legend] of [[-2.235,-pi/2,'BRIDGE'],[.104,pi/2,'CINEMA']] as const) {
    const f=localFace(x,.405,heading);
    box(m.abyss,[0,1.497,.044],[1.18,.375,.094],f);
    text(m.white,f,legend,[0,1.505,.097],.884,.107);
  }
}

function ceiling({ m, box, drum, light }: Gallery) {
  // The silver eggcrate over the logistics table becomes a curved cove
  // just before the tall daylight bay.
  for (const i of seq(11)) {
    const x=(i-5)*1.674;
    box(m.gun,[x,3.741,7.347],[.142,.187,6.393]);
    for (const j of seq(4)) {
      const z=4.998+j*1.691;
      drum(m.alloy,[x,3.637,z],.084,.038,10);
      drum(m.warm,[x,3.606,z],.058,.028,10);
      light([x,3.541,z],.215);
    }
  }
  for (const z of [4.321,5.829,7.483,9.186,10.546]) {
    const w = z<=8.55?19.853:19.843-1.43*(z-8.55);
    box(m.gun,[0,3.748,z],[w,.172,.094]);
  }
  for (const i of seq(5)) {
    const width = [18.28,18.28,18.28,17.361,15.294][i];
    const z=4.384+i*1.44;
    box(m.pale,[0,3.854,z+.68],[width,.034,1.42]);
  }
  for (const z of [12.24,14.631]) for(const s of both) {
    const x=s*(z<14?4.04:1.933);
    drum(m.alloy,[x,high-.034,z],.129,.074,14);
    drum(m.warm,[x,high-.078,z],.096,.029,14);
    light([x,high-.157,z],.321);
  }
}
