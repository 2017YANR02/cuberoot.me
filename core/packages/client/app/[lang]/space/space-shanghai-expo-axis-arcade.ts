import type { Vec3 } from './space-state';
import { concourse, drum, grade, lift, lower, promenade, rect, tau } from './space-shanghai-expo-axis-kit';
import { doors } from './space-shanghai-expo-axis-plates';
import { strips, wells, type Gallery } from './space-shanghai-expo-axis-gallery';
import { profile, valleys } from './space-shanghai-expo-axis-sun';

// Side streets, the airier walk at street level and the two underground
// galleries all retain a direct view into the six glazed daylight wells.
function inside(t:number) {return strips.some(([a,b])=>t>a+.1&&t<b-.1);}
function clear(x:number,z:number,margin:number) {
  return valleys.every(v=>Math.hypot(x-v.x,z-(v.z+v.shift))>margin+Math.max(v.bx,v.bz)+5.81)
    && Math.hypot(x,z-519)>16.4+margin;
}
function lights(k:Gallery,level:number) {
  const {m}=k;
  const upper=level===grade?promenade:level===lower?concourse:grade;
  const bottom=upper-(level===grade?.432:level===lower?.42:.357);
  for (const hand of [-1,1]) {
    const x=hand*18.78;
    for(let j=0;j<47;j++) {
      const z=8.18+18.59*j;
      if(!clear(x,z,.96)||doors.some(a=>Math.abs(a-z)<5.87))continue;
      const gap=!inside(z);
      if(gap&&level===grade)continue;
      const top=gap&&level===concourse?-.961:bottom;
      drum(m.tile,x,z,[[level,.556],[level+.399,.431]],7);
      drum(m.pearl,x,z,[[level+.393,.413],[top-.681,.413],[top,.819]],7);
      drum(m.bronze,x,z,[[top-.773,.435],[top-.669,.421]],7);
      drum(m.warm,x,z,[[top-.886,.426],[top-.774,.431]],7);
    }
    for(let i=0;i<74;i++){
      const z=4.75+i*11.8;
      const u=hand*(level===lower?13.41:12.194);
      const n=z-3.811,s=z+3.811;
      if(!clear(u,z,4.53)||inside(n)!==inside(s))continue;
      if(level===grade&&!inside(z)) continue;
      const top=!inside(z)&&level===concourse?-.968:bottom;
      const y=top-.096;
      rect(m.bronze,u,y,z,.46,.194,s-n,'none');
      m.warm.quad([u-.197,y-.094,n],[u+.197,y-.094,n],[u+.197,y-.094,s],[u-.197,y-.094,s]);
      if(i%4===1){
        for(const sign of [-1,1]){
          const xo=u+sign*.622;
          m.light.strut([xo,y-.027,z-1.588],[xo,y-.027,z+1.588],.106,4,.182);
        }
      }
    }
  }
}

function seats({m}:Gallery,x:number,y:number,z:number,angle:number,seed:number) {
  const at=(u:number,v:number,w:number):Vec3=>[
    x+u*Math.cos(angle)+w*Math.sin(angle),y+v,z+w*Math.cos(angle)-u*Math.sin(angle)];
  for(const d of [-1,1]) {
    m.dark.strut(at(d*1.335,0,0),at(d*1.335,.406,0),.286,4,.649);
  }
  for(let j=0;j<4;j++) {
    const q=(j-1.5)*.169;
    m.timber.strut(at(-1.734,.445,q),at(1.734,.445,q),.156,4,.081);
  }
  for(const d of [-1,1]){
    const c=at(1.129*d,.44,.294),b=at(1.129*d,.884,.319);
    m.bronze.strut(c,b,.054);
  }
  const mat=seed%3===0?m.ink:seed%2?m.gold:m.scarlet;
  m.timber.strut(at(-1.659,.826,.311),at(1.659,.826,.311),.074,4,.216);
  mat.quad(at(-1.661,.712,.27),at(-1.661,.92,.27),at(1.661,.92,.27),at(1.661,.712,.27));
}

function basementCourts(k:Gallery) {
  const {m}=k;
  for (const [i,v] of valleys.entries()){
    const q=profile(v,0),x=q.x,z=q.z;
    const at=(a:number,y:number,dist:number):Vec3=>[x+(q.rx+dist)*Math.cos(a),y,z+(q.rz+dist)*Math.sin(a)];
    const arc=(y:number,offset:number)=>Array.from({length:28},(_,j)=>at(j*tau/28,y,offset));
    const edge=arc(lower+.03,.59),top=arc(lower+.224,.53),inner=arc(lower+.224,-.16);
    for(let j=0;j<edge.length;j++) {
      const k=(j+1)%edge.length;
      m.dark.quad(lift(edge[j],-.034),top[j],top[k],lift(edge[k],-.034));
      m.trim.quad(top[j],inner[j],inner[k],top[k]);
    }
    m.cyan.chain(arc(lower+.135,.636),.059,3,true);
    // An unobstructed outside wall behind the off-centre wells.
    const angles=i===5?[3.48,4.998,5.94]:v.x<-5?[-1.194,.453,1.23]:v.x>5?[2.13,3.63,4.331]:[2.447,.774,3.725,5.539];
    for(const a of angles){
      const [u,h,p]=at(a,lower,2.175);
      seats(k,u,h,p,-a+Math.PI*.5,i);
    }
  }
  for(const y of [grade,concourse,promenade]){
    const drop=y===grade?.357:y===promenade?.432:.42;
    for(const hole of wells(y)){
      const cx=(hole[0][0]+hole[hole.length/2][0])*.5,cz=hole[0][1];
      const ring=(v:number,f:number)=>hole.map(([x,z]):Vec3=>[cx+(x-cx)*f,y-drop+v,cz+(z-cz)*f]);
      const upper=ring(.137,.994),edge=ring(-.06,.994),outer=ring(-.065,1.013);
      for(let j=0;j<hole.length;j++) {
        const h=(j+1)%hole.length;
        m.bronze.quad(upper[j],edge[j],edge[h],upper[h]);
        m.warm.quad(edge[j],outer[j],outer[h],edge[h]);
      }
    }
  }
}
function ceilingBands(k:Gallery){
  const {m}=k;
  for(const y of [concourse,lower]) {
    for(let i=1;i<strips.length;i++) {
      const z1=strips[i-1][1],z2=strips[i][0];
      const count=Math.floor((z2-z1)/6.81);
      const top=y===concourse?-.959:concourse-.419;
      for(let j=0;j<count;j++) {
        const z=z1+(j+.5)*(z2-z1)/count;
        rect(m.pearl,0,top-.133,z,45,.279,.78,'none');
        m.tile.quad([-22.5,top-.28,z-.401],[22.5,top-.28,z-.401],[22.5,top-.28,z+.401],[-22.5,top-.28,z+.401],-22.5,z,22.5,z+.78);
        for(const sign of [-1,1]) {
          const x=sign*6.118;
          m.warm.strut([x,top-.289,z],[x+sign*7.31,top-.289,z],.206,4,.036);
        }
      }
    }
  }
}
export function galleryDetail(k:Gallery) {
  lights(k,lower);
  lights(k,concourse);
  lights(k,grade);
  basementCourts(k);
  ceilingBands(k);
}
