import * as THREE from 'three';
import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import crown from './space-shanghai-tower-crown.json';
import { circle, inset, section, up } from './space-shanghai-tower-layout';
import type { Vec3 } from './space-state';
import { bay } from './space-shanghai-sh-tower-deck-gallery';
import { degree, frame, upper, type DeckKit } from './space-shanghai-sh-tower-deck-kit';
import { stairOpening } from './space-shanghai-sh-tower-deck-stairs';

const floor=upper, top=floor+.753;
const pi=Math.PI;

// A bent plywood seat and upholstered bucket, flared at the shoulders. The
// rear shell wraps forward at both ends. The legs splay below the apron.
function chair(k: DeckKit, f: Face, olive: boolean) {
  const {member,m}=k;
  const wood=member(m.walnut), pad=member(olive?m.leaf:m.leather);
  for (const s of [-1,1]) for(const t of [-1,1]) {
    wood.strut(f(.205*s,floor,.214*t),f(.164*s,floor+.439,.153*t),.033);
  }
  const oval=(i:number,r:number,y:number): Vec3=>{
    const a=pi*i/8,c=Math.cos(a),s=Math.sin(a);
    const scale=r/(c**4+s**4)**.25;
    return f(scale*c,floor+y,.014+s*scale*.934);
  };
  for(let i=0;i<16;i++){
    const a=oval(i,.228,.401),b=oval(i+1,.228,.401);
    const c=oval(i,.233,.458),d=oval(i+1,.233,.458);
    const e=oval(i,.211,.476),h=oval(i+1,.211,.476);
    wood.triangle(f(0,floor+.401),a,b);
    pad.quad(a,c,d,b);
    pad.quad(c,e,h,d);
    pad.triangle(f(0,floor+.471),h,e);
  }
  const skin=(i:number,t:number,side:number):Vec3=>{
    const a=(i/10-.5)*2.557, s=Math.sin(a), c=Math.cos(a);
    const w=.237+.017*Math.sin(t*pi)-.015*(t===1?1:0)+.034*side;
    return f(s*w,floor+.425+t*(.479-.166*s**4),-.048-t*.033-c*(w-.088));
  };
  for(let j=0;j<10;j++){
    const a=skin(j,0,0),b=skin(j+1,0,0),c=skin(j,1,0),d=skin(j+1,1,0);
    const e=skin(j,0,1),h=skin(j+1,0,1),s=skin(j,1,1),t=skin(j+1,1,1);
    const u=skin(j,.847,0),v=skin(j+1,.847,0),x=skin(j,.847,1),z=skin(j+1,.847,1);
    pad.quad(a,b,v,u);pad.quad(u,v,d,c);
    pad.quad(h,e,x,z);pad.quad(z,x,s,t);
    pad.quad(c,d,t,s);pad.quad(a,e,h,b);
    if (!j) {pad.quad(a,u,x,e);pad.quad(u,c,s,x);}
    if (j===9) {pad.quad(b,h,z,v);pad.quad(v,z,t,d);}
  }
}

function table(k: DeckKit, f: Face, four: boolean, olive: boolean) {
  const {g,m,member,box,cylinder}=k;
  const half=four ? .492 : .424, d=four ? .465 : .408;
  cylinder(f,m.brass,0,floor+.022,0,.283,.273,.044,20);
  member(m.shadow).strut(f(0,floor+.043),f(0,top-.05),.088,10);
  box(f,m.shadow,half*1.91,.043,d*1.919,0,top-.043);
  const points: Plan=[];
  for(let i=0;i<4;i++) for(let j=0;j<=3;j++){
    const a=pi*(i+j/3)/2;
    points.push(planPoint(f,(half-.029)*(i===0||i===3?1:-1)+.029*Math.cos(a),
      (d-.029)*(i<2?1:-1)+.029*Math.sin(a)));
  }
  g.extrude({points},top-.031,.031,m.walnut);
  for(const side of [-1,1]) {
    chair(k,frame(f,side*(half+.193),-.04,side*1.488),olive);
    if(four)chair(k,frame(f,.013,side*(d+.204),side===1?pi:0),olive);
  }
  // Stainless napkin holder and folded paper at every table.
  const u=-half+.124;
  box(f,m.steel,.069,.012,.121,u,top+.006,d-.156);
  for(const side of [-1,1])box(f,m.steel,.006,.071,.12,u+.032*side,top+.037,d-.156);
  for (const side of [-1,1]) {
    const x=u+side*.006,y=top+.131;
    const a=f(x,top+.027,d-.205),b=f(x,top+.027,d-.104);
    const c=f(x+side*.033,y,d-.086),v=f(x+side*.028,y+.008,d-.224);
    if(side===1) member(m.porcelain).quad(a,v,c,b);
    else member(m.porcelain).quad(a,b,c,v);
  }
}

// Dedicated window bar, following individual glass bays. A circular back
// rail bends above each timber seat and terminates in a pair of floor legs.
function counter(k: DeckKit) {
  const {m,g,member,cylinder}=k;
  const a=inset(section(553.06),.481).slice(61,76);
  const b=inset(section(553.06),.987).slice(61,76);
  // Two existing inclined posts pierce the counter. Cut and trim the holes
  // at the height of the wood, using the original two control sections.
  const holes = [11,12].map(n=>{
    const [x,y,z]=crown.posts[n].outer[2], [u,h,v]=crown.posts[n].outer[3];
    const t=(floor+1.04-y)/(h-y);
    const center=[x+(u-x)*t,z+(v-z)*t];
    const around=(r:number): Plan => circle(r,14).map(([i,j])=>[center[0]+i,center[1]+j]);
    g.extrude({points:around(.167),holes:[around(.14)]},floor+1.068,.01,m.brass);
    return around(.154);
  });
  g.extrude({points:a.concat(b.slice().reverse()),holes},floor+1.009,.061,m.oak);
  member(m.oak).chain(a.map(p=>up(p,floor+1.115)),.038,4,false,.111);
  member(m.shadow).chain(b.map(p=>up(p,floor+1.002)),.021);
  for(let i=0;i<a.length-1;i++){
    const t=front(a[i],a[i+1]), width=length(a[i],a[i+1]);
    if(!(i%2)) {
      member(m.steel).strut(t(0,floor+.2,-.115),t(0,floor+1.013,-.115),.041);
      member(m.steel).strut(t(0,floor+.627,-.122),t(0,floor+1.004,-.438),.036);
    }
    const f=frame(t,0,-.763,((i%3)-1)*degree*3);
    cylinder(f,m.oak,0,floor+.756,0,.186,.191,.039,16);
    for(const s of [-1,1]) {
      const steel=member(m.shadow);
      steel.strut(f(.16*s,floor,.167),f(.111*s,floor+.744,.104),.025,6);
      steel.strut(f(.171*s,floor,-.166),f(.134*s,floor+.939,-.177),.025,6);
      steel.strut(f(.147*s,floor+.279,-.169),f(.141*s,floor+.279,.147),.019,6);
    }
    const back=member(m.shadow);
    back.chain([f(-.135,floor+.939,-.177),f(-.121,floor+.963,-.182),f(0,floor+.968,-.199),
      f(.121,floor+.963,-.182),f(.135,floor+.939,-.177)],.027,6);
    back.strut(f(-.143,floor+.279,.147),f(.143,floor+.279,.147),.021,6);
    if (width>1 && i%4===1) {
      const p=(h:number)=>f(0,h,.083);
      back.strut(p(555.887),p(554.911),.014,6);
      cylinder(f,m.brass,0,554.903,.083,.212,.206,.041,24);
      cylinder(f,m.white,0,554.876,.083,.181,.181,.021,20);
    }
  }
}

function scope(k: DeckKit, f: Face) {
  const {m,cylinder,member,box}=k;
  const steel=member(m.steel),edge=member(m.shadow);
  cylinder(f,m.steel,0,floor+.029,0,.223,.184,.059,20);
  steel.strut(f(0,floor+.052),f(0,floor+1.05),.124,12);
  box(f,m.pier,.157,.329,.184,0,floor+.996);
  box(f,m.red,.119,.129,.016,0,floor+.959,-.098);
  box(f,m.shadow,.043,.009,.013,0,floor+.956,-.107);
  steel.strut(f(-.143,floor+1.269),f(.143,floor+1.269),.081,12);
  for(const side of [-1,1]){
    steel.strut(f(.057*side,floor+1.136),f(.106*side,floor+1.354),.043,8);
    const x=.061*side;
    const point=(d:number) => f(x,floor+1.326-d*.173,d);
    steel.strut(point(-.198),point(.262),.112,12);
    edge.strut(point(-.226),point(-.171),.117,12);
    edge.strut(point(.238),point(.275),.119,12);
    const center=point(-.226);
    k.g.add(new THREE.SphereGeometry(.052,10,6),m.shadow,center);
  }
}

function service(k: DeckKit) {
  const { m,g,member,cylinder,box }=k;
  for (const [n,d] of [[119,.97],[126,1.637],[44,1.521],[50,1.519]]) {
    const f=bay(n,d), u=.126, v=.326;
    cylinder(f,m.blue,u,top+.057,v,.032,.021,.115,9);
    for(let j=0;j<7;j++){
      const a=j*2.4,r=.066*Math.sin(j*1.87);
      const x=u+r*Math.cos(a),z=v+r*Math.sin(a),y=top+.207+.042*Math.cos(a*1.47);
      member(m.leaf).strut(f(u,top+.083,v),f(x,y,z),.003,4);
      for(let l=0;l<3;l++)g.add(new THREE.IcosahedronGeometry(.015,0),l===0?m.porcelain:m.mauve,
        f(x+.011*Math.sin(l*2.1),y,z+.011*Math.cos(l*2.1)));
    }
  }
  // The focal table looks toward the Pearl Tower. Cups have an inside wall,
  // dark tea meniscus, rolled rim, bent handle and a separate shallow saucer.
  const f=bay(126,1.637);
  for (const side of [-1,1]){
    const u=.293*side, v=-.221;
    box(f,m.leather,.29,.003,.437,u,top+.002,-.074);
    cylinder(f,m.porcelain,u,top+.012,v,.064,.083,.016,16);
    const section=[[.001,0],[.031,0],[.046,.064],[.043,.072],[.04,.068],[.033,.021],[.001,.021]];
    const cup=new THREE.LatheGeometry(section.map(([r,h])=>new THREE.Vector2(r,h)),16);
    g.add(cup,m.porcelain,f(u,top+.018,v));
    cylinder(f,m.walnut,u,top+.074,v,.037,.04,.003,16);
    member(m.porcelain).chain(Array.from({length:9},(_,i)=>{
      const a=-pi/2+i*pi/8;
      return f(u+side*(.037+.031*Math.cos(a)),top+.06+.019*Math.sin(a),v);
    }),.008,6);
    cylinder(f,m.porcelain,u,top+.012,.017,.094,.119,.017,22);
    for(let i=0;i<2;i++){
      const x=u+.037*(i===0?-1:1);
      cylinder(f,m.oak,x,top+.036,.025,.031,.036,.032,12);
      cylinder(f,m.porcelain,x,top+.064,.025,.036,.028,.025,12);
      g.add(new THREE.IcosahedronGeometry(.017,1),i===1?m.red:m.yellow,f(x,top+.083,.025));
    }
    const cutlery=member(m.steel);
    const at=(x:number,z:number)=>f(u+x*side,top+.009,z);
    cutlery.strut(at(.132,-.113),at(.132,.067),.01,4,.005);
    for(const t of [-1,0,1]) cutlery.strut(at(.132+.004*t,.061),at(.132+.008*t,.098),.0035);
  }
  box(f,m.porcelain,.194,.019,.415,0,top+.011,-.091);
  for(let j=0;j<6;j++){
    const x=j%2===0?-.044:.044,z=-.218+Math.floor(j/2)*.112;
    cylinder(f,[m.leather,m.red,m.sage][j%3],x,top+.041,z,.038,.037,.043,12);
    cylinder(f,m.porcelain,x,top+.064,z,.036,.038,.011,12);
    g.add(new THREE.IcosahedronGeometry(.023,1),j%2===1?m.yellow:m.mauve,f(x,top+.084,z));
  }
}

export function deckCafe(k: DeckKit) {
  const outer=crown.view.floors[0].outline as Plan;
  // The stone-faced raised access floor stops short of the core drum and the
  // stairwell. The two original load-bearing plates keep their old levels.
  k.g.extrude({points:inset(outer,.037),holes:[circle(17.793),stairOpening]},crown.view.floors[0].height-.001,upper-crown.view.floors[0].height+.001,k.m.stone);
  for (const [n,d,four,olive] of [
    [98,1.526,true,false],[104,1.503,true,false],[110,1.44,true,false],[115,1.12,false,false],
    [119,.97,false,false],[126,1.637,true,false],[132,1.522,true,true],
    [4,1.508,true,true],[10,1.492,true,true],[16,1.438,true,true],[21,1.012,false,true],
    [26,1.471,true,true],[32,1.551,true,false],[38,1.51,true,false],[44,1.521,true,false],
    [50,1.519,true,false],[56,1.438,true,false],[78,1.011,false,true],[84,1.019,false,true],
  ] as const)table(k,bay(n,d),four,olive);
  for (const n of [7,29,41,53,91,107,123,130]) scope(k,bay(n,.65));
  counter(k);
  service(k);
}
