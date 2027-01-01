import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export const longchuanFootKey='huabinLongchuanFoot';
export const footGrade=-.631;
const mix=([x,z]:Point,[a,b]:Point,t:number):Point=>[x+(a-x)*t,z+(b-z)*t];
// Both landings meet the existing walk at its edge without intruding
// onto the longitudinal strip. Reuse the corners for the mesh and CPU.
export const northToe:Point=[-6414.3,11530.67],northBend:Point=[-6412.1,11501.5];
export const quayStart:Point=[-6413.4,11550.87],shoreTurn:Point=[-6412.9,11560.2];
export const northPad=mix(northToe,northBend,.171),northFoot=mix(northToe,northBend,.088);
export const southFoot=mix(quayStart,shoreTurn,.283),southPad=mix(quayStart,shoreTurn,.621);
const a=northFoot,b=southFoot;
const run=Math.hypot(b[0]-a[0],b[1]-a[1]);
const c=(b[1]-a[1])/run,s=(b[0]-a[0])/run;
const width=3.866,half=width/2,depth=.226;
export const footLine=(u:number,v:number):Point=>[
  a[0]+s*v+(u-half)*c,a[1]+c*v-(u-half)*s,
];
export const footCentre=footLine(0,run/2);
export const footWidth=width,footDepth=depth,footRun=run;
export const footYaw=Math.atan2(-s,c);

// The two short ramp ends move between the riverside path and a
// near-level girder. The original map has no road at this crossing.
const ramp=[
  [0,footGrade],[.283,-.589],[1.798,-.211],[2.623,-.083],[4.077,-.011],[5.645,.007],
];
export const footSections=[...ramp,...ramp.slice().reverse().map(([v,y])=>[run-v,y])].map(([v,y])=>({
  v,y,centre:footLine(0,v),
}));
export const longchuanFootSpans:BridgeRoadSegment[]=footSections.slice(1).map(({centre,y},i)=>({
  id:longchuanFootKey+'/'+i,a:footSections[i].centre,b:centre,
  from:footSections[i].y,to:y,width,access:'walk',depth,
}));

export const footRail=half-.103,footPiers=[run*.237,run*.704],footBeam=.113;
export function footTop(v:number){
  for(let i=1;i<footSections.length;i++){
    const a=footSections[i-1],b=footSections[i];
    if(v<=b.v)return a.y+(b.y-a.y)*Math.max(0,(v-a.v)/(b.v-a.v));
  }
  return footGrade;
}
export const bankNorthEnd:Point=[-6466.481,11534.126],bankSouthEnd:Point=[-6466.277,11553.838];
const northWest=footLine(-half,0),southWest=footLine(-half,run);
const northOuter:Point=[-6466.18,11532.478],northInner:Point=[-6466.38,11529.747];
const southOuter:Point=[-6466.192,11555.873],southInner:Point=[-6466.043,11558.961];
export const northExtension:Plan=[northFoot,northWest,northOuter,northInner,northPad];
export const southCorner:Point=[-6417.516,11556.43];
export const southExtension:Plan=[southFoot,southWest,southOuter,southInner,southCorner];
export const bankJoin:Point=[-6403.23,11457.86];
export const bankWest:Point=[-6480.14,11464.58],bendUpper:Point=[-6406.2,11364.08];
export const footYard={
  key:longchuanFootKey,
  points:[bankNorthEnd,northToe,northBend,bankJoin,bankWest,[-6479.984,11529.71]] as Plan,
  paths:[northExtension,southExtension],
  trees:[] as Plan,
};
export const footLots:ShanghaiPolygon[]=[];
for(const sign of [-1,1]){
  const u=footRail*sign;
  const rim=(x:number,v:number)=>footLine(u+x,v);
  footLots.push({id:longchuanFootKey+'/rim/'+sign,kind:'building',height:1.768,
    points:[rim(-.1,0),rim(.1,0),rim(.1,run),rim(-.1,run),rim(-.1,0)]});
  for(const v of footPiers){
    const x=sign*1.327;
    const points:Plan=Array.from({length:9},(_,i)=>footLine(x+.247*Math.cos(i*Math.PI/4),v+.247*Math.sin(i*Math.PI/4)));
    // Columns end under the crossbeam. Extending them into the slab
    // would register a pedestrian wall across the road surface above.
    footLots.push({id:longchuanFootKey+'/support/'+footLots.length,kind:'building',
      height:.65+footTop(v)-depth-footBeam,points});
  }
}
