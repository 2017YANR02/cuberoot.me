import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { levels, tau, type Atelier } from './space-shanghai-aurora-museum-kit';

// Turn the porcelain as a single hollow profile. Cobalt borders share the
// corresponding profile radii so they follow the shoulder and the foot.
const jar: Point[] = [[.119,0],[.121,.022],[.183,.124],[.201,.215],[.193,.263],
  [.166,.307],[.109,.34],[.099,.355],[.102,.385],[.093,.387],[.091,.343]];
const mei: Point[] = [[.092,0],[.091,.027],[.085,.099],[.134,.319],[.139,.375],
  [.126,.416],[.07,.443],[.042,.454],[.046,.491],[.037,.491],[.033,.448]];
const bowl: Point[] = [[.073,0],[.075,.022],[.151,.076],[.179,.133],[.171,.135],[.14,.084],[.034,.022]];
const gourd: Point[] = [[.081,0],[.131,.072],[.12,.183],[.07,.226],[.081,.283],
  [.031,.359],[.036,.399],[.025,.399],[.024,.363]];
function vessel(k: Atelier, x:number, y:number, z:number, shape:Point[], motif:number, size=1, hero=false) {
  const {m,profile,g}=k, n=hero?16:10;
  const line=shape.map(([r,h]):Point=>[r*size,h*size]);
  profile(x,y,z,line,m.paper,n);
  const stroke=(i:number,start:number,end:number) => {
    const [r,h]=line[i], [r1,h1]=line[i+1];
    const sample=(t:number):Point=>[r+(r1-r)*t+.0014,h+(h1-h)*t];
    profile(x,y,z,[sample(start),sample(end)],m.cobalt,n);
  };
  stroke(0,.21,.73);
  stroke(shape===bowl?2:shape.length-4,.59,.88);
  if (shape===bowl) {
    k.disk(x,y+.022*size,z,.035*size,m.cobalt,n);
    stroke(4,.08,.29);
  }
  if (!hero) return;
  // Alternating petal and lozenge bands, paired between vessels across
  // the aisle. Small facets are visible through the near side of each case.
  stroke(1,.31,.5);
  stroke(5,.22,.5);
  const [r0,h0]=line[2], [r1,h1]=line[3];
  const count=motif%3===0?8:4;
  for(let i=0;i<count;i++) {
    const a=tau*i/count+(motif%2)*Math.PI/8;
    const vertices:number[]=[];
    const point=(offset:number,t:number) => {
      const r=r0+(r1-r0)*t+.0018;
      return [r*Math.sin(a+offset),h0+t*(h1-h0),r*Math.cos(a+offset)];
    };
    const v=point(0,.11),w=point(0,.91);
    for(const s of [-1,1]) {
      const side=point(s*Math.PI/8,.38+.08*(motif%4));
      const mid=point(0,.49);
      const lobes=s<0?[v,mid,side,side,mid,w]:[v,side,mid,mid,side,w];
      for(const p of lobes)vertices.push(...p);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(vertices.length*2/3),2));
    geo.computeVertexNormals();
    g.add(geo,m.cobalt,[x,y,z]);
  }
}

function tower(k:Atelier, x:number, z:number, tall:boolean, motif:number) {
  const {m,profile,disk,panel,box}=k, y=levels[3],a=.542;
  box(x,y+.053,z,1.115,.097,1.115,m.ink);
  box(x,y+.111,z,1.097,.022,1.097,m.bronze);
  box(x,y+3.37,z,1.089,.112,1.089,m.ink);
  box(x,y+3.302,z,.897,.027,.897,m.cove);
  for(const sign of [-1,1]) {
    panel([x,y+1.719,z+a*sign],a*2,3.206,sign===1?0:Math.PI,m.pane);
    panel([x+a*sign,y+1.719,z],a*2,3.206,-sign*Math.PI/2,m.pane);
    for(const side of [-1,1]) {
      box(x+a*sign,y+1.719,z+a*side,.014,3.213,.014,m.steel);
      box(x+.29*sign,y+3.619,z+.29*side,.02,.398,.02,m.ink);
    }
  }
  profile(x,y,z,[[.353,.12],[.353,.224],[.317,.224]],m.basalt,16);
  profile(x,y,z,[[.319,.223],[.319,1.09]],m.alabaster,16);
  profile(x,y,z,[[.324,1.086],[.324,1.108],[.281,1.108]],m.cove,16);
  profile(x,y,z,[[.284,1.107],[.284,1.136]],m.paper,16);
  disk(x,y+1.136,z,.284,m.paper,16);
  box(x,y+.966,z+.321,.174,.096,.008,m.bronze);
  vessel(k,x,y+1.136,z,tall?mei:jar,motif,.97+.044*(motif%3),true);
}

function study(k:Atelier) {
  const {m,panel,box,post,g}=k,y=levels[3];
  // The two examples in the new restoration display each have a
  // turntable and a backlit sequence of fragments. No playback surface.
  for(const i of [0,1]){
    const z=9.144+i*2.79;
    box(3.023,y+1.882,z,.219,3.759,2.766,m.ink);
    box(2.59,y+.433,z,.849,.858,2.721,m.teal);
    box(2.59,y+.877,z,.896,.041,2.742,m.limestone);
    box(2.589,y+2.492,z,.898,.096,2.739,m.ink);
    box(2.565,y+2.439,z,.702,.017,2.587,m.track);
    panel([2.19,y+1.662,z],2.713,1.544,Math.PI/2,m.pane);
    post(2.57,y+.95,z-.463,.32,.107,m.slate,16);
    post(2.57,y+1.017,z-.463,.308,.025,m.cove,16);
    vessel(k,2.57,y+1.03,z-.463,i?jar:mei,1+i,1.03,true);
    box(2.89,y+1.689,z+.594,.087,.673,1.048,m.ink);
    box(2.841,y+1.689,z+.594,.024,.607,.977,m.cobalt);
    for(let j=0;j<5;j++) {
      const a=(j+.03)*tau/5;
      const sector=new THREE.RingGeometry(.046,.188,7,1,a,tau/5-.075).rotateY(-Math.PI/2);
      g.add(sector,j===i?m.steel:m.paper,[2.82,y+1.69,z+.59]);
    }
  }
  // Four plates, viewed face-on from the rear cross aisle.
  box(7.546,y+1.855,-5.789,7.859,3.71,.42,m.blush);
  box(7.546,y+.423,-5.18,7.857,.843,.84,m.basalt);
  box(7.546,y+2.538,-5.18,7.86,.126,.866,m.basalt);
  box(7.546,y+2.461,-5.11,7.786,.026,.595,m.cove);
  for(let j=0;j<4;j++){
    const x=4.642+1.923*j;
    panel([x,y+1.662,-4.781],1.919,1.638,0,m.pane);
    box(x,y+1.064,-5.121,.037,.46,.052,m.ink);
    box(x,y+.898,-4.963,.317,.092,.047,m.paper);
    g.add(new THREE.CircleGeometry(.337,24),m.paper,[x,y+1.589,-5.103]);
    for(const [a,b] of [[.304,.33],[.19,.201],[.066,.091]]) {
      g.add(new THREE.RingGeometry(a,b,24),m.cobalt,[x,y+1.589,-5.1]);
    }
    for(let i=0;i<8;i++){
      const a=tau*i/8+j*.181;
      g.add(new THREE.CircleGeometry(.051,6).scale(.44,1,1).rotateZ(-a),m.cobalt,
        [x+.246*Math.sin(a),y+1.589+.246*Math.cos(a),-5.098]);
    }
  }
}

// December 2025 refresh. The left-hand run contains sixteen forms. The
// central array pairs six large jars with six meiping, viewed from all sides.
// https://www.aurora.com.cn/monthly/656/0Q091626498489465575
export function porcelain(k: Atelier) {
  const {m,box,panel}=k,y=levels[3];
  for(let j=0;j<6;j++) {
    const z=-3.93+j*3.09;
    tower(k,-5.891,z,false,j);
    tower(k,.224,z,true,j);
  }
  for(let i=0;i<4;i++) {
    const z=-3.4+i*4.81;
    box(-10.748,y+1.888,z,.156,3.762,4.798,m.blush);
    box(-10.302,y+.459,z,.824,.907,4.786,m.basalt);
    box(-10.302,y+.93,z,.839,.046,4.794,m.limestone);
    box(-10.302,y+3.166,z,.822,1.303,4.793,m.teal);
    box(-10.291,y+2.503,z,.702,.031,4.652,m.track);
    panel([-9.903,y+1.727,z],4.781,1.564,-Math.PI/2,m.pane);
    box(-9.898,y+1.712,z-2.399,.028,1.569,.025,m.ink);
    for(let j=0;j<4;j++) {
      const zz=z+(j-1.5)*1.17, rise=.052+.03*((i+j)%3);
      box(-10.307,y+.952+rise/2,zz,.457,rise,.612,m.paper);
      box(-10.012,y+.99,zz,.011,.077,.206,m.bronze);
      vessel(k,-10.307,y+.952+rise,zz,[bowl,mei,gourd,jar][(i*3+j)%4],j,.72+.082*((j+i)%5));
    }
  }
  study(k);
}
