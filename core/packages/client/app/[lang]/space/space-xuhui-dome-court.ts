import type { Plan, Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { pathLight, slattedSeat, utilityCover } from './space-xuhui-elements';
import { bollard } from './space-xuhui-land';
import { centre } from './space-xuhui-dome-shell';
import { domePlanting } from './space-xuhui-dome-planting';
import { between, deg, mix, plaza, polar } from './space-xuhui-survey';

const y=plaza-.007;
const path:Plan=[
  [-20.817,92.513],[-17.387,104],[-8.287,127],[-1.04,144.66],
  [10.371,172.48],[56.011,285.87],[62.004,300.77],
];

function road(z:number) {
  let i=1;
  while(i<path.length-1&&path[i][1]<z)i++;
  const [ax,az]=path[i-1],[bx,bz]=path[i];
  return mix(ax,bx,(z-az)/(bz-az));
}

// The stone courses meet the theatre plaza at u=168. Split their top
// faces at every inlay so that they remain stable even from a high drone.
function ribbons(p:Plot) {
  const [x,z]=centre, slope=.125, east=168.22;
  const depth=([u,v]:Point)=>v+slope*u;
  const section=(k:number):Point=>{
    let i=1;
    while(i<path.length-1&&depth(path[i])<k)i++;
    const a=path[i-1],b=path[i];
    return between(a,b,(k-depth(a))/(depth(b)-depth(a)));
  };
  const point=(u:number,k:number):Point=>[u,k-slope*u];
  const north:Plan=[
    path[0],path[1],section(110),point(east,110),[east,81.98],[143.35,82.922],[137.628,85.386],
    [113.118,86.097],[113.118,79.959],[81.958,79.959],[81.958,82.526],[55.927,82.526],[55.927,92.506],
  ];
  const south:Plan=[section(308),path[path.length-1],[east,300.77],point(east,308)];
  for(const boundary of [north,south])p.slab('granite-pavers',boundary,y-.518,y);
  const cuts=new Set([110,308]);
  for(const v of path.map(depth))if(v>110&&v<308)cuts.add(v);
  for(let k=110;k<308;k+=3){cuts.add(k);cuts.add(k+.443);}
  const ordered=[...cuts].sort((a,b)=>a-b);
  for(let i=1;i<ordered.length;i++){
    const k0=ordered[i-1],k1=ordered[i],mid=(k0+k1)*.5;
    const west0=section(k0)[0],west1=section(k1)[0];
    const at=(u:number,k:number):[number,number,number]=>[u,y,k-slope*u];
    const top=(material:string,lo:number,hi:number)=>{
      if(hi-lo<.0001)return;
      p.quad(material,at(Math.max(west0,lo),k0),at(Math.max(west1,lo),k1),at(hi,k1),at(hi,k0));
    };
    const left=Math.min(west0,west1);
    p.quad('precast',at(west1,k1),at(west0,k0),[west0,y-.512,k0-slope*west0],[west1,y-.512,k1-slope*west1]);
    if((mid-110)%3>.443){
      top('granite-pavers',left,east);
      continue;
    }
    const band=(lo:number,hi:number)=>{
      for(let u=lo;u<hi;){
        const v=Math.min(hi,u+2+p.random()*6),w=Math.min(hi,v+1.2+p.random()*3.1);
        top('stripe',u,v);
        top(mid>266?'deep-stripe':'stripe-fleck',v,w);
        u=w;
      }
    };
    const start=Math.max(west0,west1)+.547,end=mid<140?147.228:east;
    top('granite-pavers',left,start);
    const dz=mid-z,a=1+slope*slope,b=x+dz*slope;
    const d=b*b-a*(x*x+dz*dz-46.813**2);
    if(d<=0)band(start,end);
    else {
      const u=(b-Math.sqrt(d))/a,v=(b+Math.sqrt(d))/a;
      band(start,u);
      top('granite-pavers',u,v);
      band(v,end);
    }
    top('granite-pavers',end,east);
  }
  p.lathe('stripe',x,z,[[46.685,y+.013],[46.44,y+.013]],144);
  p.lathe('liner',x,z,[[46.605,y+.019],[46.566,y+.019]],144);
  for(let j=0;j<9;j++){
    const a=(j*40-12)*deg;
    const [u,v]=polar(x,z,47.455,a);
    utilityCover(p,u,y-.002,v,.292);
  }
}

function riverApron(p:Plot) {
  const [x,z]=centre;
  // A shallow, fan-shaped apron between the two arts venues. Each run
  // starts below grade and rolls back down flush at the far edge.
  for(let i=0;i<7;i++){
    const t=1-Math.abs(i-3)/4;
    const h=y+.042+.197*t,r=49.11+i*.743;
    const a=(55+.29*i)*deg,b=(122-.322*i)*deg;
    p.lathe(i%2===1?'stripe-fleck':'granite-pavers',x,z,[[r,y-.054],[r,h],[r-.744,h],[r-.744,y-.054]],57,a,b);
    for(const c of [a,b]){
      const p0=polar(x,z,r,c),p1=polar(x,z,r-.744,c);
      p.stick('stripe-fleck',p0,p1,(y+h)/2,h-y+.009,.092);
    }
    if(i===0||i===6){
      const radius=i?r+.021:r-.756;
      p.lathe('honey',x,z,[[radius,h-.042],[radius,h-.019]],57,a,b);
    }
  }
}

function furnishings(p:Plot) {
  // Removable posts control the service crossing, with a wider opening
  // towards the signalised intersection on Longteng Avenue.
  for(let k=0;k<15;k++){
    if(k===7||k===8)continue;
    const v=133.88+k*1.88;
    const u=road(v)+1.474;
    p.pole('steel',u,v,y-.039,y+.44,.168,8);
    p.pole('liner',u,v,y+.392,y+.507,.179,8);
    p.pole('honey',u,v,y+.449,y+.489,.181,8);
    p.pole('zinc',u,v,y+.506,y+.558,.182,8);
  }
  for(const [u,v,a] of [[17.42,121.02,-.16],[48.17,153.93,-.178],[47.875,247.08,1.188],
    [116.31,104.81,-.142],[96.94,108.117,-.142],[84.54,108.94,-.142],[124.17,255.6,-.018]]){
    slattedSeat(p,u,y+.019,v,2.551,a);
  }
  for(const [u,v] of [[37.67,160.55],[55.68,251.68],[65.11,117.93],
    [139.676,103.21],[123.486,262.43],[74.159,100.591],[146.198,238.424]]){
    pathLight(p,u,y,v,4.974,.966);
  }
  for(const [u,v] of [[1.775,125.62],[45.428,130.327],
    [74.018,122.211],[118.758,124.669],[132.006,121.221],[24.227,109.244]]){
    bollard(p,u,y+.012,v,0,.728);
  }
  // A narrow slot and inspection covers at the former material yard.
  const run:Plan=[[25.97,93.194],[56.893,93.183],[61.63,90.027]];
  for(let i=0;i<run.length-1;i++){
    const end=between(run[i],run[i+1],.997);
    p.strip('liner',[run[i],end],y+.021,.067);
  }
  for(const [u,v] of [[55.938,94.9],[68.1,111.94],[109.889,94.944],[125.734,103.674]])utilityCover(p,u,y-.002,v,.279);
}

export function domeCourt(p:Plot){
  p.surface('stripe','pavers',0x999a99,.107,.674,.013);
  p.surface('stripe-fleck','pavers',0xaeaca6,.102,.64,.012);
  p.surface('deep-stripe','pavers',0x727679,.118,.649,.01);
  ribbons(p);
  riverApron(p);
  furnishings(p);
  domePlanting(p,y);
}
