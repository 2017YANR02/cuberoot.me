import { between, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { mix, plaza } from './space-xuhui-survey';
import { galleryGate, galleryLevel } from './space-xuhui-twins-podium';
import { grounds, grove, hedge, island } from './space-xuhui-twins-court';

export const landing=galleryLevel+4.397;
export const retail=landing+4.397;
const root=plaza+.045;

export function arcade(p:Plot,right:Vec3,center:Vec3,left:Vec3){
  const x=(right[0]+left[0])*.5,z=(right[2]+left[2])*.5;
  const shoulder:Vec3=[x,center[1]*.488,z];
  p.taper('steel',[x,root,z],shoulder,.631,.398,8);
  p.pole('waist',x,z,root,root+.596,.792,9);
  for(const end of [left,center,right]){
    const joint:Vec3=[mix(x,end[0],.38),center[1]*.761,mix(z,end[2],.38)];
    p.taper('blade',shoulder,joint,.363,.262,6);
    p.taper('blade',joint,end,.264,.224,6);
  }
}

// Only within the X plot. The ribbon joins the second terrace at AI Plaza
// to the lower one across the atrium, never crossing Yunjin Road.
export function bridge(p:Plot,start:Plan) {
  const end=galleryGate().reverse();
  const track=(s:number,w:number=0,h=0):Vec3=>{
    const a=between(start[0],start[1],w+.5),b=between(end[0],end[1],w+.5);
    const v=between(a,b,s);
    return [v[0],mix(landing,galleryLevel,s)+h,v[1]+.042*(2*s-1)];
  };
  const n=24;
  for(let j=0;j<n;j++){
    const s=j/n,t=(j+1)/n;
    const riser=(landing-galleryLevel)/n;
    p.quad('granite-pavers',track(s,-.5),track(s,.5),track(t,.5,riser),track(t,-.5,riser));
    p.quad('blade',track(t,-.5),track(t,-.5,riser),track(t,.5,riser),track(t,.5));
    p.quad('panel',track(s,.5,-.38),track(s,-.5,-.38),track(t,-.5,-.38),track(t,.5,-.38));
    p.beam('blade',track(s,-.492,-.419),track(s,.492,-.419),.113);
    p.beam('steel',track(t,-.499,riser+.009),track(t,.499,riser+.009),.021);
    for(const direction of [-1,1]){
      const side=.5*direction,w=.484*direction;
      p.quad('rail',track(s,w,.129),track(s,w,1.117),track(t,w,1.117),track(t,w,.129));
      p.beam('steel',track(s,w,0),track(s,w,1.175),.078);
      p.beam('blade',track(s,w,1.163),track(t,w,1.163),.096);
      p.beam('blade',track(s,side,-.244),track(t,side,-.244),.323,4,.483);
      p.beam('silk',track(s,side,.099),track(t,side,.099),.183);
      p.beam('light',track(s,w,.913),track(t,w,.913),.038);
      p.beam('honey',track(s,.517*direction,-.019),track(t,.517*direction,-.019),.118);
    }
  }
  for(const s of [.352,.738]){
    const [x,y,z]=track(s);
    const joint:Vec3=[x,y*.354,z];
    p.taper('steel',[x,root,z],joint,.748,.483,8);
    for(const dir of [-1,1])for(const off of [-1,1]){
      const end=track(s+.087*dir,.419*off,-.36);
      p.taper('blade',joint,end,.29,.216,7);
    }
  }
}

function avenue(p:Plot,g:Plants,a:Point,b:Point,n:number) {
  const [x0,z0]=a,[x1,z1]=b;
  island(p,[[x0-1.84,z0],[x0+1.84,z0],[x1+1.84,z1],[x1-1.84,z1]]);
  grove(p,g,a,b,n,6.736);
  hedge(p,g,[x0+1.05,z0],[x1+1.05,z1],.957);
}

export function plazaCourt(p:Plot){
  const g=new Plants(p);
  grounds(p,[[-409.721,80.789],[-410.237,9.07],[-222.813,10.189],
    [-215.228,64.201],[-227.948,91.679],[-242.21,78.858]]);
  avenue(p,g,[-403.247,15.134],[-402.817,71.335],5);
  avenue(p,g,[-222.659,26.818],[-219.307,63.441],4);
  island(p,[[-387.981,11.995],[-244.327,12.068],[-244.216,16.621],[-387.571,18.284]]);
  grove(p,g,[-386.5,15.278],[-245.511,14.413],12,7.134);
  // Planted benches leave the sightline to the bridge unobstructed.
  for(const [x,z,w] of [[-356.98,89.22,14.264],[-280.046,95.082,13.125],[-389.036,83.165,9.177]]){
    const bed:Plan=[[x-w/2,z-.934],[x+w/2,z-.934],[x+w/2,z+.934],[x-w/2,z+.934]];
    island(p,bed);
    hedge(p,g,[x-w*.486,z],[x+w*.486,z],1.071);
    for(const side of [-1,1]){
      const u=z+side*1.289;
      p.box('steel',x,root+.201,u,w-.439,.383,.419);
      p.box('teak',x,root+.427,u,w-.294,.094,.555);
      p.box('honey',x,root+.313,u+side*.224,w-.471,.061,.061);
    }
  }
  for(const x of [-346.761,-365.812,-291.038,-270.445]){
    const z=x>-300?94.876:89.352;
    p.pole('waist',x,z,root,root+4.218,.107,6);
    p.pole('light',x,z,root+4.213,root+4.814,.128,6);
  }
  g.flush();
}
