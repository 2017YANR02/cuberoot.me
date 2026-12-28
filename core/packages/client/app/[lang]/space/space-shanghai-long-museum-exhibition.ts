import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { upper, type Finish, type Museum } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

const tau=2*Math.PI;

// Original installation for this model. Two varnished faces run along
// a single bent metal strip. Roll varies along the length so the inner
// return and the thin hammered edges read from the mezzanine as well.
function foldedTide(k:Museum) {
  const {g,m,post}=k;
  const x=24.38,z=29.66,n=160;
  const path=new THREE.CatmullRomCurve3([
    [-3.91,1.18,.87],[-2.19,3.64,.164],[1.19,3.36,-.824],
    [4.21,.48,-.86],[3.24,-2.14,.553],[.24,-3.16,.361],
    [-2.42,-2.19,-.75],[-2.71,-.39,-1.18],[-.81,.234,-.464],
    [1.28,-.72,.533],[1.71,.941,1.12],[-.647,1.289,1.548],
    [-2.76,.117,1.42],
  ].map(p=>new THREE.Vector3(...p)),true,'centripetal');
  path.arcLengthDivisions=768;
  const frame=path.computeFrenetFrames(n,true);
  const courses:THREE.Vector3[][]=[];
  // At tight returns the strip narrows ahead of the turn. Bound its
  // inner edge by the local radius to avoid folds through the centreline.
  const pitch=path.getLength()/n;
  const angles=Array.from({length:n},(_,i)=>{
    const a=tau*i/n;
    return 1.53+.824*Math.sin(a*3-.52)+a;
  });
  const widths=angles.map((t,i)=>{
    const a=tau*i/n;
    const normal=frame.normals[i].clone().multiplyScalar(Math.cos(t))
      .addScaledVector(frame.binormals[i],Math.sin(t));
    const delta=frame.tangents[(i+1)%n].clone().sub(frame.tangents[(i+n-1)%n]);
    const radius=2*pitch/Math.max(.01,Math.abs(delta.dot(normal)));
    return Math.min(.684+.281*Math.cos(3*a)+.128*Math.sin(7*a),.669*radius);
  });
  const taper=widths.map((width,i)=>{
    for(let j=-10;j<=10;j++)
      width=Math.min(width,widths[(n+i+j)%n]+Math.abs(j)*.068);
    return width;
  });
  let bottom=Infinity;
  for(let i=0;i<=n;i++) {
    const t=i/n,angle=angles[i%n];
    const mid=path.getPointAt(t);
    const w=(taper[(i+n-1)%n]+2*taper[i%n]+taper[(i+1)%n])*.25;
    const row:THREE.Vector3[]=[];
    for (const [u,v] of [[-w,.063],[w,.063],[w,-.063],[-w,-.063]]) {
      const a=u*Math.cos(angle)-v*Math.sin(angle);
      const b=u*Math.sin(angle)+v*Math.cos(angle);
      const pt=mid.clone().addScaledVector(frame.normals[i],a).addScaledVector(frame.binormals[i],b);
      bottom=Math.min(bottom,pt.y);
      row.push(pt);
    }
    courses.push(row);
  }
  for(let j=0;j<4;j++) {
    const points:number[]=[],uv:number[]=[],ix:number[]=[];
    for(let i=0;i<=n;i++) {
      for(let f=0;f<2;f++) {
        const p=courses[i][(j+f)%4];
        points.push(x+p.x,p.y+.244-bottom,z+p.z);
        uv.push(i/n*path.getLength(),f);
      }
      const q=2*i;
      if(i)ix.push(q-2,q,q-1,q,q+1,q-1);
    }
    const part=new THREE.BufferGeometry();
    part.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    part.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    part.setIndex(ix);
    part.computeVertexNormals();
    g.add(part,(j%2?m.bronze:m.red).material);
  }
  // The foot is fixed to an oval steel shoe inlaid into a low dais.
  const base=(b:Finish,h:number,r:number,y:number)=>
    g.add(new THREE.CylinderGeometry(r,r,h,52).scale(1,.99,.512),b.material,[x,y,z]);
  base(m.black,.103,5.12,.051);
  base(m.bronze,.041,5.041,.116);
  base(m.white,.124,5.123,.198);
  const support=courses.flat().reduce((best,p)=>p.y<best.y?p:best);
  post(m.bronze,x+support.x,z+support.z,.254,.326,.164);
  for(const a of [.03,.24,.4,.52,.71,.907]){
    const u=x+4.79*Math.cos(a*tau),v=z+2.336*Math.sin(a*tau);
    post(m.zinc,u,v,.259,.28,.102);
    post(m.warm,u,v,.278,.283,.078);
  }
}

// A suspended wave of folded brass and peacock blue fins hangs in the
// adjacent bay. Each strand starts at the steel hanger over its own row.
function suspendedSounding(k:Museum) {
  const {box,m}=k;
  box(m.step,18.04,30.58,18.05,22.82,.001,.192);
  box(m.black,18.17,30.46,18.18,22.69,.19,.214);
  for(let j=0;j<4;j++) {
    const v=18.76+1.084*j;
    box(m.zinc,18.26,30.39,v-.042,v+.042,11.212,11.31);
    for(const u of [18.32,24.35,30.19])m.zinc.strut([u,11.306,v],[u,12.17,v],.029);
    for(let i=0;i<14;i++) {
      const x=18.732+i*.862;
      const phase=(i-j*.727)*.486;
      const low=1.324+.844*Math.sin(phase)+j*.379;
      const top=5.714+2.71*Math.sin(phase+.44)+.419*j;
      const offset=Math.sin(phase*2)*.222;
      const a:Vec3=[x-.261,top-.38,v+offset],b:Vec3=[x,top,v],c:Vec3=[x+.271,top-.231,v-offset];
      const p:Vec3=[x-.251,low+.364,v-offset],q:Vec3=[x,low,v+.121],r:Vec3=[x+.204,low+.549,v+offset];
      const metal=i%4===j?m.bronze:m.cyan;
      metal.quad(p,q,b,a);
      m.ink.quad(q,r,c,b);
      m.bronze.strut(p,a,.023);
      m.zinc.strut(b,[x,11.225,v],.014);
    }
  }
}

// A self-supporting set of rolled discs in a staggered rhythm, viewed
// both from the east wing and through the tall cut in the centre wall.
function orrery(k:Museum) {
  const {m,box,g}=k;
  box(m.black,48.53,53.75,25.01,33.25,0,.17);
  box(m.white,48.43,53.85,24.96,33.3,.156,.286);
  for(let i=0;i<8;i++){
    const x=49.85+.394*i;
    const a=.18*(i-3.5);
    const radius=1.744+.546*Math.sin(.61*i);
    const v=27.39+i*.482;
    const band=new THREE.TorusGeometry(radius,.089,6,38)
      .rotateY(Math.PI/2).rotateZ(a);
    const paint=[m.ink,m.cyan,m.steel,m.bronze][i%4];
    g.add(band,paint.material,[x,.381+radius*Math.cos(a),v]);
    const dx=radius*Math.sin(a);
    box(m.ink,x+dx-.118,x+dx+.118,v-.154,v+.154,.28,.417);
  }
}

// Vector marquetry, with the same two paints recurring across formats.
// Every panel is drawn in its own plane and needs no image texture.
function relief(k:Museum,face:Face,w:number,h:number,id:number) {
  const {m}=k;
  const at=(u:number,y:number,d:number)=>face(w*u,h*y,d);
  const panel=(b:Finish,y:number,x:number,dx:number,dy:number,d:number)=>{
    b.quad(at(x,y,d),at(x+dx,y,d),at(x+dx,y+dy,d),at(x,y+dy,d));
  };
  const colors=[m.ink,m.cyan,m.step,m.white,m.bronze,m.red];
  const tone=(i:number)=>colors[(i+Math.floor(id/4))%colors.length];
  const disc=(b:Finish,x:number,y:number,r:number,d:number)=>{
    const p=(j:number)=>at(x+r*Math.cos(tau*j/36),y+r*Math.sin(tau*j/36),d);
    for(let i=0;i<36;i++)b.triangle(at(x,y,d),p(i),p(i+1));
  };
  panel(m.black,-.506,-.506,1.012,1.012,.056);
  panel(m.white,-.5,-.5,1,1,.063);
  panel(tone(3),-.47,-.47,.94,.94,.071);
  const phase=1.983*id;
  switch (id%4) {
    case 0: {
      // A river under a low sun, divided into overlapping folded planes.
      disc(tone(2),.212*Math.sin(phase),.179,.147,.078);
      for(let j=0;j<4;j++){
        const crest=(i:number,d:number)=>{
          const t=i/12;
          const y=.112-.126*j+.079*Math.sin(6*t+phase+2*j)+.088*Math.cos(14*t+j);
          return at(.94*t-.47,y,d);
        };
        const d=.081+j*.005;
        for(let i=0;i<12;i++){
          const a=.94*i/12-.47,b=.94*(i+1)/12-.47;
          tone([4,0,1,2][j]).quad(at(a,-.47,d),at(b,-.47,d),crest(i+1,d),crest(i,d));
        }
      }
      break;
    }
    case 1: {
      // Lapped fields with a small rough-edged vertical register.
      panel(tone(0),-.44,-.419,.336,.88,.08);
      panel(tone(1),.044,-.034,.447,.398,.081);
      panel(tone(4),-.441,-.03,.222,.439,.082);
      panel(tone(5),-.398,.23,.183,.556,.087);
      for(let j=0;j<13;j++){
        const w=.092+.043*Math.sin(phase+j*1.714);
        panel(tone(2),-.302+j*.042,-.112-w,w,.008+.001*j,.096);
      }
      disc(tone(2),.142,.253,.108,.097);
      break;
    }
    case 2: {
      // Two sweeping calligraphic strokes, each flaring then trailing off.
      disc(tone(5),.205*Math.cos(phase),.129,.236,.079);
      for (let j=0;j<3;j++){
        const point=(i:number,side:number):Vec3=>{
          const t=i/24,A=t*4.36+phase+.736*j;
          const r=.371-.067*j+side*(.047+.038*Math.cos(t*7+phase));
          return at(r*Math.cos(A),r*Math.sin(A),.084+j*.004);
        };
        for(let i=0;i<24;i++)tone([0,1,4][j]).quad(point(i,0),point(i,1),point(i+1,1),point(i+1,0));
      }
      break;
    }
    default:
      for(let j=0;j<9;j++){
        const y=.214*Math.sin(phase+j*.631);
        const x=-.422+j*.095;
        panel(tone((j%4)+1),y-.128,x,.078,.256,.081);
        panel(tone(0),y+.127,x,.078,.281-y,.087);
        panel(tone(5),-.399,x,.078,.261+y,.088);
      }
      disc(tone(4),.19*Math.sin(phase),-.12,.126,.092);
  }
  for(const side of [-1,1]) {
    const x=.51*side;
    m.black.quad(at(x,-.51,.05),at(x,.51,.05),at(x,.51,0),at(x,-.51,0));
    m.black.strut(at(-.51,x,.031),at(.51,x,.031),.063,4,.046);
  }
  panel(m.white,-.446,.569,.085,.044,.064);
  for(let i=0;i<3;i++)panel(m.dark,-.44+i*.012,.574,.069-.009*i,.004,.069);
}

export function museumExhibition(k:Museum) {
  const {m,box}=k;
  foldedTide(k);
  suspendedSounding(k);
  orrery(k);
  // Paintings on the inside faces of the cast walls.
  const picture=(u:number,v:number,y:number,yaw:number,w:number,h:number,id:number)=>{
    const wall=localFace(u,v,yaw);
    relief(k,(x,dy,d=0)=>wall(x,y+dy,d),w,h,id);
  };
  for (const [i,v] of [18.48,24.63,30.48,34.27].entries())picture(8.48,v,1.93,-Math.PI/2,2.54,2.89,i+1);
  for (const [i,u] of [18.81,24.19,29.58].entries()) picture(u,41.14,2.12,Math.PI,3.93,3.51,i+2);
  for (const [i,v] of [18.62,23.11,33.99,38.63].entries())picture(40.24,v,1.91,Math.PI/2,2.86,2.68,i+4);
  for (const [i,u] of [28.6,33.56,37.7,42.09,46.74,51.06].entries()) {
    if (i===3)continue;
    const y=i===0?1.87:1.93+Math.min(upper,(u-33.91)*.32);
    picture(u,8.66,y,0,2.94,2.26,i+6);
  }
  for(const [i,v] of [25.3,30.09,34.74,39.04].entries()) picture(8.48,v,upper+1.95,-Math.PI/2,3.19,2.73,i+8);
  for(const [i,v] of [22.74,27.5,32.42].entries()) picture(40.96,v,upper+1.86,-Math.PI/2,3.4,2.71,i+3);
  for(const [i,u] of [20.38,27.75].entries())picture(u,25.26,4.219,0,2.54,4.38,i+2);
  // Low floating-look benches are held above the slab by two dark end legs.
  for(const [x,z,w,y] of [[21.02,37.4,4.9,0],[28.55,37.4,4.9,0],[24.36,13.18,5.81,0],
    [47.3,35.39,4.21,0],[11.61,27,3.07,upper],[36.14,18.91,3.41,upper],[45.07,23.52,4.13,upper]]) {
    box(m.wood,x-w/2,x+w/2,z-.307,z+.307,y+.338,y+.456);
    for(const s of [-1,1])box(m.black,x+s*w*.399-.06,x+s*w*.399+.06,z-.288,z+.288,y,y+.34);
  }
}
