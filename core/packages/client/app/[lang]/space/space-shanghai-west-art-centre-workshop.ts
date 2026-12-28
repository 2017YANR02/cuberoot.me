import { localFace, type Face } from './space-shanghai-block';
import { axis, fill, grid, spans, strip, type Hall } from './space-shanghai-west-art-centre-kit';

// Original press shop of the Shanghai Aircraft Manufacturing Factory.
// Two unequal bays share their row of columns. The longitudinal 6 m module,
// roof pitches and truss panels are inferred, not a measured steel schedule.
const top=(k:number,n:number)=>12.96+1.54*(1-Math.abs(2*k/n-1));
function truss(p:Hall,x:number,a:number,b:number) {
  const n=Math.round((b-a)/3), s=(b-a-.32)/n;
  const z=(k:number)=>a+.16+k*s;
  const base=11.73;
  p.chords.strut([x,base,z(0)],[x,base,z(n)],.24,4,.256);
  for(const k of [0,n/2]){
    p.chords.strut([x,top(k,n),z(k)],[x,top(k+n/2,n),z(k+n/2)],.216,4,.224);
  }
  for(let k=0;k<=n;k++){
    const v=z(k),y=top(k,n);
    p.chords.strut([x,base,v],[x,y,v],.119,4,.133);
    if(k<n){
      const u=k<n/2?k:k+1, w=k<n/2?k+1:k;
      p.chords.strut([x,top(u,n),z(u)],[x,base,z(w)],.111,4,.121);
    }
    if(k===0||k===n||k===n/2){
      fill(p.rail,x-.14,x+.14,base-.154,base+.206,v-.197,v+.197);
    }
  }
}

// Steel purlins carry a folded sheet roof. There are no separate overlapping
// ridge planes. Each slope stops just under the standing cap.
function roof(p:Hall,a:number,b:number) {
  const peak=(a+b)/2, half=(b-a)/2;
  for(const dir of [-1,1]){
    const lower=dir<0?a+.026:peak+.041;
    const higher=dir<0?peak-.041:b-.026;
    const plane:Face=(x,y,z=0)=>[x,y+14.936-dir*(z-peak)*1.536/half,z];
    fill(p.roof,-60.148,60.148,-.131,0,lower,higher,plane);
    fill(p.underside,-60.085,60.085,-.182,-.12,lower+.019,higher-.019,plane);
    for(let i=0;i<=80;i++){
      const x=-60+i*1.5;
      p.roof.strut(plane(x,.016,lower),plane(x,.016,higher),.048,4,.054);
    }
    const n=Math.round(half/3);
    for(let j=0;j<n;j++){
      const z=peak+dir*half*(j+.69)/n;
      p.chords.strut(plane(-60,-.297,z),plane(60,-.297,z),.152,4,.255);
    }
    for(const x of [-60,-54,-6,0,48,54]){
      const lo=peak+dir*.25, hi=peak+dir*(half-.25);
      const h=(x/6)%2?lo:hi;
      p.steel.strut(plane(x,-.432,h),plane(x+6,-.432,h===lo?hi:lo),.052,4,.066);
    }
  }
  fill(p.roof,-60.177,60.177,14.781,15.016,peak-.147,peak+.147);
  fill(p.underside,-60.036,60.036,14.722,14.813,peak-.119,peak+.119);
  // Transom infill follows the two unequal roof profiles at each end.
  for(const side of [-1,1]){
    const end:Face=(u,y,d=0)=>[side*(59.982+d),y,-side*u];
    const x=-side*peak;
    const gable:Face=(u,y,d=0)=>end(u,y+1.536*(1-Math.abs(u-x)/half),d);
    for(const dir of [-1,1]){
      const l=dir<0?x-half:x, r=dir<0?x:x+half;
      const A=end(l,12.951,-.087),B=end(r,12.951,-.087);
      const C=gable(r,13.259,-.087),D=gable(l,13.259,-.087);
      const E=end(l,12.951,.079),F=end(r,12.951,.079);
      const G=gable(r,13.259,.079),H=gable(l,13.259,.079);
      p.wall.quad(A,D,C,B,0,0,half,2);
      p.wall.quad(F,G,H,E,0,0,half,2);
      p.roof.quad(D,H,G,C);
      fill(p.roof,l+.012,r-.012,13.21,13.413,.061,.184,gable);
      const slats=Math.floor(half/.64);
      for(let i=0;i<slats;i++){
        const u=l+half*(i+.5)/slats;
        const high=gable(u,13.243)[1];
        p.rail.strut(end(u,13.002,.086),end(u,high,.086),.036,4,.028);
      }
    }
  }
}

function longSide(p:Hall,s:number) {
  const at=localFace(0,s*26.878,s<0?Math.PI:0);
  for(let i=0;i<20;i++){
    const l=-60+6*i,r=l+6;
    // Leave two south bays open for the recessed steel porch. The ribbon
    // of old high windows and the concrete spandrel cross it uninterrupted.
    const porch=s===1&&i>=8&&i<10;
    const base=porch?4.286:0;
    fill(p.wall,l+.084,r-.084,base,7.866,-.253,.086,at);
    if(!porch){
      fill(p.curb,l+.079,r-.079,-.028,.481,-.274,.125,at);
      for(let j=1;j<=2;j++)fill(p.frame,l+j*2-.021,l+j*2+.021,.475,7.807,.072,.111,at);
    }
    fill(p.frame,l+.014,r-.014,7.635,7.921,-.308,.139,at);
    fill(p.frame,l+.026,r-.026,11.536,12.033,-.364,.125,at);
    fill(p.wall,l+.037,r-.037,12.008,13.267,-.283,.092,at);
    grid(p,at,l+.205,r-.205,7.906,11.572,6,3,-.085,true);
    fill(p.rail,l+.191,r-.191,7.92,7.98,-.255,.196,at);
    // Louvered relief of an opening light. The main glass remains continuous.
    if(i%3===1){
      fill(p.shadow,l+2.086,r-2.086,10.389,11.529,-.049,-.005,at);
      for(let j=0;j<8;j++){
        const h=10.435+.147*j;
        p.steel.strut(at(l+2.092,h,.019),at(r-2.092,h,.019),.108,4,.068);
      }
    }
  }
  fill(p.roof,-60.152,60.152,13.123,13.445,-.256,.163,at);
  fill(p.shadow,-60.085,60.085,13.045,13.142,.018,.207,at);
  for(let j=0;j<5;j++){
    const x=-54+j*24;
    p.steel.chain([at(x,13.077,.197),at(x,12.718,.197),at(x,12.354,.295),
      at(x,.36,.295),at(x,.119,.475),at(x,-.076,.475)],.141,8);
    for(let i=0;i<=4;i++){
      const y=1.008+i*2.63;
      fill(p.rail,x-.093,x+.093,y-.041,y+.041,.073,.381,at);
    }
  }
}

export function workshop(p:Hall) {
  fill(p.floor,-60.194,60.207,-.705,0,-27.108,27.108);
  for(const [a,b] of spans)roof(p,a,b);
  fill(p.roof,-60.145,60.145,13.109,13.509,-3.279,-2.721);
  for(let i=0;i<=20;i++){
    const x=-60+6*i;
    for(const z of [-26.774,-3,26.774]){
      const h=z===-3?.346:.291;
      fill(p.frame,x-.245,x+.245,-.08,11.856,z-h,z+h);
      fill(p.frame,x-.232,x+.232,11.826,13.219,z-.278,z+.278);
      fill(p.curb,x-.283,x+.283,-.037,.603,z-h-.047,z+h+.047);
      fill(p.frame,x-.351,x+.351,11.291,11.664,z-h-.27,z+h+.27);
      fill(p.steel,x-.332,x+.332,11.603,11.711,z-h-.22,z+h+.22);
    }
    for(const [a,b] of spans)truss(p,x,a,b);
  }
  for(const z of [-26.276,-3.526,-2.474,26.276]){
    fill(p.frame,-60.103,60.103,9.448,10.032,z-.173,z+.173);
    fill(p.steel,-60.117,60.117,10.009,10.108,z-.2,z+.2);
    for(let j=0;j<=20;j++){
      const x=j*6-60;
      fill(p.frame,x-.191,x+.191,9.088,9.521,z-.261,z+.261);
    }
  }
  longSide(p,1);
  longSide(p,-1);

  // Service rails suspended below the trusses. Short lighting lengths
  // preserve the dark intervals over the passage between the two spans.
  for(const d of [-21,-9,3,12,21]){
    p.shadow.strut([-59.799,10.899,d],[59.799,10.899,d],.079,4,.131);
    for(let i=1;i<20;i++){
      const x=-60+i*6;
      p.steel.strut([x,10.904,d],[x,11.68,d],.037);
      if((i+(d<0?0:1))%2)strip(p,axis,x,10.746,d,3.51);
    }
  }
}
