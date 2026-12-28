import type { Plan, Point } from './space-shanghai-block';
import { factoryGrade as grade, millCourt, riverEdge } from './space-shanghai-gate-m-plan';

// MVRDV sheets 054, 056, 058. Along the long orange canopy +u goes to
// the hotel, +v to the river. Register the south end of #9 and the quay
// against the site plan, not the displaced roof centres in the drone view.
// The horizontal survey and the small silos are photographic estimates.
export const siloOrigin:Point=[125.2,170.2], siloHeading=-.96;
const c=Math.cos(siloHeading),s=Math.sin(siloHeading);
export function siloPoint(u:number,v:number):Point {
  return [siloOrigin[0]+u*c-v*s,siloOrigin[1]+u*s+v*c];
}
export function siloLocal([x,z]:Point):Point {
  const a=x-siloOrigin[0],b=z-siloOrigin[1];
  return [a*c+b*s,b*c-a*s];
}

// Reuse both bends of the adjoining pavement verbatim at the seam.
const corner=riverEdge.length+1;
export const siloCourt:Plan=[millCourt[corner],millCourt[corner+1],millCourt[corner+2],
  [95.7,102.3],[76.6,139.6],[67.1,161.7],[91.4,186.2],[142.1,218.3],[156.9,215.1]];
export const centres=[-11.46,0,11.46], radius=5.71;
export const terrace=grade+8.22, roof=grade+27.9;
export const deck={a:-19.2,b:19.2,lo:-17.24,hi:17.4};
export const stair={a:deck.b,b:23.92,start:-4.56,end:7.54,n:44};
export const steps=(i:number)=>stair.start+(stair.end-stair.start)*i/stair.n;
export const rise=(i:number)=>grade+(terrace-grade)*i/stair.n;
export const upperPavilion={a:-12.67,b:12.91,lo:-35.61,hi:deck.lo};
export const gallery={a:47.24,b:62.57,lo:-21.54,hi:6.7};
export const bowls=[[36.16,10.47,5.86,9.34],[36.18,-18.72,4.9,5.28]];
export function bowlEdge([u,v,r,d]:number[],t:number):Point {
  return [u+r*(1-.116*Math.cos(t*3)+.07*Math.sin(t*2))*Math.cos(t),v+d*Math.sin(t)];
}
export const small:Point[]=[];
for(const u of [66.25,73.55]) for(const v of [-18.24,-10.94,-3.64])small.push([u,v]);
export const feet:Point[]=[];
for(const u of centres)for(const sign of [-1,1]){
  for(const v of [3.36,8.14,11.12])feet.push([u,sign*v]);
  for(const side of [-1,1])feet.push([u+side*4.59,sign*5.75]);
}
export const stairFeet:Point[]=[[19.58,9.61],[23.59,9.61],[19.58,-13.72],
  [23.59,-13.72],[19.58,-16.96],[23.59,-16.96],[15.74,-13.72],[15.74,-16.96]];
export const trees:Plan=[[-22.6,16.4],[-24.1,9.9],[-24.4,-2.8],[-20.1,-18.8],
  [-18.3,-28.6],[-9.5,-41.2],[4.9,-41],[18.5,-37.8],[27.3,-28.7],
  [29.2,-21.1],[27.44,-8.6],[28.1,2.4],[27.1,10.9],[44.1,-14.6],
  [43.5,-4.61],[43.71,6.5],[43.84,15.3],[49.4,25.4],[62.8,26.7],
  [-15.65,28.38],[-8.55,29.12],[-1.68,28.75]];
export const lamps:Plan=trees.filter((_,i)=>i%3===0).map(([x,z])=>[x+1.69,z+.87]);

const pad=(u:number,v:number,r:number):Plan=>rectangle(u-r,u+r,v-r,v+r);
function rectangle(a:number,b:number,lo:number,hi:number):Plan {
  return [siloPoint(a,lo),siloPoint(b,lo),siloPoint(b,hi),siloPoint(a,hi)];
}
export const siloFloor:Plan[]=[
  rectangle(-11.23,11.37,-35.56,-12.44),rectangle(-8.53,-2.86,-3.78,3.78),
  rectangle(gallery.a+.76,gallery.b-.57,gallery.lo+.58,gallery.hi-.61),
  rectangle(68.14,71.69,-25.01,-21.75),rectangle(62.19,68.32,3.06,6.16),
  ...bowls.map(bowl=>Array.from({length:32},(_,i)=>siloPoint(...bowlEdge(bowl,i*Math.PI/16)))),
  ...[-11.6,-2.74].map(v=>rectangle(31.26,34.39,v,v+2.315)),
  rectangle(37.524,37.676,-11.08,-5.54),
  ...small.map(([u,v])=>Array.from({length:18},(_,i)=>siloPoint(u+3.57*Math.cos(i*Math.PI/9),v+3.57*Math.sin(i*Math.PI/9)))),
  ...feet.map(([u,v])=>pad(u,v,.479)),...stairFeet.map(([u,v])=>pad(u,v,.233)),
  ...trees.map(([u,v])=>pad(u,v,.299)),...lamps.map(([u,v])=>pad(u,v,.083)),
];

// Seven scalloped risers in front of the old hopper columns. Straight
// segments between samples are shared by the mesh and the foot solver.
export const fanSteps=7, fanHeight=.158, fanWidth=17.19, fanEnd=26.25, fanRun=.461;
export const fanStart=fanEnd-fanSteps*fanRun;
export const vergeWidth=3.23;
const arcSamples=24;
export const fanLines=Array.from({length:fanSteps},(_,i)=>{
  const r=6.37+.402*i;
  return Array.from({length:arcSamples+1},(_,j)=>5.73+Math.sqrt(r*r-(11.46*j/arcSamples-5.73)**2));
});
const walkRise=(v:number)=>Math.max(0,Math.min(fanSteps,Math.ceil((fanEnd-v)/fanRun)));

// x,z relative to mediaOrigin. All heights, including previous, are local
// to the same -.65 datum as factoryGrade. At grade the arcade stays open.
export function siloFoot(x:number,z:number,free:boolean,previous?:number):number|null|undefined {
  if(x<65||x>204||z<83||z>219)return;
  const [u,v]=siloLocal([x,z]);
  const w=Math.abs(u);
  if((previous===undefined||previous<terrace-.65)&&w>=fanWidth&&w<fanWidth+vergeWidth&&
     v>=fanLines[fanSteps-1][0]&&v<fanEnd){
    return grade+fanHeight*Math.min((fanEnd-v)/fanRun,fanSteps*(1-(w-fanWidth)/vergeWidth));
  }
  if(previous!==undefined&&previous>=roof-.52&&w<21.53&&v>deck.lo-.16&&v<11.89){
    // A camera may land on the viewing platform independently of the
    // lower terrace. Do not pull a walker up to the roof from ground level.
    if(!free&&((u> -16.68&&u< -2.92&&Math.abs(v)<3.51)||
      (u>7.18&&u<11.62&&v< -13.33)))return null;
    if(v< -4.57&&u> -8.79&&u< -7.12)return u> -8.46&&u< -7.44&&v> -14.07?roof:null;
    if((w<20.91&&Math.abs(v)<4.57)||(u>3.56&&u<7.26&&v<0&&v>deck.lo+.2)||
       (w<11.46&&Math.abs(v)<5.73)||centres.some(q=>(u-q)**2+(Math.abs(v)-5.73)**2<(radius-.25)**2))return roof;
    return null;
  }
  if(u>=stair.a&&u<=stair.b&&v>=deck.lo&&v<=deck.hi){
    const step=Math.max(0,Math.min(stair.n,Math.ceil(stair.n*(v-stair.start)/(stair.end-stair.start))));
    // Allow walking beneath the raised landing when headroom permits.
    if(previous!==undefined&&previous<rise(step)-.84)return step<19&&!free?null:undefined;
    if(!free&&(u>stair.b-.22||v>deck.hi-.19||v<deck.lo+.22||
        (v<stair.end+.24&&v>deck.lo+3.5&&u<stair.a+.22)||
        (v>=stair.start&&v<stair.end&&Math.abs(u-(stair.a+stair.b)/2)<.17)))return null;
    return rise(step);
  }
  if(previous!==undefined&&previous>=terrace-.65&&u>=deck.a&&u<=deck.b&&v>=deck.lo&&v<=deck.hi) {
    if(!free){
      if(v>deck.hi-.16||v<deck.lo+.17||u<deck.a+.18||(u>deck.b-.16&&v<stair.end+.22))return null;
      if(v< -12.3&&u> -11.45&&u<11.55)return null;
      if(centres.some(q=>(u-q)**2+(Math.abs(v)-5.73)**2<(radius+.21)**2))return null;
    }
    return terrace;
  }
  if(w<fanWidth&&v>=8.12&&v<fanEnd){
    const j=Math.abs(w-11.46*Math.round(w/11.46))*arcSamples/11.46+arcSamples/2;
    const n=Math.min(arcSamples-1,Math.floor(j));
    let i=0;
    for(const line of fanLines)if(v>=line[n]+(j-n)*(line[n+1]-line[n]))i++;
    if(!free&&Math.abs(w-5.73)<.135&&v>=fanLines[0][0]&&v<=fanLines[fanSteps-1][0]+.17)return null;
    if(i)return grade+fanHeight*Math.min(i,walkRise(v));
  }
}
