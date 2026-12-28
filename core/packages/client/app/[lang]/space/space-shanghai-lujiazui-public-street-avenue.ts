import * as THREE from 'three';
import { front, length, panel, wall, type Plan, type Point } from './space-shanghai-block';
import { at, B2, span, type AvenueKit } from './space-shanghai-lujiazui-public-street-kit';
import { lobbyFrame, suspended } from './space-shanghai-lujiazui-public-street-fixtures';
import { alignment, along, toward, type Section } from './space-shanghai-lujiazui-public-street-route';
import { shell, reveal } from './space-shanghai-lujiazui-public-street-shell';

// Low oval pendants are cut through, so that the grey ceiling lattice
// remains visible between the lenses. The smaller pores follow the two
// outer white coves, adapted from the plane-tree canopy in the design.
function leaf(q:Section,u:number,d:number,rx:number,rz:number,turn:number,n:number):Plan {
  const c=Math.cos(turn),s=Math.sin(turn);
  return Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n, r=1+.112*Math.cos(3*a+q.index);
    const x=r*rx*Math.cos(a),z=r*rz*Math.sin(a);
    const [X,,Z]=toward(q,d+x*c-z*s,u+x*s+z*c,0);
    return [X,Z];
  });
}
function ceiling(k:AvenueKit,q:Section) {
  const {skin,beam,m}=k;
  const y=B2+q.h;
  if(q.k<.999) return;
  if(q.index%3===0) {
    for(const side of [-1,1]) for(const j of [-1,0,1]) {
      const w=q.width-1.18;
      const inset=q.shell+q.mid*side+.345;
      const t=.51+.304*Math.sin(q.s*1.172+4*j+side);
      const u=side*(inset+t*(w-inset));
      const r=.239+.112*Math.cos(q.s*.325+2*j);
      skin(m.canopy,leaf(q,u,j*.85,r,r*.49,q.s,9),y-.023,true);
    }
  }
  if(q.index%9===0) {
    const r=.86+.133*Math.cos(q.s*.521);
    const outer=leaf(q,q.mid,0,1.39*r,.91*r,.273,26);
    const holes:Plan[]=[];
    for(const [i,j] of [[-.76,-.09],[-.44,.329],[.11,.371],[.52,.034],[.815,.183],[-.244,-.237],[.277,-.411]]) {
      const size=.083+.05*Math.cos(i*4+j*6);
      holes.push(leaf(q,q.mid+j*r,i*r,size,size*.87,1,8));
    }
    skin(m.tile,outer,y-.334,true,holes);
    wall(k.g,outer,y-.334,y-.275,m.nickel);
    for(const hole of holes) wall(k.g,hole.slice().reverse(),y-.334,y-.275,m.slate);
    for(const d of [-.68,.681]) beam(m.nickel,toward(q,d,q.mid,-.275+q.h),toward(q,d,q.mid,.077+q.h),.018);
  }
  if(q.index%4===0) for(const t of [-.673,.624]) {
    const x=q.mid+t*q.shell;
    beam(m.lamp,q.face(x,q.h+.012),q.face(x,q.h+.047),.103,.103,true);
  }
}

function pier(k:AvenueKit,q:Section) {
  const {g,m,beam}=k,[x,z]=along(q,q.width*.563);
  const profile:Point[]=[[.69,.161],[.691,2.363],[.71,2.723],[.791,3.289],
    [.912,3.722],[1.129,4.19],[1.377,4.54],[1.772,4.882],[2.17,5.091],[2.66,q.h]];
  const shaft=new THREE.LatheGeometry(profile.map(point=>new THREE.Vector2(...point)),22);
  g.add(shaft,m.plaster,[x,B2,z]);
  for(const [r,y,h,mat] of [[.732,0,.104,m.nickel],[.723,.104,.148,m.halo],[.719,.148,.21,m.mirror]] as const) {
    g.add(new THREE.CylinderGeometry(r,r,h-y,22,1,true),mat,[x,B2+(y+h)/2,z]);
  }
  beam(m.halo,[x,B2+.195,z],[x,B2+.204,z],1.396,1.396,true);
}

function exhibition(k:AvenueKit,q:Section) {
  const {g,m}=k;
  const [bottom,top]=reveal(q);
  const cx=-q.width-.058, y=B2+(top+bottom)/2;
  const endpoint=(d:number):Point=>{
    const [x,,z]=toward(q,d,cx,0);
    return [x,z];
  };
  const face=span(endpoint(-.52),endpoint(.52));
  panel(g,face,[.953,.466,.044],[0,y,.015],m.bronze);
  panel(g,face,[.916,.432,.021],[0,y,.044],m.blue[q.index%4]);
  for(let i=0;i<8;i++) {
    const h=.043+.179*Math.sin(q.index+1.79*i)**2;
    panel(g,face,[.096,h,.007],[(i-3.5)*.106,y-.126+h/2,.063],i===5?m.nacre:m.canopy);
  }
  panel(g,face,[.916,.071,.009],[0,y-.171,.064],m.blue[0]);
  panel(g,face,[.314,.027,.009],[0,y+.213,.072],m.lamp);
}

// A glazed retail threshold on the inside of the turn. It ends at the
// lobby's own doors, with no assumed link to the observation deck queue.
function towerLobby(k:AvenueKit,path:Section[]) {
  const {m,edge,line,skin}=k;
  const first=path[0],last=path[path.length-1];
  const opening=path.map(q=>along(q,q.width));
  const a=along(first,first.width+5.44), b=along(last,last.width+5.44);
  const outline=[...opening,b,a];
  const h=first.h-.841, y=B2+h;
  skin(m.pearl,outline,B2);
  skin(m.plaster,outline,y,true);
  for(const [start,end] of [[opening[0],a],[opening[opening.length-1],b]]) {
    edge(m.tile,start,end,B2,y,.184);
    line(m.nickel,start,end,B2+.123,.216,.246);
  }
  lobbyFrame(k,front(a,b),B2,length(a,b),h,true);
  const mid=path[Math.floor(path.length/2)];
  const f=front(along(first,first.width+1.25),along(last,last.width+1.25));
  suspended(k,f,B2+3.162,y,'上海中心','Shanghai Tower','B2');
  for(const v of [2.77,4.24]) line(m.halo,along(first,first.width+v),along(last,last.width+v),y-.061,.157,.083);
  for(const x of [-2,2]) k.beam(m.slate,toward(mid,x,mid.width+.19,.003),toward(mid,x,mid.width+2.36,.003),.089,.006);
}

function terminal(k:AvenueKit,end:Section) {
  const {m,beam,line}=k;
  const f=front(along(end,end.width),along(end,-end.width));
  // This passage is documented as closed to the public. A physical
  // partition stops at Shanghai Tower's east end, before Dongtai Road.
  lobbyFrame(k,f,B2,end.width*2,end.h,true);
  for(let i=0;i<6;i++) {
    const p=along(end,end.width*(i/2.5-1));
    beam(m.nickel,at(p,B2),at(p,B2+end.h),.116);
  }
  const belt=(u:number):Point=>{const [x,,z]=toward(end,-2.16,u,0);return [x,z];};
  for(const u of [-3,-1,1,3]) {
    const p=belt(u);
    beam(m.mirror,at(p,B2+.018),at(p,B2+.952),.052,.052,true);
    beam(m.graphite,at(p,B2+.862),at(p,B2+.956),.083,.083,true);
    beam(m.mirror,at(p,B2),at(p,B2+.038),.318,.318,true);
  }
  line(m.graphite,belt(-3),belt(3),B2+.901,.034,.067);
}

export function publicAvenue(k:AvenueKit) {
  const path=alignment();
  const start=path.findIndex(q=>q.face(0,0)[0]>109.55);
  const end=path.findIndex(q=>q.face(0,0)[0]>119.8);
  shell(k,path,start,end);
  towerLobby(k,path.slice(start,end+1));
  terminal(k,path[path.length-1]);
  for(const q of path) {
    if(q.index>1 && q.index<path.length-2) ceiling(k,q);
    if(q.index>62&&q.index%5===0&&q.index<path.length-2) exhibition(k,q);
  }
  for(const x of [157.6,174.4,190.3,220.1,236.2,252.3,265.1]) {
    const q=path.find(p=>p.face(0,0)[0]>=x-90)!;
    pier(k,q);
  }
}

