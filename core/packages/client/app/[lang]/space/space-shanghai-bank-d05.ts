import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, wordmark, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// No. 32 Qinhuangdao Road, East Pier building D. OSM records the restaurant
// and its 26.61 x 41.32 m footprint, without a surveyed building height.
// https://www.openstreetmap.org/way/307917289
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html (D building, front)
// https://www.cnpp100.com/uploads/allimg/181021/1-1Q0211FH20-L.jpg (door)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439110
// Scale the six round windows and the off-centre vestibule from the north
// elevation. Estimate an 8.15 m ridge against the adjacent terminal's 7.94 m
// ridge. Roof vents, rear hip, service elevations, room depth and lighting
// are interpretations of the aerial and street views of this period.
const way = 307917289;
const circles = [-10.53, -3.07, .36, 3.79, 7.22, 10.65];
const entry = -6.8, floor = .21, eye = 2.47, radius = 1.346, count = 40;
const eave = 5.12, ridge = 8.15, front = 4.46, gable = -3.61;
const pair = [-1, 1] as const;

function workshop(lots: Lot, material: MaterialFactory) {
  const {g, finish, outline, group} = block('Obelisco at Qinhuangdao Road', [1366.5,171.65], lots, material);
  const [ne, nw, , se] = outline(way);
  const half = length(ne,nw)/2, depth = length(ne,se);
  // X increases to the right when facing the doorway from the car park.
  // Retain the small skew between the two measured sides of the footprint.
  const axis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(nw[0]-ne[0],0,nw[1]-ne[1]).normalize(),
    new THREE.Vector3(0,1,0),
    new THREE.Vector3(ne[0]-se[0],0,ne[1]-se[1]).normalize(),
  );
  const m = {
    brick: heritageFinish(finish('Blue grey kiln brick',0x635e5b,.036,.88,.11),'brick'),
    iron: finish('Blackened iron',0x22262a,.46,.4,.055),
    zinc: finish('Folded metal',0x5f686e,.54,.39,.083),
    glass: regentGlass(finish('Smoked glass',0x74969c,.22,.153,.052)),
    jade: finish('Sage window fascia',0x77968b,.21,.46,.19),
    wood: finish('Stained oak',0x774432,.1,.57,.18),
    brass: finish('Aged brass',0xc79753,.56,.36,.34),
    sign: finish('Porcelain letters',0xf4ede2,.15,.34,.91),
    glow: finish('Warm opal',0xffc986,.025,.41,1.74),
  };
  const batches = new Map<THREE.Material,Members>();
  function batch(mat: THREE.Material) {
    let run = batches.get(mat);
    if (!run) { run = new Members(g,mat); batches.set(mat,run); }
    return run;
  }
  const box = (mat: THREE.Material, x:number,y:number,z:number,w:number,h:number,d:number) =>
    g.box([w,h,d],[x,y,z],mat);
  const rod = (mat: THREE.Material,a:Vec3,b:Vec3,w:number,h=w) => batch(mat).strut(a,b,w,4,h);
  function end() {
    for (const run of batches.values()) run.flush();
    const building = group();
    for (const mesh of building.children as THREE.Mesh[]) {
      mesh.geometry.translate(0,0,depth/2).applyMatrix4(axis);
    }
    return building;
  }
  return {g,m,half,depth,box,batch,rod,end};
}
type Shop = ReturnType<typeof workshop>;

// True apertures expose the brick reveals, recessed glazing and lit room.
function windows({g,m,half,box,batch}: Shop) {
  const wall = new THREE.Shape();
  wall.moveTo(-half,0);
  wall.lineTo(entry-1.91,0);
  wall.lineTo(entry-1.91,3.575);
  wall.lineTo(entry+1.91,3.575);
  wall.lineTo(entry+1.91,0);
  wall.lineTo(half,0);
  wall.lineTo(half,front);
  wall.lineTo(-half,front);
  wall.closePath();
  for (const x of circles) {
    const hole = new THREE.Path();
    hole.absarc(x,eye,radius,0,Math.PI*2,true);
    wall.holes.push(hole);
  }
  g.add(new THREE.ExtrudeGeometry(wall,{depth:.294,bevelEnabled:false,curveSegments:count/2}),
    m.brick,[0,0,-.294]);
  for (const x of circles) {
    const p = (j:number,r:number,z:number):Vec3 => {
      const t = j*Math.PI*2/count;
      return [x+r*Math.cos(t),eye+r*Math.sin(t),z];
    };
    for (let i=0; i<count; i++) {
      const j=i+1;
      const ring = (mat: THREE.Material,r:number,z:number,s:number,d:number) =>
        batch(mat).quad(p(i,r,z),p(j,r,z),p(j,s,d),p(i,s,d));
      ring(m.iron,radius,-.063,1.277,-.063);
      ring(m.iron,1.277,-.063,1.277,-.155);
      ring(m.iron,radius,.043,radius,0);
      ring(m.iron,radius+.043,.043,radius,.043);
      ring(m.iron,radius+.043,0,radius+.043,.043);
      batch(m.glass).triangle([x,eye,-.143],p(i,1.278,-.143),p(j,1.278,-.143));
      // The radial brick headers run across the upper semicircle.
      if (i<count/2) {
        const a=i+.027, b=j-.027;
        batch(m.brick).quad(p(a,1.532,.017),p(b,1.532,.017),p(b,1.39,.017),p(a,1.39,.017));
        batch(m.zinc).quad(p(a,1.532,0),p(b,1.532,0),p(b,1.532,.017),p(a,1.532,.017));
      }
    }
    for (const s of pair) {
      box(m.iron,x+s*.336,eye,-.085,.071,2.52,.152);
      box(m.iron,x,eye+s*.841,-.079,.701,.073,.14);
    }
    box(m.iron,x,eye,.052,3.28,.532,.145);
    box(m.jade,x,eye,.137,3.204,.474,.042);
  }
}

function dining({m,box,g,half}: Shop) {
  box(m.wood,0,4.113,-2.756,half*2-.52,.188,4.99);
  box(m.iron,0,2.12,-5.23,half*2-.55,4.14,.19);
  for (const [i,x] of circles.entries()) {
    const z = -1.52 - (i%2)*.38;
    // Stagger the lamps behind the crossbars. Opal shades use the city's
    // night illumination uniform and share the canopy downlight material.
    const h = 3.122+.066*Math.sin(i*2);
    box(m.iron,x,h+(4.02-h)/2,z,.023,4.02-h,.023);
    g.add(new THREE.CylinderGeometry(.078,.25,.19,12),m.brass,[x,h+.051,z]);
    g.add(new THREE.CylinderGeometry(.219,.177,.161,12),m.glow,[x,h-.11,z]);
    box(m.wood,x,.915,z,1.48,.094,.857);
    box(m.iron,x,.547,z,.119,.679,.124);
    box(m.iron,x,.238,z,.734,.057,.436);
    box(m.wood,x,.815,-3.326,2.78,1.243,.285);
    box(m.wood,x,.463,-2.912,2.77,.53,.566);
    for (const s of pair) {
      box(m.wood,x+s*1.376,2.139,-4.978,.167,3.86,.381);
      box(m.brass,x+s*.363,1.002,z,.403,.093,.194);
      box(m.sign,x+s*.363,1.059,z,.311,.025,.152);
    }
    box(m.wood,x,2.269,-5.052,2.629,2.79,.129);
    // A narrow backlit timber screen reads through the lower glass.
    box(m.glow,x,1.638,-4.914,2.54,.358,.053);
    for (let k=-3;k<=3;k++) box(m.wood,x+k*.355,1.637,-4.871,.092,.396,.07);
    for (let j=0;j<3;j++) {
      box(m.iron,x,1.844+j*.524,-4.839,2.594,.091,.329);
      if ((i+j)%3) box(m.glow,x,1.792+j*.524,-4.917,2.377,.023,.102);
    }
  }
}

function entrance({m,box,batch,rod,g}: Shop, font: Font) {
  const x = entry;
  // Oak vestibule with glass sidelights and two recessed door leaves.
  for (const s of pair) {
    const side = x+s*1.432, leaf = x+s*.492;
    box(m.wood,x+s*1.884,1.903,-.232,.119,3.404,.622);
    box(m.wood,x+s*.991,1.901,-.279,.116,3.401,.581);
    box(m.wood,side,.359,-.112,.844,.32,.231);
    batch(m.glass).quad([side-.414,.5,-.102],[side+.414,.5,-.102],
      [side+.414,3.462,-.102],[side-.414,3.462,-.102]);
    for (const t of pair) box(m.wood,leaf+t*.451,1.483,-.466,.079,2.553,.117);
    for (const h of [.371,2.672]) box(m.wood,leaf,h,-.466,.851,h<1?.312:.116,.124);
    batch(m.glass).quad([leaf-.438,.474,-.49],[leaf+.438,.474,-.49],
      [leaf+.438,2.721,-.49],[leaf-.438,2.721,-.49]);
    const pull = x+s*.131;
    box(m.brass,pull,1.34,-.287,.034,.649,.053);
    for (const h of [1.071,1.61]) box(m.brass,pull,h,-.391,.029,.032,.219);
    box(m.iron,x+s*1.057,1.431,-1.468,.112,2.48,1.87);
    box(m.wood,x+s*1.158,1.671,-3.636,.146,2.941,2.57);
  }
  box(m.wood,x,2.813,-.266,1.995,.134,.623);
  box(m.iron,x,3.185,-.379,1.991,.641,.267);
  box(m.wood,x,3.526,-.166,3.807,.156,.458);
  box(m.glow,x,2.677,-1.985,1.53,.056,.148);
  box(m.wood,x,2.75,-1.965,2.17,.123,3.01);
  box(m.brass,x,.245,-.34,1.963,.036,.299);
  // Brass-framed menu stand just inside the right sidelight.
  const menu = x+1.419;
  box(m.brass,menu,.251,-.467,.517,.094,.441);
  for (const s of pair) box(m.brass,menu+s*.109,.617,-.486,.024,.698,.027);
  box(m.brass,menu,1.277,-.481,.673,.861,.052);
  box(m.jade,menu,1.277,-.448,.614,.797,.026);
  for (let i=0;i<8;i++) box(m.sign,menu,1.562-i*.079,-.43,i%4===0?.232:.47,.012,.012);

  const cap = (i:number,z:number):Vec3 => {
    const u=i/10;
    return [x+2.103*u,3.434+.675*(1-u*u),z];
  };
  const foot = (i:number,z:number):Vec3 => [x+2.103*i/10,3.387,z];
  for (let i=-10;i<10;i++) {
    const j=i+1;
    batch(m.iron).quad(foot(i,1.084),foot(j,1.084),cap(j,1.084),cap(i,1.084));
    batch(m.zinc).quad(cap(i,1.084),cap(j,1.084),cap(j,-.063),cap(i,-.063));
    rod(m.brass,cap(i,1.087),cap(j,1.087),.036);
  }
  for (const s of pair) {
    const k=s*10;
    batch(m.iron).quad(foot(k,.002),foot(k,1.084),cap(k,1.084),cap(k,.002));
    box(m.glow,x+s*1.298,3.333,.627,.293,.035,.081);
  }
  box(m.iron,x,3.367,.501,4.217,.073,1.176);
  wordmark(g,localFace(0,0,0),font,'OBELISCO',[x,3.712,1.076],2.736,.323,m.sign,
    { depth:.049, weight:0, spacing:.136, curveSegments:2 });
}

// The south service road meets the footprint, and the existing cruise hall's
// west roof is only 25 cm from the opposite side. Keep all projections short.
function returns({m,box,batch,half,depth: drip}: Shop) {
  // Keep the surveyed southern drip line but set the wall back inside the
  // 4 m carriageway edge of way 1370138601 (local z about -39.85 m).
  const depth = drip-1.784;
  // Local zero is the city lot datum (-0.65 m). The continuous footing
  // extends 50 mm into cityGround (-1 m) without changing the sill height.
  const bottom = -.4;
  box(m.zinc,0,(floor+bottom)/2,(4.064-depth)/2,half*2-.024,floor-bottom,depth+4.064);
  // Meet the near kerb of the 4 m service way 991965608, projected from
  // (1350.7,141) to (1366,140.7). Local .01 = the road's Y of -.64 m.
  const paving = batch(m.zinc), w = half-.012;
  const lip = (x:number) => 8.2647-Math.max(0,x-1.3014)*.04971;
  for (const [a,b] of [[-w,1.3014],[1.3014,w]]) {
    paving.quad([a,floor,4.064],[a,.01,lip(a)],[b,.01,lip(b)],[b,floor,4.064]);
    paving.quad([a,bottom,lip(a)],[b,bottom,lip(b)],[b,.01,lip(b)],[a,.01,lip(a)]);
  }
  for (const s of pair) {
    const x=s*w, z=lip(x);
    const a:Vec3=[x,floor,4.064], b:Vec3=[x,.01,z], c:Vec3=[x,bottom,z], d:Vec3=[x,bottom,4.064];
    if (s === 1) paving.quad(a,b,c,d);
    else paving.quad(a,d,c,b);
  }
  box(m.brick,0,eave/2,-depth+.136,half*2,eave,.272);
  for (const s of pair) {
    const x = s*half;
    box(m.brick,x-s*.146,eave/2,(gable-depth+.272)*.5,.292,eave,depth+gable-.272);
    box(m.brick,x-s*.146,front/2,(gable-.289)*.5,.292,front,-gable-.289);
    const a: Vec3 = [x,front,-.289], b: Vec3 = [x,eave,gable], c: Vec3 = [x,front,gable];
    if (s === 1) batch(m.brick).triangle(a,c,b);
    else batch(m.brick).triangle(a,b,c);
    for (let i=0; i<9; i++) {
      const z = gable - (depth+gable-.57)*i/8;
      box(m.brick,x,2.56,z,.189,5.106,.327);
      box(m.iron,x,4.881,z,.213,.167,.464);
      if (i===0 || i===8) box(m.zinc,x+s*.127,2.593,z,.113,4.955,.142);
    }
  }
  // High side lights facing the parking lane. The east party wall is solid.
  for (let i=0; i<8; i++) {
    const z = gable - (depth+gable-.57)*(i+.5)/8;
    box(m.iron,half+.043,3.304,z,.104,1.719,3.926);
    box(i%3===1 ? m.wood : m.zinc,half+.109,3.318,z,.046,1.461,3.612);
    for (const s of pair) box(m.iron,half+.151,3.311,z+s*.623,.078,1.521,.072);
    box(m.iron,half+.163,3.719,z,.089,.06,3.727);
    box(m.zinc,half+.108,2.418,z,.288,.126,4.05);
  }
  for (let i=-2; i<=2; i++) {
    const x = i*4.926;
    box(m.iron,x,2.63,-depth,4.42,3.654,.101);
    for (let j=-1; j<=1; j++) {
      box(m.zinc,x+j*1.364,2.668,-depth-.052,1.274,3.359,.041);
      box(m.iron,x+j*1.364,3.765,-depth-.082,1.315,.086,.057);
      if ((i+j)%2) box(m.glow,x+j*1.364,4.219,-depth-.079,1.228,.058,.042);
    }
    box(m.brick,x,.704,-depth-.008,4.677,.231,.219);
  }
}

function covering({m,half,depth,box,batch,rod}: Shop) {
  const width = half+.136, lip = -depth-.097, hip = lip+width;
  const sheet = batch(m.zinc);
  const crown: Vec3 = [0,ridge,gable], end: Vec3 = [0,ridge,hip];
  const corner = (s:number,z:number): Vec3 => [s*width,eave,z];
  sheet.quad(corner(-1,gable),crown,end,corner(-1,lip));
  sheet.quad(crown,corner(1,gable),corner(1,lip),end);
  sheet.triangle(corner(-1,lip),end,corner(1,lip));
  rod(m.iron,crown,end,.214,.162);
  for (const s of pair) {
    rod(m.iron,corner(s,lip),end,.125,.159);
    rod(m.iron,corner(s,gable),crown,.191,.239);
    box(m.iron,s*width,5.064,(gable+lip)/2,.121,.223,gable-lip+.016);
    for (let i=1; i<49; i++) {
      const z = gable + (lip-gable)*i/49;
      const x = Math.max(0,hip-z);
      rod(m.zinc,[s*width,eave,z],[s*x,ridge-x*(ridge-eave)/width,z],.031,.052);
    }
  }
  for (let i=-16;i<=16;i++) {
    const t = i/17;
    rod(m.zinc,[t*width,eave,lip],[t*width,ridge-Math.abs(t)*(ridge-eave),hip-width*Math.abs(t)],.034,.047);
  }
  box(m.iron,0,5.034,lip,2*width,.214,.096);
  // The glazed louvre triangle sits behind the lower, shallow entrance roof.
  batch(m.iron).triangle(corner(-1,gable),corner(1,gable),crown);
  for (let i=1; i<16; i++) {
    const t=i/16;
    box(m.zinc,0,eave+t*(ridge-eave),gable+.024,2*width*(1-t)*.642,.073,.105);
  }
  for (let i=-5; i<=5; i++) {
    const t = i/6, h = (ridge-eave)*(1-Math.abs(t));
    box(m.iron,t*width,eave+h/2,gable+.087,.127,h,.157);
  }
  const roof = (x:number,z:number): Vec3 => [x,front+z*(eave-front)/gable,z];
  sheet.quad(roof(-width,.713),roof(width,.713),roof(width,gable),roof(-width,gable));
  box(m.iron,0,4.228,.694,2*width,.248,.193);
  box(m.zinc,0,4.344,.773,2*width+.024,.065,.092);
  box(m.iron,0,4.121,.32,2*width-.058,.095,.641);
  for (let i=-20; i<=20; i++) {
    const x = width*i/20;
    rod(m.zinc,roof(x,.714),roof(x,gable),.035,.043);
  }
  for (const s of pair) {
    rod(m.iron,[s*width*.662,eave,gable+.1],[0,ridge,gable+.1],.147,.15);
    // A dark rectangular ventilator either side of the centre line.
    const x=s*4.196;
    box(m.iron,x,4.959,-2.462,3.252,.428,1.657);
    for (let i=-4;i<=4;i++) box(m.zinc,x,5.187,-2.462+i*.173,3.178,.082,.086);
  }
}

// The local sign font lacks four characters. Draw the five channel letters
// together to retain the stroke widths in the frontal photograph.
const letters: number[][][] = [
  [[.7,9.8,.7,.9,3.5,.9,2.35,3.95,3.24,5.52,3.1,7.2,1.56,7.3],
    [3.85,.96,9.82,.96],[8.57,1,8.57,9.18,6.65,9.27],
    [4.31,7.1,4.31,3.06,6.66,3.06,6.66,6.49,4.31,6.49]],
  [[.17,2.94,4.32,2.94],[2.37,.31,2.37,9.78],[2.32,3.07,.19,7.38],[2.37,3.67,4.04,5.66],
    [4.91,9.14,4.91,.86,8.91,.86,8.91,4.99,4.91,4.99],[4.91,2.87,8.91,2.87],
    [4.83,9.18,7.18,8.26],[6.31,5.04,7.23,7.38,9.64,9.45],[7.35,7.38,9.5,5.76]],
  [[.41,1.39,3.44,1.39,1.1,4.46,3.49,4.46,2.54,7.53,.32,9.65],
    [.61,5.94,2.65,8.08,4.93,9.18,9.87,9.22],[9.07,.64,4.55,1.56],
    [6.96,1.12,6.96,7.56],[4.19,4.34,9.8,4.34],[4.65,7.58,9.36,7.58]],
  [[4.89,.27,5.83,1.87],[9.74,1.87,1.53,1.87,1.39,6.78,.35,9.35],
    [2.73,5.34,9.32,5.34],[6,2.77,6,9.06],[2.06,9.08,9.88,9.08]],
  [[.92,9.9,.92,.88,9.14,.88,9.14,9.89],[.92,9.23,9.1,9.23],[2.77,2.62,7.35,2.62],
    [2.04,4.58,8.03,4.58],[4.16,4.58,3.89,6.67,2.39,7.94],
    [5.84,4.58,5.84,7.53,7.56,7.53,7.83,6.54]],
];

function roofLetters({m,box,g,rod}: Shop) {
  for (const y of [4.969,5.383,5.632]) box(m.iron,0,y,-1.362,10.246,.043,.061);
  letters.forEach((character,i) => {
    const x=(i-2)*2.323;
    for (const s of pair) {
      const u=x+s*.31;
      box(m.iron,u,5.178,-1.425,.052,1.003,.092);
      rod(m.iron,[u,5.374,-1.45],[u,4.792,-2.335],.047);
    }
    character.forEach((path,j) => {
      const pt = (k:number):Vec3 => [x+(path[k]-5)*.091,5.78-path[k+1]*.092,-1.309+.002*j];
      for (let k=2;k<path.length;k+=2) {
        const a=pt(k-2), b=pt(k), z=.00063*k;
        const dx=b[0]-a[0], dy=b[1]-a[1], ext=.027/Math.hypot(dx,dy);
        g.beam([a[0]-dx*ext,a[1]-dy*ext,a[2]+z],[b[0]+dx*ext,b[1]+dy*ext,b[2]+z],.08,m.sign,.083);
      }
    });
  });
}

function forecourt({m,g,box}: Shop) {
  // Preserve an open approach to the entrance. The short striped bollards
  // stop below the window sills and stand only on the shop apron.
  for (const x of [-2.01,-.27,2.98,6.15,8.16,10.15,11.85]) {
    const z=.935;
    const cuts = [0,.077,.147,.216,.286,.355,.425,.607];
    const size = (h:number) => .121-.072*h/.607;
    for (let i=1;i<cuts.length;i++) {
      const a=cuts[i-1], b=cuts[i];
      g.add(new THREE.CylinderGeometry(size(b),size(a),b-a,9,1,true),
        i%2 ? m.iron : m.brass,[x,floor+(a+b)/2,z]);
    }
    g.add(new THREE.CircleGeometry(.049,9,-Math.PI/2).rotateX(-Math.PI/2),m.iron,[x,floor+.607,z]);
  }
  for (const x of [12.163,12.999]) {
    box(m.iron,x,.402,1.217,.307,.405,.312);
    g.add(new THREE.CylinderGeometry(.031,.055,6.154,8),m.sign,[x,3.643,1.217]);
    g.add(new THREE.CylinderGeometry(.072,.071,.104,8),m.brass,[x,6.735,1.217]);
  }
}

export const bankD05: ShanghaiSite = {
  key: 'bankD05',
  ways: [way],
  build(lots, material, font) {
    const k = workshop(lots,material);
    returns(k);
    covering(k);
    windows(k);
    dining(k);
    entrance(k,font);
    roofLetters(k);
    forecourt(k);
    return k.end();
  },
};
