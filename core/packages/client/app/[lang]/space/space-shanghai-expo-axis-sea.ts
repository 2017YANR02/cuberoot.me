import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-expo-axis-gallery';
import { around, join, lower, rect } from './space-shanghai-expo-axis-kit';

// Open court on the lowest shopping street in Zone 1. Exact tank
// proportions, planting and the distribution of marine life are inferred.
const z0=49.87,y=lower;
function shoal(k:Gallery,x:number,h:number,z:number,d:number,scale:number,id:number) {
  const {m}=k;
  const at=(a:number,b:number,c:number):Vec3=>[x+d*a*scale,h+b*scale,z+c*scale];
  const fin=id%3?m.gold:m.cyan;
  const body=id%4===0?m.ink:id%5===1?m.scarlet:m.pearl;
  const tail=around(7,t=>at(-.153,.025*Math.sin(t),.015*Math.cos(t)));
  const mid=around(7,t=>at(.051,.104*Math.sin(t),.042*Math.cos(t)));
  const head=around(7,t=>at(.139,.083*Math.sin(t),.036*Math.cos(t)));
  join(body,tail,mid);
  join(fin,mid,head);
  const nose=at(.213,.013,0);
  for(let i=0;i<7;i++)m.pearl.triangle(head[i],head[(i+1)%7],nose);
  fin.triangle(at(-.156,-.02,0),at(-.224,.094,0),at(-.236,-.087,0));
  fin.triangle(at(-.098,.043,0),at(-.072,.143,0),at(.094,.084,0));
  for(const s of [-1,1]){
    fin.triangle(at(.032,.015,0),at(.064,-.033,.034*s),at(-.048,-.081,.078*s));
    m.ink.triangle(at(.152,.038,.032*s),at(.14,.017,.038*s),at(.162,.013,.033*s));
  }
}

function reef(k:Gallery,f:number) {
  const {m}=k;
  const x=f*4.46;
  for(let i=0;i<13;i++) {
    const z=z0+.308*Math.sin(i*2.57);
    const u=x+.846*Math.sin(i*1.245);
    const h=y+.682+.413*Math.cos(i*.77);
    const r=.46+.084*Math.sin(i*3);
    const base=around(6,t=>[u+r*Math.cos(t),y+.321,z+.375*Math.sin(t)]);
    const upper=around(6,t=>[u+.113+r*.652*Math.cos(t),h+.231+.083*Math.cos(3*t+i),z+.319*Math.sin(t)]);
    const mat=i%3===2?m.moss:m.dark;
    join(mat,base,upper);
    for(let p=1;p<5;p++)mat.triangle(upper[0],upper[p],upper[p+1]);
  }
  for(let j=0;j<17;j++) {
    const w=x+Math.cos(j*7.12)*.81,v=z0-.451+.29*Math.sin(j*.549);
    const point=(h:number,a:number):Vec3=>[w+a*.131+.087*Math.sin(6*h+j),y+.645+h,v+a*.044];
    const height=.825+.672*Math.cos(j*3.51);
    const skeleton=[point(0,0),point(height*.5,1),point(height,3)];
    const colour=j%2===0?m.scarlet:j%3?m.lime:m.gold;
    colour.chain(skeleton,.051,3);
    for(const d of [-1,1]) {
      colour.strut(skeleton[1],point(height*.834,1+d*1.07),.033,3);
      colour.strut(point(height*.79,2.2),point(height+.052,3+d*.823),.026,3);
    }
  }
}

export function aquarium(k:Gallery){
  const {m}=k;
  const w=12.224,r=w/2;
  rect(m.ink,0,y+.227,z0,w+.411,.454,2.448,'top');
  rect(m.bronze,0,y+.468,z0,w+.42,.11,2.455);
  rect(m.ink,0,y+3.78,z0,w+.45,.582,2.471);
  rect(m.trim,0,y+4.055,z0,w+.506,.055,2.477);
  rect(m.dark,0,y+2.026,z0+.947,w,3.222,.119);
  const front=z0-1.138;
  m.glass.quad([-r,y+.496,front],[-r,y+3.53,front],[r,y+3.53,front],[r,y+.496,front]);
  for(const hand of [-1,1]){
    const x=r*hand;
    m.glass.quad([x,y+.495,front],[x,y+3.53,front],[x,y+3.53,z0+1.15],[x,y+.495,z0+1.15]);
    for(const z of [front,z0+.973])rect(m.bronze,x,y+1.987,z,.115,3.072,.122,'none');
    rect(m.cyan,0,y+3.47,z0+hand*.744,w-.141,.075,.146);
    rect(m.warm,0,y+.186,z0+hand*1.238,w+.113,.037,.054);
  }
  // Dark blue-green backdrop and sparse streaks of cyan light. The
  // viewing side is true clear glazing, with relief behind the glass.
  const b=z0+.865;
  for(let i=0;i<28;i++) {
    const x=-r+i*w/28,u=x+w/28;
    const h=y+1.599+.653*Math.sin(.774*i);
    m.sea.quad([x,y+.504,b],[x,y+3.49,b],[u,y+3.49,b],[u,y+.504,b],i,0,i+1,3.1);
    m.cyan.triangle([x,y+3.486,b-.045],[x-.217,h,b-.042],[u-.211,y+3.478,b-.045]);
  }
  for(const f of [-1,-.22,.595])reef(k,f);
  for(let i=0;i<41;i++){
    const angle=i*2.39996;
    const u=5.67*Math.sin(angle);
    const h=y+2.167+.537*Math.sin(2*i+u)+.281*Math.cos(i*.62);
    const z=z0+.429*Math.sin(angle*6.31);
    shoal(k,u,h,z,i%7<3?1:-1,.412+.284*Math.cos(angle)+.446,i);
  }
}
