import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { floor, series, sides, type Kit, type Bay } from './space-shanghai-bund12-kit';
import { eastBar, nave, pitch, run, westBar } from './space-shanghai-bund12-court';
import { pendant } from './space-shanghai-bund12-entry';

function spiral(k:Kit,b:Bay,x:number,s:number,depth:number,y:number,large:boolean) {
  const {m}=k, scale=large?1.12:1;
  const disc=new THREE.CircleGeometry(.212*scale,12);
  b.add(m.ivory,disc,x,y,depth);
  const count=large?23:15;
  const profile:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let j=0;j<=count;j++) {
    const a=Math.PI*(.5-2.89*j/count);
    const r=scale*(.202-.159*j/count);
    for(const offset of [0,.028]){
      profile.push(x+s*(r-offset)*Math.cos(a),y+(r-offset)*Math.sin(a),depth+.008);
      uv.push(j/count,offset/.028);
    }
    if(j) {
      const q=2*j;
      if(s>0)indices.push(q-2,q-1,q,q-1,q+1,q);
      else indices.push(q-2,q,q-1,q-1,q,q+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(profile,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  b.add(m.shadow,geo);
  b.add(m.ochre,new THREE.CircleGeometry(.037*scale,7),x,y,depth+.011);
}

// Four complete round monoliths stand in pairs under the two ends of
// the lantern. The forty bearing points include these four, not 40 + 4.
function ionic(k:Kit,x:number,z:number,monolith=false) {
  const {m}=k, b=k.at(x,z,monolith?Math.PI/2:0);
  const s=monolith?1.139:1;
  const cap=monolith?8.572:8.717;
  const shaft=monolith?m.ivory:m.ash;
  b.box(m.deep,0,floor+.109,0,1.187*s,.218,1.187*s);
  b.box(m.ash,0,.544,0,1.112*s,.147,1.112*s);
  const base:Point[]=[[.554,.61],[.555,.671],[.497,.725],[.461,.746],[.456,.818],[.494,.863],[.436,.943]];
  b.lathe(m.ivory,0,0,base.map(([r,h])=>[r*s,h]),monolith?18:12);
  b.lathe(shaft,0,0,[[.421*s,.921],[.434*s,1.356],[.414*s,3.943],[.377*s,cap-.904]],monolith?24:16);
  b.lathe(m.ivory,0,0,[[.375*s,cap-.934],[.403*s,cap-.877],[.42*s,cap-.816],[.394*s,cap-.776],[.486*s,cap-.625],
    [.524*s,cap-.563]],monolith?18:12);
  b.box(m.ash,0,cap-.387,0,1.289*s,.416,1.012*s);
  b.box(m.ivory,0,cap-.125,0,1.414*s,.172,1.227*s);
  b.box(m.ochre,0,cap-.042,0,1.468*s,.087,1.262*s);
  // The axes of the Ionic scrolls turn with the columns at the end bays.
  for (const hand of sides) {
    const side=k.at(x,z,(monolith?Math.PI/2:0)+(hand===1?0:Math.PI));
    for(const j of sides)spiral(k,side,.487*s*j,j,.51*s,cap-.381,monolith);
    side.panel(m.ivory,0,cap-.328,.512*s,.662*s,.093);
    side.panel(m.shadow,0,cap-.437,.513*s,.609*s,.037);
  }
  if(monolith) {
    for(const a of series(12)) {
      const angle=a*Math.PI/6;
      const leaf=k.at(x+.478*s*Math.sin(angle),z+.478*s*Math.cos(angle),angle);
      leaf.add(m.ochre,new THREE.CircleGeometry(.073,7).scale(1,1.38,1),0,cap-.671,.033);
    }
  }
}

export function orders(k:Kit) {
  const {m}=k, b=k.at();
  for (const s of sides) {
    for(const z of [-37.304,westBar,eastBar,-16.532,-10.357]) {
      // Omit two positions occupied by the entrance rotunda on each side.
      const bays = z>eastBar ? [1.5,2.5] : [.5,1.5,2.5];
      for(const offset of bays)ionic(k,s*offset*pitch,z);
      ionic(k,s*21.288,z);
    }
    for(const offset of [-2.491,2.491])ionic(k,s*run,nave+offset,true);
    // Continue the impost from the edge of the glass roof to the
    // outermost shaft. Without these short members its capital ends
    // below the ceiling outside the span of the longitudinal beam.
    for(const z of [eastBar,westBar]) {
      b.box(m.ivory,s*20.177,8.838,z,3.984,.359,.547);
      b.box(m.ochre,s*20.177,8.73,z,3.996,.093,.597);
    }
  }
  for(const z of [-37.304,-16.532,-10.357]) {
    const length=z>eastBar?13.411:43.911;
    for(const sign of z>eastBar?sides:[0]) {
      const x=sign*15.404;
      b.box(m.ivory,x,8.842,z,length,.273,.611);
      b.box(m.ash,x,8.727,z,length+.017,.086,.669);
    }
  }
  // Pendants occupy the side bays, away from the central glass roof.
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const x=s*(i+1)*pitch;
      pendant(k,b,x,-35.071,8.951,6.039,1.072);
      pendant(k,b,x,-21.15,8.984,6.026,1.1);
    }
    for(const x of [s*13.606,s*19.135]) pendant(k,b,x,-13.218,8.99,5.695,.96);
    pendant(k,b,s*20.567,nave,8.959,6.039,1.15);
  }
  for (const z of [-35.071,-21.15])pendant(k,b,0,z,8.99,6.039,1.12);
}
