import * as THREE from 'three';
import { axis, backZ, east, frontZ, ground, lintel, pi, signs, south, west, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

function palm(k: Kit, x: number, y: number, z: number, s: number) {
  const { m, drum } = k;
  drum(m.ink,x,y+s*.347,z,s*.281,s*.694,12,s*.169);
  drum(m.steel,x,y+s*.681,z,s*.287,s*.034,12);
  for (let i = 0; i < 21; i++) {
    const angle = 2.4*i+z, radius = s*(.716-i*.022), top = s*(1.219+i*.042);
    const leaf = (u:number,h:number,t=0): Vec3 => [x+radius*u*Math.cos(angle)-s*t*Math.sin(angle),y+h,z+radius*u*Math.sin(angle)+s*t*Math.cos(angle)];
    for (const v of signs) {
      const outer = leaf(.675,top-s*.056,v*.082), mid = leaf(.59,top);
      m.green.triangle(leaf(.038,s*.651),outer,mid);
      m.green.triangle(mid,outer,leaf(1,top-s*.302));
    }
  }
}

function frameWalls(k: Kit) {
  const { m, box } = k;
  const wall = (a:number,b:number,v:number,w:number,base=ground) =>
    box(m.panel,(a+b)/2,(base+lintel)/2,(v+w)/2,b-a,lintel-base,w-v);
  // Leave an open passage through each side wall, with the upper
  // floors of both service cores spanning the lift lobbies.
  wall(-36.97,-24.85,backZ,4.59);
  wall(-36.97,-24.85,9.32,14.794);
  wall(-36.97,-31.41,4.59,9.32);
  wall(-31.41,-24.85,4.59,9.32,3.871);
  wall(21.11,31.62,backZ,4.59);
  wall(21.11,31.62,9.32,14.793);
  wall(27.67,31.62,4.59,9.32);
  wall(21.11,27.67,4.59,9.32,3.871);
  wall(-31.26,-23.2,14.756,frontZ);
  wall(-34.57,-23.2,backZ-.071,backZ+.967);
  wall(18.2,25.41,14.772,frontZ);
  wall(18.2,30.47,backZ-.085,backZ+1.05);
  // Small entrance corner returns. These enclose the outer access galleries.
  box(m.panel,28.675,17.67,15.49,.842,35.11,2.263);
  box(m.white,axis,lintel-.051,-.281,43.94,.102,33.844);
  for (let j=0; j<7; j++) {
    const x=-21.83+j*6.53;
    for (const z of [13.86,-14.41]) {
      box(m.seam,x,lintel-.133,z,4.65,.16,.573);
      box(m.lamp,x,lintel-.236,z,4.368,.06,.231);
    }
  }
}

function liftBank(k: Kit, side: number) {
  const { m, box, mark } = k;
  const start = side>0 ? 21.11 : -24.85;
  const x = (d:number) => start + side*d;
  for (const d of [-.14,5.724]) {
    box(m.steel,x(d),2.044,4.58,.245,3.681,.231);
    box(m.steel,x(d),2.079,9.348,.242,3.738,.269);
  }
  box(m.steel,x(-.045),3.912,6.946,.241,.281,4.925);
  box(m.floor,x(3.195),.12,6.954,6.723,.192,4.738);
  box(m.seam,x(6.541),2.009,6.953,.069,3.711,4.706);
  box(m.seam,x(3.302),2.008,4.608,6.386,3.714,.064);
  box(m.seam,x(3.302),2.008,9.306,6.386,3.714,.063);
  for (const z of [5.828,8.092]) {
    box(m.ink,x(6.454),1.586,z,.162,2.756,2.04);
    for (const s of signs) box(m.steel,x(6.34),1.536,z+s*.401,.108,2.653,.789);
    box(m.lamp,x(6.359),2.866,z,.138,.048,1.58);
    box(m.seam,x(3.179),3.803,z,4.133,.149,.292);
    box(m.warm,x(3.179),3.719,z,4.025,.046,.137);
  }
  mark(m.lamp,side>0 ? west : east,'1',side*6.932,3.401,-side*x(6.448),.336,.505);
  for (let i=0; i<5; i++) {
    const z=4.504+i*1.226;
    box(m.steel,x(-3.379),.737,z,1.12,1.041,.196);
    box(m.ink,x(-3.384),1.266,z,1.133,.066,.184);
    box(m.teal,x(-3.774),1.314,z,.16,.032,.108);
    if (i !== 2) box(m.clear,x(-2.785),.789,z,.29,.918,.038);
  }
}

function eastLobby(k: Kit) {
  const { g, m, box, rect, mark, drum } = k;
  // Seven freestanding coloured air-outlet pylons and the first-floor
  // directory are visible under the suspended globe from the west lobby.
  const hues = [m.violet,m.teal,m.seam,m.yellow,m.yellow,m.yellow,m.red];
  [-6.103,-4.27,-2.437,.113,1.96,3.806,10.48].forEach((z,j) => {
    box(m.frame,20.463,3.601,z,1.235,6.786,.864);
    box(hues[j],19.812,1.824,z,.091,3.208,.852);
    box(m.steel,19.808,3.49,z,.084,.103,.859);
    box(m.ink,20.415,6.85,z,.226,.423,.911);
    for (const y of [4.761,5.632]) {
      g.add(new THREE.CylinderGeometry(.31,.33,.147,12).rotateZ(pi/2),m.spine.material,[19.789,y,z]);
      g.add(new THREE.CylinderGeometry(.226,.251,.176,12).rotateZ(pi/2),m.ink.material,[19.764,y,z]);
    }
  });
  // A short route marker beside the first bank of gates.
  drum(m.steel,14.96,.264,-4.423,.384,.112,10);
  box(m.teal,14.96,1.437,-4.423,.361,2.294,.696);
  mark(m.white,west,'1',-4.423,2.172,-14.747,.289,.423);
  for (let i = 0; i < 5; i++) rect(m.white,west,-4.412,1.86-.122*i,-14.773,.413-.051*i,.027,.024);
  palm(k,17.738,ground,-1.358,1.28);
  palm(k,17.12,ground,11.033,1.39);
}

function westPavilion(k: Kit) {
  const { g, m, box, drum, window } = k;
  const x = -17.82, z = -.439;
  const h = 10.27;
  // Dark, fluted funnel under the rectangular part of the exhibition.
  // The metal folds widen progressively up to the luminous soffit.
  drum(m.ink,x,ground+h/2,z,6.039,h,64,4.372);
  for (let i = 0; i < 105; i++) {
    const angle = i*2*pi/105;
    const v = (r:number,y:number,a:number): Vec3 => [x+r*Math.cos(angle+a),y,z+r*Math.sin(angle+a)];
    for (const s of signs) {
      m.steel.quad(v(4.527,ground,0),v(6.197,ground+h,0),v(6.063,ground+h,.019*s),v(4.387,ground,.019*s));
    }
  }
  for (const a of [.184,.575,1.021,1.522,2.136,-.541,-1.075]) {
    const c = Math.cos(a), s = Math.sin(a);
    for (const y of [6.443,7.351]) {
      const r = 4.583+y*.161;
      const jet = (v:number,d:number,finish:THREE.Material) => {
        const geo = new THREE.CylinderGeometry(v,v*1.137,.281,12).rotateZ(-pi/2).rotateY(-a);
        g.add(geo,finish,[x+(r+d)*c,y,z+(r+d)*s]);
      };
      jet(.261,0,m.spine.material);
      jet(.184,.079,m.seam.material);
    }
  }
  drum(m.frame,x,10.62,z,6.499,.353,48);
  drum(m.cyan,x,10.46,z,6.509,.116,48);
  drum(m.steel,x,.357,z,4.615,.286,48);
  drum(m.warm,x,.512,z,4.604,.049,48);
  box(m.panel,-18.36,20.771,z,12.887,19.973,23.932);
  box(m.seam,-18.36,10.773,z,12.789,.103,23.806);
  for (const s of signs) {
    for (let j=0; j<7; j++) {
      drum(m.warm,-23.661+j*1.766,10.707,z+s*9.456,.085,.051,8);
    }
  }
  for (const s of signs) {
    const f = s>0 ? south : (u:number,y:number,d=0):Vec3=>[-u,y,-d];
    const d = 11.973+z*s, u = -s*18.36;
    for (let i=0; i<4; i++) {
      const y = 11.503 + i*4.764;
      window(m.blue,f,u-6.32,u+6.32,y,y+3.981,d+.056,8,1,4,i);
      k.rect(m.cyan,f,u,y+.499,d+.126,12.38,.163,.163);
      k.rect(m.frame,f,u,y-.085,d+.108,12.71,.293,.254);
      for (let j=-2; j<=2; j++) k.rect(m.frame,f,u+j*2.37,y+1.954,d+.166,.089,4.105,.199);
    }
  }
  for (let j=0; j<4; j++) {
    const h0=11.331+j*4.76;
    window(m.blue,east,-11.22,11.86,h0,h0+3.771,-11.841,14,1,7,j);
    for (let i=0; i<4; i++) {
      const a = -11.62+i*5.61;
      m.spine.strut([-11.768,h0,a],[-11.768,h0+3.803,a+5.614],.184);
      m.spine.strut([-11.76,h0+3.803,a],[-11.76,h0,a+5.614],.183);
    }
  }
  for (let j=0; j<18; j++) {
    const a = j*pi/9;
    drum(m.warm,x+6.23*Math.cos(a),10.437,z+6.23*Math.sin(a),.081,.04,8);
  }
}

// Staffed check-in desk beside the escalator. The return of the
// queue is kept to the north of the unobstructed east-west aisle.
function checkIn(k: Kit) {
  const { m, box, mark, drum, oval } = k;
  const x = 7.692, z = -.653;
  box(m.ink,x,.693,z,.789,.965,3.649);
  box(m.wood,x-.388,.731,z,.081,.797,3.527);
  box(m.steel,x,1.183,z,.936,.086,3.703);
  for (const offset of [-.861,.821]) {
    box(m.ink,x,1.354,z+offset,.091,.306,.088);
    box(m.seam,x-.059,1.561,z+offset,.075,.331,.504);
    box(m.violet,x-.097,1.52,z+offset,.017,.139,.136);
    box(m.ink,x-.214,1.261,z+offset+.398,.213,.072,.157);
    box(m.teal,x-.235,1.302,z+offset+.398,.123,.024,.092);
  }
  mark(m.white,west,'服务',z,.846,-x+.441,.722,.247);
  const bannerX = x+.043, bannerZ = z+2.517;
  box(m.steel,bannerX,.265,bannerZ,.507,.106,.91);
  box(m.violet,bannerX,1.241,bannerZ,.072,1.881,.824);
  mark(m.lamp,west,'1F',bannerZ,1.816,-bannerX+.045,.492,.326);
  for (let i=0;i<4;i++) {
    box(m.white,bannerX-.044,1.431-i*.118,bannerZ-.068,.021,.039,.528-i*.06);
  }
  for (const s of signs) {
    m.warm.strut([bannerX-.059,.676,bannerZ],[bannerX-.059,.866,bannerZ+s*.19],.038);
  }
  for (let i=0; i<4; i++) {
    const b = z-3.184+2.023*i;
    drum(m.steel,x-1.484,.68,b,.033,.941,8);
    drum(m.steel,x-1.484,.247,b,.208,.073,8);
    drum(m.ink,x-1.484,1.139,b,.052,.124,8);
    if (i) box(m.red,x-1.484,1.142,b-1.0115,.024,.095,2.023);
  }
  palm(k,x-1.443,ground,z-4.42,1.397);
  for (const s of signs) {
    const u = axis+s*2.721;
    drum(m.white,u,.641,-10.54,.582,.901,16,.431);
    drum(m.frame,u,1.092,-10.54,.587,.061,16);
    oval(m.green,u,1.151,-10.54,.593,.233,.596,8);
    for (let i=0; i<12; i++) {
      const a = 2.4*i, d = .131*Math.sqrt(i);
      oval(m.red,u+d*Math.cos(a),1.393-d*.346,-10.54+d*Math.sin(a),.151,.097,.154,5);
    }
  }
}

function reception(k: Kit) {
  const { m, box, drum, mark } = k;
  const x = -10.51, z = -7.123;
  box(m.seam,x,.687,z,5.79,.915,1.117);
  box(m.wood,x,.761,z+.488,5.68,.831,.189);
  box(m.white,x,1.197,z,5.997,.117,1.318);
  box(m.warm,x,.338,z+.592,5.677,.045,.035);
  for (const s of signs) {
    drum(m.steel,x+s*1.28,1.274,z,.186,.055,10);
    box(m.ink,x+s*1.28,1.423,z,.109,.345,.062);
    box(m.ink,x+s*1.28,1.628,z,.667,.415,.037);
    box(m.frame,x+s*1.28,1.642,z+.022,.512,.313,.013);
    box(m.seam,x+s*1.28,1.287,z-.337,.546,.044,.187);
    box(m.ink,x+s*1.28,.72,z-1.095,.657,.112,.544);
    box(m.ink,x+s*1.28,.981,z-1.323,.622,.541,.094);
    drum(m.steel,x+s*1.28,.461,z-1.095,.041,.459,8);
    drum(m.seam,x+s*1.28,.249,z-1.095,.249,.061,10);
  }
  mark(m.white,south,'咨询',x,.895,z+.603,.793,.228);
  mark(m.white,south,'INFORMATION',x,.633,z+.606,1.32,.115);
  palm(k,-6.569,ground,-7.242,1.24);
  palm(k,-13.734,ground,9.671,1.46);
  for (const s of signs) {
    // Retractable belts leave the route between both revolving doors free.
    for (let j=0; j<5; j++) {
      const x = axis+s*(3.317+j*2.197);
      drum(m.steel,x,.689,12.1,.033,.964,8);
      drum(m.steel,x,.245,12.1,.209,.07,10);
      drum(m.ink,x,1.161,12.1,.054,.125,8);
      if (j) box(m.red,x-s*1.099,1.158,12.1,2.197,.097,.023);
    }
    palm(k,axis+s*13.74,ground,13.552,1.28);
  }
  // Glass rails on the open rear gallery carry around the entry.
  for (let j=0; j<6; j++) {
    const x=-8.232+j*5.122;
    drum(m.steel,x,2.737,-15.388,.168,5.071,12);
    for (const z of [-14.7,-10.29]) drum(m.warm,x,5.128,z,.129,.054,10);
  }
}

export function infoHall(k: Kit) {
  const { box, m } = k;
  box(m.floor,-1.873,ground/2,-.28,46.022,ground,frontZ-backZ);
  for (let i=-8; i<=8; i++) box(m.ink,axis+i*2.488,ground+.003,-.239,.181,.008,29.18);
  for (const z of [-14.78,14.234]) box(m.ink,axis,.214,z,41.288,.01,.124);
  frameWalls(k);
  for (const side of signs) liftBank(k,side);
  eastLobby(k);
  westPavilion(k);
  reception(k);
  checkIn(k);
}
