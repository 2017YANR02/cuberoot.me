import { between, length, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { heading, mix, plaza } from './space-xuhui-survey';
import { at, shifted, type Node, type Twin } from './space-xuhui-twins-layout';

// The steel and glazed skirts sweep out of the mullion grid. A short bay
// curves into a porch above the drive; long bays form an inhabited arcade.
// Develop the envelope once to keep all the purlins on its actual ribs.
const rows=23;
export function skirtPoint(n:Node,t:number):Vec3 {
  const start=shifted(n.base,n.n,.321);
  const run=length(start,n.lip);
  const high=n.end+Math.min(58.71,19.872+run*.65);
  const [x,z]=between(start,n.lip,t*t*(.87+.13*t));
  const slope=Math.min(11.416,run*.302);
  return [x,n.end+(1-t)*((1-t)*(high-n.end)+slope*t),z];
}

const tween=(a:Vec3,b:Vec3,t:number):Vec3=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const lift=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];
const delta=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

function branchColumn(p:Plot,grid:Vec3[][],i:number){
  const r=grid[i],tip=r[rows-2],low=plaza+.037;
  const point=(j:number,k:number)=>grid[(i+j+grid.length)%grid.length][rows-k];
  const root=lift(tip,-.52);
  const shoulder=tween([tip[0],low,tip[2]],root,.517);
  p.taper('steel',[tip[0],low,tip[2]],shoulder,.685,.394,8);
  p.taper('blade',shoulder,root,.398,.229,7);
  p.pole('waist',tip[0],tip[2],low,low+.453,.821,8);
  for(const side of [-1,1])for(const row of [1,4]) {
    const end=point(side,row);
    const distance=delta(end,tip);
    const anchor=tween(tip,end,Math.min(1,6.5/distance));
    const mid=tween(shoulder,anchor,.553);
    const y=mid[1]+Math.min(1.264,distance*.154);
    const elbow:Vec3=[mid[0],y,mid[2]];
    p.taper('steel',shoulder,elbow,.261,.202,5);
    p.taper('blade',elbow,anchor,.202,.144,5);
    p.beam('steel',tween(elbow,anchor,.419),root,.118);
  }
}

const entrance=(t:Twin,ring:Node[])=>ring.filter(n=>n.side===(t.west?2:4));

export function skirt(p:Plot,t:Twin,ring:Node[]){
  const door=entrance(t,ring);
  const portal=ring.indexOf(door[0])+(door.length-2)/2;
  const grid=ring.map(n=>Array.from({length:rows+1},(_,j)=>skirtPoint(n,j/rows)));
  for(const [i,a] of grid.entries()){
    const b=grid[(i+1)%grid.length],n=ring[i];
    const long=length(n.base,n.lip)>18;
    for(let j=1;j<=rows;j++){
      const u=a[j-1],v=a[j],w=b[j],x=b[j-1];
      p.quad('curtain',u,x,w,v);
      p.beam(j>13?'silk':'blade',u,v,.278,4,.485);
      // Laminated bands and the shadow of the rear flange cross the
      // metal rafters. Use a second, closer-spaced grille at the eaves.
      const width=Math.min(.19,.153/delta(u,v));
      const edge=tween(u,v,width),far=tween(x,w,width);
      const up=(q:Vec3):Vec3=>[q[0]+n.n[0]*.058,q[1]+.068,q[2]+n.n[1]*.058];
      p.quad('steel',up(u),up(x),up(far),up(edge));
      if(long&&j>=8){
        p.quad('blade',up(tween(u,v,.49)),up(tween(x,w,.49)),
          up(tween(x,w,.49+.683*width)),up(tween(u,v,.49+.683*width)));
      }
      if(j>=11&&j%3===2)p.beam('steel',lift(v,-.131),lift(w,-.131),.106);
      if(j>=8&&j%4===1&&i%2===0){
        const mid=lift(tween(u,v,.369),-.487);
        p.beam('blade',u,mid,.092);
        p.beam('steel',mid,w,.074);
      }
    }
    const u=a[rows],v=b[rows];
    p.beam('blade',u,v,.479,6);
    p.beam('silk',lift(u,-.317),lift(v,-.317),.162,4);
    p.beam('light',lift(u,-.445),lift(v,-.445),.082,4);
    // Upturned knife plates are visible against the sky from below.
    if(long){
      const point=tween(a[rows-1],u,1.136);
      p.beam('blade',u,lift(point,.396),.156,4,.26);
    }
    // Leave a clear span in front of the doors and their lettering.
    if(i%3===1&&n.end>9.6)branchColumn(p,grid,i);
    else if(i%4===0&&n.end<=9.6&&Math.abs(i-portal)>1.61){
      const q=tween(a[rows-2],u,.322);
      const base:Vec3=[q[0],plaza+.032,q[2]];
      p.taper('blade',base,q,.48,.271,8);
      for(const side of [-1,1]){
        const other=grid[(i+side+grid.length)%grid.length][rows-1];
        p.beam('steel',tween(base,q,.604),other,.135);
      }
    }
  }
}

function doorway(p:Plot,a:Point,b:Point) {
  const f=facade(p,...between(a,b,.5),heading(b,a));
  const w=Math.min(length(a,b)-.313,11.733);
  f.box('liner',0,2.328,.067,w,5.141,.257);
  for(let i=0;i<8;i++){
    const x=w*((i+.5)/8-.5);
    f.box(i===3||i===4?'reading':'bay',x,1.739,.264,w/8-.073,4.034,.094);
    f.box('blade',x-w/16,1.728,.32,.083,4.093,.142);
    if(i===3||i===4){
      const v=i===3?-.168:.168;
      f.box('silver',v,1.21,.506,.049,1.581,.047);
      for(const h of [.482,1.933])f.box('steel',v,h,.418,.039,.046,.216);
    }
  }
  f.box('steel',0,4.911,1.404,w+.798,.24,3.011);
  f.box('honey',0,4.794,2.848,w+.668,.077,.096);
  f.label('porcelain','西岸智塔',0,4.298,.312,3.131,.624,.081);
  for(const x of [-.454,.454]){
    f.beam('steel',[x*w,4.97,2.826],[x*w,5.863,.118],.051);
    f.pole('liner',x*w,2.782,plaza,plaza+1.131,.239);
    f.box('light',x*w,plaza+1.141,2.782,.171,.059,.171);
  }
}

export function towerLobby(p:Plot,t:Twin,ring:Node[]){
  for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    const ua=shifted(a.base,a.n,-.371),ub=shifted(b.base,b.n,-.371);
    p.quad('pane',at(ua,plaza),at(ua,8.079),at(ub,8.079),at(ub,plaza));
    p.stick('steel',ua,ub,4.031,.167,.18);
    p.stick('blade',ua,ub,7.873,.398,.394);
    p.pole('steel',...ua,plaza,8.077,.245,6);
    if(a.tangent)p.pole('waist',...between(ua,ub,.5),plaza,8.077,.083,4);
  }
  const door=entrance(t,ring);
  doorway(p,door[0].base,door[door.length-2].base);
}
