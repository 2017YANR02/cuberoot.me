import * as THREE from 'three';
import { onFace, type Point } from './space-shanghai-block';
import { dial } from './space-shanghai-pearl-capsule-exhibits';
import {
  arc, badge, face, lookout as floor, lozenge, medallion, point, ring, strip, surface, tau,
  trace, upperCeiling, windowBays, type Capsule,
} from './space-shanghai-pearl-capsule-kit';

function observation(k:Capsule) {
  const {g,m,box}=k;
  // Facing the real skyline. Reveals and glazing are part of the exterior
  // batch so the distant building still has a complete window course.
  for(const b of windowBays) {
    const f=face(b,6.71,true);
    box(f,m.ink,1.57,.06,.219,0,floor+.329,-.047);
    box(f,m.cyan,.74,.016,.031,0,floor+.327,.063);
    box(f,m.blue,1.58,.051,.189,0,floor+2.289,-.068);
    for(const s of [-1,1])box(f,m.chrome,.062,.108,.151,s*.635,floor+.266,-.061);
    const d=face(b,6.85,true);
    box(d,m.iris,.784,.03,.018,0,floor+.127,.021);
  }
  // The wall stays low-contrast opposite the openings. Repeated arcs
  // and star positions are abstract graphics, not a replica city backdrop.
  for(const b of [1.14,4.77,8.4]) {
    const f=face(b,3.28);
    box(f,m.black,1.66,1.575,.41,0,floor+1.352,-.226);
    dial(k,f,m.blue,[0,floor+1.352,-.015],.633,.047,4.12,b);
    dial(k,f,m.iris,[0,floor+1.352,-.011],.54,.014,5.72,b*1.8);
    dial(k,f,m.violet,[0,floor+1.352,-.008],.481,.009,3.75,b*.6);
    medallion(g,f,b>8?m.violet:b>4?m.coral:m.iris,[0,floor+1.352,.001],.291,.019,36);
    medallion(g,f,m.ink,[.084,floor+1.394,.013],.247,.008,36);
    for(let i=0;i<21;i++) {
      const a=i*2.4,r=.367+.33*((i*1.618)%1);
      box(f,m.satin,.014,.016,.015,r*Math.cos(a),floor+1.352+r*Math.sin(a),.003);
    }
    for(const s of [-1,1])box(f,m.iris,.039,1.563,.066,s*.812,floor+1.35,-.043);
  }
  for(const side of [-1,1])strip(g,m.iris,arc(3.211,floor+1.36+side*.945,-.5,10.5,52),.018);
  // Two short stations leave the Bund, north quay and Lujiazui sightlines
  // free. Twin eyecups, a recessed rocker and a pivoting viewing head.
  for (const b of [3,7]) {
    const foot=point(b,5.976,floor), f=face(b,5.976,true);
    const tube=(r0:number,r1:number,h:number,y:number,mat:THREE.Material) =>
      g.add(new THREE.CylinderGeometry(r1,r0,h,16),mat,[foot[0],floor+y,foot[2]]);
    tube(.251,.213,.046,.023,m.chrome);
    tube(.16,.097,.157,.121,m.blue);
    tube(.075,.074,.873,.626,m.satin);
    tube(.087,.11,.074,1.091,m.chrome);
    for (const side of [-1,1]) {
      g.beam(f(0,floor+1.067,0),f(.202*side,floor+1.184,0),.047,m.blue);
      box(f,m.chrome,.044,.19,.072,.20*side,floor+1.265,0);
      medallion(g,f,m.ink,[side*.077,floor+1.371,.135],.067,.085,14);
      medallion(g,f,m.blue,[side*.077,floor+1.371,.181],.048,.013,14);
      dial(k,f,m.chrome,[side*.077,floor+1.371,.190],.049,.009);
    }
    badge(g,f,m.satin,lozenge(.375,.208,.079),[0,floor+1.363,0],.233);
    badge(g,f,m.ink,lozenge(.282,.12,.049),[0,floor+1.34,-.129],.037);
    box(f,m.cyan,.131,.032,.049,.007,floor+1.464,.024);
  }
}

function serviceBay(k: Capsule) {
  const {g,m,box}=k;
  // Only the public fronts of the Mars and Moon washrooms are exposed.
  // Solid doors keep the visitor path on the gallery side of this zone.
  ring(g,m.blue,6.017,floor+1.255,1.53,2.521,10.54,13.43,16);
  surface(g,m.iris,5.226,floor+.063,floor+.238,10.54,13.43,true,5.226,16);
  surface(g,m.cyan,5.225,floor+2.347,floor+2.373,10.54,13.43,true,5.225,16);
  for (const [i,b] of [11.268,12.695].entries()) {
    const f=face(b,5.174,true);
    box(f,m.black,1.291,2.163,.164,0,floor+1.082,-.048);
    box(f,m.iris,1.15,2.081,.062,0,floor+1.044,.046);
    box(f,m.chrome,.049,.338,.038,.42,floor+1.106,.108);
    for (const v of [1.004,1.205])box(f,m.chrome,.038,.048,.063,.42,floor+v,.086);
    medallion(g,f,i===0?m.coral:m.iris,[0,floor+1.572,.088],.241,.015,28);
    dial(k,f,i===0?m.gold:m.cyan,[0,floor+1.572,.097],.24,.018);
    medallion(g,f,m.frost,[0,floor+1.683,.109],.029,.014,12);
    const symbol:Point[]=i===0?[[-.048,.072],[.048,.072],[.044,-.042],[-.044,-.042]]:
      [[-.022,.068],[.022,.068],[.064,-.061],[-.064,-.061]];
    badge(g,f,m.frost,symbol,[0,floor+1.571,.111],.012);
    for (const s of [-1,1])box(f,m.frost,.024,.085,.014,s*.024,floor+1.49,.111);
  }
}

function portal(k: Capsule) {
  const {g,m,box}=k;
  const b=14.98, f=face(b,6.484,true);
  const y=floor+1.264;
  const rail:Point[]=[[-1.22,.94],[-.72,1.214],[.75,1.214],[1.19,.98],
    [1.19,.376],[1.00,.21],[1.00,-.53],[1.172,-.736],[1.172,-1.11],[.904,-1.224],
    [-.89,-1.224],[-1.182,-1.09],[-1.182,-.646],[-1.003,-.421],[-1.003,.203],[-1.22,.406]];
  badge(g,f,m.black,rail,[0,y,-.123],.43);
  for(let j=0; j<5; j++) {
    const s=1-.054*j;
    trace(g,f,[m.chrome,m.iris,m.cyan,m.blue,m.violet][j],rail.map(([u,v])=>[u*s,v*s]),
      [0,y,.10+j*.011],j===0?.058:.022,true);
  }
  box(f,m.ink,1.358,1.652,.081,0,y,.086);
  for(const s of [-1,1]) {
    const path:Point[]=[[.13,.732],[.021,.311],[.142,.186],[-.003,-.224],[.085,-.322],[-.10,-.73]];
    trace(g,f,s>0?m.cyan:m.violet,path,[.08*s,y,.135],.019);
    for(let i=0;i<9;i++) {
      box(f,m.iris,.021,.023,.019,.569*s,y-.624+.161*i,.137);
    }
    medallion(g,f,m.blue,[s*.184,y+.917,.128],.041,.036,12);
  }
  const p=point(b,4.902,floor+.005);
  g.add(new THREE.RingGeometry(.523,.558,36).rotateX(-Math.PI/2),m.violet,p);
  g.add(new THREE.RingGeometry(.46,.466,32).rotateX(-Math.PI/2),m.cyan,p);
}

function gallery(k:Capsule) {
  const {g,m,box}=k;
  // Small enamel portraits line up with the gallery's registration wall.
  for(let i=0;i<4;i++) {
    const f=face(16.44+i*.666,6.75,true);
    box(f,m.blue,1.135,1.995,.23,0,floor+1.295,-.103);
    for(let j=0;j<3;j++)for(const side of [-1,1]) {
      const x=side*.267, y=floor+.757+j*.553;
      const c=[m.gold,m.coral,m.violet,m.iris,m.leaf][(i*3+j+(side+1))%5];
      box(f,m.ink,.488,.483,.026,x,y,.027);
      dial(k,f,c,[x,y,.043],.2,.016,tau*.822,i-j);
      medallion(g,f,m.satin,[x,y+.025,.053],.114,.015,14);
      badge(g,f,m.blue,lozenge(.191,.107,.047,2),[x,y+.043,.069],.019);
      box(f,c,.159,.048,.021,x,y-.09,.066);
      for (const s of [-1,1]) box(f,c,.021,.066,.021,x+.106*s,y+.026,.061);
    }
    box(f,m.cyan,.668,.018,.027,0,floor+.386,.03);
    box(f,m.iris,1.169,.116,.396,0,floor+2.214,.067);
  }
}

function kiosk(k:Capsule) {
  const {g,m,box}=k;
  const f=face(18.98,3.625);
  badge(g,f,m.iris,lozenge(1.46,1.962,.226),[0,floor+1.012,-.09],.825);
  badge(g,f,m.satin,lozenge(1.513,1.651,.201),[0,floor+.915,.347],.112);
  badge(g,f,m.black,lozenge(1.025,.984,.067),[0,floor+1.116,.419],.04);
  box(f,m.ink,.687,.225,.03,0,floor+.372,.434);
  box(f,m.chrome,.703,.05,.117,0,floor+.251,.46);
  for (let i=0; i<3; i++) {
    const y=floor+.704+i*.307;
    box(f,m.chrome,.942,.026,.09,0,y,.479);
    box(f,m.cyan,.84,.009,.012,0,y,.531);
    for(let j=-2;j<=2;j++) {
      const c=[m.coral,m.leaf,m.iris,m.violet,m.gold][(j+2+2*i)%5];
      box(f,c,.127,.171,.064,j*.178,y+.103,.477);
      box(f,m.satin,.111,.022,.011,j*.178,y+.109,.514);
    }
  }
  onFace(g,f,new THREE.PlaneGeometry(.966,.952).translate(0,floor+1.109,.542),m.lens);
  for(const s of [-1,1]) box(f,m.iris,.021,.966,.121,.491*s,floor+1.109,.49);
  badge(g,f,m.satin,lozenge(1.364,.559,.215),[0,floor+1.992,.271],.548);
  badge(g,f,m.ink,lozenge(1.176,.376,.173),[0,floor+2.008,.548],.038);
  for (const s of [-1,1]) {
    badge(g,f,m.satin,lozenge(.179,.836,.078),[.829*s,floor+1.138,.135],.392);
    badge(g,f,m.cyan,lozenge(.081,.158,.034,3),[.218*s,floor+2.016,.576],.022);
    box(f,m.iris,.263,.196,.511,s*.412,floor+.098,.127);
    box(f,m.blue,.124,.162,.054,s*.634,floor+1.083,.425);
    box(f,m.cyan,.067,.048,.018,s*.634,floor+1.10,.456);
  }
  // Small boxes and spherical keepsakes are held on a curved inset shelf
  // between the digital wall and the return to the stair.
  for(const y of [.433,.946,1.459]) {
    ring(g,m.iris,3.429,floor+y,.493,.05,15.0,17.75,12);
    surface(g,m.cyan,3.681,floor+y-.013,floor+y+.011,15.0,17.75,false,3.681,12);
    for(let i=0; i<8; i++) {
      const b=15.224+i*.323;
      const f=face(b,3.472);
      const c=[m.coral,m.leaf,m.satin,m.gold][(i+Math.round(y*2))%4];
      if(i%3===0) {
        box(f,m.chrome,.151,.052,.141,0,floor+y+.052,.022);
        g.add(new THREE.SphereGeometry(.087,12,7),c,point(b,3.491,floor+y+.158));
      } else {
        box(f,c,.176,.218,.193,0,floor+y+.135,0);
        box(f,m.ink,.142,.04,.012,0,floor+y+.179,.099);
      }
    }
  }
  for(const b of [15.02,17.726]) box(face(b,3.40),m.chrome,.047,upperCeiling-floor,.403,0,(upperCeiling+floor)/2,0);
}

export function observationDeck(k: Capsule) {
  observation(k);
  serviceBay(k);
  portal(k);
  gallery(k);
  kiosk(k);
}
