import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { corridorDoor } from './space-shanghai-bund-28-hall-doors';
import { stairTiles } from './space-shanghai-bund-28-hall-tiles';
import {
  first, halfArch, landing, midway, north, pair, pi, pitch, rise, upper, upperWall, well, type Frame, type Hall,
} from './space-shanghai-bund-28-hall-kit';

function flight(k: Hall, back: boolean) {
  const {m,frame}=k;
  const f=frame();
  const dir=back?1:-1, base=back?midway:0, start=back?landing:first;
  const min=back?.042:-halfArch, max=back?halfArch:-.042;
  // One trapezoid per exposed side of each step. Triangulating a long
  // sawtooth cap would generate collinear faces between aligned nosings.
  const points: number[]=[];
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    if (dir>0) points.push(...a,...b,...c,...a,...c,...d);
    else points.push(...a,...d,...c,...a,...c,...b);
  }
  for (let i=0;i<14;i++) {
    const y=base+(i+1)*rise, z=start+dir*i*pitch;
    const end=z+dir*pitch, top=y-.041, low=y-rise-.265, under=y-.265;
    const front=i===0?low:top-rise;
    quad([min,front,z],[min,top,z],[max,top,z],[max,front,z]);
    quad([min,top,z],[min,top,end],[max,top,end],[max,top,z]);
    quad([min,low,z],[max,low,z],[max,under,end],[min,under,end]);
    quad([min,low,z],[min,under,end],[min,top,end],[min,top,z]);
    quad([max,low,z],[max,top,z],[max,top,end],[max,under,end]);
    if (i===13) quad([min,under,end],[max,under,end],[max,top,end],[min,top,end]);
    const left=min, right=(!back && !i)?halfArch:max;
    const x=(left+right)/2, w=right-left;
    f.box(m.cream,x,y-.023,z+dir*(pitch-.026)/2,w,.046,pitch+.029);
    f.bar(m.floor,[left,y-.023,z-dir*.026],[right,y-.023,z-dir*.026],.039,.039,true);
    f.box(m.shade,x,y-.057,z-dir*.006,w,.014,.016);
    const out=back?halfArch-.054:-halfArch+.054;
    f.box(m.black,out,y+.024,z+dir*pitch/2,.108,.149,pitch-.002);
  }
  const body=new THREE.BufferGeometry();
  body.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  body.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(points.length/3*2),2));
  body.computeVertexNormals();
  // The profile is physically stepped; its diagonal underside also closes
  // the small flower-pot alcove to the right of the lower flight.
  f.add(m.walls,body);
  const y=base+midway,z=start+dir*14*pitch;
  f.box(m.cream,(min+max)/2,y-.039,z+dir*.007,max-min,.081,.073);
  f.bar(m.floor,[min,y-.023,z-dir*.026],[max,y-.023,z-dir*.026],.039,.039,true);
}

function ironPanel(k: Hall, f: Frame, run: number, dy: number, n: number) {
  const {m}=k;
  const w=run/n;
  for (const h of [.118,.804]) f.bar(m.iron,[0,h,0],[run,h+dy,0],.043,.049);
  f.bar(m.dark,[0,.863,0],[run,.863+dy,0],.094,.086);
  f.bar(m.wood,[0,.908,0],[run,.908+dy,0],.078,.063,true);
  for (let j=0;j<=n;j++) {
    const a=w*j, b=dy*j/n;
    f.box(m.iron,a,b+.448,0,.051,.948,.053);
    for (const h of [.138,.755]) f.box(m.iron,a,b+h,0,.082,.063,.085);
    if (j===n) continue;
    // Three interlocked diamonds on each sloping panel; the inner curl is
    // rectangular iron, with a button through both sides at each crossing.
    for (const s of pair) {
      const a1=a+w*.086, a2=a+w*.914;
      const b1=b+dy*.086/n, b2=b+dy*.914/n;
      f.bar(m.iron,[a1,b1+.46+s*.285,0],[a2,b2+.46-s*.285,0],.019,.018);
      for (const t of pair) {
        f.bar(m.iron,[a+w*.5,b+dy*.5/n+.46+s*.291,.001],[a+w*(.5+.344*t),b+dy*(.5+.344*t)/n+.46,.001],.017);
      }
      f.strip(m.iron,[[a1,b1+.46+s*.159,0],[a+.173*w,b+.173*dy/n+.46+s*.242,0],
        [a+.294*w,b+.294*dy/n+.46+s*.269,0],[a+.327*w,b+.327*dy/n+.46+s*.208,0],
        [a+.264*w,b+.264*dy/n+.46+s*.199,0]],.009,5,4);
    }
    f.coin(m.iron,a+w/2,b+dy/(2*n)+.46,.001,.044,.048,8);
    f.coin(m.metal,a+w/2,b+dy/(2*n)+.46,.001,.018,.057,8);
  }
}

function newel(k: Hall, x: number, y: number, z: number) {
  const {m,frame}=k;
  const p=frame(x,y,z);
  p.box(m.black,0,.071,0,.232,.154,.232);
  p.box(m.iron,0,.522,0,.136,.833,.136);
  for (const h of [.149,.193,.831,.889,.965]) p.box(m.iron,0,h,0,.181,.038,.181);
  p.box(m.dark,0,.949,0,.196,.061,.196);
  p.box(m.iron,0,.995,0,.211,.052,.211);
  p.cylinder(m.iron,0,1.037,0,.096,.043,.038,8);
  for (const side of pair) for (const v of pair) {
    p.box(m.iron,.053*side,.524,.069*v,.017,.597,.017);
  }
}

function rails(k: Hall) {
  const {m,frame}=k;
  const run=first-landing;
  for (const s of pair) {
    const x=s*.119, z=s<0?first:landing, base=s<0?0:midway;
    ironPanel(k,frame(x,base+rise,z,s*pi/2),run,14*rise,7);
    newel(k,x,base+rise,z);
    newel(k,x,base+midway,z+s*run);
  }
  // Connect the handrails over the central stair opening at the half-turn.
  const f=frame();
  f.strip(m.dark,[[-.119,midway+.91,landing],[-.11,midway+.926,landing-.133],
    [0,midway+.989,landing-.216],[.106,midway+1.053,landing-.114],[.119,midway+1.08,landing]],.044,9,7);
  ironPanel(k,frame(-halfArch+.106,upper,first+.021),halfArch-.217,0,5);
  newel(k,-halfArch+.106,upper,first+.021);
  newel(k,-.111,upper,first+.021);
}

function lightWell(k: Hall) {
  const {m,frame}=k;
  const p=frame(0,0,well);
  p.box(m.plaster,0,4.916,-.102,halfArch*2,4.912,.204);
  // The two horizontal groups of blue-green lights open into an internal
  // light well. They are diffusing panes, with no invented exterior view.
  for (const [y,h] of [[3.221,1.009],[5.232,.753]]) {
    for (const x of [-1.906,0,1.906]) {
      const w=x===0?2.317:.685,n=x===0?7:2;
      p.box(m.iron,x,y,.045,w+.097,h+.117,.062);
      p.sheet(m.milk,x,y,.081,w,h);
      p.rim(m.relief,x,y,.098,w+.204,h+.226,.072,.098);
      p.rim(m.iron,x,y,.101,w+.044,h+.041,.037,.058);
      for (let i=1;i<n;i++) p.box(m.iron,x+w*(i/n-.5),y,.113,.023,h,.029);
      for (const s of pair) p.box(m.iron,x,y+s*h/6,.119,w,.024,.024);
      p.box(m.relief,x,y-h/2-.089,.092,w+.287,.058,.177);
    }
  }
  p.rim(m.relief,0,4.941,.056,5.309,1.966,.094,.097);
  for (const x of [-1.902,0,1.902]) p.rim(m.relief,x,4.381,.032,x===0?2.377:.759,.483,.038,.042);
  p.coin(m.gold,0,4.391,.052,.09,.074);
  p.coin(m.opal,0,4.391,.092,.052,.022);
  k.light(0,4.391,well+.184,.12);
  const f=frame();
  const a=well-.1, end=upperWall;
  for (const s of pair) {
    f.box(m.plaster,s*(halfArch+.081),4.462,(a+north)/2,.162,8.978,north-a);
    f.box(m.plaster,s*(halfArch+.081),6.863,(north+end)/2,.162,3.817,end-north);
    for (const y of [6.081,6.195]) {
      f.box(m.relief,s*(halfArch-.045),y,(well+landing)/2,.103,.062,landing-well);
    }
    const wall=frame(-halfArch,0,0,-pi/2);
    for (const i of [0,1,2]) {
      const u=5.301+i*1.879, h=2.897+i*.961;
      if (s<0) wall.box(m.metal,u,h,.045,.175,.415,.109);
      else {
        wall.box(m.opal,u,h,.109,.135,.338,.071);
        k.light(...wall.point(u,h,.178),.102);
      }
    }
  }
  f.box(m.plaster,0,6.385,(well+landing)/2,halfArch*2,.226,landing-well);
  f.box(m.plaster,0,7.476,landing-.043,halfArch*2,2.408,.195);
  const fascia=frame(0,0,landing+.055);
  for (const u of [-1.81,0,1.81]) {
    fascia.rim(m.relief,u,7.435,.015,1.659,1.644,.068,.036);
    fascia.rim(m.relief,u,7.435,.009,1.448,1.428,.024,.023);
  }
  fascia.box(m.relief,0,6.403,.018,2*halfArch,.072,.132);
  fascia.box(m.plaster,0,6.325,.046,2*halfArch,.087,.176);
  f.box(m.plaster,0,8.703,(landing+end)/2,halfArch*2,.214,end-landing);
  for (const x of [-1.96,.092,1.96]) {
    f.box(m.relief,x,6.212,(well+landing)/2,.176,.112,landing-well);
    f.box(m.relief,x,8.531,(landing+end)/2,.185,.163,end-landing);
  }
  for (const z of [landing+.19,-5.835,-4.324,upperWall-.118]) f.box(m.relief,0,8.514,z,halfArch*2,.188,.159);
  const door=frame(0,upper,end,pi);
  for (const s of pair) {
    const w=halfArch-.614;
    door.box(m.plaster,s*(w/2+.614),1.79,-.093,w,3.58,.186);
    door.box(m.black,s*(w/2+.614),.093,.031,w,.185,.098);
    door.rim(m.relief,s*1.743,1.78,.032,1.43,2.358,.041,.067);
  }
  door.box(m.plaster,0,2.922,-.093,1.228,1.29,.186);
  corridorDoor(k,door);
}

function plant(k: Hall, x: number, y: number, z: number, h: number, white=false) {
  const {frame,m}=k;
  const f=frame(x,y,z);
  f.spin(white?m.porcelain:m.red,0,0,0,[[.061,-.006],[.083,.126],[.091,.13],[.091,.147],[.078,.147],[.078,.135]],10);
  f.cylinder(m.dark,0,.135,0,.081,.013,.081,10);
  for (let i=0;i<9;i++) {
    const t=i*2.4+z*3.67, d=.024+.13*(i/9), high=h*(1.18-.056*i);
    const a=f.at(0,.109,0,t);
    const p=[[-.008,0,0],[-.023,high*.52,d*.39],[0,high*.714,d*.333],[.023,high*.52,d*.39],[.008,0,0],[0,high,d]];
    const geo=new THREE.BufferGeometry();
    const ix=[0,2,1,0,4,2,4,3,2,1,2,5,2,3,5];
    geo.setAttribute('position',new THREE.Float32BufferAttribute(ix.flatMap(j=>p[j]),3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(ix.length*2),2));
    geo.computeVertexNormals();
    a.add(i%3===0?m.bud:m.leaf,geo);
  }
}

export function stair(k: Hall) {
  const {frame,m}=k;
  const f=frame();
  f.box(m.floor,0,midway-.145,(landing+well)/2,2*halfArch,.29,landing-well);
  f.box(m.floor,0,upper-.143,(first+upperWall)/2,2*halfArch,.286,upperWall-first);
  f.box(m.plaster,0,4.736,first-.149,2*halfArch,.225,.308);
  f.box(m.black,-halfArch/2,5.143,first+.046,halfArch,.087,.104);
  f.box(m.plaster,0,midway+.037,landing-.124,.236,.083,.26);
  flight(k,false);
  flight(k,true);
  // The photographed shallow ledge on the right has two risers and a row
  // of small pots; it ends below the upper flight, not in a second stair.
  f.box(m.cream,1.427,(rise-.042)/2,first-pitch/2,halfArch-.042,rise-.042,pitch);
  f.box(m.cream,1.427,rise,(-6.656+first-pitch)/2,halfArch-.042,2*rise,6.656+first-pitch);
  f.box(m.plaster,1.426,1.595,-6.742,halfArch-.04,3.145,.178);
  frame(.044,0,0,pi/2).relief(m.black,[[first,0],[first,rise-.016],[landing,midway-.017],[landing,0]],0,.088);
  f.box(m.cream,0,rise/2,first-.022,.088,rise,.053);
  for (let j=0;j<5;j++) plant(k,halfArch-.277,2*rise,-4.791-j*.392,.189+j*.012);
  plant(k,.372,rise,first-.171,.261,true);
  plant(k,halfArch-.202,rise,first-.155,.229,true);
  plant(k,-halfArch+.179,.002,first+.153,.222);
  rails(k);
  stairTiles(k);
  lightWell(k);
}
