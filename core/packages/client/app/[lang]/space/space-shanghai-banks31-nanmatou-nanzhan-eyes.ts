import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import {
  arcCourse, gardenLink, landingY, leafNorth, leafSlices, leafSouth,
  type Course, type Crescent,
} from './space-shanghai-banks31-nanmatou-nanzhan-eye-plan';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function curve(path:Plan,t:number) {
  const i=Math.max(0,Math.min(leafSlices-1,Math.floor(t)));
  return between(path[i],path[i+1],t-i);
}

function surface(p:Plot,course:Course) {
  const {at,height}=course;
  const pos=([u,v]:Point,y:number):Vec3=>{
    const [x,z]=at(u,v);
    return [x,y,z];
  };
  const vertex=(q:Point,level:number,extra=0)=>pos(q,level<0?pavementBottom:height(q[0],level)+extra);
  function skirt(a:Point,b:Point,level:number,lower:number) {
    const a0=vertex(a,lower),a1=vertex(a,level),b0=vertex(b,lower),b1=vertex(b,level);
    // Adjacent levels coincide at each tip. Collapse the return at that
    // station to a single triangle instead of a zero-area second face.
    if (a1[1]===a0[1]) p.tri('curb',a0,b0,b1);
    else if (b1[1]===b0[1]) p.tri('curb',a0,b0,a1);
    else p.quad('curb',a0,b0,b1,a1);
  }
  return {pos,vertex,skirt};
}

function gardenSteps(p:Plot,course:Course,south:boolean) {
  const {steps}=course;
  const {vertex,skirt}=surface(p,course);
  for (const [i,{edge,next,level}] of steps.entries()) {
    const mat=i===4?'red-pavers':i<4?(south?'meadow':'verge'):'turf';
    for (let j=0;j<leafSlices;j++) {
      const a=edge[j],b=edge[j+1],c=next[j+1],d=next[j];
      p.quad(mat,vertex(a,level),vertex(b,level),vertex(c,level),vertex(d,level));
      if (i<=4) skirt(a,b,level,level-1);
      if (i>=4) skirt(c,d,level,level-1);
      // Keep the four pale treads distinct on the river side. The
      // inner face returns to grass with a narrower dark edging.
      const show=i<=4||i===8;
      if(show) {
        const width=(i===4?.11:.083)*(j&&j<leafSlices-1?1:.49);
        p.beam(i===4?'bronze-edge':'curb',vertex(a,level,-.018),vertex(b,level,-.018),width,4);
      }
      if(i===4) {
        p.beam('curb',vertex(c,level,-.024),vertex(d,level,-.024),.103,4);
        if(j>0) p.beam('lip',vertex(a,level,.003),vertex(d,level,.003),.027,4);
        const u=between(a,d,.772),v=between(b,c,.772);
        p.beam('bronze-edge',vertex(u,level,.012),vertex(v,level,.012),.034,4);
      }
    }
    skirt(next[0],edge[0],level,-1);
    skirt(edge[leafSlices],next[leafSlices],level,-1);
  }
}

function stoneLink(p:Plot,course:Course) {
  const {steps}=course;
  const {vertex}=surface(p,course);
  for(let i=0;i<4;i++) {
    const {edge,next,level}=steps[i];
    const u=19.698-i*.489;
    const joints=Array.from({length:5},(_,j)=>{
      const t=u+.674*j;
      return {a:curve(edge,t),b:curve(next,t-.489)};
    });
    for(let j=1;j<joints.length;j++) {
      const {a,b}=joints[j-1],{a:c,b:d}=joints[j];
      p.quad('flags',vertex(a,level,.016),vertex(c,level,.016),
        vertex(d,level,.016),vertex(b,level,.016));
      p.beam('lip',vertex(b,level,.024),vertex(a,level,.024),.021,4);
    }
  }
  p.slab('flags',gardenLink.map(v=>course.at(...v)),pavementBottom,landingY);
  const [,b,c,d]=gardenLink;
  for(let j=1;j<6;j++) {
    const a=between(b,c,j/6),e=between(gardenLink[0],d,j/6);
    p.stick('lip',course.at(...a),course.at(...e),landingY+.002,.026,.016);
  }
}

function leafSite(spec:Crescent):ShanghaiSite {
  return {
    key:spec.key,ways:[],requires:[cycleShop],
    build(_lots,material,font) {
      const course=arcCourse(spec);
      const {at,bands,height,steps}=course;
      const p=new Plot(material,font,...at(spec.length/2,0),
        spec.south?'Nanzhan south grass steps':'Nanzhan north grass steps');
      const {plants}=parkEdge(p,spec.axis);
      p.surface('meadow','turf',0x647f3f,.028,.902,.021);
      p.surface('red-pavers','pavers',0x994b36,.071,.769,.042);
      p.paint('bronze-edge',0x7b5235,.21,.519,.049);
      gardenSteps(p,course,spec.south);
      if(!spec.south) stoneLink(p,course);

      // Retain the open flight on the west side and the whole red crest.
      // Plant the low eastern tiers with small clusters rather than a wall.
      for (const band of [0,6,7,8]) {
        for(let j=0;j<51;j++) {
          const t=2.07+j*.508+p.random()*.374;
          if (band===0&&(j%4!==0||(!spec.south&&t>17&&t<23))) continue;
          if (band>0&&t>14&&t<19) continue;
          const a=curve(bands[band],t),b=curve(bands[band+1],t);
          const q=between(a,b,.211+p.random()*.55),[x,z]=at(...q);
          const y=height(q[0],steps[band].level)-.036;
          const heightScale=Math.sin(Math.PI*t/leafSlices);
          const w=.414+heightScale*(.247+p.random()*.765);
          if (band===8&&j%4===0) plants.bush(x,y,z,w*.87,.431+heightScale*.325,j%3===0);
          else {
            const tile=band<7?leaf.blade:j%3?leaf.privet:leaf.silver;
            plants.tuft(tile,x,y,z,w,.153+heightScale*(.192+p.random()*.33),4,.093);
            if(band===7&&j%5===0)
              plants.tuft(spec.south?leaf.verbena:leaf.pink,x,y,z,w*.97,.216+heightScale*.468,3,.141);
          }
        }
      }
      plants.flush();
      return p.finish();
    },
  };
}

export const eyeNorth=leafSite(leafNorth),eyeSouth=leafSite(leafSouth);
