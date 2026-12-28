import type { Material } from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { corners, front, localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { BrandKit } from './space-shanghai-super-cladding';

// The shared retail entrance models every bay shut. Only these two straight
// entrances have a pair of doors in use. Keep the canopy, the other leaves,
// the original jambs and handles, and pivot just this pair into the reveals.
// Dimensions are those of the existing east elevation, before -0.65 datum.
export function mallDoors(g:CityGeometry,face:Face,base:number,width:number,n:number,
  height:number,depth:number,kit:BrandKit,openBay:number,solid?:Material) {
  const {steel,dark,clear,lamps,door}=kit;
  const eave=height+.488,step=width/n;
  const sill=-width*.5-step*.61,high=base+eave;
  const a=face(0,0),b=face(1,0),yaw=Math.atan2(b[2]-a[2],b[0]-a[0]);
  const outer:number[]=[sill];
  for(let i=0;i<=n;i++){
    const u=step*(i-n*.5);
    panel(g,face,[.138,height+.159,.293],[u,base+(height+.102)/2,.253],steel);
    if(i===n)break;
    const centre=u+step*.5,h=base+height-.047;
    outer.push(u,u+step*.39);
    for(const side of [-1,1]){
      const s=centre+side*step*.25;
      const closed=front(planPoint(face,s+step*.25),planPoint(face,s-step*.25));
      const hinge=face(centre+side*(step*.5-.124),0,.226);
      const swing=localFace(hinge[0],hinge[2],yaw+side*1.5);
      const leaf:Face=i===openBay ? (x,y,d=0)=>swing(x-side*(step*.25-.088),y,d-.23) : closed;
      panel(g,leaf,[step*.5-.06,height-.051,.135],[0,base+height*.5,.23],i===openBay?clear:door);
      panel(g,leaf,[step*.5-.06,.158,.096],[0,base+.122,.324],steel);
      panel(g,leaf,[.047,1.345,.064],[-side*step*.162,base+1.3,.387],steel);
      panel(g,leaf,[.05,height,.086],[-side*step*.236,base+height*.5,.31],dark);
      panel(g,leaf,[step*.5,.033,.09],[0,base+1.041,.327],steel);
      g.beam(face(s,h+.404,.116),face(s,h+.404,depth),.107,steel,.18);
    }
    panel(g,face,[step,.199,.25],[centre,h,.276],dark);
    panel(g,face,[step*.78,.062,.19],[centre,h+.153,.23],lamps);
  }
  outer.push(width/2,-sill);
  const points:Plan=corners([...outer.map(x=>planPoint(face,x,.076)),
    ...outer.map(x=>planPoint(face,x,depth)).reverse()]);
  g.extrude({points},high-.103,.199,solid??clear);
  for(let i=1;i<outer.length;i++) {
    const edge=(j:number,drop=0)=>face(outer[j],high-drop,depth);
    g.beam(edge(i-1),edge(i),.146,steel,.223);
    if(solid)g.beam(edge(i-1,.113),edge(i,.113),.037,lamps,.037);
  }
}
