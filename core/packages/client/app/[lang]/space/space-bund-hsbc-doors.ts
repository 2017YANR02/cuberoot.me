import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { landing } from './space-bund-hsbc-layout';
import { arches, hsbcFittings, sides, spring, tau, type Stonework } from './space-bund-hsbc-kit';
import { CityGeometry } from './space-shanghai-geometry';
import { swingBund12Door } from './space-shanghai-bund12-shell';

// Each ribbon is folded over its centreline, so the cast foliage still
// catches a grazing highlight when the gate is seen almost edge-on.
type Stem = [u:number, y:number, radius:number];
function relief(k:Stonework, x:number, z:number, controls:Stem[], mat:THREE.Material, samples:number) {
  const curve = new THREE.CatmullRomCurve3(controls.map(p => new THREE.Vector3(...p)));
  const xyz:number[] = [], uv:number[] = [], index:number[] = [];
  for (let j=0; j<=samples; j++) {
    const t=j/samples, p=curve.getPoint(t), dir=curve.getTangent(t);
    // Keep the inside edge within the osculating circle at tight curls.
    if (j>0 && j<samples) {
      const a=curve.getPoint((j-1)/samples).sub(p).setZ(0);
      const b=curve.getPoint((j+1)/samples).sub(p).setZ(0);
      const bend=Math.abs(a.x*b.y-a.y*b.x);
      const radius=a.length()*b.length()*a.distanceTo(b)/(2*Math.max(1e-9,bend));
      p.z=Math.min(p.z,.72*radius);
    }
    for (const s of [-1,0,1]) {
      xyz.push(p.x-s*p.z*dir.y,p.y+s*p.z*dir.x,s ? 0 : .005+p.z*.58);
      uv.push(.5+.5*s,t);
    }
    if (j) for (const a of [3*j-3,3*j-2]) index.push(a,a+3,a+1,a+1,a+3,a+4);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  k.g.add(geo,mat,[x,0,z]);
}

// Circular shield, struck rays and torus mouldings on each of the six
// leaves. Only the radiating part is faceted. Its outer and inner beads
// share continuous circular profiles.
function shield(k:Stonework, x:number, y:number) {
  const {m,disc,rim,g}=k;
  disc(x,y,-.083,.373,.112,m.bronze,30);
  rim(x,y,-.028,[[.376,-.044],[.377,.004],[.362,.021],[.347,.018],[.34,.003]],m.high,30);
  rim(x,y,-.022,[[.348,.004],[.334,.002],[.329,.015],[.317,.012],[.314,-.014]],m.bronze,30);
  const verts:number[]=[], uv:number[]=[], index:number[]=[];
  const count=40;
  for (let j=0; j<=count*2; j++) {
    const a=tau*j/(2*count);
    for (const r of [.23,.32]) {
      verts.push(r*Math.cos(a),r*Math.sin(a),j%2 ? .013 : -.007);
      uv.push(j/(count*2),r);
    }
    if (j) {
      const b=j*2;
      index.push(b-2,b-1,b,b-1,b+1,b);
    }
  }
  const flutes=new THREE.BufferGeometry();
  flutes.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  flutes.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  flutes.setIndex(index);
  flutes.computeVertexNormals();
  g.add(flutes,m.high,[x,y,-.017]);
  rim(x,y,0,[[.24,-.036],[.241,-.006],[.232,.003],[.222,0],[.217,-.012]],m.high,28);
  g.add(new THREE.SphereGeometry(1,24,8,0,tau,0,Math.PI/2).scale(.226,.049,.226).rotateX(Math.PI/2),
    m.bronze,[x,y,-.014]);
}

function leaf(k:Stonework, x:number, hand:number) {
  const {m,box,slab,frame,disc,g}=k;
  const centre=2.068;
  frame(x,2,-.185,1.526,3.442,.093,.105,m.gate);
  frame(x,2,-.118,1.389,3.234,.027,.034,m.bronze);
  slab(x,landing+.026,.515,-.287,-.105,1.49,m.gate);
  frame(x,.391,-.094,1.306,.145,.014,.029,m.bronze);
  box(x,3.564,-.117,1.341,.087,.042,m.bronze);
  box(x+hand*.711,1.998,-.119,.023,3.33,.026,m.high);
  for (const s of sides) {
    const stile=x+s*.594;
    box(stile,1.995,-.166,.063,3.03,.073,m.bronze);
    for (let j=0; j<9; j++) {
      const y=.75+j*.318;
      disc(stile,y,-.114,.057,.055,m.bronze,8,.034);
    }
    // Climbing reeds, the two squared returns above and below the
    // shield, and the scrolled acanthus at the head and foot.
    for (const [dx,y0,y1] of [[.427,.484,3.254],[.205,.83,1.45],[.205,2.68,3.193]]) {
      const u=x+s*dx;
      g.add(new THREE.CylinderGeometry(.018,.024,y1-y0,7,1,true),m.bronze,[u,(y1+y0)/2,-.122]);
      for (const y of [y0+.051,y1-.087]) box(u,y,-.12,.069,.022,.061,m.high);
    }
    for (const h of sides) {
      const points:Point[]=[[.09,.297],[.09,.622],[.311,.622],[.311,.381],[.184,.341],[.184,.52],[.238,.52],[.238,.446]];
      const at=([p,q]:Point):[number,number,number] => [x+p*s,centre+q*h,-.113];
      for (let i=1; i<points.length; i++) k.rail(at(points[i-1]),at(points[i]),.031,m.bronze);
      relief(k,x,-.115,[[s*.42,centre+h*.043,.024],[s*.425,centre+h*.303,.026],
        [s*.379,centre+h*.415,.032],[s*.299,centre+h*.45,.009]],m.bronze,5);
    }
    for (const lower of [true,false]) {
      const u=lower ? .221 : .197, y=lower ? .727 : 3.253;
      const path:Stem[]=[];
      for (let j=0; j<=13; j++) {
        const r=.206-.013*j, a=(lower ? 1 : -1)*(Math.PI-.521*j);
        path.push([s*(u+r*Math.cos(a)), y+r*Math.sin(a),.047-j*.00245]);
      }
      relief(k,x,-.135,path,m.bronze,18);
      disc(x+s*u,y,-.113,lower ? .056 : .063,.045,m.high,10);
    }
    relief(k,x,-.136,[[s*.014,3.089,.014],[s*.087,3.364,.047],[s*.288,3.401,.042],
      [s*.496,3.433,.027],[s*.544,3.393,.018],[s*.495,3.34,.008]],m.high,10);
    relief(k,x,-.13,[[s*.022,2.689,.012],[s*.036,2.873,.041],[s*.087,2.989,.029],
      [s*.151,3.02,.007]],m.bronze,5);
    relief(k,x,-.13,[[s*.015,1.47,.012],[s*.057,1.203,.027],[s*.057,.991,.035],
      [s*.115,.796,.006]],m.bronze,5);
  }
  box(x,2,-.16,.066,2.948,.075,m.bronze);
  for (const y of [.825,1.521,2.592,3.132]) {
    const a=Math.sign(y-centre);
    relief(k,x,-.118,[[0,y-a*.063,.055],[0,y,.041],[0,y+a*.17,.008]],m.high,4);
  }
  shield(k,x,centre);
  const u=x-hand*.703;
  g.add(new THREE.TorusGeometry(.067,.011,5,16).rotateY(hand*.69),m.high,[u,1.618,-.055]);
  disc(u,1.685,-.092,.044,.079,m.bronze,10);
}

function fanlight(k:Stonework, x:number) {
  const {g,m,rim,box,disc}=k;
  const at=(r:number,a:number,d:number):[number,number,number] =>
    [x+r*Math.cos(a),spring+r*Math.sin(a),d];
  g.add(new THREE.CircleGeometry(1.695,32,0,Math.PI),m.glass,[x,spring,-.376]);
  // Amber octagonal pendants seen through all three transoms. Their
  // backs stay inside the reveal, in front of the old window muntins.
  const y=spring+.847;
  box(x,y+.388,-.298,.022,.629,.032,m.bronze);
  g.add(new THREE.CylinderGeometry(.204,.172,.125,8).scale(1,1,.351),m.bulb,[x,y,-.294]);
  g.add(new THREE.CylinderGeometry(.046,.217,.081,8).scale(1,1,.36),m.bronze,[x,y+.093,-.295]);
  g.add(new THREE.CylinderGeometry(.175,.087,.068,8).scale(1,1,.364),m.high,[x,y-.095,-.297]);
  for (const dx of [-.132,0,.132]) box(x+dx,y,-.239,.014,.129,.053,m.bronze);
  for (const [r,w] of [[1.644,.137],[1.454,.039],[.76,.071],[.584,.033]]) {
    const segments=r>1 ? 24 : 16;
    rim(x,spring,0,[[r,-.325],[r,-.132],[r-w,-.132],[r-w,-.325]],m.gate,segments,true);
    rim(x,spring,0,[[r,-.131],[r-.014,-.112],[r-.029,-.136]],m.bronze,segments,true);
  }
  for (let i=1; i<12; i++) {
    const a=i*Math.PI/12;
    g.beam(at(.743,a,-.197),at(1.53,a,-.197),.036,m.bronze,.05);
    g.beam(at(.559,a,-.211),at(.71,a,-.211),.019,m.bronze,.032);
    disc(...at(1.328,a,-.18),.039,.035,m.high,8);
  }
  for (const s of sides) {
    relief(k,x,-.104,[[s*.089,spring+.031,.021],[s*.112,spring+.182,.033],
      [s*.277,spring+.216,.038],[s*.392,spring+.138,.011],[s*.374,spring+.085,.005]],m.bronze,9);
    relief(k,x,-.103,[[s*.031,spring+.046,.024],[s*.052,spring+.211,.048],
      [s*.128,spring+.354,.035],[s*.148,spring+.428,.006]],m.bronze,7);
    relief(k,x,-.112,[[s*.051,spring+.029,.012],[s*.131,spring+.186,.032],
      [s*.202,spring+.247,.026],[s*.216,spring+.346,.005]],m.high,6);
    for (const r of [.88,1.058,1.231]) {
      box(x+r*s,spring+.108,-.183,.041,.189,.082,m.bronze);
    }
  }
  box(x,spring-.014,-.214,3.345,.176,.217,m.gate);
  for (const s of sides) box(x,spring-.015+s*.062,-.104,3.308,.021,.036,m.high);
  for (let i=-12; i<=12; i++) {
    relief(k,x+.128*i,-.104,[[-.062,spring+.014,.008],[0,spring-.048,.015],[.062,spring+.014,.008]],m.bronze,3);
  }
}

function jambs(k:Stonework, x:number) {
  const {m,slab,box,rim,g}=k;
  // Original 3.4 m cutout, r=1.70 m, crown at 5.50. Retain the
  // seventeen existing voussoirs, bedding the new reveal behind them.
  rim(x,spring,0,[[1.707,-.36],[1.704,.062],[1.67,.16],[1.643,.158],[1.643,-.348]],m.shadow,32,true);
  rim(x,spring,0,[[1.707,.14],[1.719,.218],[1.68,.243],[1.652,.225],[1.649,.11]],m.cornice,32,true);
  for (const s of sides) {
    slab(x+s*1.671,landing-.01,3.799,-.361,.152,.08,m.shadow);
    slab(x+s*1.588,landing,3.811,-.338,-.107,.141,m.gate);
    slab(x+s*1.546,landing-.007,3.764,-.141,-.093,.026,m.bronze);
    slab(x+s*1.753,landing,.74,-.065,.31,.24,m.granite);
    slab(x+s*1.755,.744,3.801,.041,.214,.21,m.granite);
    for (let j=0; j<7; j++) {
      const u=x+s*1.85;
      slab(u,.749+j*.431,1.165+j*.431,.145,.306,.395,m.granite);
      slab(u,.761+j*.431,1.137+j*.431,.276,.33,.372,m.cornice);
    }
    for (const y of [.653,1.312,2.774,3.47]) {
      g.add(new THREE.CylinderGeometry(.024,.024,.159,8),m.bronze,[x+s*1.498,y,-.102]);
    }
  }
  box(x,.264,-.07,3.294,.042,.608,m.shadow);
  box(x,.282,.181,3.057,.022,.064,m.high);
}

function inscriptionBoard(k:Stonework) {
  const {m,box,frame,disc,inscription}=k;
  // The original Chinese letters and board project to Z=1.198 m.
  // Back the existing sign and wrap its perimeter, leaving its face clear.
  box(0,6.262,.56,7.257,1.083,.877,m.gate);
  frame(0,6.25,1.067,7.223,1.096,.044,.187,m.bronze);
  frame(0,6.25,1.133,7.11,1.065,.022,.094,m.high);
  for (const s of sides) {
    const x=s*3.097;
    box(x,1.887,.278,1.59,.642,.112,m.dark);
    frame(x,1.887,.339,1.528,.581,.017,.019,m.gate);
    for (const i of sides) for (const j of sides) disc(x+i*.668,1.887+j*.239,.338,.018,.021,m.high,8);
    if (s>0) inscription('上海浦东发展银行',[x,1.89,.342],1.12,.111,m.brass);
    else inscription('SHANGHAI PUDONG DEVELOPMENT BANK',[x,1.887,.342],1.108,.059,m.brass);
    // The square blind tablet sits on the spandrel.
    box(x,4.948,.196,1.088,1.104,.245,m.granite);
    frame(x,4.948,.296,1.127,1.152,.072,.189,m.shadow);
    frame(x,4.948,.358,1.083,1.091,.069,.091,m.cornice);
    box(x,4.948,.339,.828,.857,.082,m.cornice);
  }
}

// National heritage marker on the north return. Retain the photographed
// line breaks in the title, address and Chinese promulgation notice.
function heritageMarker(k:Stonework) {
  const {m,box,disc,frame,inscription}=k;
  const x=8.824, y=1.918;
  box(x,y,.262,.924,.608,.082,m.cornice);
  frame(x,y,.295,.922,.604,.009,.032,m.shadow);
  for (const i of sides) for (const j of sides) disc(x+.393*i,y+.227*j,.302,.007,.009,m.bronze,6);
  const medallion:[number,number,number]=[x,y+.229,.308];
  k.g.add(new THREE.RingGeometry(.035,.037,24),m.wear,medallion);
  k.g.add(new THREE.RingGeometry(.023,.028,24),m.wear,medallion);
  const ray=new THREE.Shape().moveTo(0,.024).quadraticCurveTo(.004,.016,.015,.011)
    .quadraticCurveTo(.008,.022,0,.024).closePath();
  for (let i=0; i<12; i++) {
    const geo=new THREE.ShapeGeometry(ray,3).rotateZ(i*tau/12);
    k.g.add(geo,m.wear,[x,y+.229,.309]);
  }
  const label=(line:string, dy:number, w:number, h:number) => inscription(line,[x,y+dy,.307],w,h,m.dark);
  label('全国重点文物保护单位',.164,.434,.034);
  box(x,y+.139,.304,.691,.0028,.004,m.dark);
  label('A Major Historical and Cultural Heritage Protected at the National Level',.121,.677,.016);
  label('上海外滩建筑群',.067,.265,.032);
  label('汇丰银行大楼',.009,.483,.054);
  label('The former HSBC Building',-.042,.343,.025);
  label('中山东一路12号  12 Zhongshan Rd E1',-.076,.458,.022);
  label('中华人民共和国国务院',-.133,.302,.026);
  label('一九九六年十一月二十日公布',-.166,.333,.021);
  label('上海市文物局立',-.197,.188,.02);
}

export function riverGates(k:Stonework) {
  for (const x of arches) {
    const centre=x===0;
    jambs(k,x);
    fanlight(k,x);
    // Keep the shallow optical backing behind the four closed leaves.
    if (!centre) k.slab(x,landing,3.804,-.402,-.379,3.365,k.m.dark);
    for (const s of sides) {
      const u=x+s*.771;
      const panel=centre ? hsbcFittings(new CityGeometry(),k.m,k.font) : k;
      panel.slab(u,.434,3.62,-.362,-.328,1.416,centre?k.m.amber:k.m.glass);
      panel.box(u,3.297,-.32,1.398,.034,.031,k.m.black);
      panel.box(x+s*.079,2.019,-.308,.038,3.271,.065,k.m.bronze);
      leaf(panel,u,s);
      if (centre) for (const part of panel.g.finish().children) {
        if (part instanceof THREE.Mesh) k.g.add(swingBund12Door(part.geometry,s),part.material);
      }
    }
  }
  inscriptionBoard(k);
  heritageMarker(k);
}
