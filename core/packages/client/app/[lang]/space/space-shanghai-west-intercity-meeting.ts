import { DoubleSide } from 'three';
import type { Vec3 } from './space-state';
import { drape } from './space-shanghai-west-intercity-bedroom';
import { downlight, potted, prints, vase } from './space-shanghai-west-intercity-fittings';
import { pi, side, signs, type IC } from './space-shanghai-west-intercity-kit';

// A 120 mm rise above the 16 mm tile keeps the overlapping room slab
// and the stage within one standing probe of each other.
const platform=.136;

// Black sling backs with a curved top tube. Each side tube continues to
// the floor to make the light sled frame visible between the rows.
function place(k:IC,x:number,z:number) {
  const {m,box,drum}=k;
  box(m.black,x,.43,z,.458,.071,.427);
  box(m.graphite,x,.479,z-.002,.445,.052,.419);
  const rest=(u:number,t:number):Vec3=>[x+u*(.219+.022*t),.464+t*(.466-.031*u*u),
    z-.201-.077*t-.057*(1-u*u)+.043*Math.sin(pi*t)];
  for(const d of signs){
    const inner=x+.214*d,outer=x+.241*d;
    m.black.chain([[inner,.412,z+.187],[outer,.044,z+.224],[outer,.035,z-.205],
      [inner,.454,z-.214],rest(d,.65),rest(d,1)],.031,5);
    m.black.strut([inner,.447,z+.167],[inner,.429,z-.206],.026);
  }
  for (const h of [0,1])m.black.chain(Array.from({length:7},(_,i)=>rest(i/3-1,h)),.034,5);
  for(let i=0;i<11;i++) {
    const a=i*2/11-1,b=a+.157;
    for(const t of [0,.5]){
      const p=rest(a,t),q=rest(b,t),r=rest(b,t+.5),s=rest(a,t+.5);
      // Narrow ribbons leave the gaps of the open weave see-through.
      m.graphite.quad(p,q,r,s);
    }
  }
  // Writing pad, white paper and pencil at every place setting.
  box(m.black,x,.784,z+.531,.319,.012,.207);
  box(m.plaster,x-.009,.792,z+.531,.28,.004,.189);
  m.black.strut([x+.144,.797,z+.451],[x+.144,.797,z+.609],.009,5);
  const u=x+.244,v=z+.62;
  drum(m.glass,u,.872,v,.033,.182,.033,8);
  drum(m.glass,u,.978,v,.033,.032,.016,8);
  drum(m.steel,u,1.005,v,.017,.024,.017,8);
  drum(m.plaster,u,.873,v,.034,.074,.034,8);
  drum(m.graphite,u,.879,v,.0345,.007,.0345,8);
}

function classroom(k:IC) {
  const {m,box}=k;
  m.graphite.material.side=DoubleSide;
  for(let row=0;row<6;row++)for(const x of [-27.124,-25.161,-21.734,-19.771]) {
    const z=-3.638+1.906*row;
    box(m.plaster,x,.753,z,1.821,.051,.521);
    box(m.ash,x,.519,z+.199,1.634,.356,.029);
    box(m.steel,x,.661,z-.176,1.714,.061,.044);
    for(const d of signs) {
      const leg=x+.771*d;
      box(m.steel,leg,.408,z,.057,.676,.081);
      box(m.steel,leg,.057,z,.057,.052,.518);
      for(const sign of signs)box(m.black,leg,.027,z+.218*sign,.058,.04,.06);
      m.steel.strut([leg,.414,z],[leg-.25*d,.724,z],.025);
      place(k,x+.453*d,z-.534);
    }
  }
}

function dais(k:IC) {
  const {m,box,drum}=k;
  box(m.walnut,-23.447,platform*.5,10.139,9.385,platform,2.687);
  box(m.amber,-23.447,platform-.068,8.792,9.269,.019,.011);
  box(m.black,-23.447,2.297,11.331,5.609,3.188,.117);
  box(m.shadow,-23.447,2.297,11.266,5.487,3.087,.022);
  for(let j=1;j<8;j++)box(m.black,-26.191+j*.686,2.297,11.254,.004,3.076,.006);
  for(let j=1;j<5;j++)box(m.black,-23.447,.754+j*.618,11.253,5.477,.005,.005);
  // Narrow timber lectern, inclined reading surface and a gooseneck mic.
  const x=-27.022,z=9.582;
  box(m.black,x,platform+.033,z,.821,.066,.561);
  box(m.oak,x,platform+.522,z,.669,.936,.412);
  box(m.walnut,x,platform+.513,z-.217,.543,.721,.038);
  box(m.brass,x,platform+.9,z-.233,.693,.025,.028);
  k.soft(m.oak,x,platform+1.006,z,.842,.093,.557,.018,0,.116);
  drum(m.black,x+.268,platform+1.088,z-.101,.044,.043,.038,8);
  m.black.chain([[x+.268,platform+1.088,z-.101],[x+.247,platform+1.282,z-.023],
    [x+.177,platform+1.346,z+.141]],.016,6);
  k.ellipse(m.black,x+.171,platform+1.348,z+.158,.02,.023,.039,7);
  for(const a of [-27.247,-19.638]) {
    box(m.black,a,3.371,11.202,.407,.753,.351);
    box(m.graphite,a,3.373,11.013,.381,.713,.046);
  }
  potted(k,-19.302,platform,10.834,1.483);
}

function interior(k:IC) {
  const {m,plan,span,box,slab}=k;
  const nw=plan[plan.length-1],sw=plan[0],face=side(nw,sw);
  const west=(z:number)=>nw[0]+(sw[0]-nw[0])*(z-nw[1])/(sw[1]-nw[1]);
  const x0=-17.553,z0=-14.77,z1=11.768,join=-7.281;
  slab(m.ash,[[west(z0),z0],[x0,z0],[x0,z1],[west(z1),z1]],.002,.016);
  slab(m.plaster,[[west(z0),z0],[x0,z0],[x0,z1],[west(z1),z1]],4.222,4.349);
  // Veneered walls, sliding acoustic panels, smoked mirror panels, skirting.
  span(m.walnut,x0-.09,x0,0,4.25,z0,z1);
  span(m.ash,west(z0),x0,0,4.224,z0,z0+.17);
  span(m.oak,west(z1),x0,0,4.75,z1-.321,z1);
  for (const [a,b] of [[west(join),-24.514],[-22.379,x0]]) {
    span(m.walnut,a,b,0,4.23,join-.067,join+.067);
    box(m.amber,(a+b)/2,.128,join+.078,b-a-.074,.021,.028);
  }
  span(m.walnut,-24.514,-22.379,2.532,4.228,join-.067,join+.067);
  for(const d of signs) {
    const x=-23.447+d*1.6;
    box(m.oak,x,1.267,join-.094,1.058,2.503,.104);
    box(m.black,x-.413*d,1.127,join-.166,.044,.458,.061);
  }
  for (let j=0;j<23;j++) {
    const z=z0+.631+j*1.133;
    box(m.black,x0-.096,2.103,z,.016,4.175,.013);
    if(j%4===0)box(m.bronze,x0-.112,2.146,z+.551,.044,3.981,1.028);
  }
  for(let j=0;j<12;j++)box(m.walnut,-29.404+.982*j,2.137,11.433,.018,4.195,.036);
  for(const i of [1,4,5,6,7,8,9,10,11,12,13]){
    const [x,,z]=face.at(i*face.len/14,0,-.298);
    drape(k,x,z,.535,face.yaw,i>11?4.749:4.213);
  }
  box(m.black,...face.at(face.len*.462,4.19,-.301),face.len*.779,.057,.115,face.yaw);
  // Short wood fins and bronze-trimmed luminous slots break up the
  // ceiling, with diffusers recessed between alternate strips.
  for(const x of [-28.045,-26.011,-23.447,-20.883,-18.849]){
    box(m.brass,x,4.163,2.065,.196,.123,18.056);
    box(m.lamp,x,4.098,2.065,.097,.013,17.925);
  }
  for(let i=0;i<6;i++) {
    const z=-5.31+i*3.011;
    for(const x of [-27.116,-24.692,-22.202,-19.778]){
      downlight(k,x,4.223,z,.074);
      if(i%2===0) {
        for(let j=0;j<4;j++)box(m.graphite,x+.061*j-.091,4.211,z+.813,.017,.032,.985);
      }
    }
  }
  for (let i=0;i<7;i++)box(m.oak,-24.801+.149*i,4.136,-11.013,.092,.186,6.893);
  box(m.ash,-23.473,4.032,-11.011,.37,.057,6.868);
  box(m.lamp,-23.473,3.998,-11.011,.196,.019,6.818);
  for(const x of [-26.294,-20.641])for(const z of [-13.387,-10.611,-8.776])downlight(k,x,4.222,z);
  box(m.oak,-22.898,.482,-14.031,4.299,.916,.765);
  box(m.marble,-22.899,.951,-14.029,4.391,.054,.801);
  vase(k,-24.656,.98,-14.018,1.673);
  prints(k,-22.394,2.431,-14.594,0,.945);
  potted(k,-18.504,.016,-13.714,1.576);
}

export function meeting(k:IC) {
  interior(k);
  dais(k);
  classroom(k);
}
