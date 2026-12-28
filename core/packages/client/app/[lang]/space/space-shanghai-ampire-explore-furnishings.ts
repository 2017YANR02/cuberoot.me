import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import { sides, pi, type AmpireRoom, type Mat } from './space-shanghai-ampire-explore-kit';
import type { Vec3 } from './space-state';

// Upholstered folding armchair with two crossed trestles, a separate seat
// and the stitched edges of the canvas back. The sitter faces local +Z.
export function campaign(k:AmpireRoom,f:Face,y:number,armrests=true) {
  const {m,rod,part,flat}=k;
  const frame=armrests?m.maple:m.ink;
  for(const s of sides) {
    for (const t of sides) {
      const z=s*.17+t*.014;
      rod(frame,f(-t*.211,y+.015,z),f(t*.237,y+.474,z),.032);
    }
    part(f,frame,s*.218,y+.452,0,.033,.069,.459);
    part(f,frame,s*.157,y+.081,s*.016,.03,.031,.381);
    part(f,m.brass,0,y+.229,s*.206,.033,.034,.018);
    if (!armrests) continue;
    rod(frame,f(s*.219,y+.449,-.173),f(s*.219,y+.849,-.236),.033);
    part(f,frame,s*.22,y+.551,.141,.031,.204,.031);
    part(f,frame,s*.219,y+.649,-.019,.044,.031,.434);
  }
  part(f,m.leather,0,y+.448,0,.413,.034,.402);
  if (armrests) {
    const back:Face=(x,v,d=0)=>f(x,v,d-.207-(v-y-.677)*.157);
    part(back,m.leather,0,y+.774,0,.463,.164,.023);
    for (const s of sides) flat(back,m.dark,0,y+.774+s*.066,.012,.436,.005);
  }
}

export function openBook(k:AmpireRoom,f:Face,y:number) {
  const {m,part,flat,rod}=k;
  part(f,m.red,0,y+.009,0,.419,.018,.302);
  for(const s of sides) {
    // Slightly arched page blocks on either side of the spine.
    const page:Face=(x,v,d=0)=>f(s*x,y+.022+.089*x+d,-s*v);
    part(page,m.paper,.102,0,.008,.191,.28,.021);
    flat(page,m.blue,.1,.041,.02,.141,.134);
    flat(page,m.jade,.111,.002,.021,.091,.048);
    for(let j=0;j<4;j++)flat(page,m.dark,.099,-.054-j*.013,.021,.127-.009*(j%3),.003);
  }
  rod(m.brass,f(0,y+.03,.016),f(.021,y+.034,.179),.006);
}

// A displayed catalogue with a coloured spine and an abstract plate.
// Book covers and all illustrations are original modelling details.
export function cover(k:AmpireRoom,f:Face,x:number,y:number,z:number,w:number,mat:Mat,edition=0) {
  const {m,part,flat,skin}=k;
  const h=w*1.33;
  part(f,mat,x,y+h/2,z,w,h,.032);
  flat(f,m.paper,x,y+.495*h,z+.0166,w*.86,h*.882);
  const ink=mat===m.paper||mat===m.linen?m.blue:mat;
  flat(f,ink,x,y+.783*h,z+.0174,w*.548,.013);
  const pt=(u:number,v:number):Point=>[x+w*u,y+h*v];
  if (edition%3===0) {
    skin(f,ink,[pt(-.31,.187),pt(-.31,.44),pt(-.138,.67),pt(.166,.551),
      pt(.299,.265),pt(.107,.187)],z+.0174);
    flat(f,m.brass,x-.1*w,y+.451*h,z+.0182,w*.14,.041);
  } else if (edition%3===1) {
    skin(f,ink,[pt(-.327,.471),pt(-.064,.231),pt(.246,.487),pt(.08,.649)],z+.0174);
    flat(f,m.hide,x+.11*w,y+.35*h,z+.0182,w*.334,.052);
  } else {
    flat(f,ink,x,y+.412*h,z+.0174,w*.714,h*.513);
    skin(f,m.linen,[pt(-.344,.177),pt(-.283,.322),pt(-.04,.554),
      pt(.157,.413),pt(.33,.327),pt(.343,.179)],z+.0182);
  }
}

// Clustered books show individual spines, exposed sides and a paper top.
// Pages hidden against the woodwork are omitted.
function shelf(k:AmpireRoom,f:Face,y:number,index:number) {
  const {g,m,flat,part}=k;
  const volumes=[m.blue,m.claret,m.ink,m.paper,m.linen,m.paper,m.red,m.jade,m.leather,m.paper];
  const display=index%6===1;
  if (display) {
    const serial=Math.floor(index/6);
    const covers=[m.red,m.ink,m.jade,m.claret,m.blue,m.dark,m.linen];
    cover(k,f,-.102,y,.124,.253,covers[serial%covers.length],serial);
    part(f,m.warm,0,y+.418,.098,.341,.014,.024);
  }
  const offset=(index+Math.floor(index/5))%7;
  let u=display?.058:-.257;
  for(let j=0;j<10;j++) {
    const serial=offset*11+j*7+index;
    const width=.034+(serial%6)*.007;
    if (u+width>.263) break;
    const x=u+width/2, w=width/2-.001;
    const h=.235+(serial*11%13)*.011, d=.085+.009*(serial%7);
    const mat=volumes[serial%volumes.length];
    const row=(v:number)=>[f(x+w,v,-.077),f(x+w,v,d),f(x-w,v,d),f(x-w,v,-.077)];
    ribbon(g,row(y),row(y+h),mat);
    const up:Face=(a,v,t=0)=>f(a,y+h+t,-v);
    flat(up,m.paper,x,(.077-d)/2,0,2*w,d+.077);
    if(serial%3===0)flat(f,m.brass,x,y+h*.731,d+.001,w*1.437,.019);
    u+=width;
  }
}

export function bookcase(k:AmpireRoom,f:Face,y:number,index:number) {
  const {part,flat,m}=k;
  part(f,m.dark,0,y+1.639,-.164,.634,3.278,.046);
  for(const s of sides)part(f,m.maple,.282*s,y+1.648,0,.029,3.296,.369);
  part(f,m.dark,0,y+.443,.022,.541,.883,.332);
  for (let j=0;j<4;j++) {
    const v=y+.163+j*.19;
    flat(f,m.maple,0,v,.19,.531,.184);
    flat(f,m.ink,0,v+.021,.191,.044,.023);
    flat(f,m.brass,0,v+.026,.192,.034,.012);
  }
  for(let i=0;i<6;i++) {
    const a=y+.859+i*.466;
    // The ends sit in dados and the rear edge meets the backing panel.
    const profile=(x:number)=>[f(x,a-.0205,-.17),f(x,a-.0205,.184),
      f(x,a+.0205,.184),f(x,a+.0205,-.17)];
    ribbon(k.g,profile(-.27),profile(.27),m.maple);
    if(i<5)shelf(k,f,a+.021,5*index+i+Math.floor(index/2));
  }
  part(f,m.oak,0,y+3.246,.018,.612,.074,.406);
  part(f,m.maple,0,y+3.309,.023,.617,.056,.441);
}

export function orchid(k:AmpireRoom,at:Vec3,scale=1) {
  const {m,cylinder,cast,rod}=k;
  const [x,y,z]=at;
  const pos=(u:number,h:number,v:number):Vec3=>[x+u*scale,y+h*scale,z+v*scale];
  cylinder(m.chalk,x,y+.081*scale,z,.079*scale,.162*scale,9,.117*scale);
  cylinder(m.dark,x,y+.162*scale,z,.105*scale,.009*scale,9);
  for(let i=0;i<5;i++) {
    const a=2*i*pi/5;
    const leaf=new THREE.OctahedronGeometry(1).scale(.043,.024,.152)
      .rotateX(-.302-.057*i).rotateY(a).scale(scale,scale,scale);
    cast(leaf,m.green,...pos(Math.sin(a)*.122,.224,Math.cos(a)*.122));
  }
  for(const s of sides) {
    const a=pos(s*.027,.146,0),b=pos(s*.054,s>0?.552:.484,s*.044);
    rod(m.green,a,b,.007*scale);
    const c=pos(.189*s,s>0?.492:.435,.062*s);
    rod(m.green,b,c,.006*scale);
    for(let i=0;i<3;i++) {
      const o:Vec3=[b[0]+(c[0]-b[0])*i/2,b[1]+(c[1]-b[1])*i/2,b[2]+(c[2]-b[2])*i/2];
      const bloom=(mat:Mat,r:number,h:number,d:number,x:number,y:number,z:number)=>
        cast(new THREE.OctahedronGeometry(scale).scale(r,h,d),mat,o[0]+x*scale,o[1]+y*scale,o[2]+z*scale);
      bloom(m.paper,.022,.046,.018,0,.013,0);
      bloom(m.chalk,.043,.019,.03,0,0,.005);
      bloom(m.hide,.013,.011,.013,.006,-.01,.017);
    }
  }
}
