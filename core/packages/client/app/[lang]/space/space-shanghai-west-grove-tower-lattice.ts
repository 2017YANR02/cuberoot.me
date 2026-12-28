import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import { mix, polar3 } from './space-xuhui-survey';
import { grade } from './space-shanghai-west-grove-tower-plan';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';

// The web is open at every scale. At the foot, two nearly parallel
// folded blades leave the wall-mounted vent and bracket visible between
// stations. They progressively braid into smaller lozenges at the crown.
const stations:[height:number,radius:number][]=[
  [.094,3.004],[2.887,2.994],[5.88,2.971],[8.95,2.921],
  [11.45,2.876],[13.81,2.851],[15.94,2.86],[17.89,2.908],
  [19.68,3.017],[21.2,3.194],[22.566,3.425],[23.64,3.713],
  [24.593,4.034],[25.44,4.398],[26.173,4.761],[26.863,5.077],
  [27.51,5.346],[28.097,5.568],[28.674,5.711],[29.232,5.806],
  [29.772,5.878],[30.296,5.912],[30.812,5.926],[31.32,5.91],
  [31.815,5.871],[32.299,5.808],[32.777,5.726],[33.259,5.625],
  [33.739,5.501],[34.211,5.363],[34.69,5.204],[35.168,5.032],
  [35.656,4.843],[36.166,4.645],[36.72,4.411],[37.318,4.128],
  [37.97,3.819],[38.688,3.481],[39.52,3.05],[40.369,2.606],[41.2,2.153],
];
const count=36,pitch=tau/count;
const start=.046;
const station=(i:number)=>start+pitch*i;
const angular=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

// Paired ribbons almost touch at the saddle of each crossed cell. A
// small tangential gap lets the riveted joints remain distinct in glTF.
function section(i:number,j:number,f:number,s:number) {
  const [ya,ra]=stations[j],[yb,rb]=stations[j+1];
  const u=j%2 ? 1-f : f;
  const smooth=j<13?(1-Math.cos(u*Math.PI))*.5:u;
  const r=mix(ra,rb,f);
  const y=mix(ya,yb,f);
  const w=y<13 ? .033 : .028;
  const split=(Math.min(1,Math.max(0,(y-3.46)/12.1)))**1.28;
  const angle=station(i)+s*mix(.0188/r,pitch*.5-.0188/r,split*smooth);
  const depth=.142-.037*split;
  const crown=Math.min(1,Math.max(0,(y-37.318)/3.882));
  const drop=crown*1.597*(.5+.5*Math.cos(4*angle-.281));
  const pos=(d:number,k:number)=>polar3(0,0,r+d*depth,angle+k*w*.5/r,grade+y-drop);
  return [pos(.5,-1),pos(.5,1),pos(-.5,1),pos(-.5,-1)];
}

function blade(p:Maritime,a:Vec3[],b:Vec3[],height:number) {
  const face=height>21.2?'honey':height>8?'pearl':'silver';
  const side=height>23.64?'pearl':'enamel';
  p.quad(face,a[0],a[1],b[1],b[0]);
  p.quad(side,a[1],a[2],b[2],b[1]);
  p.quad('silver',a[2],a[3],b[3],b[2]);
  p.quad(side,a[3],a[0],b[0],b[3]);
}

export function lattice(p:Maritime) {
  p.paint('pearl',0xffe3b9,.46,.374,.787);
  for(let i=0;i<count;i++) {
    const angle=station(i);
    const jamb=Math.abs(angular(angle+1.618-tau/12))<.348;
    const first=jamb?1:0;
    for(const sign of [-1,1]) {
      let last=section(i,first,0,sign);
      for(let j=first;j+1<stations.length;j++) {
        const n=j<3?1:j<13?4:1;
        for(let k=1;k<=n;k++) {
          const next=section(i,j,k/n,sign);
          blade(p,last,next,stations[j][0]);
          last=next;
        }
      }
      p.quad('pearl',last[0],last[1],last[2],last[3]);
    }
    if(!jamb) {
      p.radial('silver',0,0,3.001,angle,grade+.146,.171,.109,.265);
      p.radial('ink',0,0,3.123,angle,grade+.222,.081,.035,.081);
    }
    // Narrow linear LEDs on the outer stroke and representative inset
    // point lamps at the richer joints. No per-lamp runtime objects.
    for(let j=4;j<stations.length-2;j++) {
      const [y,r]=stations[j];
      if(j<12&&i%3!==0)continue;
      if(j>=12&&(i+3*j)%4!==0)continue;
      const a=station(i+(j%2)*.5);
      if(j<12&&j%2)continue;
      p.radial('silver',0,0,r+.072,a,grade+y,.118,.085,.057);
      p.radial('amber',0,0,r+.113,a,grade+y,.077,.061,.046);
    }
  }
  // Ring cleats join the outer diagrid to the reinforced concrete shaft.
  for(const [j,inner] of [[1,2.561],[6,2.498],[10,2.492],[14,3.407],[18,3.882],
    [23,4.117],[30,4.163],[34,3.358]]) {
    const [y,r]=stations[j];
    for(let i=0;i<count;i+=j>12?3:4) {
      const t=station(i+((j%2)*.5));
      const pos=(d:number,v:number)=>polar3(0,0,d,t,y+grade+v);
      p.beam('silver',pos(inner,0),pos(r-.021,0),.102,4,.087);
      if(r-inner>.64)p.beam('silver',pos(inner,-.527),pos(r-.071,0),.061);
    }
  }
}
