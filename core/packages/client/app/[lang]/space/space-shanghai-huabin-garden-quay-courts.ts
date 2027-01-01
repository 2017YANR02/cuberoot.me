import { between, length, type Plan, type Point } from './space-shanghai-block';
import {
  circleCentres, lowBars, northCourtY, quayCourtGround, schoolVergeRail, southCourtY,
} from './space-shanghai-huabin-garden-quay-courts-plan';
import { terraces, whiteHouse } from './space-shanghai-huabin-pingfu-plan';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

const level=([x,z]:Point,y:number):Vec3=>[x,y,z];
function paintLane(p:Plot,a:Plan,b:Plan,y:number) {
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    p.quad('mark',level(a[i],y),level(b[i],y),level(b[j],y),level(a[j],y));
  }
}
export function quayCourts(p:Plot,plants:Plants) {
  p.surface('field','turf',0x345f43,.0,.94,.014);
  p.surface('soft-court','asphalt',0x399e95,.023,.96,.022);
  p.paint('ochre',0xf3b638,.034,.78,.024);
  for(const {key,points,level} of quayCourtGround)p.slab(key,points,-.812,level);
  for(const {key,points,level} of lowBars)p.slab(key,points,northCourtY-.012,level);
  for(const [u,v] of circleCentres){
    const circle=(r:number)=>terraces.world(Array.from({length:32},(_,i)=>{
      const a=Math.PI*i/16;
      return [u+r*Math.cos(a),v+r*Math.sin(a)];
    }));
    paintLane(p,circle(2.18),circle(2.09),northCourtY+.005);
  }
  // A small two-ended loop lies in front of the white building. Its
  // two bands follow the long edge of the building, not the river.
  const oval=(r:number)=>whiteHouse.world(Array.from({length:42},(_,i)=>{
    const a=(i%21)*Math.PI/20+Math.PI*(i<21?-.5:.5);
    return [(i<21?12.82:8.47)+r*Math.cos(a),29.97+r*Math.sin(a)];
  }));
  paintLane(p,oval(5.53),oval(5.084),southCourtY+.005);
  paintLane(p,oval(4.736),oval(4.579),southCourtY+.005);
  const {path,top}=schoolVergeRail;
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],steps=Math.ceil(length(a,b)/2.51);
    p.stick('quay-stone',a,b,northCourtY+.107,.265,.147);
    p.stick('rail',a,b,top-.054,.072,.065);
    p.stick('rail',a,b,top-.657,.037,.043);
    for(let j=0;j<steps;j++){
      const [x,z]=between(a,b,j/steps);
      p.pole('rail',x,z,northCourtY,top,.087,5);
    }
  }
  p.pole('rail',...path[path.length-1],northCourtY,top,.087,5);
  for(let i=0;i<15;i++) {
    const [x,z]=whiteHouse.world([[-2.97+i*1.52,38.16]])[0];
    plants.tuft(i%4===0?leaf.silver:leaf.privet,x,-.716,z,1.71,.67+.24*p.random(),4,.184);
  }
}
