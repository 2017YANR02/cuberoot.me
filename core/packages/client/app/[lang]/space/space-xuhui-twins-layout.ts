import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { mix } from './space-xuhui-survey';

// West Bund AI Tower & Plaza, Nikken Sekkei's W and X plots. The OSM
// footprints locate the towers; heights follow West Bund's Aug 2024
// profile and the architect's per-plot sections. The split crown levels,
// corner radii and the glass skirt are estimates from photographs.
export type Twin={
  key:'westBundTwinWest'|'westBundTwinEast';
  west:boolean;
  ways:number[];
  center:Point;
  height:number;
  courses:number;
  belts:number[];
  // Local perimeter of the flared canopy, with a different drop at each
  // corner. In the east the glass sweeps out over the shopping terraces.
  skirt:Vec3[];
};

export const twins:Twin[]=[{
  key:'westBundTwinWest',west:true,center:[-529,221],ways:[792384131,1302205057],
  height:235,courses:51,belts:[17,34],
  skirt:[[-57.84,9.07,-81.69],[-25.11,12.14,-87.22],[31.05,6.83,-25.36],
    [38.03,6.25,21.42],[6.04,5.82,39.71],[-65.15,6.72,-23.59]],
},{
  key:'westBundTwinEast',west:false,center:[-344.31,154.76],ways:[792384130],
  height:200,courses:43,belts:[13,26,39],
  skirt:[[-46.72,15.45,-50.78],[-19.14,15.07,-54.54],[102.68,16.04,-47.88],
    [92.69,14.76,-13.16],[6.34,6.16,39.87],[-41.91,7.73,3.56]],
}];

// Clockwise in the survey plan, starting at the clipped northwest tip.
// Retain the same bay numbers on the glass, fins, coping and canopy.
const anchors:Plan=[[-26.44,-28.15],[-19.81,-30.87],[27.41,-14.57],[31.47,17.49],[8,31.01],[-26.92,-3.48]];
const cuts=[1.69,1.39,2.34,2.49,2.96,1.91];
const bays=[2,16,10,8,15,7];
const cap=[2.07,1.59,.04,2.3,.0,1.08];
const around=(i:number)=>(i+anchors.length)%anchors.length;
const trimmed=(i:number,d:number)=> {
  const a=anchors[i],b=anchors[around(i+d)];
  return between(a,b,cuts[i]/length(a,b));
};

export const xy=({center:[u,v]}:Twin,x:number,z:number):Point=>[u+x,v+z];
export const at=([x,z]:Point,y:number):Vec3=>[x,y,z];
export const shifted=([x,z]:Point,n:Point,d:number):Point=>[x+n[0]*d,z+n[1]*d];
export function normal(a:Point,b:Point):Point {
  const l=length(a,b);
  return [(b[1]-a[1])/l,(a[0]-b[0])/l];
}

export type Node={
  base:Point; lip:Point; end:number; top:number; side:number; tangent:boolean; n:Point;
};

export function stations(t:Twin):Node[] {
  const out:Node[]=[];
  for(let i=0;i<6;i++){
    const j=around(i+1),a=trimmed(i,1),b=trimmed(j,-1);
    const start=t.skirt[i],end=t.skirt[j];
    const curve=t.west
      ? [[0,0],[12,-7],[1.31,-3],[.6,1.33],[-1.3,-1.48],[-1.2,1.9]]
      : [[0,0],[7,4.7],[5,3.61],[-5.6,3.69],[-4.05,8.27],[-9.82,.24]];
    // Ease the perimeter around the projected canopy's corners instead
    // of forcing a sharp kink through the radial ribs.
    const add=(base:Point,s:number,h:number,tangent:boolean)=>{
      const w=4*s*(1-s),[dx,dz]=curve[i];
      const lip=xy(t,mix(start[0],end[0],s)+dx*w,mix(start[2],end[2],s)+dz*w);
      const y=mix(start[1],end[1],s);
      out.push({base:xy(t,...base),lip,end:y,top:t.height-h,side:i,tangent,n:[0,0]});
    };
    for(let k=0;k<bays[i];k++){
      const s=k/bays[i];
      add(between(a,b,s),.059+s*.882,mix(cap[i],cap[j],s),true);
    }
    for(const s of [0,.5]){
      const base=between(between(b,anchors[j],s),between(anchors[j],trimmed(j,1),s),s);
      add(base,.941+.059*s*2,cap[j],false);
    }
  }
  for(let i=0;i<out.length;i++){
    const prev=out[(i+out.length-1)%out.length],next=out[(i+1)%out.length];
    const a=normal(prev.base,out[i].base),b=normal(out[i].base,next.base);
    const l=Math.hypot(a[0]+b[0],a[1]+b[1]);
    out[i].n=[(a[0]+b[0])/l,(a[1]+b[1])/l];
  }
  return out;
}
