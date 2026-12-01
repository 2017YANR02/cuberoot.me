export type V3=[number,number,number];
export type Quaternion=[number,number,number,number];
export interface DisplayPose<S = {moves: readonly string[]}> { rotation: Quaternion; axis: number; angles: V3; state: S }
export interface DisplayPhase<S> { axis: number; start: V3; end: V3; state: S }
export const identity: Quaternion = [0, 0, 0, 1];
export function axisAngle(v:V3):Quaternion {
 const angle=Math.hypot(...v);if(angle<1e-15)return [0,0,0,1];
 const s=Math.sin(angle/2)/angle;return [v[0]*s,v[1]*s,v[2]*s,Math.cos(angle/2)];
}
export function multiply(a:Quaternion,b:Quaternion):Quaternion {return [
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
// Recognition uses R/B/U as its positive puzzle axes, and image right/down/depth
// as its camera axes. Both project renderers use R/U/F and look from +Z.
const CAMERA_BASIS = axisAngle([Math.PI, 0, 0]);
const PUZZLE_BASIS_INVERSE = axisAngle([Math.PI / 2, 0, 0]);
export function videoRenderRotation(rotation: Quaternion) {
 return multiply(multiply(CAMERA_BASIS, rotation), PUZZLE_BASIS_INVERSE);
}
export function slerp(a:Quaternion,b:Quaternion,t:number):Quaternion {
 let cosine=a.reduce((sum,v,i)=>sum+v*b[i],0);
 if(cosine<0){b=b.map(v=>-v) as Quaternion;cosine=-cosine;}
 const angle=Math.acos(Math.min(1,cosine)),s=Math.sin(angle);
 const left=s<1e-8?1-t:Math.sin((1-t)*angle)/s,right=s<1e-8?t:Math.sin(t*angle)/s;
 const q=a.map((v,i)=>v*left+b[i]*right),length=Math.hypot(...q);
 return q.map(v=>v/length) as Quaternion;
}
export const span=(phase:Pick<DisplayPhase<unknown>, 'start'|'end'>)=>Math.max(...phase.start.map((v,i)=>Math.abs(phase.end[i]-v)));
export const easeOutCubic=(t:number)=>1-(1-Math.max(0,Math.min(1,t)))**3;
export function preparedTransition<S>(from: DisplayPose<S>, to: DisplayPose<S>, phases: DisplayPhase<S>[]) {
 const total=phases.reduce((sum,phase)=>sum+span(phase),0);
 return {phases,sample(progress:number,easing:(t:number)=>number=easeOutCubic):DisplayPose<S> {
  if(progress<=0)return from;if(progress>=1)return to;
  const t=easing(progress),rotation=slerp(from.rotation,to.rotation,t);
  let distance=t*total;
  for(const phase of phases){
   const length=span(phase);
   if(distance<=length)return {rotation,axis:phase.axis,state:phase.state,
    angles:phase.start.map((v,i)=>v+(phase.end[i]-v)*distance/length) as V3};
   distance-=length;
  }
  return {...to,rotation};
 }};
}
