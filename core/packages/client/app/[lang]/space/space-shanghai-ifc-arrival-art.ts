import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { box, collar, floor, pair, shift, wave, type Arrival } from './space-shanghai-ifc-arrival-kit';

// A fluted double skin with a rolled rim. Radii are resolved in the petal
// plane so the side and reverse views also show the cupping of the flower.
function petal(k: Arrival, f: Face, center: number, angle: number, len: number, spread: number,
  offset: number, curl: number, fold = 0) {
  const cs=Math.cos(angle), sn=Math.sin(angle);
  const p: number[]=[], uv: number[]=[], id: number[]=[];
  const steps=14, arcs=10, stride=arcs+1, layer=stride*(steps+1);
  for (let back=0;back<2;back++) {
    for (let i=0;i<=steps;i++) {
      const t=(i+.021)/(steps+.042), envelope=Math.sin(t*Math.PI);
      for (let j=0;j<=arcs;j++) {
        const v=2*j/arcs-1, edge=Math.abs(v);
        const flare=Math.pow(envelope,.51) * (.76+t*.48);
        const x=len*t - .086*len*edge**2 * envelope + .012*len*Math.sin(11*v)*t**3;
        const y=v*spread*flare*(1+.028*Math.sin(5*t+angle)+.015*Math.sin(16*t+v));
        const folds=.019*envelope*Math.cos(10*t+19*v) + .075*edge**3*Math.sin(8*t+3*v);
        const z=offset-.041*back + (curl*t + .098*envelope
          + .071*v*v*envelope + .15*fold*Math.cos(v*3)*t + folds)*len;
        p.push(...f(cs*x-sn*y,center+sn*x+cs*y,z));
        uv.push(t,j/arcs);
        if (i && j) {
          const d=back*layer+i*stride+j, c=d-1, a=c-stride, b=d-stride;
          if (back) id.push(a,b,c,c,b,d);
          else id.push(a,c,b,c,d,b);
        }
      }
    }
  }
  const lip=(a: number,b: number)=>id.push(a,a+layer,b,b,a+layer,b+layer);
  for(let i=0;i<steps;i++) {
    const t=i*stride;
    lip(t,t+stride); lip(t+stride+arcs,t+arcs);
  }
  for(let j=0;j<arcs;j++) {
    const t=steps*stride+j;
    lip(j+1,j); lip(t,t+1);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(id);
  geometry.computeVertexNormals();
  k.g.add(geometry,k.m.orchid.material);
}

export function orchid(k: Arrival) {
  const { m } = k;
  const face=localFace(-17.673,-16.278,-1.061);
  box(m.shadow,face,0,floor+.038,0,3.065,.076,1.156);
  box(m.stone,face,0,floor+.198,0,3.281,.277,1.293);
  box(m.orchid,face,0,floor+.35,0,3.313,.038,1.323);
  box(m.smoke,face,1.289,floor+.376,.375,.35,.015,.227);
  for (let j=0;j<3;j++) box(m.nickel,face,1.282,floor+.385,.31+.038*j,.206-j*.027,.005,.012);
  const center=1.703;
  const c=face(0,center,.055);
  m.stone.strut(face(.038,.556,-.183),c,.122,9);
  petal(k,face,center,1.541,1.202,.644,-.095,.057);
  for(const s of pair) {
    const theta=s>0?0:Math.PI;
    petal(k,face,center,theta-.889*s,1.277,.535,-.045,.186);
    petal(k,face,center,theta+.149*s,1.353,.761,.018,.251,.27);
    petal(k,face,center,theta-1.147*s,.445,.187,.177,.473,1.1);
  }
  petal(k,face,center,-1.571,.694,.206,.216,.41,1.62);
  const heart=face(0,center+.059,.19);
  k.g.add(new THREE.SphereGeometry(1,16,9).scale(.119,.136,.213),m.orchid.material,heart);
  for(const side of pair) {
    const curl: Vec3[]=[];
    for(let i=0;i<=13;i++) {
      const a=i/13*4.23;
      curl.push(face(side*(.124-.099*Math.cos(a)),center-.518-.128*Math.sin(a),.529-.051*Math.cos(a)));
    }
    m.orchid.chain(curl,.035,7);
  }
}

function flowerVase({m}: Arrival, f: Face, y: number) {
  collar(m.shadow,f,0,y+.027,0,.138,.054,18);
  collar(m.white,f,0,y+.147,0,.13,.253,18,.173);
  collar(m.black,f,0,y+.276,0,.159,.009,16);
  for (let i=0;i<8;i++) {
    const a=i*2.39996;
    const leaf=shift(f,0,0,a);
    const base=leaf(.035,y+.275), ridge=leaf(.243,y+.424), tip=leaf(.37,y+.383);
    for (const side of pair) {
      const edge=leaf(.187,y+.39,.059*side);
      m.foliage.triangle(base,ridge,edge);
      m.foliage.triangle(tip,edge,ridge);
    }
  }
  for(let j=0;j<3;j++) {
    const sprig=shift(f,.033*j-.032,.021*j,1.266+2.039*j);
    let q=sprig(0,y+.238);
    for(let i=0;i<6;i++) {
      const u=.029*(i+1)**1.41, v=y+.362+.095*i-.013*Math.max(0,i-3)**2+.053*j;
      const p=sprig(u,v);
      m.foliage.strut(q,p,.011,5);
      q=p;
      if (i===0) continue;
      const head=shift(sprig,u,.033*(i%2?1:-1),i%2?.59:-.67);
      const node=head(0,v);
      m.foliage.strut(p,node,.008,5);
      for (let k=0;k<5;k++) {
        const a=k*1.25664+.271*i;
        const l=k%2?.096:.071, w=.032;
        const s=Math.sin(a), c=Math.cos(a);
        const tip=head(c*l,v+s*l,.03);
        const left=head(.65*c*l-s*w,v+.65*s*l+c*w,.054);
        const right=head(.65*c*l+s*w,v+.65*s*l-c*w,.047);
        m.bloom.quad(node,right,tip,left);
      }
      m.warm.strut(node,head(0,v-.007,.046),.021,5);
    }
  }
}

export function mark({ m, sign }: Arrival, f: Face) {
  // The tower uses a dark upright wordmark, with two independent red sweeps
  // and a small "two" below. It is distinct from the sloping mall lettering.
  sign(f,.51,5.781,.417,'ifc',1.295,1.039,m.black,.063);
  sign(f,-.152,5.362,.413,'two',.451,.181,m.nickel,.07);
  const upper=new THREE.Shape();
  upper.moveTo(-1.477,6.147);
  upper.bezierCurveTo(-.989,6.861,-.647,5.661,-.131,6.145);
  upper.bezierCurveTo(-.611,5.42,-1.026,6.617,-1.477,6.147);
  wave(m.red,f,upper,.419,.059,14);
  const lower=new THREE.Shape();
  lower.moveTo(-.832,5.319);
  lower.bezierCurveTo(-1.502,4.759,-1.884,6.226,-1.057,5.916);
  lower.bezierCurveTo(-.716,5.796,-.47,5.488,-.167,5.977);
  lower.bezierCurveTo(-.406,5.31,-.838,5.782,-1.134,5.854);
  lower.bezierCurveTo(-1.763,6.015,-1.436,4.829,-.832,5.319);
  wave(m.red,f,lower,.419,.059,9);
  // Pins carry the lettering out past the highest relief.
  for (const [x,y] of [[-.958,5.802],[-.59,6.012],[.074,5.811],[.41,5.795],[.836,5.658]]) {
    m.smoke.strut(f(x,y,.238),f(x,y,.448),.037,5);
  }
}

export function kiosk({m}: Arrival, f: Face) {
  const a=f(0,.226,-.216), b=f(0,1.02,.113), c=f(0,1.343,-.146);
  box(m.shadow,f,0,.248,-.16,.612,.077,.451);
  m.stone.strut(a,b,.54,4,.151);
  m.stone.strut(b,c,.559,4,.141);
  const panel=(x:number,t:number,z=0) =>
    f(x,1.02+.323*t+.626*z,.113-.259*t+.78*z);
  m.nickel.quad(panel(-.269,.99,.076),panel(-.269,.015,.076),panel(.269,.015,.076),panel(.269,.99,.076));
  m.screen.quad(panel(-.219,.907,.082),panel(-.219,.118,.082),panel(.219,.118,.082),panel(.219,.907,.082));
  for(let j=0;j<3;j++) {
    m.white.strut(panel(-.154,.682-.148*j,.089),panel(.128-.034*j,.682-.148*j,.089),.007,4);
  }
}

export function reception(k: Arrival, f: Face) {
  const {m}=k;
  box(m.shadow,f,0,.292,0,6.172,.174,.786);
  box(m.stone,f,0,.81,0,6.349,.928,.969);
  box(m.polish,f,0,1.281,.028,6.43,.092,1.023);
  const insert=new THREE.Shape();
  insert.moveTo(-2.832,.473);
  insert.lineTo(3.296,.473); insert.lineTo(3.083,1.136); insert.lineTo(-2.832,1.136); insert.closePath();
  wave(m.shadow,f,insert,.469,.156);
  box(m.brass,f,.059,.476,.639,5.791,.019,.021);
  for (const side of pair) {
    const u=side*1.223;
    box(m.smoke,f,u,1.338,-.163,.315,.025,.19);
    m.smoke.strut(f(u,1.339,-.163),f(u,1.423,-.119),.061);
    const display=new THREE.BoxGeometry(.471,.206,.049).rotateX(-.326);
    k.g.add(display.rotateY(Math.PI),m.black.material,f(u,1.493,-.149));
    box(m.black,f,u-.32,1.336,-.234,.179,.026,.145);
    collar(m.black,f,u-.303,1.368,-.241,.049,.04,8);
    const s=shift(f,u,-.97);
    collar(m.nickel,s,0,.506,0,.044,.506,8);
    for (let j=0;j<5;j++) {
      const leg=shift(s,0,0,1.25664*j);
      m.black.strut(leg(0,.368),leg(.266,.287),.038,5);
      collar(m.black,leg,.272,.259,0,.037,.096,7);
    }
    box(m.leather,s,0,.763,0,.453,.1,.414);
    box(m.leather,s,0,.988,-.19,.456,.383,.069);
  }
  flowerVase(k,shift(f,2.489,-.091),1.327);
  box(m.smoke,f,-2.41,1.341,.234,.371,.035,.14);
  box(m.brass,f,-2.41,1.425,.258,.347,.14,.037);
  k.sign(f,-2.41,1.423,.28,'ifc',.177,.083,m.black,.009);
  kiosk(k,shift(f,3.942,.024,.097));
}

// The openwork leaves read as alternating slats and curling bronze
// cut-outs. They turn in their own frames, leaving a generous centre bay.
export function waiting(k: Arrival) {
  const {m}=k;
  const f=localFace(-17.1,13.548,Math.PI);
  box(m.stone,f,0,5.19,.009,10.755,.466,2.55);
  box(m.shadow,f,0,4.928,.004,10.712,.073,2.092);
  for(const u of [-4.392,-2.736,-1.082,1.082,2.736,4.392]) {
    const leaf=shift(f,u,0,1.204);
    for(const y of [.307,4.828]) box(m.smoke,leaf,0,y,0,1.632,.121,.131);
    for(const du of [-.762,.116,.766]) box(m.smoke,leaf,du,2.562,0,.084,4.433,.147);
    for(let j=0;j<24;j++) box(m.brass,leaf,-.326,.446+.1836*j,0,.804,.066,.097);
    const trace: Vec3[]=[];
    const stem=(y: number)=>.439+.084*Math.sin(3.85*y)+.043*Math.sin(7.49*y);
    for(let j=0;j<=32;j++) {
      const y=.351+4.432*j/32;
      trace.push(leaf(stem(y),y));
    }
    m.smoke.chain(trace,.057,5);
    // Cast branching leaves bridge the trunk to the frame. Alternate the
    // larger lobes along the height rather than repeating a flat grille.
    for(let i=0;i<11;i++) {
      const y=.349+.375*i, s=i%2 ? 1 : -1;
      const x=stem(y), end=s>0 ? .738 : .14;
      const mid=x+(end-x)*.485;
      const bud=new THREE.Shape();
      bud.moveTo(x,y);
      bud.bezierCurveTo(mid-.02*s,y+.044,end-.073*s,y+.331,end,y+.39);
      bud.bezierCurveTo(end-.14*s,y+.369,x+.024*s,y+.244,x,y);
      wave(m.smoke,leaf,bud,-.05,.085,5);
      m.brass.strut(leaf(x-.071*s,y+.072),leaf(s>0?.135:.736,y+.418),.022,5);
    }
    for(const y of [.256,4.876]) collar(m.brass,leaf,0,y,0,.091,.123,10);
  }
  box(m.cream,f,0,6.951,-.008,10.723,3.061,1.119);
  box(m.warm,f,0,5.457,.569,10.437,.044,.06);
  for (let i=0;i<8;i++) {
    const u=(i-3.5)*1.366;
    collar(m.black,f,u,4.918,.937,.092,.05,10);
    collar(m.light,f,u,4.886,.937,.064,.022,10);
  }
  // Two short benches sit wholly inside the return. The south mall
  // boundary is retained and has no false passage into another model.
  for(const s of pair) {
    const u=s*2.461;
    box(m.shadow,f,u,.391,-3.921,2.471,.339,.619);
    box(m.stone,f,u,.561,-3.921,2.793,.119,.708);
    for (const delta of [-.911,0,.911]) {
      const cushion=new THREE.Shape();
      const w=.407, d=.259, r=.031;
      cushion.moveTo(-w,-d-r); cushion.lineTo(w,-d-r);
      cushion.quadraticCurveTo(w+r,-d-r,w+r,-d);
      cushion.lineTo(w+r,d); cushion.quadraticCurveTo(w+r,d+r,w,d+r);
      cushion.lineTo(-w,d+r); cushion.quadraticCurveTo(-w-r,d+r,-w-r,d);
      cushion.lineTo(-w-r,-d); cushion.quadraticCurveTo(-w-r,-d-r,-w,-d-r);
      const pad=new THREE.ExtrudeGeometry(cushion,{depth:.073,bevelSize:.018,bevelThickness:.018,bevelSegments:2,curveSegments:2});
      const point=f(u+delta,.636,-3.921);
      k.g.add(pad.rotateX(-Math.PI/2),m.leather.material,point);
    }
  }
}

export function painting(k: Arrival, f: Face) {
  const {m}=k;
  box(m.smoke,f,0,3.127,.093,2.183,2.72,.124);
  box(m.white,f,0,3.127,.176,2.095,2.632,.047);
  // Ochre and dark sweeps echo the palette at the end of the real hall.
  const wash=new THREE.Shape();
  wash.moveTo(-.942,4.241); wash.lineTo(.584,4.361);
  wash.bezierCurveTo(-.207,3.638,1.402,3.096,.693,2.546);
  wash.lineTo(.145,2.288); wash.lineTo(-.894,2.519); wash.closePath();
  wave(m.brass,f,wash,.202,.007);
  const shape=new THREE.Shape();
  shape.moveTo(-.646,3.213); shape.lineTo(-.377,4.177);
  shape.bezierCurveTo(-.391,3.165,.46,3.402,.937,3.003);
  shape.bezierCurveTo(.072,3.207,.239,2.343,-.687,2.588);
  shape.lineTo(-.246,3.107); shape.closePath();
  wave(m.black,f,shape,.212,.01);
  for (let i=0;i<6;i++) {
    const x=-.824+i*.24;
    m.shadow.strut(f(x,2.101+.039*i,.229),f(x+.274,2.921+.241*i,.229),.013,4);
  }
}
