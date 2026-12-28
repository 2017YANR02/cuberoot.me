import type { Face } from './space-shanghai-block';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { end, pier, side, width, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { flower } from './space-shanghai-bund-communications-exhibit-plants';

// Small original colour studies of a quay, a mill and a workshop in place
// of the twenty copyrighted canvases. Brass frames hang from paired wires.
function canvas(k:Museum,f:Face,w:number,h:number,id:number) {
  const {m,box,sheet,ring,stroke,quad}=k;
  const bottom=1.371-h/2;
  box(f,0,bottom,-.055,w,h,.077,m.maple);
  sheet(f,0,bottom+.01,-.097,w-.021,h-.021,m.gold);
  const art:Face=(x,y,z=0)=>f(w*x,bottom+h*y,z+.102);
  const sky=[m.ice,m.rose,m.mist,m.pale][id%4];
  const field=[m.blue,m.warm,m.oak,m.azure][id%4];
  const coat=[m.navy,m.white,m.blue,m.red,m.sage][id%5];
  sheet(art,0,.025,0,.956,.95,sky);
  const p=(u:number,v:number,z:number)=>at(art,u,v,-z);
  quad(p(-.473,.028,.002),p(.473,.028,.002),p(.473,.383,.002),p(-.473,.295,.002),field);
  for(let j=0;j<7;j++) {
    const x=(j-3)*.133;
    const h=.116+.24*Math.abs(Math.sin(id*1.871+j*3.8));
    sheet(art,x,.237,-.004,.126,h,j%2===0?m.grey:m.pale);
    sheet(art,x,.263+h*.5,-.006,.093,.026,j%2===0?m.white:m.zinc);
    if(j%2)sheet(art,x+.036,.252+h,-.006,.011,.069,m.bronze);
  }
  const s=id%2===0?1:-1;
  if(id%3===0) {
    stroke(art,-.436,.704,.436,.853,-.008,.047,m.red);
    stroke(art,.231,.316,.061,.86,-.009,.041,m.red);
    stroke(art,-.322,.671,-.322,.473,-.009,.008,m.steel);
    sheet(art,-.311,.463,-.011,.206,.067,m.orange);
    stroke(art,.043,.74,.211,.529,-.011,.032,m.bronze);
  } else {
    for(let j=0;j<4;j++) {
      const x=s*(j*.103+.039);
      stroke(art,x,.851,x+.062*s,.335,-.009,.02,m.white);
    }
    stroke(art,-.445,.814,.451,.868,-.011,.024,m.white);
    ring(art,s*.324,.56,-.011,.107,.025,m.bronze,12);
  }
  const x=-s*.136;
  quad(p(x-.186,.171,.012),p(x+.172,.171,.012),p(x+.093,.509,.012),p(x-.123,.461,.012),coat);
  ring(art,x,.544,-.014,.093,.096,m.oak,9);
  ring(art,x+.024*s,.539,-.016,.078,.08,m.maple,10);
  ring(art,x,.594,-.019,.099,.104,id%4?m.shadow:m.gold,7,0,Math.PI);
  stroke(art,x,.412,x+.267*s,.312,-.019,.057,coat);
  stroke(art,x+.098*s,.476,x+.187*s,.365,-.02,.064,coat);
  stroke(art,x+.179*s,.369,x+.36*s,.394,-.021,.037,m.warm);
  stroke(art,-.443,.279,.441,.241,-.023,.041,m.pale);
  for(let j=0;j<10;j++) {
    const x=-.407+.082*j,a=Math.sin(id*17+j)*.036;
    stroke(art,x,.119+a,x+.067,.138+a,-.024,.022,j%2?m.ice:m.maple);
  }
  for(const sign of both) {
    const u=sign*w*.392;
    box(f,u,bottom+h,-.036,.005,2.586-h-bottom,.006,m.steel);
    ring(f,u,bottom+h+.046,-.041,.019,.009,m.gold,8);
    box(f,u,2.537,-.036,.04,.041,.065,m.zinc);
  }
  sheet(f,w/2+.107,bottom+.055,-.022,.137,.161,m.white);
  sheet(f,w/2+.098,bottom+.183,-.025,.081,.008,m.bronze);
  for(let i=0;i<4;i++)sheet(f,w/2+.102,bottom+.093+.015*i,-.025,.097,.004,m.grey);
}

function sayings(k:Museum,f:Face) {
  const {m,box,quad,sheet}=k;
  for(let i=-2;i<=2;i++)box(f,i*.61,.007,-.017,.603,2.522,.038,m.grey);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++) {
    const x=.689*(i-1.5),y=(j-1)*.582+1.348+(i%3===0?-.078:.061);
    const p=(u:number,v:number)=>at(f,x+u,y+v,-.074);
    box(f,x,y-.218,-.052,.596,.431,.036,m.blue);
    const blue=(j+i)%2===0?m.azure:m.blue;
    quad(p(-.313,-.218),p(.311,-.218),p(.311,.137),p(-.313,.137),blue);
    quad(p(-.313,.137),p(.311,.137),p(.247,.218),p(-.313,.218),blue);
    sheet(f,x-.039,y+.099,-.078,.412,.028,m.pale);
    sheet(f,x-.107,y+.037,-.078,.278,.022,m.pale);
    sheet(f,x-.098,y-.034,-.078,.301,.009,m.white);
    sheet(f,x+.162,y-.121,-.078,.168,.014,m.white);
  }
}

export function paintings(k:Museum) {
  const {entry:f,lane:l}=k;
  let n=0;
  for(let i=-2;i<=2;i++) canvas(k,frame(l,i*1.992,end),i%2?1.373:1.522,1.108,n++);
  canvas(k,frame(l,0,19.697,Math.PI),1.201,1.298,n++);
  for(const s of both) {
    for(const d of [20.904,23.243])canvas(k,frame(l,s*width,d,-s*side),1.547,1.163,n++);
    canvas(k,frame(l,s*3.92,19.684,Math.PI),1.66,1.329,n++);
    canvas(k,frame(l,s*pier,10.044,s*side),1.773,1.167,n++);
    for(let i=0;i<3;i++)flower(k,l,s*4.859,20.904+1.279*i,1.023,i);
  }
  canvas(k,frame(l,width,10.027,-side),1.843,1.263,n++);
  sayings(k,frame(l,-width,10.061,side));
  for(let i=0;i<3;i++) {
    canvas(k,frame(f,4.966+1.503*i,9.138,Math.PI),.984,1.275,n++);
    flower(k,l,4.892,9.229+i*.771,1.012,i+7);
    flower(k,l,-.94-.321,9.315+i*.741,.923,i+3);
  }
  for(const d of [12.579,14.032])canvas(k,frame(f,3.966,d,side),.854,1.101,n++);
}
