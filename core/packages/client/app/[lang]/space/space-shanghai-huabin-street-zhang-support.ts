import { localFace, type Point } from './space-shanghai-block';
import { registerGradedMesh, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export type ZhangTerrain=Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>;
export type ZhangRail=Parameters<ShanghaiTerrain['addLowRails']>[0][number];

// A swimmer under a bridge and a rider on its deck can share the same
// coordinates. Only fall through to the lower surface with enough room.
// Index the actual graded triangles so the upper level still follows
// the same bends and joints as the visible bridge.
export function zhangDeck(t:ZhangTerrain,faces:StreetGrade[],clearance:number,cell:number) {
  registerGradedMesh({addPaving(points,surface){
    return t.addPaving(points,(x,z,previous?:number)=>{
      const y=surface(x,z);
      return previous!==undefined&&y-previous>clearance?-Infinity:y;
    });
  }},faces,cell);
}

// The low columns on land stop at the underside of the slab. A normal
// building obstacle would also occupy the cycle track directly above.
// Fill the shaft, including its interior, with short height-limited axes.
export function zhangPier(rails:ZhangRail[],point:Point,angle:number,w:number,d:number,top:number) {
  const f=localFace(...point,angle);
  // Low rails stop participating once their top is 2.7 m above a player.
  // Keep a lower section on the tall shafts beside the river as well.
  const bottom=-.819,levels=Math.ceil((top-bottom)/2.4);
  const count=Math.ceil(d/.375),width=d/count;
  const pointAt=(u:number,v:number):Point=>{
    const [x,,z]=f(u,0,v);
    return [x,z];
  };
  for(let i=0;i<count;i++){
    const v=(i+.5)*width-d/2,half=(w-width)/2;
    const path=[pointAt(-half,v),pointAt(half,v)];
    for(let j=0;j<levels;j++){
      rails.push({path,width,bottom:bottom+(top-bottom)*j/levels,top:bottom+(top-bottom)*(j+1)/levels});
    }
  }
}
