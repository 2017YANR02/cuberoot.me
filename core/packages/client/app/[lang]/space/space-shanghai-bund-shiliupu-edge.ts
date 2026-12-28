import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { box, type Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { frontage, local, pavement, shore, sills } from './space-shanghai-bund-shiliupu-plan';

// Inward mitres follow the actual river ring, including the small cut
// behind the projecting landing. Narrow the drain locally at that point
// so it can turn back on itself without folding the inner edge over.
type Station = { p:Point, n:Point, s:number, width:number };
function setOut() {
  const marks=[shore[0][1]+.93,2130,2298,2320,...sills.flat()];
  const path:Plan=[shore[0]];
  for (let i=1;i<shore.length;i++) {
    const a=shore[i-1], b=shore[i];
    for (const z of marks) if (a[1]<z && z<b[1])
      path.push([between(a,b,(z-a[1])/(b[1]-a[1]))[0],z]);
    path.push(b);
  }
  let s=0;
  return path.map((p,i):Station=>{
    if (i) s+=length(p,path[i-1]);
    const [x,z]=p;
    const d=x===-408.3||x===-409.5?.49:x===-411.2?.78:1;
    const q=offsetPoint(path,i,d);
    const n:Point=!i?[-.55/.45,0]:i===path.length-1?[-.65/.45,0]:[q[0]-x,q[1]-z];
    const width=1.075+3.234*Math.min(1,Math.max(0,(z-2514)/13),Math.max(0,(2572-z)/13.7));
    return {p,n,s,width};
  });
}

const stations=setOut();
const sill=(a:Station,b:Station)=>sills.some(([lo,hi])=>a.p[1]>=lo && b.p[1]<=hi);
const point=({p,n}:Station,d:number):Point=>[p[0]+n[0]*d,p[1]+n[1]*d];
const at=(s:Station,d:number,h:number):Vec3=>{
  const p=point(s,d);
  return local(p,pavement(p[1])+h);
};
export const pavedEdge=stations.map((s,i)=>point(s,i?s.width:1.55*.45/.55));

function section({m}:Shiliupu,s:Station,t:Station,open:boolean) {
  const profile=(k:Station)=>{
    if(k===stations[0]) {
      // The north face matches the existing Bund nose and its undercut
      // light well. A short transition block rises to the new 320 mm kerb.
      const [x,z]=k.p;
      const p=(d:number,y:number)=>local([x+d,z],pavement(z)+y);
      return [p(-.16,-.98),p(-.16,-.68),p(.02,-.55),p(.02,-.5),
        p(-.023,-.493),p(-.023,-.437),p(.05,-.431),p(.05,.144),
        p(.037,.1695),p(.024,.195),p(-.517,.195),p(-.55,.17),p(-.55,0)];
    }
    const h=open?0:.32;
    return [
      local(point(k,.102),-.96), at(k,.102,-.574),
      at(k,.012,-.448), at(k,.012,-.354), at(k,.048,-.341),
      at(k,.048,-.284), at(k,0,-.265), at(k,0,h-.044),
      at(k,.028,h-.011), at(k,.042,h), at(k,.425,h),
      at(k,.45,open?0:h-.022), at(k,.45,0),
    ];
  };
  const p=profile(s),q=profile(t);
  const side=[m.liner,m.dark,m.liner,m.dark,m.edge,m.dark,m.stone,m.border,
    m.stone,open?m.border:m.stone,open?m.border:m.stone,m.border];
  const row=(mat:Members,a:Vec3,b:Vec3,c:Vec3,d:Vec3,h:number,v:number)=>
    mat.quad(a,b,c,d,s.s,h,t.s,v);
  for (let i=0;i<(open?11:12);i++) {
    row(side[i],p[i],p[i+1],q[i+1],q[i],p[i][1],i===9?p[i][1]+.383:p[i+1][1]);
  }
  // Match the grate to the existing promenade drain. The broad scallop
  // between the piers carries a fan of short, flush deck boards.
  // The 27 mm bevel drops 12 mm. Both faces stay below the walker's
  // slope limit even at the narrow bend beside footway/909084827.
  const edge=(k:Station)=>k===stations[0]?
    [at(k,.45,0),at(k,1.26*.45/.55,0),at(k,1.286*.45/.55,-.014),
      at(k,1.367*.45/.55,-.014),at(k,1.393*.45/.55,0),at(k,1.472*.45/.55,0),
      local(pavedEdge[0],pavement(k.p[1]))]:[
    at(k,.45,0),at(k,.656,0),at(k,.683,-.012),at(k,.906,-.012),
    at(k,.933,0),at(k,1.026,0),at(k,k.width,0),
  ];
  const l=edge(s),r=edge(t);
  const timber=s.width>1.076||t.width>1.076;
  const floor=[m.border,m.dark,m.slots,m.dark,m.border,timber?m.planks:m.border];
  for (let i=0;i<floor.length;i++) {
    if(i===5 && timber) {
      m.planks.triangle(l[5],l[6],r[6],s.s,0,s.s,s.width-1.026,t.s,t.width-1.026);
      m.planks.triangle(l[5],r[6],r[5],s.s,0,t.s,t.width-1.026,t.s,0);
    } else row(floor[i],l[i],l[i+1],r[i+1],r[i],0,1);
  }
  if(t===stations[stations.length-1]) m.dark.quad(r[1],r[2],r[3],r[4]);
  if(open) return;
  // End cheeks are exposed above the level boarding threshold only.
  const close=(k:Station,sign:number)=>{
    const a=at(k,0,0),b=at(k,0,.276),c=at(k,.042,.32);
    const d=at(k,.425,.32),e=at(k,.45,.298),f=at(k,.45,0);
    const cap=(u:Vec3,v:Vec3,w:Vec3,x:Vec3)=>
      sign>0?m.border.quad(u,v,w,x):m.border.quad(x,w,v,u);
    cap(a,b,e,f); cap(b,c,d,e);
  };
  if(sills.some(([,z])=>Math.abs(s.p[1]-z)<1e-6)) close(s,-1);
  if(sills.some(([z])=>Math.abs(t.p[1]-z)<1e-6)) close(t,1);
}

// Pale painted steel, paired base shoes and a shallow, flat-crowned rail.
// Sweep across the joints instead of capping every short segment separately.
function rail({m}:Shiliupu,path:Station[]) {
  const sweep=(profile:Plan,metal:Members,strip=-1)=>{
    let last: Vec3[]|undefined;
    for (const s of path) {
      const ring=profile.map(([d,h])=>{
        if(s===stations[0]) {
          const [x,z]=s.p;
          return local([x-.073-(d-.227),z+.172],pavement(z)+h);
        }
        // Centre the southern end on the next group's 363 mm railing axis.
        return at(s,d+(s===stations[stations.length-1]?.363*.45/.65-.227:0),h);
      });
      if(last) for(let i=0;i<ring.length;i++) {
        const j=(i+1)%ring.length;
        (i===strip?m.edge:metal).quad(last[i],last[j],ring[j],ring[i]);
      }
      last=ring;
    }
  };
  sweep([[.156,1.121],[.168,1.162],[.195,1.174],[.268,1.174],
    [.291,1.152],[.291,1.106],[.237,1.106],[.156,1.106]],m.rail,5);
  for(const h of [.474,.634,.794,.954])
    sweep([[.211,h-.018],[.211,h+.018],[.244,h+.018],[.244,h-.018]],m.rail);

  if(path[0]===stations[0]) {
    const [x,z]=shore[0];
    const f=frontage(x-.073,z+.201,0);
    box(m.rail,f,0,pavement(z)+.682,0,.115,.951,.121,false);
  }
  const start=path[0].s+(path[0]===stations[0]?stations[1].s+.16:.086);
  const end=path[path.length-1].s-(path[path.length-1]===stations[stations.length-1]?.301:.086);
  const count=Math.ceil((end-start)/1.94);
  let i=1;
  for(let j=0;j<=count;j++) {
    const u=start+(end-start)*j/count;
    while(i<path.length-1 && path[i].s<u) ++i;
    const a=path[i-1],b=path[i],t=(u-a.s)/(b.s-a.s);
    const [x,z]=between(point(a,.227),point(b,.227),t);
    const y=pavement(z);
    const f=frontage(x,z,Math.atan2(b.p[1]-a.p[1],b.p[0]-a.p[0]));
    const terminal=j===0||j===count;
    const width=terminal?.195:.091;
    box(m.rail,f,0,y+.718,0,width,.807,.132,false);
    box(m.alloy,f,0,y+.339,0,width+.09,.045,.236,false);
    if(terminal) {
      box(m.rail,f,0,y+1.141,0,.198,.084,.145);
      box(m.alloy,f,0,y+.879,.071,.112,.228,.015);
      box(m.edge,f,0,y+.908,.082,.068,.046,.009);
    }
  }
}

export function waterEdge(k:Shiliupu) {
  let run=[stations[0]];
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1],b=stations[i],open=sill(a,b);
    section(k,a,b,open);
    if(!open) run.push(b);
    else {
      if(run.length>1) rail(k,run);
      run=[b];
    }
  }
  if(run.length>1) rail(k,run);
}
