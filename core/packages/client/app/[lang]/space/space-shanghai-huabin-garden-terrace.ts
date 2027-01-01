import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { border, lawn } from './space-shanghai-huabin-garden-paths';
import {
  lowerPlaza, plazaLevel as base,
  stairPoint, terraceBed, terraceBenches, terraceFence, terraceLanding, terraceSkirts,
  terraceSteps, terraceWalls,
} from './space-shanghai-huabin-garden-terrace-plan';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Trim the hexagonal flags to the convex lower plaza. The joints share
// a continuous bed, so the walking index only needs the outer outline.
function cutTile(tile:Plan) {
  for(let i=0;i<lowerPlaza.length && tile.length;i++) {
    const [x,z]=lowerPlaza[i],[u,v]=lowerPlaza[(i+1)%lowerPlaza.length];
    const side=([a,b]:Point)=>(u-x)*(b-z)-(v-z)*(a-x);
    const clipped:Plan=[];
    let a=tile[tile.length-1],s=side(a);
    for(const b of tile) {
      const t=side(b);
      if(s*t<0) clipped.push(between(a,b,s/(s-t)));
      if(t>=0) clipped.push(b);
      a=b;
      s=t;
    }
    tile=clipped;
  }
  return tile;
}
function plaza(p:Plot) {
  const r=.231,w=Math.sqrt(3)*r;
  const corners=Array.from({length:6},(_,i)=>{
    const t=(i+.5)*Math.PI/3;
    return [Math.cos(t)*(r-.003),Math.sin(t)*(r-.003)];
  });
  const joint=base-.005;
  p.slab('coping',lowerPlaza,lawn,joint);
  for(let j=-9;j<=25;j++) for(let i=-36;i<=1;i++) {
    const x=(i+(j%2)*.5)*w,z=j*1.5*r;
    const tile=cutTile(corners.map(([u,v])=>stairPoint(x+u,z+v)));
    if(tile.length<3) continue;
    // Inset towards a point inside the clipped stone. The narrow pieces
    // along the wall then keep their chamfers inside the cut as well.
    const centre:Point=[0,0];
    for(const [u,v] of tile) {
      centre[0]+=u/tile.length;
      centre[1]+=v/tile.length;
    }
    const finish=(i+3*j)%5===0?'sand':'limestone';
    const top=tile.map((pt):Vec3=>{
      const [u,v]=between(pt,centre,.005/r);
      return [u,base,v];
    });
    for(let k=0;k<tile.length;k++) {
      const n=(k+1)%tile.length;
      p.quad(finish,[tile[k][0],joint,tile[k][1]],top[k],top[n],[tile[n][0],joint,tile[n][1]]);
      if(k>=2) p.tri(finish,top[0],top[k],top[k-1]);
    }
  }
}

function stairs(p:Plot) {
  for(const {points,nose,level} of terraceSteps) {
    p.slab('joint',points,lawn,level-.043);
    p.slab('coping',points,level-.043,level);
    p.stick('joint',nose[0],nose[1],level+.001,.003,.026);
  }
  for(const tri of terraceLanding) p.tri('flags',...tri);
  for(const tri of terraceSkirts) p.tri('curb',...tri);

  // A narrow overhang leaves a shadow line below the stone cap. Joints
  // stop and restart at each mitre instead of cutting across a corner.
  const top=base+.786;
  for(const axis of terraceWalls) {
    p.slab('curb',border(axis,.287),lawn-.04,top-.054);
    p.slab('joint',border(axis,.299),top-.075,top-.049);
    p.slab('coping',border(axis,.34),top-.049,top);
    for(let i=1;i<axis.length;i++) {
      const a=axis[i-1],b=axis[i],angle=heading(a,b);
      const n=Math.round(length(a,b)/.823);
      for(let j=1;j<n;j++) {
        const pt=between(a,b,j/n);
        p.box('joint',...localFace(...pt,angle)(0,base+.347),.011,.729,.292,angle);
        p.box('joint',...localFace(...pt,angle)(0,top-.022),.008,.049,.343,angle);
      }
    }
  }
}

function planting(p:Plot,plants:Plants) {
  const soil=base+.701;
  p.slab('curb',terraceBed,lawn-.031,soil-.058);
  p.slab('green',terraceBed,soil-.058,soil);
  for(const [u,v,h,r] of [[-6.02,-3.38,5.67,1.93],[-1.273,-3.338,5.02,1.75]]) {
    const [x,z]=stairPoint(u,v);
    plants.tree('camphor',x,soil,z,h,r,false,true);
  }
  for(let j=0;j<16;j++) {
    const [x,z]=stairPoint(-7.91+j*.516,-3.47-.243*Math.sin(j*.258));
    if(j%3===0) plants.bush(x,soil,z,.41,.43+.174*p.random());
    plants.tuft(leaf.blade,x,soil,z,.735,.178+.083*p.random());
  }
}

// In the north plaza the benches have open iron sides, crossed curved
// legs and separate slats. The two outer rails rise into the arms.
function bench(p:Plot,centre:Point,yaw:number) {
  const f=localFace(...centre,yaw);
  // A chamfer keeps a line of reflected light on the seat and the
  // inclined back. The wood ends are visible between the iron arms.
  const slat=(h:number,v:number,y:number,z:number,tilt:number)=>{
    const c=Math.cos(tilt),s=Math.sin(tilt),k=.005;
    const edge=[[-z+k,-y],[-z,-y+k],[-z,y-k],[-z+k,y],
      [z-k,y],[z,y-k],[z,-y+k],[z-k,-y]];
    const end=(u:number)=>edge.map(([b,a])=>f(u,base+h+a*c-b*s,v+b*c+a*s));
    const left=end(-1.009),right=end(1.009);
    for(let i=0;i<edge.length;i++) {
      const j=(i+1)%edge.length;
      p.quad('boards',left[i],left[j],right[j],right[i]);
      if(i>0 && j>0) {
        p.tri('boards',left[0],left[j],left[i]);
        p.tri('boards',right[0],right[i],right[j]);
      }
    }
  };
  for(let i=0;i<5;i++) slat(.436-.002*i,-.206+.098*i,.021,.042,.021);
  for(let i=0;i<4;i++) slat(.531+.101*i,.217+.024*i,.044,.022,.233);
  for(const side of [-1,1]) {
    const u=side*.801;
    const chain=(width:number,section:Point[])=>{
      const last=section.length-1,sections=section.map(([z,y],i)=>{
        const [a,b]=section[Math.max(0,i-1)],[c,d]=section[Math.min(last,i+1)];
        const n=Math.hypot(c-a,d-b);
        return [z,y,(c-a)/n,(d-b)/n];
      });
      p.patch('iron',6,last,(angle,t)=>{
        const [z,y,dz,dy]=sections[Math.round(t*last)];
        const theta=angle*2*Math.PI,r=width/2,d=r*Math.sin(theta);
        return f(u+r*Math.cos(theta),base+y+dz*d,z-dy*d);
      });
    };
    for(const s of [-1,1]) {
      chain(.044,Array.from({length:9},(_,i)=>
        [s*(.021+.179*Math.cos(i*Math.PI/8)),.032+.044*i]));
      p.box('iron',...f(u,base+.012,s*.201),.12,.035,.101,yaw);
      p.box('iron',...f(u,base+.038,s*.201),.078,.021,.069,yaw);
    }
    p.box('iron',...f(u,base+.388,-.012),.054,.055,.473,yaw);
    chain(.053,[[.179,.386],[.228,.404],[.249,.486],[.338,.865]]);
    chain(.025,[[-.131,.41],[-.205,.517],[-.23,.565],[-.224,.594],
      [-.204,.614],[-.155,.623],[.111,.623],[.204,.617],[.293,.592]]);
    for(let i=0;i<4;i++)
      p.box('iron',...f(u,base+.531+.101*i,.195+.024*i),.019,.019,.011,yaw);
    for(let i=0;i<5;i++)
      p.box('iron',...f(u,base+.45-.002*i,-.206+.098*i),.017,.016,.017,yaw);
  }
}

function edging(p:Plot,plants:Plants) {
  for(let i=1;i<terraceFence.length;i++) {
    const a=terraceFence[i-1],b=terraceFence[i];
    const angle=heading(a,b),width=length(a,b),n=Math.round(width/.284);
    const f=localFace(...a,angle);
    for(const h of [.086,.353]) p.stick('ivory',a,b,base+h,.035,.046);
    for(let j=0;j<=n;j++) {
      const u=width*j/n;
      if(!j || j===n) p.box('ivory',...f(u,base+.174),.058,.638,.058,angle);
      if(j===n) continue;
      const v=width*(j+1)/n;
      const cap=[f(u,base+.075),f(u,base+.422),f(u+.046,base+.469),
        f(v-.046,base+.469),f(v,base+.422),f(v,base+.075)];
      for(let k=1;k<cap.length;k++) p.beam('ivory',cap[k-1],cap[k],.021,4);
      const [x,,z]=f((u+v)/2,lawn,-.49);
      if(j%2===1) plants.bush(x,lawn,z,.371,.369+.092*p.random());
    }
  }
}

export function gardenTerrace(p:Plot) {
  const plants=new Plants(p);
  p.surface('green','turf',0x658044,0,.95,.009);
  p.surface('coping','concrete',0x969897,.038,.759,.049);
  p.surface('boards','wood',0xa66c49,.048,.68,.027);
  p.surface('sand','asphalt',0xc5bdb0,.022,.865,.068);
  p.surface('limestone','asphalt',0xcac5bc,.021,.823,.063);
  p.paint('iron',0x302e2b,.367,.439,.025);
  p.paint('joint',0x615d57,.051,.747,.021);
  p.paint('ivory',0xe4e6d9,.324,.531,.039);
  plaza(p);
  stairs(p);
  planting(p,plants);
  for(const [centre,yaw] of terraceBenches) bench(p,centre,yaw);
  edging(p,plants);
  plants.flush();
}
