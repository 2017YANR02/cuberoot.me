import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { levels, tau, type Atelier } from './space-shanghai-aurora-museum-kit';

const floor=levels[2];

function bi(k:Atelier,x:number,y:number,z:number,r:number,green:boolean) {
  const {g,m,box}=k;
  const outside=green?m.jade:m.serpent,inside=green?m.serpent:m.jade;
  const outline=[new THREE.Vector2(r*.278,-.012),new THREE.Vector2(r,-.012),new THREE.Vector2(r,.012),
    new THREE.Vector2(r*.278,.012),new THREE.Vector2(r*.278,-.012)];
  const height=y+r+.063;
  g.add(new THREE.LatheGeometry(outline,24).rotateX(Math.PI/2),outside,[x,height,z]);
  for (const edge of [.36,.893])
    g.add(new THREE.RingGeometry(r*edge,r*(edge+.017),24),inside,[x,height,z+.0126]);
  for(const sign of [-1,1])box(x+sign*r*.487,y+.063,z,.016,.126,.033,m.bronze);
  box(x,y+.012,z,2.056*r,.024,.173,m.ink);
}

function cong(k:Atelier,x:number,y:number,z:number,n:number) {
  const {g,m,box,profile}=k,r=.108,h=n*.072;
  const aperture=Array.from({length:14},(_,i):Point=>[x+.063*Math.cos(tau*i/14),z+.063*Math.sin(tau*i/14)]);
  g.extrude({points:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],holes:[aperture]},y+.019,h,m.jade);
  for(const dy of [0,.018+h])profile(x,y+dy,z,[[.072,0],[.072,.023],[.062,.023],[.062,0]],m.jade,14);
  for(let i=0;i<n;i++){
    const a=y+.055+i*.072;
    for(const sign of [-1,1]) {
      box(x+sign*.106,a,z,.012,.008,.212,m.serpent);
      box(x,a,z+sign*.108,.218,.008,.011,m.serpent);
    }
  }
}

// This low case is seen both in the round from 3F and through the
// balustrade above. The gaps between the jade plaques expose the gold wire.
function burialCase(k:Atelier){
  const {g,m,box,panel,egg}=k,x=7.98,z=.17,y=floor+.851;
  box(x,floor+.119,z,1.495,.221,2.882,m.ink);
  box(x,floor+.502,z,1.607,.555,2.973,m.teal);
  box(x,y-.045,z,1.668,.093,3.049,m.basalt);
  for(const side of [-1,1]){
    panel([x+.793*side,y+.33,z],2.963,.647,Math.PI/2,m.pane);
    panel([x,y+.33,z+1.482*side],1.585,.647,0,m.pane);
    box(x+.793*side,y+.658,z,.026,.023,2.991,m.bronze);
    box(x,y+.658,z+1.482*side,1.573,.023,.027,m.bronze);
    box(x+.774*side,y+.019,z,.016,.015,2.881,m.track);
  }
  g.add(new THREE.PlaneGeometry(1.571,2.952).rotateX(-Math.PI/2),m.pane,[x,y+.659,z]);
  box(x-.436,y+.013,z+1.09,.499,.014,.221,m.paper);
  // Low, independent shell sections follow the joints of the garment.
  const pieces=[[-.01,-.802,.131,.148,.168,5,6],[0,-.332,.249,.134,.377,10,11],
    [0,.08,.222,.131,.134,8,5]];
  for(const s of [-1,1])pieces.push([s*.291,-.332,.065,.073,.362,4,10],[s*.259,.103,.067,.062,.084,4,3],
    [s*.123,.519,.104,.089,.377,5,11],[s*.123,.955,.089,.13,.106,4,3]);
  const plaques:number[][]=[[],[]];
  for(const [u,v,w,h,d,nx,nz] of pieces){
    egg([x+u,y+.074,z+v],[w*.99,h*.97,d*.98],m.gold,0,1);
    const point=(j:number,i:number)=>{
      const a=Math.PI*(j/nx-.5),t=i/nz-.5,run=Math.sqrt(1-2.8*t*t);
      return [x+u+w*run*Math.sin(a),y+.074+h*run*Math.cos(a),z+v+2*d*t];
    };
    for(let i=0;i<nz;i++)for(let j=0;j<nx;j++) {
      const a=point(j+.029,i+.033),b=point(j+.029,i+.967);
      const c=point(j+.971,i+.033),e=point(j+.971,i+.967);
      plaques[(i*11+j*7)%9<2?1:0].push(...a,...b,...c,...b,...e,...c);
    }
  }
  plaques.forEach((p,i)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(p.length*2/3),2));
    geo.computeVertexNormals();g.add(geo,i===1?m.serpent:m.jade);
  });
}

export function jade(k:Atelier) {
  const {m,box,panel}=k;
  // Separated jade study cases, including drilled jade cong and upright bi.
  // https://www.auroramuseum.cn/zh/permanent-exhibitions/1009
  for(const [index,[x,z]] of [[-5.692,-3.443],[.714,-3.443],[-5.692,3.657],[.714,3.657],
    [-5.692,9.861],[.714,9.861]].entries()){
    const y=floor+.996;
    box(x,floor+.439,z,4.159,.86,.941,m.teal);
    box(x,y-.08,z,4.334,.151,1.012,m.alabaster);
    box(x,y+1.447,z,4.326,.097,1.011,m.ink);
    box(x,y+1.389,z,4.138,.019,.891,m.track);
    for(const sign of [-1,1]){
      panel([x,y+.69,z+sign*.471],4.271,1.383,0,m.pane);
      panel([x+2.13*sign,y+.69,z],.943,1.383,Math.PI/2,m.pane);
      for(const side of [-1,1])box(x+2.13*sign,y+.694,z+side*.471,.019,1.412,.018,m.steel);
    }
    for(let j=-1;j<=1;j++){
      const u=x+1.243*j,base=.054+((index+3+j)%3)*.061;
      box(u,y-.007+base/2,z,.695,base,.544,m.basalt);
      if((index+j+3)%3===1)cong(k,u,y+base-.007,z,3+(index+3+j)%4);
      else bi(k,u,y+base-.007,z,.145+.032*((index+3+j)%4),index%2===1);
      box(u,y+.042,z+.371,.281,.078,.017,m.bronze);
    }
  }
  burialCase(k);
}
