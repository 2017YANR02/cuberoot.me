import * as THREE from 'three';
import { length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { centreZ, east, frontPlane, pair, range, shift, shoulderInset, type BankKit, type Opening } from './space-bund-bank-china-kit';

const eaves = 18.826;
const parapet = 24.181;
const vestibule = 19.74;
const bench = 2.722;
const paired = 15.732;

// The building runs all the way from the narrow link at the tower to
// Yuanmingyuan Road. Preserve the two western returns and northern notch
// in way 177998983 instead of stretching a box over the alley.
function edge(a: Point, b: Point) {
  return localFace(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
}

// block().outline removes the duplicate closing point.
function cornerAt(points:Plan, index:number) {
  return points[(index+points.length)%points.length];
}

function mitre(points: Plan, corner: number) {
  const a=cornerAt(points,corner-1), p=cornerAt(points,corner), b=cornerAt(points,corner+1);
  const u=p[0]-a[0], v=p[1]-a[1], w=b[0]-p[0], z=b[1]-p[1];
  return (v*w-u*z)/(length(a,p)*length(p,b)+u*w+v*z);
}

function trim(k: BankKit, f: Face, l: number, r: number, y=eaves, ends:Point=[0,0]) {
  const {course,m}=k;
  course(f,l,r,y-.077,.112,-.0615,.0855,m.carving,ends);
  course(f,l,r,y-.3395,.395,-.014,.018,m.frieze,ends);
  course(f,l,r,y-.576,.061,-.0215,.0635,m.carving,ends);
  course(f,l,r,y-.38,.612,-.313,-.057,m.base,ends,true);
  course(f,l,r,y-.012,.071,-.315,.117,m.deck,ends,true);
}

function plinth(k: BankKit, f: Face, l: number, r: number, ends: Point=[0,0]) {
  for (const [h,v,d] of [[1.541,.095,.086],[1.671,.142,.171],[1.833,.216,.122],[2.518,.138,.156],[2.648,.129,.202]])
    k.course(f,l,r,h,v,-.052*d,.948*d,k.m.base,ends);
}

function grille(k: BankKit, f: Face, x: number, bottom: number, width: number, height: number, z: number) {
  const {m,bar}=k;
  const n=Math.ceil(width/.154);
  for (const i of range(n)) bar(f,x+width*((i+.5)/n-.5),bottom+height/2,z,.022,height,.024,m.frame,true);
  for (const u of [.101,height-.304,height-.119]) bar(f,x,bottom+u,z+.016,width,.025,.035,m.frame,true);
}

// Tall double-width banking-hall lights stand on a two-belt granite
// base. The paired square sashes above and the barred basement openings
// follow the west corner photograph, with unequal runs along Dianchi Road.
function hall(k: BankKit, f: Face, start: number, end: number, count: number, ends:Point=[0,0]) {
  const {m,box,wall,panel,glass}=k;
  const pitch=(end-start)/count, w=Math.min(2.478,pitch*.47), slots: Opening[]=[];
  const high=13.47, h=high-bench;
  for (const i of range(count)) {
    const x=start+(i+.5)*pitch;
    for (const s of pair) slots.push({x:x+s*.679,y:paired,w:1.034,h:1.716});
    slots.push({x,y:(high+bench)/2,w,h,kind:'clear',depth:.421});
    // Tall mullions divide the opening continuously. Individual panes
    // are set behind the two deep balcony guard panels.
    const split=[bench,5.876,8.149,10.221,high];
    for (let j=1; j<split.length; j++) {
      const b=split[j-1], t=split[j], y=(b+t)/2;
      if (j===2) panel(f,x,y,-.421,w,t-b,m.spandrel);
      else if (count===11 && i>=3) {
        // Only the eight bays lining the hall admit daylight. Keep the
        // street-level panes below the slab and every bar of the grille.
        if (j===1) for (const s of pair)
          panel(f,x+s*w*.25,(b+4.316)/2,-.421,w/2,4.316-b,glass(x+j,y));
      } else for (const sign of pair) panel(f,x+sign*w*.25,y,-.421,w/2,t-b,glass(x+j,y));
      box(f,x,b+.045,-.372,w,.09,.129,m.frame);
    }
    for (const sign of pair) box(f,x+sign*(w*.5-.049),(bench+high)/2,-.391,.084,h-.022,.081,m.frame);
    box(f,x,(bench+high)/2,-.376,.086,h-.034,.133,m.frame);
    box(f,x,8.143,-.257,w+.019,.132,.35,m.carving);
    for (const b of [5.826,10.211]) {
      for (const j of range(10)) k.bar(f,x+(j-4.5)*w/10,b+.341,-.263,.027,.674,.028,m.frame,true);
      k.bar(f,x,b+.641,-.243,w,.052,.062,m.frame,true);
    }
    grille(k,f,x,bench,w,2.731,-.179);
    if (i%3!==2) {
      slots.push({x,y:.735,w:1.774,h:.732,kind:'plain',material:m.blackout});
      for (const j of range(7)) k.bar(f,x+.223*(j-3),.735,-.067,.031,.732,.032,m.frame,true);
    }
  }
  wall(f,start,end,-.595,eaves,0,slots);
  trim(k,f,start,end,eaves,ends);
  plinth(k,f,start,end,ends);
}

function entranceTower(k: BankKit, f: Face, start: number, end: number) {
  const {m,box,quad,wall,panel,sheet}=k;
  const half=(end-start)/2, a=shift(f,(start+end)/2,0,.235);
  const x=half*.714, w=2.376, y=3.75;
  const holes:Opening[]=[{x:0,y:y/2,w,h:y,kind:'clear',depth:.549}];
  for (const s of pair) {
    for (const j of range(6)) holes.push({x:s*x,y:3.731+j*3.352,w:1.031,h:1.759});
    plinth(k,a,s<0 ? -half : 2.089,s<0 ? -2.089 : half);
    box(a,2.105*s,3.122,.019,.193,6.227,.196,m.carving);
    box(a,1.285*s,1.928,.081,.209,3.86,.164,m.base);
    const u=s*half;
    if (s<0) quad(a(u,-.59,-.237),a(u,-.59,0),a(u,parapet,0),a(u,parapet,-.237),m.shade);
    else quad(a(u,-.59,0),a(u,-.59,-.237),a(u,parapet,-.237),a(u,parapet,0),m.shade);
    box(a,s*(half-.089),parapet-.317,-.062,.223,.134,.309,m.carving,true);
  }
  // The central triple slot is much narrower than the hall openings.
  const strips=half*.469, z=.141;
  for (const j of [-1,0,1]) {
    const u=j*strips*.582, w=strips*.34;
    const b=5.544, t=20.547;
    holes.push({x:u,y:(b+t)/2,w,h:t-b,kind:'clear',depth:.339});
    for (const i of range(5)) {
      const low=b+i*(t-b)/5;
      panel(a,u,low+.93,-.339,w,1.86,k.glass(start+i,u));
      sheet(a,u-w/2,u+w/2,low+1.86,low+(t-b)/5,-.339,m.spandrel);
      box(a,u,low+.912,-.287,.046,1.782,.123,m.frame);
      box(a,u,low+1.836,-.285,w,.079,.116,m.frame);
    }
  }
  wall(a,-half,half,-.59,parapet,0,holes);
  for (const s of pair) {
    box(a,s*strips,14.423,z*.42,.178,18.961,z,m.carving);
    box(a,s*2.323,4.19,.079,.099,.844,.184,m.patina,true);
    box(a,s*.577,1.689,-.469,1.148,3.357,.131,m.bronze,true);
    panel(a,s*.577,1.994,-.396,.957,2.21,m.glass[2]);
    box(a,s*.074,1.213,-.318,.041,.664,.061,m.patina,true);
  }
  panel(a,0,y*.5,-.549,w,y,m.blackout);
  box(a,0,y+.113,.062,w+.517,.241,.207,m.carving);
  box(a,0,.068,-.17,w+.117,.135,.704,m.treads,true);
  trim(k,a,-strips,strips,parapet);
  box(a,0,parapet-.143,-.442,half*2-.051,.254,.899,m.deck,true);
  // Close the cheeks and roof behind the two taller entrance bays.
  const d=4.516;
  for (const s of pair) {
    const u=s*(half-.011);
    if (s<0) quad(a(u,eaves-.58,-d),a(u,eaves-.58,-.22),a(u,parapet,-.22),a(u,parapet,-d),m.wall);
    else quad(a(u,eaves-.58,-.22),a(u,eaves-.58,-d),a(u,parapet,-d),a(u,parapet,-.22),m.wall);
  }
  quad(a(-half,parapet,0),a(half,parapet,0),a(half,parapet,-d),a(-half,parapet,-d),m.deck);
  quad(a(-half,eaves-.58,-d),a(-half,parapet,-d),a(half,parapet,-d),a(half,eaves-.58,-d),m.wall);
}

function serviceSide(k: BankKit, points: Plan, index: number) {
  const {m,wall,box,panel}=k;
  const a=cornerAt(points,index), b=cornerAt(points,index+1);
  const f=edge(a,b), w=length(a,b);
  const main=index===2, corner=index===4;
  const high=main ? 23.582 : eaves;
  const left=mitre(points,index), right=mitre(points,index+1);
  const count = main ? 5 : Math.floor(w/3.19);
  const holes:Opening[]=[];
  // The tower and wing are separate survey rings linked by a short gallery.
  if (index===6) holes.push({x:-a[0]*w/(b[0]-a[0]),y:6.351,w:5.8,h:4.13,depth:0,kind:'clear'});
  for (const i of range(count)) {
    const x=w*(i+.5)/count;
    const door=main && i===2;
    const n=high>23 ? 6 : 5;
    for (const j of range(n)) {
      const y=3.62+j*3.041;
      if (door && !j || index===6 && (i===3 || i===4) && j<2) continue;
      if (corner && j===2) continue;
      const t=corner && j===1 ? 4.873 : 1.711;
      const bottom=corner && j===1 ? y-.946 : y-t/2;
      holes.push({x,y:bottom+t/2,w:1.132,h:t,kind:!main && !corner && j>1 ? 'plain' : 'sash'});
      if (j===0 || corner && j===1) grille(k,f,x,bottom,1.131,t,-.123);
    }
    if (door) {
      holes.push({x,y:1.77,w:2.131,h:3.54,kind:'plain',depth:.463,material:m.blackout});
      for (const s of pair) {
        box(f,x+1.177*s,1.812,.035,.204,3.642,.149,m.carving);
        box(f,x+.527*s,1.59,-.378,.972,3.171,.124,m.bronze);
        panel(f,x+.527*s,1.843,-.304,.793,1.921,m.glass[2]);
      }
      box(f,x,3.654,.068,2.584,.231,.21,m.base);
    }
  }
  wall(f,0,w,-.606,high,0,holes);
  if (!main) plinth(k,f,0,w,[left,right]);
  else {
    plinth(k,f,0,w/2-1.286,[left,0]);
    plinth(k,f,w/2+1.286,w,[0,right]);
  }
  trim(k,f,0,w,high,[main || index===3 ? 0 : left, main || index===1 ? 0 : right]);
}

// Set-back office floors visible above the hall roof. Their depth, back
// elevation, clerestory and roof services remain photographic estimates.
function roofOffice(k: BankKit, a: Point, b: Point, width: number, height: number) {
  const {m,wall,box,quad}=k;
  const f=edge(a,b), len=length(a,b);
  const deck=eaves-.64, roof=height-.384;
  const n=Math.max(1,Math.round(len/4.982));
  const coping=(face:Face,size:number)=>{
    k.course(face,0,size,height-.162,.117,0,.091,m.carving,[1,1]);
    k.course(face,0,size,height-.19,.396,-.184,-.026,m.base,[1,1],true);
    k.course(face,0,size,height,.082,-.237,.084,m.deck,[1,1],true);
  };
  for (const s of pair) {
    const front=s===1 ? f : edge(betweenPoint(len,-width),betweenPoint(0,-width));
    const holes:Opening[]=[];
    for (const i of range(n)) for (const side of pair) {
      const x=len*(i+.5)/n+side*.718;
      for (const y of [20.093,23.278]) if (y+1.072<height)
        holes.push({x,y,w:1.027,h:1.694,kind:'plain',depth:.173,material:k.glass(x,y+s)});
    }
    wall(front,0,len,deck,height,0,holes);
    coping(front,len);
    const u=s===1 ? 0 : len;
    const side=edge(betweenPoint(u,s>0 ? -width : 0),betweenPoint(u,s>0 ? 0 : -width));
    wall(side,0,width,deck,height,0,range(3).map(i=>({x:(.25+.25*i)*width,y:20.134,w:1.13,h:1.707})));
    coping(side,width);
  }
  quad(f(0,roof,0),f(len,roof,0),f(len,roof,-width),f(0,roof,-width),m.deck);
  function betweenPoint(x:number,z:number):Point {
    const [u,,v]=f(x,0,z);
    return [u,v];
  }
  // Group the estimated services near the blind parts of the roof.
  // Fan rings face upwards, with a short duct and a raised base rather
  // than a second building extending into the parapet.
  const count=Math.min(6,Math.floor(len/6));
  const pitch=2.495, start=len>45 ? len*.53 : len*.181, lane=width*.627;
  const lid:Face=(u,v,d=0)=>f(u,roof+1.218+d,-v);
  for (const j of range(count)) {
    const x=start+j*pitch;
    box(f,x,roof+.135,-lane,2.091,.277,1.634,m.frame,true);
    box(f,x,roof+.726,-lane,1.933,.932,1.391,m.treads,true);
    for (const h of range(5)) k.bar(f,x,roof+.481+.109*h,.698-lane,1.762,.054,.087,m.frame);
    k.ring(lid,x-.201,lane,.041,.514,.079,.081,m.frame,12);
    k.ring(lid,x-.201,lane,.035,.432,.403,.046,m.spandrel,10);
    box(f,x+.598,roof+1.215,-lane,.486,.053,1.107,m.deck,true);
  }
  const end=start+(count-1)*pitch;
  box(f,(start+end)/2,roof+.171,-lane-.997,end-start+.439,.348,.706,m.treads,true);
  if (len<24) return;
  const service=len>45 ? len*.237 : len*.78;
  const left=Math.min(service,start), right=Math.max(service,end);
  box(f,(left+right)/2,roof+.251,-lane-1.891,right-left+.792,.502,1.153,m.deck,true);
  box(f,service,roof+.781,-lane+.408,4.346,1.578,3.75,m.base,true);
  box(f,service,roof+1.61,-lane+.408,4.527,.148,3.887,m.deck,true);
  box(f,service,roof+.763,-lane+2.312,3.711,.989,.094,m.frame,true);
  for (const h of range(6)) k.bar(f,service,roof+.415+.135*h,2.407-lane,3.594,.057,.111,m.treads);
}

export function bankWing(k: BankKit, points: Plan) {
  const { g, m, quad, wall, box }=k;
  const span=length(points[5],points[6]), f=edge(points[5],points[6]);
  const station = (i: number) => span*i/24;
  hall(k,f,0,station(2),2,[mitre(points,5),0]);
  entranceTower(k,f,station(2),station(5));
  hall(k,f,station(5),station(10),5);
  entranceTower(k,f,station(10),station(13));
  hall(k,f,station(13),span,11,[0,mitre(points,6)]);
  const roof = new THREE.ShapeGeometry(shanghaiShape({points}));
  g.add(roof.rotateX(-Math.PI/2),m.deck,[0,eaves-.631,0]);
  for (const i of range(points.length)) if (i!==5) serviceSide(k,points,i);
  const westFront=edge(points[2],points[3]), westWidth=length(points[2],points[3]);
  quad(westFront(0,23.582),westFront(westWidth,23.582),westFront(westWidth,23.582,-4.181),westFront(0,23.582,-4.181),m.deck);
  for (const s of pair) {
    const x=s<0 ? 0 : westWidth;
    const a=westFront(x,eaves-.65,-4.181), b=westFront(x,eaves-.65);
    if (s<0) quad(a,b,westFront(x,23.582),westFront(x,23.582,-4.181),m.wall);
    else quad(b,a,westFront(x,23.582,-4.181),westFront(x,23.582),m.wall);
  }
  quad(westFront(0,eaves-.65,-4.181),westFront(0,23.582,-4.181),westFront(westWidth,23.582,-4.181),
    westFront(westWidth,eaves-.65,-4.181),m.wall);
  const point=(s:number,d:number):Point=>{
    const [x,,z]=f(s,0,-d);
    return [x,z];
  };
  roofOffice(k,point(3.441,4.771),point(46.21,4.771),15.29,26.298);
  roofOffice(k,point(57.144,5.412),point(76.61,5.412),15.764,23.067);
  roofOffice(k,point(83.66,4.731),point(span-1.313,4.731),17.534,25.993);
  // A recessed gallery spans the narrow joint between the two OSM ways.
  // Above it the west tower opens directly onto a low roof.
  const z0=2*centreZ-frontPlane, z1=-23.89, half=8.821;
  quad(east(-half,vestibule,z0),east(half,vestibule,z0),east(half,vestibule,z1),east(-half,vestibule,z1),m.deck);
  quad(east(-half,eaves-.652,z1),east(-half,vestibule,z1),east(half,vestibule,z1),east(half,eaves-.652,z1),m.wall);
  for (const s of pair) {
    const side=localFace(s*half,(z0+z1)/2,-s*Math.PI/2), span=(z0-z1)/2;
    wall(side,-span,span,-.625,vestibule,0,[4.082,9.866,15.83].map((y,i)=>({x:0,y,w:1.834,h:i===2 ? 2.134 : 3.521})));
    const x=s*(half+4.282), start=z0+shoulderInset;
    const [p,q]=[points[6],points[7]];
    const end=p[1]+(x-p[0])*(q[1]-p[1])/(q[0]-p[0]);
    const gate=localFace(x,(start+end)/2,-s*Math.PI/2), w=start-end;
    box(gate,0,1.249,0,w+.023,2.875,.102,m.frame,true);
    for (const i of range(16)) k.bar(gate,(i-7.5)*(w-.264)/16,1.494,.076,.054,2.598,.091,m.bronze,true);
    for (const j of pair) box(gate,j*(w/2-.063),1.308,.085,.152,2.841,.239,m.base,true);
    box(gate,0,2.799,.038,w+.049,.147,.124,m.bronze,true);
  }
}
