import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { trim } from './space-shanghai-swfc-deck-kit';
import { bridge, mouth, upper } from './space-shanghai-swfc-transfer-plan';
import { sheets } from './space-shanghai-swfc-transfer-sheets';

// White ceramic finish inside the old steel gallery. The deck, original
// exterior framing, low fixtures and continuous handrails all remain.
function porcelain(k:Studio) {
  const {m}=k;
  const half=4.232, end=23.761;
  const {min:a,max:b,half:r}=mouth;
  k.slab(m.grey,[[-end,-half],[end,-half],[end,half],[-end,half]],bridge+.0092,.0107,
    [[[a,-r],[a,r],[b,r],[b,-r]]]);
  const tiles=sheets(k,m.satin);
  for (let i=-40;i<40;i++) for(let j=-7;j<7;j++){
    const x=Math.max(-end,i*.6), z=j*.6, u=Math.min(end,(i+1)*.6),v=(j+1)*.6;
    const face=(low:number,high:number,left:number,right:number)=>{
      if(high-low>.013 && right-left>.013)
        tiles.floor(low+.003,high-.003,left+.003,right-.003,upper);
    };
    if (x>=b || u<=a || z>=r || v<=-r)face(x,u,z,v);
    else {
      if (x<a)face(x,a,z,v);
      if (u>b)face(b,u,z,v);
      if (z< -r)face(Math.max(x,a),Math.min(u,b),z,-r);
      if (v>r)face(Math.max(x,a),Math.min(u,b),r,v);
    }
  }
  tiles.flush();
  for(const side of both) {
    trim(k,m.silver,0,upper-.002,4.262*side,47.52,.023,.112);
    trim(k,m.smoke,0,upper-.003,4.373*side,47.52,.019,.115);
    for(let j=-3;j<=3;j++)
      trim(k,m.silver,0,upper+.009,(4.372+.016*j)*side,47.518,.006,.007);
    trim(k,m.silver,23.731*side,upper-.002,0,.055,.026,8.376);
  }
}

function guard(k:Studio,a:[number,number],b:[number,number]) {
  const {m}=k;
  k.span(a,b,w=>{
    const n=Math.ceil(w/1.545),h=1.184;
    for(let i=0;i<n;i++) {
      const x=w*((i+.5)/n-.5);
      k.pane(x,upper+h/2,0,w/n-.009,h);
      for (const s of both) for (const y of [.116,.358]) {
        const u=x+s*(w/(2*n)-.079);
        k.add(m.silver,new THREE.CylinderGeometry(.049,.049,.061,10).rotateX(pi/2),u,upper+y,0);
        k.add(m.smoke,new THREE.CylinderGeometry(.022,.022,.067,8).rotateX(pi/2),u,upper+y,0);
      }
    }
    trim(k,m.silver,0,upper+.049,0,w,.098,.064);
    trim(k,m.smoke,0,upper+h-.001,0,w,.016,.024);
  });
}

// Sloping supports, exposed I sections and longitudinal tubes from Mori's
// 2008 press photograph and the later walk-through showing the bare structure.
function frames(k: Studio) {
  const {m}=k;
  const y=upper;
  for(const s of both) {
    for(const [v,h,r] of [[3.412,2.787,.161],[4.521,2.488,.155]])
      k.add(m.washed,new THREE.CylinderGeometry(r,r,47.58,14).rotateZ(pi/2),0,y+h,s*v);
    trim(k,m.plaster,0,y+2.883,s*4.097,47.573,.529,.802);
    trim(k,m.smoke,0,y+3.172,s*3.696,47.583,.056,.037);
    trim(k,m.silver,0,y+3.286,s*3.844,47.589,.069,.269);
    for(let i=-9;i<=9;i++) {
      const x=2.4*i, a=s*.171, strong=i%4===3 || i%4===-3;
      trim(k,m.washed,x,y+1.359,s*4.553,.299,2.796,.376,-s*.154);
      trim(k,m.plaster,x,y+1.357,s*4.356,.334,2.794,.048,-s*.154);
      trim(k,m.silver,x,y+.015,s*4.36,.351,.032,.252);
      trim(k,m.plaster,x,y+2.503,s*3.925,.576,.287,1.385);
      trim(k,m.washed,x,y+2.595,s*3.895,.584,.094,1.43);
      k.add(m.smoke,new THREE.RingGeometry(.055,.074,12).rotateX(pi/2),x,y+2.354,s*3.753);
      k.add(m.glow,new THREE.CircleGeometry(.054,12).rotateX(pi/2),x,y+2.353,s*3.753);
      // Paired horizontal flanges and the thin vertical web of each rafter.
      const height=strong?.446:.237;
      const centre=y+3.059+(strong?-.102:0);
      for(const q of both)
        trim(k,m.plaster,x,centre+q*height/2,s*1.753,strong?.465:.242,.042,3.552,a);
      trim(k,m.washed,x,centre,s*1.755,strong?.288:.074,height,3.556,a);
      if (s>0)trim(k,m.plaster,x,centre+.302,0,strong?.258:.106,height+.045,.087);
    }
  }
}

export function gallery(k:Studio) {
  porcelain(k);
  frames(k);
  const r=mouth.half+.043;
  for(const s of both) guard(k,[mouth.min,s*r],[mouth.max+.048,s*r]);
  guard(k,[mouth.max+.05,-r],[mouth.max+.05,r]);
}
