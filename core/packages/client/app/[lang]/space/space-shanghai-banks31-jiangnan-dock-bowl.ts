import { BufferGeometry, Float32BufferAttribute, ShapeGeometry } from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bankSurface, bowlBase, bowlForms, bowlTop, deckOutline, radius, rimInset,
  skateBanks, skateFloor, transition, type Bank, type BowlForm } from './space-shanghai-banks31-jiangnan-dock-skate-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Roll continuously through the bowl lips. An indexed mesh preserves
// the smooth normals across the curved concrete and under the coping.
// https://m.thepaper.cn/newsDetail_forward_14938785
// https://www.sohu.com/a/483941084_121124692
function basin(k:Landscape,b:BowlForm,concrete:Members) {
  const {g,track}=k;
  const xyz:number[]=[],st:number[]=[],indices:number[]=[];
  const outer:Plan=[],inner:Plan=[];
  const count=112,rings=13;
  for(let j=0;j<=rings;j++) {
    const t=j/rings, y=transition(b.floor,t);
    for(let i=0;i<count;i++) {
      const theta=2*Math.PI*i/count,r=radius(b,theta)-t*b.run;
      const x=b.x+r*Math.cos(theta),z=b.z+r*Math.sin(theta);
      xyz.push(x,y,z);
      st.push(x,z);
      if(!j)outer.push([x,z]);
      if(j===rings)inner.push([x,z]);
      else {
        const a=j*count+i,d=j*count+(i+1)%count;
        indices.push(a,a+count,d+count,a,d+count,d);
      }
    }
  }
  const wall=new BufferGeometry();
  wall.setAttribute('position',new Float32BufferAttribute(xyz,3));
  wall.setAttribute('uv',new Float32BufferAttribute(st,2));
  wall.setIndex(indices);
  wall.computeVertexNormals();
  g.add(wall,concrete.material);
  k.fill(concrete,inner,b.floor);
  track.chain(outer.map(([x,z]):Vec3=>[x,bowlTop+.016,z]),.085,5,true);
  return outer;
}

export function bowls(k:Landscape,concrete:Members) {
  const holes=bowlForms.map(form=>basin(k,form,concrete));
  const points=deckOutline(rimInset);
  const lid=new ShapeGeometry(shanghaiShape({points,holes})).rotateX(-Math.PI/2);
  k.g.add(lid,concrete.material,[0,bowlTop,0]);
  const at=([x,z]:Point,y:number):Vec3=>[x,y,z];
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    const l=at(points[i],bowlTop),r=at(points[j],bowlTop);
    concrete.quad(at(bowlBase[i],skateFloor),l,r,at(bowlBase[j],skateFloor));
    k.granite.strut(l,r,.064);
  }
}

function bank(k:Landscape,b:Bank,concrete:Members,amber:Members) {
  const {box,steel,track}=k;
  const {x,z,w,d,up,down,steps}=b;
  const a=z-d/2,e=z+d/2;
  const high=skateFloor+b.rise;
  // A side panel only needs one triangle at a flush approach.
  function end(at:number,sign:number) {
    const l=x-sign*w/2,r=x+sign*w/2;
    amber.quad([l,skateFloor,at],[r,skateFloor,at],[r,high,at],[l,high,at]);
  }
  if(!up)end(a,-1);
  if(!down)end(e,1);
  const rows=[a];
  if(up)rows.push(a+up);
  if(down)rows.push(e-down);
  rows.push(e);
  for(let i=1;i<rows.length;i++) {
    const lo=rows[i-1],hi=rows[i],mid=(lo+hi)/2;
    const rise=up&&i===1,fall=down&&i===rows.length-1;
    if(steps&&(rise||fall)) {
      const span=(hi-lo)/steps;
      for(let j=0;j<steps;j++) {
        const v=lo+(j+.5)*span,h=bankSurface(b,v);
        box(k.granite,x,(h-.034)/2,v,w,h+.034,span-.004);
        box(amber,x,h-.027,v+(rise?-1:1)*(span/2-.039),w+.031,.062,.081);
      }
      const u=x+.034;
      const q:Vec3=[u,(rise?skateFloor:high)+.856,lo];
      const r:Vec3=[u,(rise?high:skateFloor)+.856,hi];
      steel.strut(q,r,.069,7);
      for(const [u,h,v] of [q,r]) {
        steel.strut([u,h-.869,v],[u,h,v],.063,6);
        steel.strut([u,h,v],[u,h,v+(v===lo?-.639:.639)],.069,7);
      }
      continue;
    }
    const bottom=(u:number,v:number):Vec3=>[u,skateFloor,v];
    const y=rise?skateFloor:high,t=fall?skateFloor:high;
    const l=x-w/2,r=x+w/2;
    concrete.quad([l,y,lo],[l,t,hi],[r,t,hi],[r,y,lo],0,0,w,hi-lo);
    for(const s of signs) {
      const u=x+s*w/2,p:Vec3=[u,s<0?y:t,s<0?lo:hi],q:Vec3=[u,s<0?t:y,s<0?hi:lo];
      const left=bottom(u,p[2]),right=bottom(u,q[2]);
      if(p[1]>skateFloor)amber.triangle(left,q,p);
      if(q[1]>skateFloor)amber.triangle(left,right,q);
      track.strut(p,q,.077,4,.107);
      if(!rise&&!fall&&w>4)box(k.granite,u,.176,mid,.079,.328,hi-lo);
    }
  }
}

export function street(k:Landscape,concrete:Members,amber:Members) {
  for(const b of skateBanks)bank(k,b,concrete,amber);
  for(const [x,z,long] of [[62.792,87.32,6.361],[66.596,101.997,5.879],[69.336,81.577,3.856],[77.608,102.017,3.443]]) {
    const a=z-long/2,b=z+long/2;
    k.steel.strut([x,.686,a],[x,.686,b],.091,7);
    for(const v of [a+.28,z,b-.28]) {
      k.steel.strut([x,.041,v],[x,.684,v],.068,6);
      k.box(k.steel,x,.061,v,.301,.098,.21);
    }
  }
}
