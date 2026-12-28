import { lift } from './space-shanghai-walkway';
import { east, fronts, gate, north, sides, south, type Pier } from './space-shanghai-bund-qin-pier-kit';
import type { Vec3 } from './space-state';

export const ridge = 7.94;
export const roofLevel = (z:number) => ridge-.211*Math.abs(z);
const eave = roofLevel(north), lightEdge = 4.5, bridgeEdge = 4.87;
const bridgeEave = roofLevel(lightEdge), bridgeRidge=bridgeEave+1.34;
export const wings = fronts.map((x,i)=>({x,w:[5.94,5.45,5.58][i],z:[-22.64,-22.55,-22.29][i]}));

// A common east-west ridge, glazed along two runs. Cut away real valleys
// at the three street porches and one higher transept over the stair.
export function pierRoof(k:Pier) {
  const {m,box,parts,rod} = k;
  const sheet = (a:Vec3,b:Vec3,c:Vec3,d:Vec3) => {
    parts(m.roof).quad(a,b,c,d);
    parts(m.frame).quad(lift(d,-.132),lift(c,-.132),lift(b,-.132),lift(a,-.132));
  };
  const cap = (a:Vec3,b:Vec3) => rod(m.frame,lift(a,-.077),lift(b,-.077),.176,.223);
  const main = (x:number,z:number):Vec3 => [x,roofLevel(z),z];
  function field(a:number,b:number,lo:number,hi:number) {
    sheet(main(a,lo),main(a,hi),main(b,hi),main(b,lo));
  }

  let edge = -east;
  for (const {x,w,z} of wings) {
    field(edge,x-w,north,-lightEdge);
    const valley = -6.12, peak = roofLevel(valley);
    const p:Vec3 = [x,peak,z], q:Vec3 = [x,peak,valley];
    const a = main(x-w,north), b = main(x+w,north);
    const c: Vec3 = [x-w,eave,z], d: Vec3 = [x+w,eave,z];
    sheet(c,a,q,p);
    sheet(p,q,b,d);
    sheet(a,main(x-w,-lightEdge),main(x,-lightEdge),q);
    sheet(q,main(x,-lightEdge),main(x+w,-lightEdge),b);
    for (const [v,u] of [[c,p],[p,d],[a,c],[b,d],[q,a],[q,b],[p,q]]) cap(v,u);
    // Timber underside, including the two raking gable returns.
    for (const s of sides) {
      for (let i=0;i<17;i++) {
        const t = (i+.5)/17;
        const px=x+s*t*w, y=peak-(peak-eave)*t;
        rod(m.ash,[px,y-.257,z+.125],[px,y-.257,valley+(north-valley)*t],.058,.134);
        if (i%3===0) rod(m.roof,[px,y+.013,z],[px,y+.013,valley+(north-valley)*t],.046,.059);
      }
      rod(m.frame,[x+s*w,eave-.17,z],[x,peak-.17,z],.205,.196);
      for (let i=1;i<4;i++) {
        const u=x+s*i*w/4;
        rod(m.frame,[u,eave-.21,z+.039],[u,peak-.15-(peak-eave)*i/4,z+.039],.068);
      }
    }
    parts(m.glass).triangle(lift(d,-.14),lift(c,-.14),lift(p,-.14));
    box(m.frame,x,eave-.214,z+.038,2*w,.23,.24);
    edge=x+w;
  }
  field(edge,east,north,-lightEdge);
  const first=gate-bridgeEdge, last=gate+bridgeEdge;
  field(-east,first,lightEdge,south);
  field(last,east,lightEdge,south);
  const crown:Vec3=[gate,bridgeRidge,lightEdge], end:Vec3=[gate,bridgeRidge,south];
  const a = main(first,lightEdge), b = main(last,lightEdge);
  const c:Vec3 = [first,bridgeEave,south], d:Vec3 = [last,bridgeEave,south];
  sheet(a,c,end,crown);
  sheet(crown,end,d,b);
  parts(m.spandrel).triangle(b,a,crown);
  parts(m.plaster).triangle(lift(a,-.134),lift(b,-.134),lift(crown,-.134));
  parts(m.glass).triangle(c,d,end);
  for (const [start,stop] of [[a,c],[b,d],[c,end],[d,end],[a,crown],[b,crown],[crown,end]]) cap(start,stop);
  for (const s of sides) {
    const x=gate+s*bridgeEdge;
    parts(m.glass).triangle(main(x,lightEdge),main(x,south),[x,bridgeEave,south]);
    for (let i=1;i<=5;i++) {
      const z=lightEdge+(south-lightEdge)*i/5;
      rod(m.frame,main(x,z),[x,bridgeEave,z],.103);
    }
    for (let j=1;j<=9;j++) {
      const u=gate+s*j*bridgeEdge/10, y=bridgeRidge-j*(bridgeRidge-bridgeEave)/10;
      rod(m.roof,[u,y+.011,lightEdge],[u,y+.011,south],.038,.051);
      rod(m.ash,[u,y-.247,lightEdge],[u,y-.247,south-.08],.089,.143);
    }
  }

  for (const s of sides) {
    const x = s*15.3, l=x-10.11, r=x+10.11;
    field(x<0?-east:r,x<0?l:east,-lightEdge,0);
    field(x<0?-east:r,x<0?l:east,0,lightEdge);
    for (const sign of sides) {
      const z=sign*lightEdge;
      const top=(u:number,v:number) => lift(main(u,v),.044);
      parts(m.glass).quad(top(l,0),top(l,z),top(r,z),top(r,0),0,0,r-l,lightEdge);
      for (let i=0;i<=13;i++) {
        const u=l+(r-l)*i/13;
        rod(m.frame,main(u,0),main(u,z),.112,.199);
      }
      for (let j=1;j<=4;j++) {
        const v=z*j/4;
        rod(m.frame,lift(main(l,v),.021),lift(main(r,v),.021),.085,.126);
      }
    }
    cap(main(l,0),main(r,0));
    for (const sign of sides) cap(main(s*east,0),main(s*east,sign===1?south:north));
  }
  for (const t of sides) field(-5.19,5.19,Math.min(0,t*lightEdge),Math.max(0,t*lightEdge));
  // Full-length standing seams and a folded ridge cap stop at the apertures.
  for (let i=0;i<116;i++) {
    const x=-east+(i+.5)*east*2/116;
    const hasLight=Math.abs(x)>5.19 && Math.abs(x)<25.41;
    const wing=wings.find(w=>Math.abs(x-w.x)<w.w);
    const lo = wing ? -6.12+(north+6.12)*Math.abs(x-wing.x)/wing.w : north;
    for (const sign of sides) {
      if (sign===1 && x>first && x<last) continue;
      rod(m.roof,lift(main(x,sign===1?south:lo),.012),lift(main(x,sign*(hasLight?lightEdge:0)),.012),.034,.056);
    }
  }
  for (const [l,r] of [[-east,-25.41],[-5.19,5.19],[25.41,east]]) box(m.roof,(l+r)/2,ridge+.035,0,r-l,.152,.355);

  // Open-topped timber slats follow the slope into the ceiling. Glass
  // remains clear over both passenger halls and over the boarding stair.
  for (let i=0;i<320;i++) {
    const x=(i-159.5)*.275;
    const gap=Math.abs(x)>5.18&&Math.abs(x)<25.42;
    for (const s of sides) {
      const under=(z:number)=>lift(main(x,z),-.385);
      const start=s*(gap?lightEdge:0), stop=s===1?south:north;
      if (s>0&&x>first&&x<last) continue;
      rod(m.ash,under(start),under(stop),.055,.161);
    }
  }
  for (let i=-5;i<=5;i++) {
    const x=i*7.4;
    for (const s of sides) {
      const hi=lift(main(x,0),-.555), low=lift(main(x,s>0?south:north),-.555);
      if (s>0 && x>first && x<last) continue;
      rod(m.frame,hi,low,.182,.241);
      rod(m.silver,lift(hi,-.126),lift(low,-.126),.251,.039);
    }
  }
  for (const z of [-9.64,-5.83,5.79,9.8]) {
    const y=roofLevel(z)-.636;
    for (let i=-5;i<=5;i++) {
      const x=i*7.4;
      if (z>0&&(i===1||i===2)) continue;
      box(m.frame,x,y,z,5.43,.094,.146);
      box(m.opal,x,y-.057,z,5.24,.042,.107);
    }
  }
}
