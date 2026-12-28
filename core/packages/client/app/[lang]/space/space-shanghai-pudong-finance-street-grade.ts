import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { along, flush, heading, kerb, pavement, sides, type Direction, type Road, type Stop, type Streets } from './space-shanghai-pudong-finance-street-kit';

// Heights are measured from the site base at -0.65. The carriageways are at
// +10 mm. A depressed crossing keeps the existing road and moving traffic.
type Section = { a: Point; b: Point; rise: number };
type Endpoint = Section & { angle:number };
export type Run = {
  road:Road; side:Direction; from:number; to:number; edge:number | ((s:number)=>number); width:number | ((s:number)=>number);
  drops?: Stop[]; guide?:boolean; breaks?:number[]; limitZ?:number;
};

function profile(k:Streets,rows:Section[],guide:boolean) {
  const {m,p,top}=k;
  let run=0;
  for(let j=1;j<rows.length;j++){
    const prev=rows[j-1],next=rows[j];
    const approach=(q:Section)=>flush+(pavement-flush)*q.rise;
    const lip=(q:Section)=>approach(q)+.003+(kerb-pavement-.003)*q.rise;
    const a=approach(prev),b=approach(next),c=lip(prev),d=lip(next);
    const end=(q:Section,u:number)=>between(q.a,q.b,(u<0?1:0)+u/length(q.a,q.b));
    const strip=(batch:Members,u:number,v:number,y=a,z=b)=>
      top(batch,end(prev,u),end(prev,v),end(next,v),end(next,u),y,z);
    const wall=(batch:Members,t:number,y:number,h:number,z:number,H:number)=>{
      const i=end(prev,t),l=end(next,t);
      batch.quad(p(i,y),p(i,h),p(l,H),p(l,z));
    };
    strip(m.kerb,0,.19,c,d);
    wall(m.kerb,0,-.357,c,-.357,d);
    wall(m.kerb,.19,a,c,b,d);
    // Preserve the stone grid across the sloping sills. V is measured
    // from the kerb at each end instead of stretching one tile per bend.
    const w0=length(prev.a,prev.b),w1=length(next.a,next.b);
    const pitch=run+(length(prev.a,next.a)+length(prev.b,next.b))/2;
    if(a===flush&&b===flush)strip(m.seam,.19,-.157);
    else {
      const A=p(end(prev,.19),a),B=p(end(prev,-.157),a),C=p(end(next,-.157),b),D=p(end(next,.19),b);
      const v0=w0-.157,v1=w1-.157;
      if((B[2]-A[2])*(C[0]-A[0])>(C[2]-A[2])*(B[0]-A[0])) {
        m.flags.triangle(A,B,C,run,.19,run,v0,pitch,v1);
        m.flags.triangle(A,C,D,run,.19,pitch,v1,pitch,.19);
      } else {
        m.flags.triangle(A,C,B,run,.19,pitch,v1,run,v0);
        m.flags.triangle(A,D,C,run,.19,pitch,.19,pitch,v1);
      }
    }
    run=pitch;
    strip(m.seam,-.157,-.00001);
    wall(m.seam,-.00001,-.357,a,-.357,b);
    if(!guide || prev.rise!==1 || next.rise!==1)continue;
    // Flush metal ribs run along the clear side, away from tree pits. A
    // contrasting terminal strip identifies the start of each dropped kerb.
    strip(m.yellow,-1.022,-.76,a+.004,b+.004);
    for(const u of [-.986,-.916,-.846])strip(m.kerb,u,u+.026,a+.0075,b+.0075);
    for(const [row,other,stop] of [[prev,next,j===1||rows[j-2].rise<1],
      [next,prev,j===rows.length-1||rows[j+1].rise<1]] as const) {
      if(!stop || length(row.a,other.a)<.54)continue;
      const amt=.366/length(row.a,other.a),pos=between(row.a,other.a,amt);
      const q={a:pos,b:between(row.b,other.b,amt),rise:1};
      top(m.yellow,end(row,-1.413),end(row,-.394),end(q,-.394),end(q,-1.413),pavement+.011);
      for(let n=0;n<7;n++) {
        const u=-1.307+n*.141;
        top(m.kerb,end(row,u-.016),end(row,u+.016),end(q,u+.016),end(q,u-.016),pavement+.015);
      }
    }
  }
}

export function walk(k:Streets,{road,side,from,to,edge,width,drops=[],guide=true,breaks=[],limitZ}:Run) {
  const stations=road.split(from,to,[...breaks,...drops.flatMap(([s,r])=>[s-r-1.51,s-r,s+r,s+r+1.51])]);
  const rows=stations.map(s=>{
    const at=(d:number)=>{
      const q=road.at(s,side*d);
      if(limitZ!==undefined && s===to){
        const t=road.angle(s);
        q[0]+=(limitZ-q[1])/Math.tan(t);q[1]=limitZ;
      }
      return q;
    };
    const rise=drops.reduce((v,[u,r])=>Math.min(v,Math.max(0,(Math.abs(s-u)-r)/1.51)),1);
    const rim=typeof edge==='number'?edge:edge(s);
    return {a:at(rim),b:at(rim+(typeof width==='number'?width:width(s))),rise:rise>.999?1:rise<.001?0:rise};
  });
  profile(k,rows,guide);
  for(const edge of [rows[0],rows[rows.length-1]]) {
    const h=flush+(pavement-flush)*edge.rise;
    k.face(k.m.seam,edge.a,edge.b,-.357,h);
  }
  const start:Endpoint={...rows[0],angle:road.angle(from)+Math.PI};
  const end:Endpoint={...rows[rows.length-1],angle:road.angle(to)};
  return {start,end};
}

// Quadratic tangent returns between two offset streets. Each of the two
// arcs is tangent to its own mitered kerb, even at the oblique intersections.
export function turn(k:Streets,a:Endpoint,b:Endpoint,guide=true) {
  const corner=(x:Point,y:Point)=>{
    const s=((y[1]-x[1])*Math.cos(b.angle)-(y[0]-x[0])*Math.sin(b.angle))/Math.sin(a.angle-b.angle);
    return along(x,a.angle,s);
  };
  const curve=(x:Point,y:Point,t:number)=>{
    const control=corner(x,y);
    return between(between(x,control,t),between(control,y,t),t);
  };
  const rows=Array.from({length:10},(_,j)=>({
    a:curve(a.a,b.a,j/9),b:curve(a.b,b.b,j/9),rise:a.rise+(b.rise-a.rise)*j/9,
  }));
  profile(k,rows,guide);
  // The map's rectangular carriageways end on the two tangents. Fill the
  // small lens up to the rounded kerb, level with the dark junction surface.
  const c=k.p(corner(a.a,b.a),.013);
  for(let i=1;i<rows.length;i++)
    k.triangle(k.m.asphalt,c,k.p(rows[i-1].a,.013),k.p(rows[i].a,.013));
}

export function kerbRun(k:Streets,r:Road,a:number,b:number,side:Direction,edge:number,outer:number,
  material:Members=k.m.grass,top=.131,bottom=-.362) {
  const pts=r.split(a,b);
  const outline:Plan=[...pts.map(s=>r.at(s,side*edge)),...pts.slice().reverse().map(s=>r.at(s,side*outer))];
  k.slab(material,outline,bottom,top);
}

export function ramp(k:Streets,start:Point,end:Point,width:number,y=flush-.003) {
  const yaw=heading(start,end),d=width/2;
  const a=along(start,yaw,0,-d),b=along(start,yaw,0,d),c=along(end,yaw,0,d),e=along(end,yaw,0,-d);
  const {p,m}=k;
  // An apron is real tarmac between pavements. It supports walking without
  // elevating the vehicle tracks or indexing the entire metropolitan road mesh.
  m.asphalt.quad(p(a,y),p(b,y),p(c,y),p(e,y),-1001,-1,-1000,1);
  for(const [x,z] of [[a,e],[c,b]] as const)k.face(m.seam,x,z,-.358,y);
}

export function crossing(k:Streets,r:Road,s:number,half:number,w:number,paint=true) {
  ramp(k,r.at(s,-half-.24),r.at(s,half+.24),w+.33);
  if(paint){
    const n=Math.floor((2*half-.24)/.851),pitch=(2*half-.48)/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch-half+.24;
      k.flat(k.m.white,r.at(s-w/2,u),r.at(s+w/2,u),Math.min(.456,pitch*.57),.035);
    }
  }
}

export function line(k:Streets,m:Members,r:Road,a:number,b:number,offset:number,width=.136,level=.029){
  const stations=r.split(a,b);
  for(let i=1;i<stations.length;i++){
    const v=stations[i-1],u=stations[i];
    k.top(m,r.at(v,offset-width/2),r.at(v,offset+width/2),r.at(u,offset+width/2),r.at(u,offset-width/2),level);
  }
}

export function lanes(k:Streets,r:Road,a:number,b:number,edge:Direction) {
  for(const d of sides){
    const lateral=d*1.879;
    for(let s=a;s<b-.64;s+=8.77)line(k,k.m.white,r,s,Math.min(b,s+3.37),lateral,.15);
  }
  line(k,k.m.white,r,a,b,edge*5.211,.162);
}

export function divided(k:Streets,r:Road,a:number,b:number,half:number) {
  if(r.flow){
    for(let s=a;s<b-.41;s+=7.943)line(k,k.m.white,r,s,Math.min(b,s+3.213),0,.131);
  }else line(k,k.m.yellow,r,a,b,0,.132);
  for(const side of sides)line(k,k.m.white,r,a,b,(half-.276)*side,.118);
}

export function arrow(k:Streets,r:Road,s:number,d:number) {
  // Direction is inherited from the same signed way as moving traffic.
  const sign=r.flow||Math.sign(d);
  const start=r.at(s,d),angle=r.angle(s)+(sign<0?Math.PI:0);
  const pos=(u:number,v:number)=>along(start,angle,u,v);
  k.top(k.m.white,pos(-2.47,-.156),pos(-2.47,.156),pos(.65,.156),pos(.65,-.156),.031);
  for(const side of sides) {
    k.top(k.m.white,pos(.65,side*.156),pos(.19,side*.743),pos(.84,side*.743),pos(2.15,0),.031);
  }
  k.triangle(k.m.white,k.p(pos(.65,-.156),.031),k.p(pos(.65,.156),.031),k.p(pos(2.15,0),.031));
}

export function stopBar(k:Streets,r:Road,s:number,from:number,to:number) {
  k.flat(k.m.white,r.at(s,from),r.at(s,to),.337,.034);
}
