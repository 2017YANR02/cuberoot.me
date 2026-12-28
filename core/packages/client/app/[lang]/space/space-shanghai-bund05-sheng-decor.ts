import * as THREE from 'three';
import { type Face, type Plan } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { rear, station, unit, pair, range, type Hall, type Material } from './space-shanghai-bund05-sheng-kit';
import { rotated } from './space-shanghai-bund05-sheng-setting';

// A relief in the spirit of the architects' description of the room's
// hand-painted panorama. Original silhouettes instead of a photograph.
function scroll(k:Hall) {
  const {m,add,box,draw,lightbox}=k;
  const wall=at(rear,-144*unit),sx=1.509;
  const f:Face=(x,y,d)=>wall(x*sx,y,d);
  lightbox(wall,m.chalk,-3.924*sx,3.924*sx,.392,2.748,.018,.379);
  for(const h of [.392,2.748])box(f,m.oak,[0,h,.021],[7.871,.028,.052]);
  for(const s of pair)box(f,m.oak,[s*3.926,1.57,.021],[.028,2.357,.052]);
  const wash=(material:Material,path:Plan,d:number)=>{
    const shape=new THREE.Shape(path.map(([x,y])=>new THREE.Vector2(x*sx,y)));
    add(f,material,[0,0,d],new THREE.ShapeGeometry(shape));
  };
  function band(material:Material,x:number,y:number,w:number,h:number,d:number) {
    const a=x-w/2,b=x+w/2;
    draw(material).quad(f(a,y,d),f(b,y,d),f(b,y+h,d),f(a,y+h,d));
  }
  for(const [i,mat] of [m.lime,m.flax,m.breccia].entries()) {
    const points:Plan=range(46).map(j=>{
      const x=(j/45-.5)*7.82;
      const y=2.054-.232*i+.165*Math.sin(j*.452+i*1.2)+.057*Math.sin(j*1.681+i*.55);
      return [x,y];
    });
    wash(mat,[[-3.91,1.103],...points,[3.91,1.103]],.021+i*.0023);
  }
  for(const i of range(12)) {
    const x=-3.395+(i*1.723)%6.79,h=2.181+(i*.127)%.392,w=.162+(i*.047)%.256;
    wash(m.napkin,[[x-w,h],[x-.044,h+.011],[x-.005,h+.031],[x+.035,h+.009],[x+w,h]],.029);
  }
  function pavilion(x:number,y:number,w:number,h:number,n:number,depth:number) {
    band(m.paper,x,y,w*.762,h,depth);
    const step=h/n;
    for(const i of range(n)) {
      const r=w/2*(1-i*.148),b=y+i*step,t=b+step;
      band(m.rail,x,b,.71*r*2,step*.632,depth+.002);
      for(const j of range(7)) {
        band(m.oak,x+(j-3)*r*.239,b,.021,step*.629,depth+.003);
        if(j<6)band(m.flax,x+(j-2.5)*r*.239,b+.022,.138*r,step*.48,depth+.004);
      }
      band(m.oak,x,t-.414*step,r*1.558,.026,depth+.005);
      const top=i===n-1?.28:.56;
      const roof:Plan=[[-1,-.211],[-.917,-.277],[-.698,-.225],[-top,.02],[top,.02],
        [.698,-.225],[.917,-.277],[1,-.211],[.927,-.353],[.751,-.405],[-.751,-.405],[-.927,-.353]];
      wash(m.bronze,roof.map(([u,v])=>[x+u*r,t+v*step]),depth+.006);
      band(m.walnut,x,t,r*2*top+.043,.015,depth+.007);
      for(let j=-4;j<=4;j++) {
        const u=x+j*top*r*.22;
        const v=x+j*r*.142;
        draw(m.gold).quad(f(v-.004,t-step*.358,depth+.008),f(v+.004,t-step*.358,depth+.008),
          f(u+.003,t,depth+.008),f(u-.003,t,depth+.008));
      }
    }
  }
  band(m.paper,0,1.053,7.81,.214,.031);
  pavilion(-2.972,1.187,1.649,.594,1,.034);
  pavilion(-1.429,1.126,1.306,.812,2,.036);
  pavilion(1.597,1.138,1.174,.519,1,.036);
  pavilion(2.918,1.185,1.566,.791,2,.033);
  pavilion(.125,1.078,2.465,1.036,2,.046);
  band(m.rail,0,1.038,7.789,.032,.056);
  for(const i of range(51)) {
    const x=-3.496+(i*.631)%6.978;
    const h=.512+(i*.177)%.498;
    band(i%5===0?m.gold:m.flax,x,h,.173+.225*Math.cos(i)**2,.012,.034);
  }
  const duck:Plan=[[-.268,.114],[-.157,.079],[-.066,.115],[.038,.109],[.077,.113],
    [.081,.194],[.108,.234],[.157,.241],[.194,.215],[.19,.181],[.139,.147],[.164,.089],
    [.152,.037],[.094,.01],[-.114,.008],[-.209,.046]];
  for(const [x,h,s] of [[-2.78,.651,.947],[-2.112,.756,.69],[1.435,.638,.819],[2.126,.712,1.159]]) {
    const give=(points:Plan)=>points.map(([u,y]):[number,number]=>[x+u*s,h+y*s]);
    wash(m.oak,give(duck),.041);
    wash(m.bronze,give([[-.212,.091],[-.027,.118],[.057,.082],[.023,.049],[-.077,.042]]),.044);
    wash(m.gold,give([[.181,.205],[.261,.179],[.203,.174],[.171,.187]]),.044);
    band(m.napkin,x+s*.153,h+s*.211,.011,.01,.046);
    band(m.rail,x,h-.012,.564*s,.008,.043);
  }
}

export function palm(k:Hall,f:Face,seed:number) {
  const {m,draw,turn,cylinder,shade}=k;
  turn(m.onyx,f(0,0),[[.128,0],[.154,.038],[.198,.469],[.202,.599],[.186,.638],[.171,.625],[.17,.532]],14);
  cylinder(m.walnut,f(0,.543),.174,.024,12);
  cylinder(m.bronze,f(0,.044),.154,.018,14,.16,true);
  shade(f(0,0),.347);
  const green=draw(m.canopy);
  for(const i of range(8)) {
    const face=rotated(f,i*2.399+seed);
    const h=1.478+.127*(i%4)+seed*.022;
    const length=i%3===0?.467:.602;
    const stalk=(t:number)=>face(0,h+.387*Math.sin(t*2.925)-.148*t,.148+length*t);
    green.strut(face(0,.519,.037),stalk(0),.019);
    for(const j of range(7)) {
      const t=j/7;
      const root=stalk(t),end=stalk((j+1)/7);
      green.strut(root,end,.012);
      for(const s of pair) {
        const w=(.141+.098*Math.sin(t*3.01))*(1-.544*t);
        const a=face(s*w*.62,root[1]+.04,.184+length*t);
        const b=face(s*w*.51,root[1]-.031,.199+length*t);
        const c=face(s*w,root[1]-.125-.136*t,.267+length*t);
        const d=face(s*w*.45,root[1]+.005,.149+length*t);
        green.triangle(root,a,b);green.triangle(a,c,b);
        green.triangle(root,d,a);green.triangle(a,d,c);
      }
    }
  }
}

export function stand(k:Hall,f:Face) {
  const {m,draw,turn,cylinder,shade,box}=k;
  shade(f(0,0),.287);
  cylinder(m.onyx,f(0,.026),.21,.051,15,.172);
  cylinder(m.bronze,f(0,.357),.028,.638,8);
  turn(m.walnut,f(0,0),[[.051,.648],[.252,.677],[.281,.691],[.287,.726],[.274,.728],[.266,.701]],16);
  cylinder(m.onyx,f(0,.693),.267,.018,16);
  for(const s of pair) {
    const p=at(f,s*.118);
    cylinder(m.bronze,p(0,.708),.069,.013,9);
    draw(m.bronze).strut(p(0,.708),p(0,.854),.017,6);
    cylinder(m.gold,p(0,.848),.031,.013,8);
    cylinder(m.napkin,p(0,.896),.019,.097,8);
    cylinder(m.wick,p(0,.957),.007,.026,6,.0012);
  }
  box(f,m.rail,[0,.713,-.11],[.192,.021,.127],.008);
  box(f,m.gold,[0,.726,-.083],[.059,.003,.005]);
}

export function details(k:Hall) {
  scroll(k);
  palm(k,station(591,410),2);
  palm(k,station(677,248),1);
  palm(k,station(719,431),0);
  palm(k,station(706,593),3);
  stand(k,station(611,271));
  stand(k,station(642,532));
}
