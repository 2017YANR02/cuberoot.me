import { both, pi, samples } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Vec3 } from './space-state';
import type { Room } from './space-shanghai-pearl-lodge-suite-craft';

function chair(k:Room) {
  const {m,rod,skin,trim,net}=k;
  const {cushion}=furniture(k);
  // High-backed ash-grey lounge seat. Upholstery sections shift away from
  // the seat as they rise, then return forward on either side of the head.
  for(const s of both) {
    for(const t of both) {
      const x=.284*s,z=.248*t;
      rod(m.piano,[x*1.065,.009,z*1.173],[x,.251,z],.033,.033,false);
      trim(m.gold,x*1.065,.014,z*1.173,.036,.018,.036);
    }
    rod(m.piano,[.274*s,.196,-.302],[.287*s,.229,.326],.039,.042,false);
  }
  trim(m.piano,0,.22,0,.582,.069,.618);
  skin(m.grey,[
    [.217,.296,.296],[.221,.327,.322],[.246,.355,.339],[.317,.361,.35],
    [.38,.348,.345],[.398,.295,.302],[.402,.014,.016],
  ],.429);
  cushion(m.grey,0,.37,.056,.684,.159,.623,-.042,0,22);
  const at=(v:number,x:number):Vec3=>{
    const width=.344-.044*v+.027*Math.sin(pi*v);
    const y=.302+v*.914+.021*(1-x*x)*v;
    const z=-.197-.175*v+.076*x*x-.035*Math.sin(pi*v)+.012*Math.sin(6*v);
    return [x*width,y,z];
  };
  // Round the back in section so the side edges and upper roll stay soft.
  const shell=(v:number,t:number):Vec3=>{
    const a=2*pi*t,u=Math.cos(a),x=Math.sign(u)*Math.abs(u)**.431;
    const d=Math.sin(a);
    const [px,py,pz]=at(v,x);
    return [px,py,pz+.077*Math.sign(d)*Math.pow(Math.abs(d),.52)];
  };
  net(m.grey,14,38,shell,false,true);
  net(m.grey,14,8,(u,v)=>{
    const [x,y,z]=at(1,2*u-1);
    return [x,y+.013*Math.sin(pi*v),z+.151*(v-.5)];
  },true);
  k.tube(m.linen,samples(23,t=>shell(1,t)),.0044,25,true);
  for(const s of both) {
    const curve=(u:number,t:number):Vec3=>{
      const a=2*pi*t;
      const x=s*(.328-.022*u+.051*Math.sin(a));
      const y=.455+.18*(1-u)**2+.085*Math.cos(a)-.03*u;
      return [x,y,-.183+u*.515];
    };
    net(m.grey,12,16,curve,s<0,true);
    k.ball(m.grey,s*.306,.425,.332,.051,.086,.034,12);
    k.tube(m.linen,samples(12,t=>curve(t,0)),.0042,14);
  }
  cushion(m.grey,0,.719,-.213,.633,.509,.149,-.219,0,18);
  cushion(m.duvet,-.009,.568,-.067,.551,.281,.169,-.331,.042,20,m.linen);
}

function shag(k:Room) {
  const {m,disc,net}=k;
  disc(m.river,0,.011,0,1.025,.022,.776,1,52);
  const fringe=(a:number,t:number,edge:number):Vec3=>{
    const wave=.018*Math.cos(87*a)+.014*Math.sin(106*a);
    const r=1+(wave+.018)*edge+.006*t;
    return [1.021*r*Math.cos(a),.022+t*.0015-.015*edge,.778*r*Math.sin(a)];
  };
  // Short offset tufts catch the light where the pile breaks at the edge.
  net(m.pearl,251,1,(u,v)=>fringe(2*pi*u,u,v));
  for(let n=0;n<3;n++){
    const count=81+n*22;
    for(let j=0;j<count;j++) {
      const a=(j+n*.417)*2*pi/count,r=.713+n*.099+.029*Math.sin(j*17);
      const x=1.016*r*Math.cos(a),z=.771*r*Math.sin(a);
      const h=.009+.007*(1+Math.sin(j*4.784));
      k.tone(.78+.18*Math.sin(13.79*j),()=>net(j%4===0?m.pearl:m.river,1,1,(u,v)=>
        [x+(.5-u)*.019-.016*v*Math.sin(a),.021+v*h,z+.017*v*Math.cos(a)]));
    }
  }
}

function tray(k:Room,x:number,z:number,r:number,h:number,green:boolean) {
  const {m,disc,rod,ring}=k;
  const n=green?3:4;
  for(let i=0;i<n;i++) {
    const a=2*pi*(i+.217)/n;
    const p=(level:number,scale:number):Vec3=>[x+r*scale*Math.cos(a),level,z+r*scale*Math.sin(a)];
    rod(green?m.piano:m.gold,p(.006,1),p(h-.021,.726),green?.016:.013);
    rod(m.gold,p(.002,1),p(.041,.988),.017);
  }
  disc(m.gold,x,h-.019,z,r,.032,r,1,32);
  disc(green?m.aqua:m.mirror,x,h-.002,z,r-.012,.011,r-.012,1,32);
  ring(m.gold,x,h+.004,z,r-.004,.006,r-.004,false,30);
  if(!green)ring(m.gold,x,.145,z,r*.937,.005,r*.937,false,24);
}

function consoleTable(k:Room) {
  const {m,box,trim,rod,disc}=k;
  // A slim service console beside the recessed slider. A carry-on sits
  // between the stiles with clear floor outside the jamb.
  for(const s of both) {
    trim(m.walnut,s*.314,.428,0,.028,.856,.458);
    trim(m.gold,s*.313,.419,.235,.011,.824,.012);
  }
  box(m.washed,0,.861,.011,.696,.052,.479,.019);
  trim(m.walnut,0,.109,0,.614,.038,.428);
  trim(m.walnut,0,.742,.01,.621,.176,.429);
  trim(m.bronze,0,.752,.236,.139,.014,.021);
  box(m.silk,0,.371,.016,.482,.417,.249,.055);
  for(let j=-3;j<=3;j++)trim(m.pearl,j*.057,.362,.141,.014,.314,.011);
  for(const s of both) {
    rod(m.piano,[s*.18,.149,-.028],[s*.18,.149,.025],.046);
    trim(m.bronze,s*.061,.594,.007,.018,.05,.028);
  }
  trim(m.piano,0,.621,.007,.141,.019,.026);
  trim(m.walnut,0,.894,0,.515,.015,.251);
  for(const s of both) {
    disc(m.silver,.137*s,.905,.038,.048,.006);
    k.turn(m.glass,.137*s,.908,.038,[[.032,0],[.038,.097],[.034,.097],[.028,.006]],1,18);
    k.ring(m.silver,.137*s,1.005,.038,.036,.002,.036,false,14);
  }
  k.turn(m.aqua,.009,.902,-.051,[[.039,0],[.047,.007],[.049,.127],[.044,.149],
    [.02,.175],[.019,.222],[.012,.223]],1,22);
  disc(m.gold,.009,1.131,-.051,.021,.025);
  trim(m.washed,.008,1.012,.003,.04,.041,.009);
  trim(m.satin,0,1.115,-.213,.13,.088,.025);
  for(const s of both)trim(m.piano,.03*s,1.112,-.198,.041,.05,.008);
}

export function lounge(k:Room) {
  k.place(2.376,0,5.18,-.415,()=>shag(k));
  k.place(2.908,0,4.873,1.39,()=>chair(k));
  tray(k,2.184,5.249,.226,.458,true);
  tray(k,2.939,5.613,.214,.651,false);
  tray(k,2.421,5.854,.188,.605,false);
  k.place(1.838,0,2.176,0,()=>consoleTable(k));
}
