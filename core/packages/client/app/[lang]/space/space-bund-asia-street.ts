import * as THREE from 'three';
import { ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import {
  arch, arc, centre, each, inset, pitch, plinth, rect, sides, upperDeck,
  type Mat, type Yard,
} from './space-bund-asia-masonry';

// Street elevations from the March 2026 gmp photographs of the new museum.
// The quoin windows sit on the single chamfer, shared by both streets.
export const mid = [[9.64,12.01],[13.78,16.04],[17.5,19.26]];
const high = [[21.63,23.62],[25.35,27.26]];
const timber = -.27;
const wingAxes = [11.523,15.163];
const casement = 1.797;
export const projectorHeight = 9.016;
export const intervals = (half:number) => [
  [centre,wingAxes[0]-casement/2],
  [wingAxes[0]+casement/2,wingAxes[1]-casement/2],
  [wingAxes[1]+casement/2,half],
];

export function sash(k: Yard, f: Face, x: number, lo: number, hi: number, w: number,
  z: number, glass: Mat | null, cols = 4, rows = 4) {
  const {bar,pane} = k;
  const h = hi-lo, y = (lo+hi)/2;
  // Clear glazing is owned by the corresponding interior. Retain the steelwork.
  if (glass) pane(f,x,y,z,w+.018,h+.018,glass);
  for (let i=1;i<cols;i++) {
    bar(f,x+w*(i/cols-.5),y,z-.004,i*2===cols?.062:.034,h+.005,.058);
  }
  for (let j=1;j<rows;j++) {
    bar(f,x,lo+h*j/rows,z-.006,w+.007,j===rows-1?.052:.031,.049);
  }
}

function wedgeLintel(k: Yard, f: Face, x: number, top: number, z: number, w: number, h: number, stone: Mat) {
  const {slab,m} = k;
  const points = (i:number,y:number) => x+(i-2.5)/5*(w+y*.78);
  for (const i of each(5)) {
    const keystone = i===2;
    const height = h+(keystone?.045:0);
    slab(f,[
      [points(i,0)+.01,top+.012],[points(i+1,0)-.01,top+.012],
      [points(i+1,h)-.012,top+height],[points(i,h)+.012,top+height],
    ],z-.015,keystone?.118:.076,keystone ? m.cut : stone);
  }
}

// Narrow channels in the smooth cement finish stop at a window or a
// splayed lintel. Use a sloping upper and lower arris around the shadow.
export function channel(k: Yard, f: Face, a: number, b: number, y: number, z: number,
  gaps: [number,number][]) {
  const {m,quad} = k;
  function run(left: number, right: number) {
    if (right-left<.035) return;
    quad(f,[left,y-.028,z+.002],[right,y-.028,z+.002],[right,y+.004,z+.017],[left,y+.004,z+.017],m.joint);
    quad(f,[left,y+.004,z+.017],[right,y+.004,z+.017],[right,y+.037,z+.001],[left,y+.037,z+.001],m.lip);
  }
  let left = a;
  for (const [x,r] of gaps) {
    run(left,Math.min(b,x-r));
    left=Math.max(left,x+r);
  }
  run(left,b);
}

// The eastern windows to the left of the door have a small, two-colour
// illuminated inlay behind the transom. No names from earlier tenants.
function windowInlay(k: Yard, f: Face, x: number, z: number) {
  const {m,skin,pane} = k;
  const tab: Plan = [
    [-.016,.277],[-.171,.277],[-.233,.255],[-.275,.206],[-.287,.147],
    [-.287,-.277],[-.018,-.277],[-.018,-.087],[-.102,-.087],[-.102,-.179],
    [-.187,-.179],[-.187,.119],[-.171,.159],[-.146,.173],[-.108,.173],
    [-.108,.012],[.035,.012],[.035,.069],[-.016,.069],
  ];
  for (const s of sides) {
    const path: Plan=tab.map(([a,b])=>[x+a*s,3.164+b*s]);
    skin(f,path,[],z+.023,0,s>0?m.enamel:m.aqua);
  }
  pane(f,x,3.173,z+.047,.863,1.096,m.clear);
}

function streetLight(k: Yard, f: Face, x: number, z: number, wing: boolean, display: boolean) {
  const {m,box,pane,bar,slab} = k;
  const r = 1.154, glassZ = z-.307;
  // Slender central steel bars sit behind the much heavier granite
  // crossbars. The upper two outside panes end on the circular intrados.
  for (const upper of [false,true]) {
    const lo = upper ? 5.06 : .955, hi = upper ? 6.50+r : 3.81;
    const transom = upper ? 6.46 : 2.565;
    if (!upper) pane(f,x,(lo+hi)/2,glassZ,r*2+.024,hi-lo+.029,display ? m.blue : m.cool);
    for (const side of sides) {
      const h = hi-lo-(upper?.143:0);
      box(f,x+side*.555,lo+h/2,z-.173,.165,h+.012,.224,wing?m.cut:m.granite);
      bar(f,x+side*.436,lo+h/2,glassZ-.003,.043,h,.065);
      bar(f,x+side*1.10,(lo+transom)/2,glassZ-.003,.064,transom-lo,.067);
    }
    bar(f,x,(transom+lo)/2,glassZ-.003,.042,transom-lo,.075);
    box(f,x,transom,z-.157,2*r+.009,.169,.212,m.cut);
    if (upper) {
      box(f,x,lo-.058,z-.035,2*r+.286,.126,.582,m.cut);
      for (let j=0;j<11;j++) {
        const a = (j/11-.5)*Math.PI+.006, b = ((j+1)/11-.5)*Math.PI-.006;
        const outer = r+(j===5?.92:.55);
        const path = [...arc(x,6.5,r,a,b,2),...arc(x,6.5,outer,b,a,2)];
        slab(f,path,z-.017,j===5?.21:.088,j===5?m.cut:m.granite);
      }
      slab(f,[[x-.117,7.60],[x+.117,7.60],[x+.206,8.68],[x-.206,8.68]],z+.158,.102,m.cut);
    } else {
      box(f,x,lo-.065,z-.087,2*r+.115,.143,.482,m.granite);
      wedgeLintel(k,f,x,hi,z,2*r,.936,m.granite);
      if (display) windowInlay(k,f,x,glassZ);
    }
  }
}

export function tympanum(k: Yard, f: Face, x: number, y: number, z: number, radius: number) {
  const {m,slab,box} = k;
  const h = radius*.478;
  slab(f,[[x-radius,y],[x+radius,y],[x,y+h]],z-.037,.235,m.stucco);
  for (const side of sides) {
    const end=x+side*radius;
    for (const [rise,d,mat] of [[0,.276,m.cut],[.124,.367,m.lip]] as const) {
      const points: Plan = [[x,y+h+rise],[end,y+rise],[end,y+rise+.096],[x,y+h+rise+.096]];
      slab(f,points,z+.078,d,mat);
    }
    box(f,x+side*radius*.78,y+.029,z+.153,radius*.579,.132,.547,m.lip);
    box(f,x+side*radius*.824,y-.154,z+.081,.172,.312,.313,m.cut);
  }
  slab(f,[[x-.123,y-.451],[x+.123,y-.451],[x+.195,y+.253],[x-.195,y+.253]],z+.053,.276,m.cut);
}

function upperWindow(k: Yard, f: Face, x: number, z: number, w: number, shape: boolean, warm: boolean) {
  const {m,box} = k;
  for (const [i,[lo,hi]] of high.entries()) {
    sash(k,f,x,lo,hi,w,z+timber,i===0&&warm ? m.lit : m.cool);
    box(f,x,lo-.061,z-.023,w+.28,.139,.571,m.lip);
    if (!i && shape) {
      for (const side of sides) {
        box(f,x+side*(w/2+.082),(lo+hi)/2,z+.023,.167,hi-lo+.116,.169,m.cut);
        box(f,x+side*(w/2+.11),hi-.165,z+.115,.201,.419,.191,m.lip);
        box(f,x+side*(w/2+.146),lo-.225,z+.029,.119,.314,.154,m.cut);
      }
      box(f,x,hi+.088,z+.017,w+.612,.19,.311,m.cut);
      tympanum(k,f,x,hi+.24,z,w/2+.491);
    }
  }
}

function upperPier(k: Yard, f: Face, x: number) {
  const {m,box,slab} = k;
  box(f,x,24.27,.061,1.49,7.839,.154,m.stucco);
  box(f,x,24.38,.139,1.194,7.96,.127,m.limestone);
  box(f,x,24.57,.215,.851,6.77,.057,m.lip);
  slab(f,[[x-.366,27.48],[x+.366,27.48],[x+.572,28.728],[x-.572,28.728]],.193,.214,m.cut);
  box(f,x,28.14,.411,.59,1.052,.091,m.limestone);
  for (const side of sides) {
    const start=x+side*.671;
    for (const i of each(15)) {
      k.pane(f,start,20.799+i*.445,.144,.143,.021,m.joint);
    }
    for (const y of [27.55,27.91,28.27,28.63])
      box(f,x+side*(.364+.105*(y-27.55)),y,.41,.158,.193,.177,m.lip);
  }
  for (let i=-2;i<=2;i++) box(f,x+i*.145,27.405,.378,.094,.158,.176,m.lip);
}

function wing(k: Yard, f: Face, left: number, right: number, bays: number[], corner = false) {
  const {m,skin,box} = k;
  const c = (right+left)/2, span = right-left;
  const w = corner?1.743:casement;
  const holes=bays.flatMap(x=>mid.map(([lo,hi])=>rect(x,lo,hi,w)));
  if (corner) {
    skin(f,rect(c,8.70,upperDeck,span),holes,0,-timber-.003,m.limestone,m.cut);
  } else {
    // Separate each pier from the spandrels so its UV origin aligns with
    // a real projector. The heritage material's lamp is at (256, 256).
    // Negative V casts the broad beam up from the second-floor sill.
    for (const [start,end] of intervals(Math.max(Math.abs(left),right))) {
      const a=c>0?start:-end, b=c>0?end:-start;
      const edge=(u:number)=>[f(u,8.70),f(u,upperDeck)];
      ribbon(k.g,edge(a),edge(b),m.limestone,(rise,across)=>[
        256+(across-.5)*(b-a)*.783,256-(rise+8.70-projectorHeight+.511)*.711,
      ]);
    }
    for (const hole of holes) k.returns(f,hole,0,-timber-.003,m.cut);
    for (const x of bays) {
      let y=8.7;
      for (const [lo,hi] of mid) {
        k.pane(f,x,(y+lo)/2,0,w,lo-y,m.limestone);
        y=hi;
      }
      k.pane(f,x,(y+upperDeck)/2,0,w,upperDeck-y,m.limestone);
    }
  }
  for (const i of each(23)) {
    const y = 9.237+i*.452;
    const opening = mid.find(([a,b],j)=>y>a-.063&&y<b+(j===2?0:.935));
    const r = opening ? w/2+Math.max(0,y-opening[1])*.39 : 0;
    channel(k,f,left,right,y,0,r?bays.map(x=>[x,r]):[]);
  }
  const upperWidth = corner?1.52:1.622;
  skin(f,rect(c,upperDeck,29.8,span),bays.flatMap(x=>high.map(([lo,hi])=>rect(x,lo,hi,upperWidth))),
    0,-timber-.003,m.stucco,m.cut);
  for (const [j,x] of bays.entries()) {
    for (const [i,[lo,hi]] of mid.entries()) {
      const mat = i===0 ? null : i===1 ? (c>0&&j?m.lit:m.blue) : m.cool;
      sash(k,f,x,lo,hi,w,timber,mat,4,i===2?3:4);
      box(f,x,lo-.06,-.025,w+.289,.129,.547,m.lip);
      if (i!==2) wedgeLintel(k,f,x,hi,0,w,.921,m.limestone);
    }
    upperWindow(k,f,x,0,upperWidth,true,j===1&&c<0);
  }
  if (!corner) {
    for (const x of [left+1.005,right-1.005]) upperPier(k,f,x);
    box(f,c,27.883,.031,span-2.38,.11,.104,m.lip);
    box(f,c,24.201,.022,1.324,7.118,.094,m.limestone);
    box(f,c,24.201,.067,1.171,6.956,.04,m.stucco);
  } else {
    for (const side of sides) box(f,side*(span/2-.16),24.36,.087,.32,8.04,.224,m.cut);
  }
}

// These two storeys have deeply rusticated blocks with broad bevels,
// visibly different from the fine horizontal channels on floors 3–5.
// Cut each course against the jamb, splayed lintel or arch extrados.
function rustication(k: Yard, f: Face, left: number, right: number, bays: number[], z: number, bevel=false) {
  const levels=[.932,1.413,1.89,2.369,2.848,3.327,3.81,4.285,4.763,5.06,5.541,6.02,
    6.5,6.979,7.459,7.936,8.406,8.682];
  const positions: number[] = [], uv: number[] = [];
  function tile(a: Point,b: Point,y: number,h: number) {
    const corners=(d:number):Plan=>[[a[0]+d,y+d],[b[0]-d,y+d],[b[1]-d,y+h-d],[a[1]+d,y+h-d]];
    const back=corners(.008), face=corners(.047);
    const vertex=([u,v]:Point,d:number)=>{ positions.push(...f(u,v,z+d)); uv.push(u,v); };
    for (const i of [0,1,2,2,3,0]) vertex(face[i],0);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      vertex(back[i],-.049); vertex(back[j],-.049); vertex(face[i],0);
      vertex(face[i],0); vertex(back[j],-.049); vertex(face[j],0);
    }
  }
  for (const [row,y] of levels.slice(0,-1).entries()) {
    const top=levels[row+1];
    const radius=(v:number)=>{
      if (bevel) return y<4.763?1.001:.794;
      if (y<3.81) return 1.154;
      if (y<4.763) return 1.154+(v-3.81)*.389;
      if (y<5.06) return 0;
      if (y<6.5) return 1.154;
      return Math.max(.155,Math.sqrt(Math.max(0,1.669**2-(v-6.5)**2)));
    };
    const openings = z===inset ? [-pitch,0,pitch] : bays;
    const bounds: Plan = [[left,left]];
    for (const x of openings) {
      const portal = !bevel && x===0;
      const r0=portal?(y<4.763?1.054:y<7.936?.808:0):radius(y);
      const r1=portal?r0:radius(top);
      if (r0>0) bounds.push([x-r0,x-r1],[x+r0,x+r1]);
    }
    bounds.push([right,right]);
    for (let j=0;j<bounds.length;j+=2) {
      const a=bounds[j], b=bounds[j+1];
      const cuts=[a];
      const start=Math.max(...a)+.321, end=Math.min(...b)-.321;
      const pitch=1.614, phase=row%2*pitch/2;
      for (let u=Math.ceil((start-phase)/pitch)*pitch+phase;u<end;u+=pitch) cuts.push([u,u]);
      cuts.push(b);
      for (let i=1;i<cuts.length;i++) tile(cuts[i-1],cuts[i],y,top-y);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  k.g.add(geometry,k.m.granite);
}

function foot(k: Yard, f: Face, left: number, right: number, bays: number[], z: number, river: boolean) {
  const {m,skin,box} = k;
  const x = (right+left)*.5, w = right-left;
  const holes = bays.flatMap(u=>[rect(u,.955,3.81,2.308),arch(u,5.06,6.5,1.154)]);
  if (z===inset) holes.push(rect(0,-.085,3.366,2.107),rect(0,5.247,7.69,1.614));
  skin(f,rect(x,-.26,8.87,w),holes,z-.052,.262,m.joint,m.granite);
  rustication(k,f,left,right,bays,z);
  for (const u of bays) streetLight(k,f,u,z,z===0,river&&u<0);
  function toe(a: number,b: number) {
    const u = (a+b)/2;
    box(f,u,.334,z+plinth-.161/2,b-a,1.154,.161,m.granite);
    box(f,u,.894,z+.065,b-a+.037,.103,.175,m.cut);
    box(f,u,.709,z+.077,b-a-.028,.045,.141,m.joint);
  }
  if (z===inset) {
    toe(left,-1.061);
    toe(1.061,right);
  } else toe(left,right);
}

export function streetWalls(k: Yard, { f, half }: Yard['east'], river: boolean) {
  const {m,quad} = k;
  for (const side of sides) {
    const a = side===-1?-half:centre, b = side===-1?-centre:half;
    const xs = wingAxes.map(x=>side*x).sort((u,v)=>u-v);
    foot(k,f,a,b,xs,0,river);
    wing(k,f,a,b,xs);
    // Both entrance bays step back behind full-depth ashlar returns.
    const x=side*centre;
    const start=side<0 ? 0 : inset, end=side<0 ? inset : 0;
    quad(f,[x,-.228,start-.052],[x,-.228,end-.052],[x,8.821,end-.052],[x,8.821,start-.052],m.granite);
    quad(f,[x,8.821,start],[x,8.821,end],[x,29.8,end],[x,29.8,start],m.limestone);
  }
  foot(k,f,-centre,centre,[-pitch,pitch],inset,river);
}

export function cornerWindows(k: Yard) {
  const {m,box,skin,pane,turn} = k;
  const {f,half} = k.corner;
  skin(f,rect(0,-.26,8.861,2*half),[rect(0,.14,3.698,1.956),rect(0,5.1,7.394,1.548)],
    -.052,.273,m.joint,m.granite);
  rustication(k,f,-half,half,[0],0,true);
  pane(f,0,1.919,-.31,1.98,3.581,m.blue);
  box(f,0,1.894,-.251,.066,3.571,.107,m.iron);
  box(f,0,2.779,-.237,1.966,.084,.155,m.iron);
  box(f,0,.013,-.11,2.028,.236,.617,m.granite);
  for (const side of sides) {
    const plinth=half-.977;
    box(f,side*(half-plinth/2),.332,.029,plinth,1.159,.149,m.granite);
    box(f,side*(half-plinth/2),.896,.052,plinth+.045,.094,.173,m.cut);
    turn(f,side*1.188,0,.178,[[.329,-.076],[.329,.17],[.254,.238],[.218,.299],[.184,3.336],
      [.214,3.364],[.235,3.492],[.313,3.573]],m.shaft,12);
    box(f,side*1.188,3.592,.175,.673,.105,.628,m.cut);
    box(f,side*.822,6.268,.071,.129,2.48,.184,m.limestone);
  }
  sash(k,f,0,5.1,7.394,1.548,-.31,null,2,2);
  box(f,0,3.733,.169,3.168,.223,.914,m.cut);
  box(f,0,3.952,.154,3.371,.218,1.063,m.granite);
  box(f,0,4.275,.167,3.483,.45,1.152,m.cut);
  box(f,0,4.569,.168,3.657,.152,1.265,m.lip);
  box(f,0,5.033,-.012,2.076,.163,.624,m.cut);
  tympanum(k,f,0,7.599,.013,1.35);
  wing(k,f,-half,half,[0],true);
}
