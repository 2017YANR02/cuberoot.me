import { block, front, panel, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// CCTN's site plan, ground plan and dusk aerial show a circular basin at
// the west arrival and two staggered rows of islands by the retail wing.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.openstreetmap.org/relation/14895239
const centre: Point = [-3060,8929];
const shop = front([-49.4,47.8],[-67.7,15.8]);
const tau = Math.PI*2;

export const bankAJ03: ShanghaiSite = {
  key: 'bankAJ03', ways: [], requires: ['relation/14895239'],
  build(lots,material) {
    const {g,finish,group} = block('Junkang west arrival',centre,lots,material);
    const stone = new Members(g,exteriorFinish(finish('Granite plaza',0xb8b3a5,.04,.77,.072),'terrace'));
    const slate = new Members(g,exteriorFinish(finish('Arrival drive',0x727678,.065,.74,.047),'tarmac'));
    const edge = new Members(g,finish('Pale kerbs',0xdad3c3,.09,.64,.128));
    const steel = new Members(g,finish('Bronze and bark',0x504638,.29,.62,.046));
    const lamp = new Members(g,finish('Warm garden lights',0xffdfae,.064,.3,2.48));
    const pool = new Members(g,finish('Reflecting pool',0x345865,.41,.18,.17));
    const bed = new Members(g,bedding(finish('Planted islands',0x34552f,.018,.89,.046)));
    const green = new Members(g,bedding(finish('Fresh foliage',0x719244,.015,.87,.041)));
    const spray = new Members(g,plantMaterial(finish('Street tree branches',0xd2e5ae,.02,.86,.04)));
    const pi = Math.PI/180;
    const point = (u:number,d:number):Point => {
      const [x,,z]=shop(u,0,d);
      return [x,z];
    };
    // The west and south clips are parallel to the two mapped roadways.
    // A common arc leaves the shared courtyard to the central site.
    const paving: Plan=[];
    const cornerZ=(81.4+.3705*100.89)/(1+.3705*.58578);
    const cornerX=-100.89+.58578*cornerZ;
    for (const theta of [112*pi,Math.atan2(cornerZ,cornerX),186*pi]) {
      const c=Math.cos(theta),s=Math.sin(theta);
      const r=Math.min(100.89/(-c+.58578*s),s+.3705*c>0 ? 81.4/(s+.3705*c) : Infinity);
      paving.push([r*c,r*s]);
    }
    for (let i=74;i>=0;i--) paving.push([34*Math.cos((112+i)*pi),34*Math.sin((112+i)*pi)]);
    g.extrude({points:paving},-.49,.33,stone.material);

    const slab = (m:Members,u:number,d:number,w:number,b:number,y:number,h:number) =>
      panel(g,shop,[w,h,b],[u,y-h/2,d],m.material);
    // Three treads to the existing elevated threshold. Conceal the light
    // beneath the nose and keep the foot of the steps clear of the drive.
    for (let i=0;i<3;i++) {
      const y=.227-.129*i, d=2.67+.38*i;
      slab(edge,-4,d,8.44+.46*i,.38,y,y+.19);
      slab(lamp,-4,d+.193,8.16+.46*i,.023,y-.048,.03);
      for (const s of [-1,1]) slab(slate,-4+s*(4.325+i*.23),d,.21,.38,y+.1,y+.29);
    }
    for (const s of [-1,1]) {
      const u=-4+s*4.17;
      steel.strut(shop(u,.204,2.61),shop(u,1.08,2.61),.06,6);
      steel.strut(shop(u,-.052,3.49),shop(u,.78,3.49),.06,6);
      steel.strut(shop(u,1.08,2.61),shop(u,.78,3.49),.06,6);
    }
    for (const d of [7.46,12.97,19.36]) {
      slab(slate,10,d,71,.143,-.144,.046);
      for (const u of [-18,-5,8,21,34]) slab(edge,u,d,1.2,.151,-.137,.022);
    }
    for (let u=-21;u<44;u+=3.5) slab(slate,u,10.2,.053,18.46,-.148,.04);

    // The west basin sits north of the entrance to the shop. The hotel
    // drive passes in front of it towards the street, between the islands.
    const drive: Plan = [[-105.36,-8.64],[-78,-7.99],[-68.77,-7.05],[-68.28,-3.45],[-68.49,-.31],
      [-69.62,2.89],[-71.22,5.38],[-73.82,7.58],[-76.55,8.96],[-79.3,9.87],
      [-84.46,11.04],[-92.54,13.05]];
    g.extrude({points:drive},-.181,.064,slate.material);
    for (let i=1;i<drive.length;i++) {
      const [x,z]=drive[i-1], [u,v]=drive[i];
      edge.strut([x,-.103,z],[u,-.103,v],.073);
      if (i===1 || i%2===0) {
        const l=Math.hypot(u-x,v-z);
        const n=Math.max(1,Math.round(l/4.7));
        for (let j=0;j<n;j++) {
          const a=(j+.36)/n, b=(j+.64)/n;
          lamp.strut([x+(u-x)*a,-.059,z+(v-z)*a],[x+(u-x)*b,-.059,z+(v-z)*b],.033);
        }
      }
    }
    const circle = (radius:number,y:number,t:number):Vec3 =>
      [-78+radius*Math.cos(t),y,-2+radius*Math.sin(t)];
    function band(m:Members,r:number,h:number,s:number,k:number,n=48) {
      for(let i=0;i<n;i++) {
        const a=i*tau/n,b=(i+1)*tau/n;
        m.quad(circle(r,h,a),circle(s,k,a),circle(s,k,b),circle(r,h,b));
      }
    }
    band(edge,5.73,-.103,5.63,-.103);
    band(edge,5.23,-.171,5.23,.102);
    band(edge,5.23,.102,4.83,.102);
    band(lamp,4.83,.102,4.75,.102);
    band(steel,4.75,.102,4.75,-.064);
    for (let i=0;i<48;i++) {
      const t=i*tau/48,b=(i+1)*tau/48;
      pool.triangle([-78,-.052,-2],circle(4.75,-.052,b),circle(4.75,-.052,t));
      if (i%6===0) {
        const [x,,z]=circle(2.69,0,t);
        g.box([.28,.061,.28],[x,-.027,z],steel.material);
        g.box([.147,.027,.147],[x,.014,z],lamp.material);
      }
    }

    // Soft corners on the stone planters echo the building profile.
    let seed=14895239;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function tuft(x:number,z:number,y:number,r:number,h:number,top:Members) {
      const a=tau*random(), ring:Vec3[]=[], shoulder:Vec3[]=[];
      for(let i=0;i<5;i++) {
        const t=a+tau*i/5, w=r*(.79+.34*random());
        ring.push([x+w*Math.cos(t),y-h*(.12+.22*random()),z+w*Math.sin(t)]);
        shoulder.push([x+w*.81*Math.cos(t+.37),y+h*(.33+.39*random()),z+w*.81*Math.sin(t+.37)]);
      }
      for(let i=0;i<5;i++) {
        const j=(i+1)%5;
        bed.triangle([x,y-h,z],ring[i],ring[j]);
        top.quad(ring[i],shoulder[i],shoulder[j],ring[j]);
        top.triangle(shoulder[i],[x+.11*r,y+h,z],shoulder[j]);
      }
    }
    function tree(x:number,z:number,h:number) {
      const r=h*(.293+.127*random()), fork:Vec3=[x,h*.32,z];
      steel.strut([x,-.21,z],fork,.226,6);
      for(let k=0;k<4;k++) {
        const t=2.4*k+x, d=k===3 ? .083 : .486;
        const a=x+r*d*Math.cos(t), b=z+r*d*Math.sin(t), y=h*(.548+.072*k);
        steel.strut(fork,[a,y,b],.118,5);
        tuft(a,b,y,r*.64,.218*h,random()<.42 ? green : bed);
        for(let j=0;j<13;j++) {
          const q=j*2.4+k,c=Math.cos(q),s=Math.sin(q);
          const tilt=(j+random())/13;
          const p=(f:number,w:number):Vec3=>[a+r*(f*c-w*s),y+r*(tilt-.57+f*(tilt-.29)),b+r*(f*s+w*c)];
          spray.quad(p(.09,-.21),p(.887,-.21),p(.887,.21),p(.09,.21),.002,.995,.445,.005);
        }
      }
    }
    function island(u:number,d:number,w:number,b:number,count:number) {
      const loop=(offset:number):Plan=>Array.from({length:16},(_,i)=>{
        const t=tau*i/16;
        const curve=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),.54);
        return point(u+curve(Math.cos(t))*(w/2-offset),d+curve(Math.sin(t))*(b/2-offset));
      });
      g.extrude({points:loop(0)},-.24,.205,edge.material);
      g.extrude({points:loop(.195)},-.046,.137,bed.material);
      for(let j=0;j<count;j++) {
        const [x,z]=point(u+w*((j+.5)/count-.5),d+(random()-.5)*.68);
        tree(x,z,5.36+random()*3.68);
      }
      for(let j=0;j<Math.round(w*.76);j++) {
        const [x,z]=point(u+w*(random()-.5)*.77,d+b*(random()-.5)*.57);
        tuft(x,z,.278,.56+random()*.47,.336+random()*.26,random()<.39 ? green : bed);
      }
    }
    // Three entrance-side islands, a curved southern garden and the
    // longer line of street trees with gaps at each pedestrian crossing.
    island(-15.9,4.11,9.76,4.9,2);
    island(7.38,4.17,9.84,4.89,2);
    island(17.29,4.08,6.16,4.71,1);
    island(26.8,1.59,9.4,9.04,2);
    island(-20.24,16.3,10.13,4.98,2);
    island(-10.38,16.3,5.3,4.98,1);
    island(7.63,16.3,11.5,4.98,2);
    island(21.28,16.3,11.9,4.98,2);
    island(33.26,16.3,8.7,4.98,1);
    island(46,14.69,10.49,7.31,2);
    for(const [u,d] of [[-25.25,12.94],[-8.36,13.6],[2.29,13.53],[16,13.1],[30,13.2],[42,10.3]]) {
      const [x,z]=point(u,d);
      steel.strut([x,-.24,z],[x,4.69,z],.118,6);
      steel.strut([x,-.19,z],[x,.35,z],.22,6);
      g.box([.482,.09,.486],[x,4.7,z],steel.material);
      g.box([.371,.077,.372],[x,4.62,z],lamp.material);
    }
    for (const m of [stone,slate,edge,steel,lamp,pool,bed,green,spray]) m.flush();
    return group();
  },
};
