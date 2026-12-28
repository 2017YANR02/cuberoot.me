import * as THREE from 'three';
import { lionBay } from './space-bund-hsbc-layout';
import { sides, type Stonework } from './space-bund-hsbc-kit';

// Six courses fit the joint spacing already set out around each gate.
// Above the spring line their inner edge steps back over the old arch.
function piers(k:Stonework) {
  const {m,slab,disc}=k;
  for (const s of sides) for (const outer of [false,true]) {
    const width=outer ? 1.137 : 2.085, x=outer ? 8.828 : 3.1;
    const course=(j:number, y:number, h:number) => {
      const extra=y<3.8 ? 0 : 2.078-Math.sqrt(Math.max(.12,2.078**2-(y-3.8)**2));
      const span=width+(outer ? extra : extra*2);
      const centre=x-(outer ? extra*.5 : 0);
      const d=j%2 ? .239 : .219;
      const pieces=j%2 ? 2 : 3;
      const n=outer && y<5 ? 1 : pieces;
      for (let i=0; i<n; i++) {
        slab(s*(centre+span*((i+.5)/n-.5)),y,y+h-.012,.039,d,span/n-.013,m.granite);
      }
      slab(s*centre,y+.005,y+.032,d-.014,d+.019,span-.02,m.cornice);
    };
    for (let j=0; j<6; j++) course(j,1.19+.431*j,.431);
    for (let j=0; j<4; j++) course(j,4.171+.423*j,.423);
    slab(s*x,3.774,4.171,.024,.269,width,m.granite);
    slab(s*x,3.784,3.836,.241,.305,width+.012,m.cornice);
    slab(s*x,4.112,4.166,.236,.302,width+.009,m.cornice);
    const n=outer ? 5 : 9;
    for (let j=0; j<n; j++) {
      const u=s*(x+((j+.5)/n-.5)*width);
      disc(u,3.971,.263,.071,.044,m.cornice,8,.043);
    }
  }
}

// Black bronze fascias return from the sign into the wings over the lions.
// The relief is a folded casting. Each crest is flat at its centre and its
// rounded shoulders taper into the back plate.
function flutes(k:Stonework, x:number, y:number, z:number, w:number, n:number, h:number, metal:boolean) {
  const {g,m}=k;
  const xyz:number[]=[], index:number[]=[], uv:number[]=[];
  for (let j=0; j<n; j++) {
    const start=xyz.length/3;
    for (const [v,scale,depth] of [[-.51,.44,-.004],[-.421,1,.036],[.421,1,.036],[.51,.44,-.004]]) {
      for (const a of [-1,-.47,.47,1]) {
        xyz.push(((j+.5+.401*scale*a)/n-.5)*w,v*h,Math.abs(a)===1 ? -.008 : depth);
        uv.push(a,v);
      }
    }
    for (let i=0; i<3; i++) for (let j=0; j<3; j++) {
      const a=start+4*i+j;
      index.push(a,a+1,a+4,a+1,a+5,a+4);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo,metal ? m.bronze : m.cornice,[x,y,z]);
}

function frieze(k:Stonework) {
  const {m,slab,disc}=k;
  for (const s of sides) {
    const x=s*6.505;
    slab(x,5.98,6.507,.052,.919,5.782,m.gate);
    slab(x,5.907,5.991,.059,1.008,5.793,m.bronze);
    slab(x,5.974,6.008,.91,1.044,5.788,m.high);
    slab(x,6.457,6.512,.857,1.021,5.779,m.bronze);
    flutes(k,x,6.237,.919,5.686,30,.351,true);
    const u=s*lionBay;
    slab(u,5.758,5.924,.041,.77,7.94,m.granite);
    slab(u,5.908,6.382,.03,.726,7.834,m.granite);
    slab(u,5.882,5.964,.045,.814,7.931,m.cornice);
    slab(u,6.335,6.408,.047,.882,7.899,m.cornice);
    flutes(k,u,6.153,.726,3.888,26,.314,false);
    for (const side of sides) {
      flutes(k,u+side*2.771,6.153,.726,.871,6,.309,false);
      for (const d of [2.131,3.439]) {
        const a=u+side*d;
        disc(a,6.149,.738,.163,.067,m.cornice,16);
        disc(a,6.149,.754,.125,.082,m.granite,16,.112);
      }
    }
  }
}

// The six existing column bases start at elevation 6.810, projecting
// 3.2 m clear of the facade. Carry them on a stepped entablature with
// apertures for the three downlights directly over the original board.
function terrace(k:Stonework) {
  const {m,slab,box}=k;
  slab(0,6.712,6.802,.04,.868,7.394,m.shadow);
  slab(0,6.772,6.813,1.45,3.265,7.382,m.granite);
  slab(0,6.731,6.839,3.221,3.354,28.844,m.cornice);
  for (const s of sides) {
    slab(s*1.244,6.767,6.81,.815,1.53,1.431,m.granite);
    slab(s*3.354,6.748,6.814,.817,1.57,.757,m.granite);
    const x=s*9.004;
    slab(x,6.387,6.531,.044,.908,10.713,m.granite);
    slab(x,6.513,6.643,.038,1.738,10.734,m.shadow);
    slab(x,6.599,6.715,.033,2.581,10.749,m.granite);
    slab(x,6.704,6.816,.048,3.276,10.796,m.granite);
    for (let i=0; i<12; i++) {
      const u=s*(4.056+i*.912);
      box(u,6.563,1.664,.453,.16,.607,m.cornice);
      box(u,6.659,2.472,.493,.119,.639,m.granite);
    }
    slab(s*15.824,6.393,6.68,.062,1.031,2.934,m.granite);
    slab(s*15.881,6.657,6.82,.024,1.396,3.046,m.cornice);
  }
}

function balustrades(k:Stonework) {
  const {m,slab,box,frame}=k;
  for (const s of sides) {
    const x=s*9.333;
    slab(x,6.798,7.086,2.251,3.078,3.694,m.granite);
    slab(x,7.061,7.162,2.207,3.139,3.761,m.cornice);
    slab(x,7.641,7.724,2.224,3.136,3.735,m.granite);
    slab(x,7.703,7.846,2.168,3.192,3.841,m.cornice);
    for (const t of sides) {
      const u=x+t*1.477;
      slab(u,7.145,7.666,2.273,3.041,.713,m.granite);
      frame(u,7.395,3.038,.566,.462,.041,.068,m.cornice);
      for (const d of [.232,.696]) {
        slab(x+t*d,7.136,7.671,2.406,2.994,.167,m.granite);
        box(x+t*d,7.4,2.995,.11,.474,.081,m.cornice);
      }
    }
  }
}

function bankEmblem(k:Stonework) {
  const {m,g,slab,frame}=k;
  slab(0,6.805,7.19,2.022,3.053,3.197,m.granite);
  slab(0,7.149,7.332,1.962,3.162,3.325,m.cornice);
  slab(0,7.285,7.959,2.068,3.016,2.87,m.granite);
  for (const s of sides) {
    slab(s*1.078,7.312,8.009,2.029,3.147,.404,m.cornice);
    frame(s*1.078,7.657,3.125,.292,.523,.044,.102,m.granite);
  }
  slab(0,7.324,8.329,2.213,3.183,1.641,m.shadow);
  slab(0,7.354,8.303,3.138,3.221,1.559,m.cornice);
  // Two opposing arms and the continuous curved stroke between them.
  // All three parts stand proud of the central stone tablet.
  const arm=new THREE.Shape().moveTo(-.503,-.357).lineTo(-.503,.06)
    .bezierCurveTo(-.503,.303,-.208,.378,-.091,.16)
    .bezierCurveTo(-.264,.158,-.354,.071,-.354,-.059)
    .lineTo(-.354,-.441).closePath();
  const middle=new THREE.Shape().moveTo(-.321,-.148)
    .bezierCurveTo(-.14,-.161,-.117,-.04,-.073,.101)
    .bezierCurveTo(-.021,.292,.195,.358,.311,.163)
    .bezierCurveTo(.147,.165,.113,.052,.076,-.087)
    .bezierCurveTo(.029,-.284,-.201,-.343,-.321,-.148).closePath();
  for (const [i,path] of [arm,arm,middle].entries()) {
    const geo=new THREE.ExtrudeGeometry(path,{depth:.062,bevelEnabled:false,curveSegments:7});
    if (i===1) geo.rotateZ(Math.PI);
    g.add(geo,m.brass,[0,7.827,3.202]);
  }
}

function entablature(k:Stonework) {
  const {m,slab,box}=k;
  // Preserve the existing beam and capital plates. The two returned
  // courses carry the dentils across the break in the main cornice.
  slab(0,23.111,23.278,2.741,3.239,29.419,m.granite);
  slab(0,23.246,23.357,2.689,3.313,29.458,m.cornice);
  slab(0,23.351,23.82,2.734,3.114,29.358,m.granite);
  slab(0,23.777,23.965,2.712,3.362,29.535,m.cornice);
  slab(0,23.908,24.138,.017,3.565,29.646,m.granite);
  slab(0,24.112,24.267,.02,3.669,29.792,m.cornice);
  for (let j=-19; j<=19; j++) box(j*.742,23.795,3.294,.353,.301,.556,m.cornice);
}

export function riverPortico(k:Stonework) {
  piers(k);
  frieze(k);
  terrace(k);
  balustrades(k);
  bankEmblem(k);
  entablature(k);
}
