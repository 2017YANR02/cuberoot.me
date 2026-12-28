import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import { mix, polar3 } from './space-xuhui-survey';
import { third, threeFloor as floor } from './space-shanghai-west-tank-plan';
import { circle, deck, innerThree as inner, pair, spot } from './space-shanghai-west-tank-kit';
import { lining } from './space-shanghai-west-tank-lining';
import { earthStudy } from './space-shanghai-west-tank-strata';

// Follow the original spherical tank crown. Only the inner face, exposed
// trimmers, welds and concentric girders are supplied by this gallery.
function dome(p:Plot) {
  const {r,rise,eave}=third, radius=(r*r+rise*rise)/(2*rise);
  const height=(s:number)=>eave+rise-radius+Math.sqrt(radius*radius-s*s)-.178;
  const first=1.49, last=inner+.072;
  const at=(s:number,t:number,drop=0)=>circle(s,t,height(s)-drop);
  p.patch('milk',120,14,(u,v)=>at(mix(first,last,v),tau*u),
    (u,v)=>[u*tau*mix(first,last,v),v*(last-first)],
    (u,v)=>{
      const k=mix(first,last,v)/radius;
      return [-Math.sin(tau*u)*k,-Math.sqrt(1-k*k),-Math.cos(tau*u)*k];
    });
  // A rolled metal throat meets the existing 1.31 m clear opening. The
  // shutter and its runners above the roof belong entirely to westBundTank3.
  p.lathe('milk',0,0,[[1.304,17.137],[1.304,17.042],[1.348,16.979],[1.596,16.979],
    [1.643,17.024],[1.643,17.345]],96);
  p.lathe('nickel',0,0,[[1.301,17.125],[1.301,17.105],[1.332,17.092]],96);
  p.band('track',0,0,1.626,17.022,.066,.044,96);
  p.band('nickel',0,0,inner,15.124,.064,.096,144);
  p.lathe('track',0,0,[[inner-.051,15.164],[inner-.051,15.064]],144);
  // Welded webs carry a narrow flange. Six repeating annular courses are
  // interrupted by the larger radial ribs, with little paired fasteners.
  const rings=[1.61,2.79,4.06,5.39,6.76,8.18,9.65,inner];
  for(const r0 of rings.slice(1,-1)){
    const h=height(r0);
    p.lathe('track',0,0,[[r0-.009,h+.002],[r0-.009,h-.038],[r0+.009,h-.038],[r0+.009,h+.002]],120);
    p.lathe('milk',0,0,[[r0-.032,h-.041],[r0+.032,h-.041]],120);
  }
  for(let i=0;i<60;i++){
    const t=tau*i/60, structural=i%5===0;
    for(let j=0;j+1<rings.length;j++){
      const lo=rings[j], hi=rings[j+1], depth=structural?.134:.075;
      const h=depth/2;
      p.beam(structural?'track':'milk',at(lo,t,h-.009),at(hi,t,h-.009),.021,4,depth+.013);
      p.beam('milk',at(lo,t,depth),at(hi,t,depth),structural?.081:.057,4,.019);
      const middle=mix(lo,hi,.51);
      for(const side of pair){
        const t1=t+side*.023;
        const [x,y,z]=at(middle,t1,.012);
        const radius=structural?.037:.026;
        const edge=(j:number):Vec3=>{
          const a=j*tau/6;
          return [x+radius*Math.cos(a),y-.011+radius*.17*Math.cos(a-t1),z+radius*Math.sin(a)];
        };
        for(let k=0;k<6;k++)p.tri('track',[x,y-.019,z],edge(k),edge(k+1));
      }
    }
    const end=at(inner-.104,t,.023);
    p.beam('track',end,circle(inner-.022,t,14.982),.075,4,.119);
    if(structural){
      p.radial('nickel',0,0,inner-.076,t,14.927,.202,.238,.118);
      p.beam('milk',circle(inner-.079,t,14.948),at(inner-.481,t,.113),.095,4,.072);
    }
  }
}

function hangingRail(p:Plot) {
  const h=10.394, r=inner-.338;
  // The paired continuous hanging rail visible above the installation.
  for(const y of [h,h+.208]){
    p.lathe('track',0,0,[[r-.016,y+.016],[r-.016,y-.016],[r+.018,y-.016],[r+.018,y+.016]],144);
    p.lathe('milk',0,0,[[r+.018,y+.016],[r-.016,y+.016]],144);
  }
  for(let i=0;i<120;i++){
    const t=tau*i/120;
    p.beam('milk',circle(r,t,h),circle(r,t,h+.208),.026,4,.033);
    if(i%3===0){
      p.beam('milk',circle(r,t,h+.194),circle(inner+.003,t,h+.194),.038,4,.048);
      p.radial('nickel',0,0,inner-.022,t,h+.187,.102,.097,.044);
    }
    if(i%10!==0)continue;
    const pivot=circle(r-.051,t,h-.174);
    p.beam('track',circle(r,t,h),pivot,.036,6);
    p.radial('milk',0,0,r-.027,t,h-.056,.176,.071,.079);
    spot(p,pivot,circle(inner-.01,t,6.87),'milk',1.03);
  }
  for(let i=0;i<12;i++){
    const t=(i+.5)*tau/12;
    const point=(dx:number,y:number)=>polar3(0,0,inner-.011,t+dx/inner,y);
    p.radial('nickel',0,0,inner-.004,t,floor+.211,.206,.155,.031);
    for(const s of pair)p.beam('carbon',point(s*.046,floor+.175),point(s*.046,floor+.245),.029,5);
  }
}

export function oculus(p:Plot) {
  deck(p,inner+.036,floor);
  lining(p,third);
  dome(p);
  hangingRail(p);
  p.lathe('joint',0,0,[[inner-.011,floor+.047],[inner-.011,floor]],120,.18,2.94);
  p.lathe('joint',0,0,[[inner-.011,floor+.047],[inner-.011,floor]],120,-3.19,-.18);
  // Expansion ring and a fine collector slot beneath the rain opening.
  for(const r of [1.566,6.947]){
    p.lathe('joint',0,0,[[r+.012,floor+.002],[r-.012,floor+.002]],120);
    p.lathe('track',0,0,[[r-.012,floor+.002],[r-.019,floor+.002]],120);
  }
  for(let i=0;i<40;i++){
    const t=tau*i/40;
    p.radial('track',0,0,1.566,t,floor+.003,.01,.003,.04);
  }
  earthStudy(p);
}
