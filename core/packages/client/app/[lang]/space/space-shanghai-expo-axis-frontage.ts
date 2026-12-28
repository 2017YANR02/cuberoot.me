import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { galleryRuns, strips, type Gallery } from './space-shanghai-expo-axis-gallery';
import { concourse, grade, lower, promenade, rect } from './space-shanghai-expo-axis-kit';
import { doors } from './space-shanghai-expo-axis-plates';

const outer=34.35;
const nextFloor=(y:number)=>y===lower?concourse:y===concourse?grade:promenade;
const windowFace=(y:number,z:number,zone:number)=>{
  // The two offset valleys constrict one side of the street. Pull the
  // shop fronts back at both and open the circulation at the water court.
  const clear=zone===1||z>572&&z<647;
  const depth=clear ? 27.88 : zone===2 ? 23.9 : 24.9;
  return depth+.48*Math.cos(z*.063)+(y===lower?.52:0);
};

function strip(k:Gallery,hand:number,y:number,n:number,s:number,zone:number) {
  const {m}=k;
  const outside=y===lower?43.81:outer;
  const width=s-n, count=Math.max(1,Math.round(width/(y===lower?16:13.2)));
  const underStreet=y===concourse&&!strips.some(([lo,hi])=>n>lo&&s<hi);
  const top=underStreet?-.959:nextFloor(y)-(y===lower?.42:y===grade?.432:.357);
  const lit=y===grade?y+3.98:y+3.44;
  let previous=0;
  const coords=(z:number,v:number,inset=0):Vec3=>[hand*(windowFace(y,z,zone)+inset),v,z];
  const st=(z:number,v:number,offset=0):Vec3=>[hand*(outside+offset),v,z];
  for(let j=0;j<count;j++) {
    const a=n+width*j/count,b=n+width*(j+1)/count, size=b-a;
    const style=(j+Math.floor(n/10)+zone*3+hand+(y===grade?1:3))%6;
    const recess=style===1||style===4?.64:style%2?.27:.075;
    const side=style===1?m.bronze:style===2?m.tile:style===3?m.timber:style===5?m.pearl:m.ink;
    const facade=style%2?m.table:m.shop;
    const single=(exterior:boolean)=>{
      const at=exterior?st:coords;
      const sign=exterior?-1:1, offset=(exterior?.128:recess)*sign;
      const plane=(part:Members,inner:number,y0:number,y1:number,u=a,v=b)=>{
        const p=at(u,y0,inner),q=at(v,y0,inner),h=at(v,y1,inner),g=at(u,y1,inner);
        if(hand*sign>0)part.quad(p,q,h,g,u,y0,v,y1);
        else part.quad(q,p,g,h,v,y0,u,y1);
      };
      const cap=(part:Members,level:number,from:number,to:number)=>{
        part.quad(at(a,level,from),at(b,level,from),at(b,level,to),at(a,level,to),a,from,b,to);
      };
      plane(facade,offset,y+.124,lit);
      plane(m.dark,offset-sign*.035,y,y+.128);
      plane(side,0,lit,top);
      cap(side,lit,0,offset);
      cap(m.trim,y+.125,offset-sign*.056,offset);
      plane(style===4?m.cyan:style===3?m.light:m.warm,-.026*sign,lit+.065,lit+.137);
      plane(m.trim,-.017*sign,top-.098,top-.011);
      const panels=Math.max(2,Math.round(size/(exterior?2.92:2.244)));
      for(let i=1;i<panels;i++){
        const z=a+size*i/panels;
        plane(i===1&&style===2?m.bronze:m.metal,offset-.031*sign,y+.093,lit,z-.04,z+.04);
      }
      for (const z of [a,b]) {
        if((z===b&&j<count-1)||(z===a&&j>0&&exterior))continue;
        const start=z===a&&j>0?previous:0;
        if(Math.abs(offset-start)<.01) continue;
        const back=at(z,y,offset),edge=at(z,y,start);
        side.quad(edge,back,at(z,lit,offset),at(z,lit,start));
      }
      // Vertical reveals take light along the edge of the recessed glass.
      const post=(z:number)=>{
        const [x]=at(z,y);
        rect(style%2?m.bronze:m.pearl,x,(y+top)*.5,z,.253,top-y,.236,'none');
      };
      post(a);
      if(j===count-1)post(b);
      if(style===1||style===4){
        const [x]=at((a+b)*.5,y,-sign*.018);
        const h=(lit+top)*.5;
        const ink=style===1?m.warm:m.light;
        const height=top-lit;
        // Recessed lightboxes with an aluminium blade, without naming a tenant.
        rect(m.ink,x-sign*.046,h,(a+b)*.5,.089,height*.582,Math.min(size*.46,4.23));
        for(let j=0;j<3;j++){
          const span=.732+.182*j;
          const c=(a+b)*.5;
          plane(ink,-sign*.129,h+height*(j-1)*.114-.028,h+height*(j-1)*.114+.028,c-span,c+span);
        }
      }
    };
    single(false);
    if(y!==lower)single(true);
    previous=recess;
  }
  for(const z of [n,s]) {
    const a=coords(z,y),b=st(z,y),u=coords(z,top),v=st(z,top);
    const size=Math.abs(a[0]-b[0]),x=(a[0]+b[0])*.5;
    m.tile.quad(a,u,v,b,0,y,size,top);
    const sign=z===n?-1:1;
    const at=(t:number,h:number):Vec3=>[x+t,h,z+sign*.036];
    const w=size*.412;
    m.table.quad(at(-w,y+.28),at(-w,lit),at(w,lit),at(w,y+.28),n,0,n+w*2,lit-y-.28);
    const count=Math.round(w*2/1.5);
    for(let i=0;i<=count;i++) {
      const u=-w+i*w*2/count;
      m.trim.strut(at(u,y+.253),at(u,lit),.083);
    }
    m.warm.strut(at(-w,lit+.055),at(w,lit+.055),.073);
  }
}

function canopy(k:Gallery,hand:number,z:number,index:number) {
  const {m}=k;
  const x=hand*outer,span=10.92;
  const y=grade+4.71;
  rect(m.metal,x-hand*1.86,y,z,4.45,.844,span);
  rect(m.bronze,x+hand*.408,y+.402,z,.16,.117,span+.063);
  rect(m.warm,x+hand*.373,y-.416,z,.152,.096,span+.07);
  const entry=Math.abs(z-233)<1||Math.abs(z-715)<1;
  if (entry) {
    k.label('世博源',[x+hand*.395,y,z],-hand*Math.PI/2,2.56,.628);
    k.label('RIVER MALL',[x-hand*4.13,y,z],hand*Math.PI/2,4.36,.428);
  }
  for(const d of [-1,1]){
    const u=z+d*5.25;
    rect(m.trim,x+hand*.061,grade+2.136,u,.327,4.288,.261,'none');
    const place=(v:number,w:number):Vec3=>[x,v,z+w*d];
    m.glass.quad(place(grade,2.63),place(grade+4.26,2.63),place(grade+4.26,5.25),place(grade,5.25));
    m.trim.strut(place(grade,2.61),place(grade+4.271,2.61),.097);
    m.bronze.strut(place(grade+1.14,2.65),place(grade+1.14,5.187),.061);
    const lamp=index%2?m.light:m.warm;
    lamp.strut(place(grade+.036,5.03),place(y-.468,5.03),.068);
  }
  // Paired tie rods and clear canopy over the landing. Neither mullion
  // nor glazing enters the 5.2 m opening.
  for (let i=-2;i<=2;i++) {
    const v=z+i*2.217;
    const a:Vec3=[x,y-.18,v],b:Vec3=[x+hand*3.67,y-.64,v];
    m.trim.strut(a,b,.086,4,.143);
    m.trim.strut([x,y+.356,v],[x+hand*3.56,y-.625,v],.059);
    if(i<2)m.glass.quad(a,b,[b[0],b[1],v+2.212],[a[0],a[1],v+2.212]);
  }
}

export function frontage(k:Gallery,y:number) {
  const hall=y===grade;
  const runs=hall?galleryRuns:y===concourse?[
    [0,101],[101,168],[168,304],[304,350],[350,647],[647,690],[690,777],[777,875],
  ]:[[0,136],[138,326],[328,666],[668,794],[796,875]];
  for(const hand of [-1,1]) {
    for (const [segment,[left,right]] of runs.entries()){
      const zone=y===concourse?[0,0,1,1,2,2,3,4][segment]:segment;
      let from=left+1.8;
      const last=right-1.8;
      if(hall||y===concourse){
        for(const z of doors) {
          if(z<from+7.5||z>last-7.5)continue;
          strip(k,hand,y,from,z-5.28,zone);
          if(hall)canopy(k,hand,z,zone);
          from=z+5.28;
        }
      }
      strip(k,hand,y,from,last,zone);
    }
  }
}

export function riverPorch(k:Gallery) {
  const {m}=k;
  const top=promenade-.435;
  const z=-23.74;
  rect(m.ink,0,grade+4.526,z,15.6,1.478,.687);
  rect(m.bronze,0,grade+5.244,z,15.82,.144,.795);
  rect(m.warm,0,grade+3.804,z,15.61,.096,.788);
  k.label('世博源',[-3.482,grade+4.54,z-.362],Math.PI,4,.967);
  k.label('RIVER MALL',[2.12,grade+4.54,z-.362],Math.PI,5.68,.631);
  for(const sign of [-1,1]) {
    const x=sign*7.348;
    rect(m.trim,x,(top+grade)/2,z,.618,top-grade,.717,'none');
    rect(m.bronze,x-sign*.315,grade+1.94,z,.081,3.88,.62,'none');
    for(const v of [3.89,5.462,6.992]){
      m.trim.strut([sign*v,grade,z],[sign*v,grade+3.851,z],.091);
    }
    m.glass.quad([sign*3.875,grade,z],[sign*3.875,grade+3.83,z],[sign*7.043,grade+3.83,z],[sign*7.043,grade,z]);
    m.bronze.strut([sign*3.86,grade+1.12,z],[sign*7.063,grade+1.12,z],.077);
  }
}
