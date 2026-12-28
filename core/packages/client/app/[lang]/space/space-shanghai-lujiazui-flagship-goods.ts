import * as THREE from 'three';
import { onFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { Store, Surface } from './space-shanghai-lujiazui-flagship-kit';

// Colour families along the route. All packaging and clothing is plain,
// without graphic artwork, toys, figurines or a reproduction of the show.
export function goods(k:Store) {
  const {g,m,board,drum}=k;
  const palettes=[
    [m.rose,m.bone,m.crimson,m.gold,m.rose,m.teal],
    [m.indigo,m.crimson,m.sky,m.graphite,m.gold,m.teal],
    [m.violet,m.bone,m.rose,m.sky,m.brass,m.indigo],
    [m.teal,m.gold,m.indigo,m.crimson,m.sky,m.bone],
  ];
  const tone=(section:number,i:number)=>palettes[section][i%6];
  const pack=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,colour:Surface,ribbon:boolean)=>{
    board(f,x,y+h/2,z,w,h,d,colour);
    if(ribbon) {
      board(f,x-w*.146,y+h*.5,z+d*.501,w*.151,h+.005,.007,m.brass);
      board(f,x-w*.146,y+h+.001,z,w*.151,.005,d+.002,m.brass);
    } else {
      board(f,x,y+h*.285,z+d*.503,w*.84,.039,.006,colour===m.bone?m.teal:m.bone);
    }
  };
  const bag=(f:Face,x:number,y:number,z:number,w:number,colour:Surface)=>{
    const d=.24*w,h=w*.91;
    const points:Plan=[[-.5,-.96],[.5,-.96],[.435,0],[.5,1],[-.5,1],[-.435,0]]
      .map(([a,b])=>planPoint(f,x+w*a,z+d*b));
    g.extrude({points},y,h,colour);
    board(f,x,y+h+.002,z,.836*w,.006,d*1.4,m.graphite);
    board(f,x,y+h*.32,z+d,.63*w,.021,.006,m.brass);
    // Woven handles rise from small brass grommets.
    for(const s of [-1,1]) {
      const level=y+h-.012;
      const edge=x+w*.206*s;
      g.beam(f(edge,level,z+.853*d),f(edge,level+w*.25,z+.853*d),.014,m.bone);
      g.beam(f(edge,level+w*.25,z+.853*d),f(x,level+w*.326,z+.853*d),.014,m.bone);
      board(f,edge,y+h-.049,z+d,.032,.028,.009,m.brass);
    }
  };
  const tin=(f:Face,x:number,y:number,z:number,d:number,colour:Surface)=>{
    drum(f(x,y+d*.692,z),d,d*1.384,colour,8,d*1.024);
    drum(f(x,y+d*1.418,z),d*1.07,d*.106,m.brass,8);
  };
  const satchel=(f:Face,x:number,y:number,z:number,c:Surface)=>{
    const path=new THREE.Shape([
      [-.144,0],[.145,0],[.159,.038],[.147,.259],[.117,.319],
      [.062,.349],[-.072,.349],[-.133,.312],[-.154,.254],[-.161,.038],
    ].map(([a,b])=>new THREE.Vector2(a+x,b+y)));
    onFace(g,f,new THREE.ExtrudeGeometry(path,{bevelEnabled:false,depth:.148}).translate(0,0,z-.073),c);
    board(f,x,y+.119,z+.086,.261,.177,.072,c===m.bone?m.teal:m.timber);
    board(f,x,y+.164,z+.126,.249,.015,.016,m.brass);
    board(f,x+.071,y+.147,z+.139,.019,.04,.017,m.bone);
    board(f,x,y+.285,z+.078,.107,.042,.013,m.bone);
    for(const side of [-1,1])g.beam(f(x+side*.065,y+.345,z),f(x+side*.05,y+.399,z),.015,m.graphite);
    board(f,x,y+.397,z,.107,.015,.018,m.graphite);
  };
  // A short clothes rail, folded hems and individual angled hangers. The
  // bars, not the textiles, support the hanging garments.
  const apparel=(f:Face,w:number,low:number,z:number,section:number)=>{
    const y=low+1.416;
    g.beam(f(-w/2,y,z),f(w/2,y,z),.042,m.brass,.042,true);
    for(let j=0;j<8;j++) {
      const x=w*(j-3.5)/8.6,a=.349+.084*Math.sin(j*.95);
      const cut:Face=(u,h,t=0)=>f(x+u*Math.sin(a)+t*Math.cos(a),h,z-u*Math.cos(a)+t*Math.sin(a));
      const style=Math.floor(j/2);
      const hem=y-1.049-.052*(j%3),r=.252;
      const path=new THREE.Shape([
        [-.136,y-.202],[-.049,y-.13],[.048,y-.13],[.137,y-.194],
        [.14,y-.563],[r,hem+.011],[.093,hem],[-.082,hem+.025],[-r,hem+.008],[-.125,y-.524],
      ].map(([a,b])=>new THREE.Vector2(a,b)));
      onFace(g,cut,new THREE.ExtrudeGeometry(path,{bevelEnabled:false,depth:.032}),tone(section,style));
      g.beam(cut(0,y+.006),cut(0,y-.152),.015,m.graphite);
      for(const s of [-1,1]) {
        g.beam(cut(0,y-.085),cut(s*.179,y-.234),.019,m.timber);
        g.beam(cut(.087*s,y-.541,.034),cut(.166*s,hem+.058,.034),.016,m.bone);
      }
      board(cut,0,y-.534,.016,.268,.054,.047,m.brass);
    }
  };
  return {tone,pack,bag,tin,satchel,apparel};
}
export type Goods=ReturnType<typeof goods>;
