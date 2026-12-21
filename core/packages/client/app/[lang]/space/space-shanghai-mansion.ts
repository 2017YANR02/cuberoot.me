import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { corners, front, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import { entrance } from './space-shanghai-residential-lobby';
import { apartments, edgeStrip, outside, sheet, type Apartments } from './space-shanghai-residential';
import { loggia } from './space-shanghai-ocean-floors';
import { up } from './space-shanghai-tower-layout';
import { mansionRoof } from './space-shanghai-mansion-roof';
import mansion from './space-shanghai-mansion.json';

type Shell=typeof mansion.west.shell;
function whiteCores(k:Apartments,q:Shell){
  const {trim,post,skin,white}=k;
  const low=q.floor[0][1],hi=q.top;
  // Two narrow columns of small openings, separated by four white fins,
  // run up each of the two full-height lift and service walls.
  for (const p of q.cores) {
    for (const [a,b] of p.fins as Vec3[][])white.strut(a,b,.173);
    for(const [a,b] of p.vents as Plan[]){
      const f=outside(a,b,p.n),w=length(a,b);
      for (const [i,[lo,high]] of p.y.entries()){
        sheet(skin,f,lo,high,-w*.5,w*.5,.081,17,i+.083,18,i+.951);
        for(const v of [lo,high])edgeStrip(trim,f,w,v,.099,.143,.074);
      }
    }
  }
  for(const p of q.north.col)white.strut(up(p,low),up(p,hi),.796);
  for(const p of q.north.frame)post.strut(up(p,low),up(p,hi),.097);
  // The paired front wings each have their own balcony openings. Drop a
  // pier on shared vertices only once to avoid coplanar surfaces.
  const seen=new Set<string>();
  function column(a:number[],width:number) {
    const key=a.join(',');
    if(seen.has(key))return;
    seen.add(key);
    (width<.15 ? post:white).strut(up(a,low),up(a,hi),width);
  }
  for(const s of q.south)for(const p of s.col)column(p,s.width);
  for(const s of q.south)for(const p of s.frame)column(p,s.slot?.093:.066);
  for(const arc of q.arcs){
    for(const p of arc.columns)column(p,.256);
    for(const p of arc.mullions)column(p,.079);
    const [a,b]=arc.end as Plan;
    const f=front(b,a),w=length(a,b);
    sheet(white,f,low,hi,-w/2,-w*.23,.083);
    sheet(white,f,low,hi,w*.23,w/2,.083);
    for(const u of [-w/2,-w*.23,w*.23,w/2])white.strut(f(u,low,.084),f(u,hi,.084),.251);
    post.strut(f(0,low,.071),f(0,hi,.071),.074);
  }
}

function housing(k:Apartments,q:Shell,seed:number){
  const {g,skin,trim,white}=k;
  const low=q.floor[0][1];
  const points=corners(q.slab as Plan);
  const edge=q.e as Plan;
  // Build each projecting floor edge, leaving the weather wall recessed
  // at the loggias. Only exposed loggia floors need a horizontal surface
  // upstairs. The lower and upper storeys close the building as a whole.
  g.extrude({points},q.floor[0][0],low-q.floor[0][0],k.plaster);
  for (const [i,level] of q.floor.entries()){
    for(const [j,b] of q.balc.entries()){
      if (i>0){
        const terrace=corners([...b.front,...b.back.slice().reverse()] as Plan);
        g.extrude({points:terrace},level[0],level[1]-level[0],k.plaster);
      }
      loggia(k,b,level,i+2,seed+3*j);
    }
  }
  let u=seed*53;
  for(const [i,a] of edge.entries()){
    const b=edge[(i+1)%edge.length];
    const span=length(a,b),f=front(b,a);
    const kind=q.side[i];
    if(kind===0){
      sheet(white,f,low-.117,q.top,-span/2,span/2,.015);
      continue;
    }
    const bays=kind===2?7:kind===3?span/1.409:Math.max(1,Math.round(span/1.44));
    for(const [j,level] of q.floor.entries()){
      const [,sill,window,head,top]=level;
      sheet(skin,f,window-.052,head+.032,-span/2,span/2,0,u,j+.079,u+bays,j+.942);
      if(kind!==5){
        const lo=sill-.362,hi=window;
        sheet(white,f,lo,hi,-span/2,span/2,.052);
        // Cap the exposed sill horizontally. The returned underside reads
        // as a fine silver line even when the round bay is backlit.
        const l=-span/2,r=span/2;
        white.quad(f(l,hi,.144),f(r,hi,.144),f(r,hi,-.034),f(l,hi,-.034));
        trim.quad(f(l,lo,-.034),f(r,lo,-.034),f(r,lo,.069),f(l,lo,.069));
        if(kind===1||kind===2)edgeStrip(trim,f,span,sill+.281,.129,.067,.066);
      } else {
        edgeStrip(white,f,span,(window+sill)/2,.018,.171,window-sill);
        edgeStrip(white,f,span,(top+head)/2,.018,.151,top-head);
      }
    }
    u+=bays;
  }
  whiteCores(k,q);
}
function site(key:keyof typeof mansion, name:string,seed:number) {
  return (lots:Lot,material:MaterialFactory)=>{
    const q=mansion[key];
    const k=apartments('Skyline Mansion '+name,q.at as Point,lots,material);
    entrance(k,q.hall);
    housing(k,q.shell,seed);
    mansionRoof(k,q.roof);
    return k.build();
  };
}
export const mansionWest=site('west','northwest',5);
export const mansionSouth=site('south','south',13);
export const mansionEast=site('east','northeast',23);
