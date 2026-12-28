import inscriptions from './space-shanghai-inscriptions.json';
import { court, east, lower, sides, tau, theatreSide, type Kit, type Sign, type V } from './space-shanghai-bund-guild-kit';
import { frieze } from './space-shanghai-bund-guild-joinery';

const doors = [
  { z:-5.491, r:.682, spring:1.994 },
  { z:0, r:.904, spring:2.076 },
  { z:5.491, r:.682, spring:1.994 },
];
const face=east+.118, back=east-.231, lintelTop=court+5;

function arch(k:Kit, z:number, r:number, spring:number) {
  const {m,box,span}=k;
  const n=z===0?22:16;
  const point=(i:number, x:number, a:number):V=>[x,spring+Math.sin(Math.PI*i/n)*a,z+Math.cos(Math.PI*i/n)*a];
  for(let i=0;i<n;i++){
    const a=point(i,face,r), b=point(i+1,face,r),c=point(i+1,back,r),d=point(i,back,r);
    m.stone.quad([face,lintelTop,a[2]],a,b,[face,lintelTop,b[2]]);
    m.plaster.quad([back,lintelTop,c[2]],c,d,[back,lintelTop,d[2]]);
    m.roll.quad(d,c,b,a);
    const x=face+.057+(i===n/2||i===n/2-1?.019:0);
    const p=point(i,x,r), q=point(i+1,x,r),u=point(i+1,x,r+.162),v=point(i,x,r+.162);
    m.pale.quad(p,q,u,v);
    m.pale.quad(q,p,a,b);
    m.stone.quad(u,v,point(i,face,r+.162),point(i+1,face,r+.162));
    m.eaves.strut(point(i,face+.058,r+.182),point(i+1,face+.058,r+.182),.052);
  }
  for(const dir of sides){
    const v=z+dir*(r+.083);
    span(m.pale,face,face+.054,court,spring,v-.082,v+.082);
    span(m.eaves,face,face+.062,court,spring,z+dir*(r+.161),z+dir*(r+.195));
    box(m.stone,face+.015,court+.131,v,.202,.262,.258);
    box(m.pale,face+.052,spring-.031,v,.124,.07,.195);
    if(z===0) {
      // Folded inward. The passage stays open beneath the theatre.
      box(m.wood,back-.442,lower+.824,dir*(r-.058),.896,1.647,.079);
      for(const h of [.235,.913,1.486])box(m.red,back-.442,lower+h,dir*(r-.108),.885,.061,.056);
      box(m.gold,back-.746,lower+.811,dir*(r-.131),.079,.101,.059);
    } else {
      const xx=back+.022, zz=z+dir*r*.501;
      box(m.wood,xx,(lower+spring)/2,zz,.109,spring-lower,r-.01);
      for(const y of [lower+.16,spring-.17])box(m.red,xx+.059,y,zz,.041,.081,r-.04);
      box(m.dark,xx+.068,1.202,z+dir*.113,.032,.221,.154);
      const ring:V[]=Array.from({length:10},(_,i)=>[xx+.124,1.165+.085*Math.cos(tau*i/10),z+dir*.113+.074*Math.sin(tau*i/10)]);
      m.gold.chain(ring,.022,5,true);
    }
  }
  // Timber tympanum occupies only the lunette above a closed side door.
  if(z) {
    for(let i=0;i<n;i++)m.dark.triangle([back+.077,spring,z],point(i+1,back+.077,r),point(i,back+.077,r));
    for (const sign of sides) {
      const start=back+.084,end=sign*(r-.055);
      for(let j=1;j<4;j++){
        const v=j*end*.25;
        box(m.wood,start,spring+Math.sqrt(r*r-v*v)/2,z+v,.032,Math.sqrt(r*r-v*v),.03);
      }
    }
    box(m.wood,back+.081,spring,z,.103,.099,2*r+.017);
    box(m.pale,face+.024,3.099,z,.074,.362,1.156);
    box(m.stone,face+.062,3.099,z,.036,.264,1.045);
    box(m.wood,east-.136,.288,z,.511,.197,2*r+.04);
  }
}

// The restored front wall is laid diagonally. Terminate the joints where
// they meet the extrados of an arch, rather than drawing through the air.
function diamondJoints(k:Kit) {
  const {line,m}=k;
  const plane=face+.004, stop=theatreSide-.095;
  for(const dir of sides) for(let j=-19;j<=19;j++) {
    const b=j*.634, cuts=[.719,4.319,dir*(stop-b),dir*(-stop-b)];
    for(const {z,r,spring} of doors) {
      const radius=r+.188, off=b-z;
      cuts.push(dir*(-radius-off),dir*(radius-off),spring);
      const centre=(spring-dir*off)*.5, disc=centre*centre-.5*(off*off+spring*spring-radius*radius);
      if(disc>0)cuts.push(centre-Math.sqrt(disc),centre+Math.sqrt(disc));
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const lo=cuts[i-1],hi=cuts[i], y=(lo+hi)*.5, v=b+dir*y;
      if (hi-lo<.003||y<.719||y>4.319||Math.abs(v)>stop)continue;
      if (doors.some(({z,r,spring})=>Math.hypot(v-z,Math.max(0,y-spring))<r+.188))continue;
      line(m.pale,plane+(dir>0?.0009:0),lo,b+dir*lo,hi,b+dir*hi,.009);
    }
  }
}

function wing(k:Kit,side:Sign) {
  const {m,g}=k;
  const v=side*theatreSide;
  // Return the short flanks outwards at the entrance.
  const wingPlan=(pad:number)=>[
    [face-.29-pad,v-side*.092],[face+pad,v-side*.197],[25.44+pad,v+side*.252],
    [25.295-pad,v+side*(.4675+pad)],
  ] as [number,number][];
  g.extrude({points:wingPlan(0)},court,3.284,m.stone.material);
  g.extrude({points:wingPlan(.044)},3.494,.102,m.roll.material);
  g.extrude({points:wingPlan(.025)},court,.49,m.pale.material);
  g.extrude({points:wingPlan(.034)},court+.412,.047,m.eaves.material);
}

export function gateway(k:Kit) {
  const {m,span,box,inscription,line}=k;
  const zmax=theatreSide;
  span(m.paver,east,31.5,-.345,court,-8.958,8.958);
  const pier=(a:number,b:number)=>{
    span(m.stone,back,face,court,lintelTop,a,b);
    span(m.pale,face,face+.069,court,.617,a,b);
    span(m.roll,face,face+.078,.624,.692,a,b);
    span(m.pale,face,face+.079,.691,.728,a,b);
  };
  let z=-zmax;
  for (const door of doors){
    pier(z,door.z-door.r);
    arch(k,door.z,door.r,door.spring);
    z=door.z+door.r;
  }
  pier(z,zmax);
  diamondJoints(k);
  const cy=3.782;
  box(m.stone,face+.045,cy,0,.084,1.041,3.241);
  box(m.roll,face+.103,cy,0,.043,.818,3.012);
  box(m.pale,face+.14,cy,0,.074,.741,2.854);
  box(m.stone,face+.185,cy,0,.036,.598,2.569);
  // Reverse reading order follows the recorded stone and wood inscriptions.
  inscription(m.pale,inscriptions.bundGuildGate,face+.201,cy,0,2.386,.333,.048);
  for(const dir of sides) {
    frieze(k,m.dark,face+.092,cy+dir*.464,0,.094,3.202,26);
    for(let i=-3;i<=3;i++) {
      const yy=cy+i*.118,v=dir*1.561;
      line(m.dark,face+.097,yy-.059,v-.043,yy+.046,v-.043,.014);
      line(m.dark,face+.097,yy+.046,v-.043,yy+.046,v+.05,.014);
      line(m.dark,face+.097,yy+.046,v+.05,yy-.032,v+.05,.014);
      line(m.dark,face+.097,yy-.032,v+.05,yy-.032,v-.013,.014);
      line(m.dark,face+.097,yy-.032,v-.013,yy+.018,v-.013,.014);
    }
    wing(k,dir);
  }
  box(m.eaves,face+.092,4.399,0,.222,.162,2*zmax);
  box(m.pale,face+.129,4.555,0,.277,.145,2*zmax+.054);
  box(m.roll,face+.116,4.646,0,.317,.055,2*zmax+.117);
  frieze(k,m.pale,face+.205,4.396,0,.108,zmax*2-.032,67);
  // Three-course brick corbels carry the projecting drip line.
  for(let j=-14;j<=14;j++){
    const v=j*.516;
    for(let i=0;i<3;i++) {
      const dx=.119+i*.097;
      box(m.pale,face+.5*dx,4.731+i*.122,v,dx,.119,.124+i*.064);
      if(i===1)box(m.roll,face+dx,4.731+i*.122,v,.101,.082,.268);
    }
  }
  box(m.eaves,face+.157,5.089,0,.442,.124,2*zmax);
  box(m.lit,face+.317,5.019,0,.034,.021,2*zmax-.07);
  for(const side of sides)box(m.roll,27.772,court+.004,side*2.272,7.44,.007,.126);
}
