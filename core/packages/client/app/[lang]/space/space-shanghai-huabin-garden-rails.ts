import { between, length, type Point } from './space-shanghai-block';
import type { HuabinGardenRail } from './space-shanghai-huabin-garden-shore-plan';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Pale stone piers carry the metal infill along the garden side of the
// towpath. The stone coping and shorter bars on the water side are separate.
export function gardenRails(p:Plot,rows:HuabinGardenRail[]) {
  p.surface('limestone','concrete',0xcab7a0,.045,.818,.043);
  p.surface('cap','concrete',0xe2d7c4,.053,.718,.055);
  p.surface('plinth','concrete',0x886953,.039,.843,.025);
  p.paint('bar',0x393a35,.468,.586,.031);
  p.paint('handrail',0x574b3c,.495,.472,.041);
  for(const {path,top,width} of rows) {
    const pier=([x,z]:Point,yaw:number)=>{
      const course=(material:string,low:number,high:number,w:number)=>{
        p.box(material,x,(low+high)/2,z,w,high-low,w,yaw);
      };
      course('plinth',-.78,-.338,width+.027);
      course('cap',-.341,-.271,width+.044);
      course('limestone',-.276,top-.084,width-.041);
      course('plinth',top-.092,top-.069,width-.016);
      course('cap',top-.072,top-.024,width+.028);
      course('limestone',top-.024,top,width-.009);
    };
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],yaw=heading(a,b),d=length(a,b);
      const count=Math.max(1,Math.round(d/3.582)),pitch=d/count;
      const lower=-.224,higher=top-.128;
      p.stick('plinth',a,b,-.485,.406,.224);
      p.stick('limestone',a,b,-.278,.062,.263);
      p.stick('bar',a,b,lower,.048,.067);
      p.stick('bar',a,b,higher-.106,.039,.054);
      p.stick('handrail',a,b,higher,.063,.085);
      for(let j=0;j<count;j++) {
        const u=j*pitch;
        const centre=between(a,b,u/d);
        pier(centre,j || i===1?yaw:heading(path[i-2],b));
        const span=pitch-width,n=Math.max(1,Math.round(span/.146));
        for(let k=0;k<n;k++) {
          const w=(k+.5)*span/n;
          const [x,z]=between(a,b,(u+width/2+w)/d);
          const size=k%5===2?.043:.032;
          p.taper('bar',[x,lower,z],[x,higher,z],size,size,4);
        }
      }
      if(i===path.length-1) pier(b,yaw);
    }
  }
}
