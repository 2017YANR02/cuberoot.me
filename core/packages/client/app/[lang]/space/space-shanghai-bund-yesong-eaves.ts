import { localFace, type Face } from './space-shanghai-block';
import { arc, floor, moonZ, pair, plan, seq, towerRadius, towerX, towerZ, west, type Yard } from './space-shanghai-bund-yesong-kit';
import type { Vec3 } from './space-state';

// Roofs are curved in two directions. Both the pans and their raised cover
// tiles meet along the same swept hip, from the ridge down to a turned tip.
export function glazedSlope(yard: Yard, f: Face, n: number, runs: number,
  point: (u: number, t: number, lift: number) => Vec3, tower=false) {
  const {m,quad,tri,ball}=yard;
  const sample=(i:number,j:number) => {
    const t=j/runs, u=-1+2*i/(n*3);
    const rib=i%3===1 ? .058 : 0;
    return point(u,t,rib*(tower ? .26+t*.74 : 1));
  };
  for (const j of seq(runs)) {
    for (const i of seq(3*n)) {
      const mat=i%3===0?m.roll:m.glaze;
      quad(mat,sample(i,j),sample(i,j+1),sample(i+1,j+1),sample(i+1,j));
    }
    for (const i of seq(tower?6:10)) {
      const a=i*2/(tower?6:10)-1,b=(i+1)*2/(tower?6:10)-1;
      const p=(x:number,row:number)=>point(x,row/runs,-.154);
      quad(m.lacquer,p(a,j),p(b,j),p(b,j+1),p(a,j+1));
    }
  }
  // Transverse overlaps break up the long ceramic rolls near the canopy.
  if (!tower) for (let j=1;j<runs;j++) for (const i of seq(n*3)) {
    const p=(k:number,t:number)=>point(-1+2*k/(3*n),t,(k%3===1 ? .058 : 0)+.007);
    const t=j/runs;
    quad(m.jade,p(i,t),p(i,t+.011),p(i+1,t+.011),p(i+1,t));
  }
  for (const i of seq(n)) {
    const a=i*2/n-1, b=(i+1)*2/n-1;
    const p=point(a,1,-.126), q=point(b,1,-.126);
    const l=sample(3*i,runs), r=sample(3*i+3,runs);
    quad(m.glaze,p,q,r,l);
    tri(m.roll,l,r,sample(3*i+1,runs));
    tri(m.jade,q,p,point((a+b)/2,1,-.201));
    if (!tower) {
      const [x,y,z]=point(a+2/(3*n),1,-.038), origin=f(0,0);
      const cap=(r:number,t:number,d:number):Vec3=>{
        const q=f(Math.cos(t)*r,Math.sin(t)*r,d);
        return [x+q[0]-origin[0],y+q[1],z+q[2]-origin[2]];
      };
      // The retained old round ends have a raised rim and relief in the centre.
      for (const k of seq(8)) {
        const a=k*Math.PI/4, b=(k+1)*Math.PI/4;
        tri(m.glaze,cap(0,0,.033),cap(.071,a,.021),cap(.071,b,.021));
        quad(m.roll,cap(.051,a,.036),cap(.071,a,.022),cap(.071,b,.022),cap(.051,b,.036));
        if (k%2===0) tri(m.roll,cap(0,0,.041),cap(.041,a-.47,.043),cap(.041,a+.47,.043));
      }
    }
  }
  for (const s of pair) {
    for (const j of seq(runs)) {
      const a=j/runs, b=(j+1)/runs;
      if (!tower) {
        const edge=(t:number,y:number,back:boolean)=>{
          const p=point(s,t,y);
          if (!back) return p;
          const base=f(0,0,1), origin=f(0,0);
          return [p[0]-(base[0]-origin[0])*1.73*t,p[1]-.13*t,p[2]-(base[2]-origin[2])*1.73*t] as Vec3;
        };
        const front=edge(a,0,false), back=edge(a,0,true);
        const next=edge(b,0,false), end=edge(b,0,true);
        // The side apron tapers to a single point at the upper ridge.
        if (!j) tri(m.glaze,front,s===1?next:end,s===1?end:next);
        else if (s===1) quad(m.glaze,front,next,end,back);
        else quad(m.glaze,front,back,end,next);
        const l=edge(a,-.152,false), r=edge(a,-.152,true);
        const u=edge(b,-.152,false), v=edge(b,-.152,true);
        if (!j) tri(m.lacquer,l,s===1?v:u,s===1?u:v);
        else if (s===1) quad(m.lacquer,l,r,v,u);
        else quad(m.lacquer,l,u,v,r);
        if (s===1) quad(m.lacquer,r,back,end,v);
        else quad(m.lacquer,v,end,back,r);
        if (j===runs-1) {
          if (s===1) quad(m.lacquer,u,v,end,next);
          else quad(m.lacquer,v,u,next,end);
          yard.g.beam(edge(1,.039,false),edge(1,.039,true),.103,m.glaze);
        }
      }
      if (!tower || s===1) {
        for (const dy of [0,.095]) yard.g.beam(point(s,a,dy+.03),point(s,b,dy+.03),.123,m.glaze);
      }
    }
    if (!tower || s===1) {
      const p=point(s,1,.108);
      const q=f(s*.101,.173,.091), origin=f(0,0);
      const end: Vec3=[p[0]+q[0]-origin[0],p[1]+.173,p[2]+q[2]-origin[2]];
      yard.g.beam(p,end,.097,m.glaze);
      ball(plan,...end,.097,.109,.097,m.roll);
    }
  }
}

function canopy(yard: Yard, f: Face, half: number) {
  const {m,box,g}=yard;
  const ridge=half*.51;
  const point=(u:number,t:number,lift:number) =>
    f(u*(ridge+(half-ridge)*t),4.109+.735*(1-t)**1.92+.817*Math.abs(u)**4*t**2.7+lift,1.73*t);
  glazedSlope(yard,f,33,6,point);
  for (const y of [4.861,4.947]) box(f,0,y,.033,2*ridge,.102,.158,m.glaze);
  for (const s of pair) {
    box(f,s*ridge,4.91,.077,.283,.246,.161,m.glaze);
    for (const sign of pair) box(f,s*ridge+.069*sign,4.914,.166,.028,.127,.035,m.roll);
    box(f,s*ridge,4.956,.166,.153,.029,.035,m.roll);
  }
  box(f,0,3.691,.512,2*half-1.25,.236,1.097,m.lacquer);
  box(f,0,3.83,.557,2*half-1.108,.071,1.175,m.lacquer);
  box(f,0,4.013,1.089,2*half-1.055,.174,.159,m.lacquer);
  for (const s of pair) {
    const eave=point(s,.772,-.18);
    g.beam(f(s*(half-.979),3.824,.927),eave,.166,m.lacquer);
    g.beam(f(s*(half-.751),3.804,.154),point(s,.833,-.175),.106,m.jade);
  }
  for (const i of seq(9)) {
    const x=(i-4)*(half-.851)/4;
    // The conservation works returned the brackets to all green and the
    // surrounding timber to red. The stepped arms project past the beam.
    box(f,x,3.878,.911,.219,.084,.316,m.jade);
    box(f,x,3.932,1.029,.406,.081,.146,m.jade);
    box(f,x,3.969,.936,.125,.118,.665,m.jade);
    box(f,x,4.014,1.194,.606,.078,.173,m.jade);
    for (const s of pair) box(f,x+s*.192,3.977,1.091,.104,.119,.295,m.jade);
  }
  for (let i=-14;i<=14;i++) {
    const u=i/15, a=point(u,.41,-.195),b=point(u,.98,-.15);
    g.beam(a,b,.071,m.lacquer,.097);
  }
}

function doorArch(yard:Yard, f:Face, moon:boolean) {
  const {skin,m,arch,quad,box,panel,g,tri}=yard;
  const r=moon?1.228:1.12, y=moon?1.883:2.548, leg=moon ? .767 : r;
  const t=Math.acos(leg/r), half=moon?1.93:towerRadius, start=-t, end=Math.PI+t;
  const foot=y-r*Math.sin(t);
  skin(f,[[-half,.03],[-leg,.03],...arc(0,y,r,r,36,end,start),[leg,.03],[half,.03],
    [half,4.626],[-half,4.626]],-.354,0,m.brick);
  const lining=moon?m.soffit:m.lacquer;
  arch(f,0,y,.004,r,r,.081,.044,lining,36,start,end);
  for (const side of pair) box(f,side*(leg+.037),(foot+floor)/2,.027,.074,foot-floor,.041,lining);
  for (const j of seq(39)) {
    const p=(radius:number,t:number)=>f(radius*Math.cos(t),y+radius*Math.sin(t),.043);
    const a=start+(end-start)*j/39+.003, b=start+(end-start)*(j+1)/39-.003;
    quad(m.voussoir,p(r+.081,a),p(r+.307,a),p(r+.307,b),p(r+.081,b));
  }
  if (moon) return;
  for (const side of pair) {
    const x=side*1.98;
    arch(f,x,2.778,.011,.359,.134,.151,.057,m.voussoir,9);
    panel(f,x,1.623,.011,.708,2.308,m.red);
    for (const s of pair) box(f,x+s*.385,1.622,.044,.072,2.307,.093,m.voussoir,'relief');
  }
  // The clerestory is fixed. Only the two leaves below the transom open.
  for (const j of seq(16)) {
    const a=j*Math.PI/16, b=(j+1)*Math.PI/16;
    tri(m.clear,f(0,y,-.112),f(r*Math.cos(a),y+r*Math.sin(a),-.112),f(r*Math.cos(b),y+r*Math.sin(b),-.112));
  }
  box(f,0,y,-.098,2*r,.144,.163,m.lacquer);
  for (const angle of [.25,.5,.75]) g.beam(f(0,y,-.091),f(r*Math.cos(angle*Math.PI),y+r*Math.sin(angle*Math.PI),-.091),.034,m.iron);
  for (const s of pair) {
    const hinge=localFace(s*(r-.058),-.12,s*1.354);
    const leaf:Face=(u,h,v)=>f(...hinge(u,h,v));
    const x=-s*.526, base=floor+.019, top=y-.085;
    box(f,s*(r-.036),(y+floor)/2,-.12,.093,y-floor,.172,m.lacquer);
    for (const side of pair) box(leaf,x+side*.477,(base+top)/2,0,.099,top-base,.088,m.lacquer);
    for (const h of [base+.111,top-.097]) box(leaf,x,h,0,.911,.216,.095,m.lacquer);
    panel(leaf,x,(top+base)/2,0,.874,top-base-.343,m.clear);
    for (const v of pair) {
      box(leaf,x-s*.317,1.376,v*.098,.041,.487,.047,m.brass);
      for (const k of pair) box(leaf,x-s*.317,1.376+k*.198,v*.059,.036,.047,.081,m.brass);
    }
    box(leaf,x,base+.095,.051,.848,.114,.018,m.brass);
  }
}

export function gates(yard:Yard) {
  const main=west(towerX-towerRadius,towerZ), other=west(-15.3,moonZ);
  doorArch(yard,main,false);
  canopy(yard,main,3.703);
  doorArch(yard,other,true);
  canopy(yard,other,3.559);
  const {m,box}=yard;
  box(main,0,.261,.837,2.573,.067,1.687,m.lacquer);
  box(main,0,floor-.094,-1.58,5.44,.188,3.16,m.floor);
  box(other,0,floor-.095,-.63,3.86,.19,1.26,m.floor);
}
