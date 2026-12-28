import { offices } from './space-shanghai-pudong-porsche-rooms';
import type { Plan } from './space-shanghai-block';
import { type Frame, type Kit, halfX, halfZ, pi, pitch, publicFloor, signs, studioFloor, tourEnd,
  stairX, stairWidth, stairStart, stairEnd, rise, steps, tread, well } from './space-shanghai-pudong-porsche-kit';
import { flatSix, prototype } from './space-shanghai-pudong-porsche-display';
import { letters } from './space-shanghai-pudong-porsche-facade';
import { liftBank, monitors, planter, roundTable } from './space-shanghai-pudong-porsche-furniture';

function connector(k: Kit, upper: Frame, lower: Frame) {
  const {m}=k;
  const ramp=lower.at(stairX,0,stairStart);
  for(let i=0;i<steps;i++) {
    const h=rise*(i+1), v=-tread*(i+.5);
    ramp.box(m.ceiling,0,h-.112,v,stairWidth,.224,tread+.001);
    ramp.box(m.graphite,0,h-.019,v+tread/2,stairWidth-.11,.042,.014);
    ramp.box(m.lamp,0,h-.071,v+tread/2,stairWidth-.138,.019,.021);
  }
  for(const s of signs) {
    const x=s*stairWidth/2;
    const edge=ramp.at(x,0,0), run=tread*steps;
    // White stringers, a clear guard and a separate handrail. At the
    // landing the guard returns to the floor opening, leaving a full-width exit.
    const p=(d:number,y:number)=>edge.p(d*s,y,0);
    const q=(d:number,y:number)=>edge.p(d*s,y+pitch,-run);
    for(const off of [0,.142]) {
      const a=p(off,-.25), b=p(off,.196), c=q(off,.196), d=q(off,-.25);
      if ((off===0)===(s===1)) m.pearl.quad(a,b,c,d); else m.pearl.quad(a,d,c,b);
    }
    edge.line(m.pearl,[.071*s,.185,0],[.071*s,pitch+.185,-run],.166,4,.066);
    edge.line(m.pearl,[.071*s,-.217,0],[.071*s,pitch-.217,-run],.152,4,.058);
    m.clear.quad(p(.063,.163),p(.063,1.06),q(.063,1.06),q(.063,.163));
    edge.line(m.edge,[.063*s,1.07,0],[.063*s,pitch+1.07,-run],.065,8);
    edge.line(m.lamp,[.064*s,.238,0],[.064*s,pitch+.238,-run],.034);
    for(let i=0; i<=5; i++) edge.line(m.chrome,[.063*s,.157+i*rise*5,-i*tread*5],
      [.063*s,1.07+i*rise*5,-i*tread*5],.048);
    const rail=upper.at(stairX+s*1.823,0,stairEnd,pi/2);
    const length=stairStart+.25-stairEnd;
    rail.panel(m.clear,0,length,.07,1.111);
    rail.box(m.chrome,length/2,.057,0,length,.114,.072);
    rail.box(m.ink,length/2,1.116,0,length,.046,.063);
    for(let i=0;i<=5;i++) rail.box(m.chrome,i*length/5,.549,0,.034,1.105,.031);
    const join=upper.at(stairX,0,stairEnd);
    join.panel(m.clear,Math.min(s*1.823,s*1.47),Math.max(s*1.823,s*1.47),.032,1.092);
    join.box(m.ink,1.644*s,1.114,0,.354,.041,.067);
    join.box(m.edge,s*1.474,.544,-.011,.074,1.088,.067);
  }
  const rail=upper.at(stairX,0,stairStart+.25);
  rail.panel(m.clear,-1.82,1.82,.036,1.104);
  rail.box(m.ink,0,1.121,0,3.679,.052,.071);
  rail.box(m.edge,0,.049,0,3.653,.101,.074);
  ramp.box(m.ceiling,0,.086,-.212,stairWidth-.062,.176,.406);
  const run=tread*steps;
  m.ceiling.quad(ramp.p(-1.45,.042,0),ramp.p(-1.45,pitch-.242,-run),ramp.p(1.45,pitch-.242,-run),ramp.p(1.45,.042,0));
}

function floor(k: Kit, f: Frame, upper: boolean) {
  const {m}=k, w=halfX-.045, z=halfZ-.054, top=3.21;
  const outer:Plan=[[-w,-z],[w,-z],[w,tourEnd],[-w,tourEnd]];
  // Solid slab and ceiling above the lift core, one full-height opening,
  // no remote second copy of the glass or dummy backcloth.
  f.slab(upper ? m.stone : m.timber,outer,upper ? top-pitch : -.31,upper ? pitch-top : .31,upper?[well]:[]);
  if(upper) f.box(m.ceiling,0,top+.202,(tourEnd-z)/2,2*w,.404,tourEnd+z);
  f.box(m.ceiling,0,top/2,tourEnd-.072,2*w,top,.144);
  for (const s of signs) {
    f.box(m.graphite,s*14.02,.052,tourEnd-.168,12.67,.104,.074);
    f.box(m.graphite,s*(w-.058),.111,(tourEnd-z)/2,.121,.222,tourEnd+z);
    f.box(m.ceiling,s*(w-.138),3.152,(tourEnd-z)/2,.299,.195,tourEnd+z);
    for(let i=-8; i<=7; i++) {
      const t=i*1.606;
      f.box(m.chrome,s*14.049+t*.437,1.581,tourEnd-.161,.021,3.162,.052);
    }
    for (const v of [-22.678,-10.49,1.248]){
      f.disk(m.ceiling,s*17.207,top/2,v,.437,top,14);
      f.disk(m.chrome,s*17.207,.067,v,.464,.124,14);
    }
    for(const v of [-21.291,-15.03,-9.169,-1.12]) {
      const corner=f.at(19.88*s,0,v);
      corner.box(m.edge,0,1.399,0,.252,2.79,.243);
      corner.box(m.chrome,0,2.925,0,.282,.561,.27);
    }
  }
  f.box(m.graphite,0,.111,-z+.034,2*w,.222,.114);
  f.box(m.ceiling,0,3.152,-z+.138,2*w,.195,.298);
  // A through office lift hall. Returns at the southern limit close off
  // the unmodelled private offices instead of duplicating whole floors.
  liftBank(k,f);
  for(const v of [-26.79,-23.04,-20.63,-16.88,-13.12,-9.37,-5.61,-1.85,1.94]) {
    const nearWell=!upper&&v>=stairEnd&&v<=stairStart+.25;
    const bands=v>-13.19? [[-19.58,-8.486],[8.486,19.58]] : [[-19.58,19.58]];
    for (const [a,b] of bands) {
      const spans=nearWell&&a<0 ? [[a,stairX-1.89],[stairX+1.89,b]] : [[a,b]];
      for(const [l,r] of spans) {
        const length=r-l;
        f.box(m.ink,(l+r)/2,3.181,v,length,.068,.177);
        f.box(m.lamp,(l+r)/2,3.139,v,length-.071,.022,.081);
      }
    }
  }
}

function reception(k: Kit, f: Frame) {
  const {m}=k;
  const desk=f.at(-.584,0,-13.202,pi);
  desk.box(m.ink,0,1.602,.064,13.477,3.204,.128);
  desk.box(m.chrome,0,.052,.133,13.351,.097,.048);
  desk.box(m.lamp,0,2.852,.155,13.381,.063,.043);
  letters(desk,m.pearl,0,2.017,.137,4.09,.355,.044);
  desk.rounded(m.ink,0,.139,1.991,6.361,.278,.891,.209);
  desk.rounded(m.pearl,0,.633,1.991,6.749,.783,1.021,.267);
  desk.rounded(m.chrome,0,1.047,1.991,6.767,.052,1.032,.269);
  desk.box(m.lamp,0,.259,2.503,6.338,.027,.017);
  for(const s of signs) {
    monitors(k,desk.at(s*1.582,.829,1.578,pi),false);
    const lit=desk.at(s*5.371,0,.172);
    lit.box(m.display,0,1.582,0,1.493,.84,.073);
    lit.box(m.red,0,1.719,.048,.998,.041,.021);
    for(let i=0;i<3;i++)lit.box(m.edge,-.103+i*.076,1.547-i*.099,.041,.853+i*.14,.018,.015);
  }
  prototype(k,f.at(-4.167,0,-21.761,.117));
  const bench=f.at(2.672,0,-24.456);
  bench.rounded(m.timber,0,.168,0,4.792,.332,.781,.181);
  bench.rounded(m.timber,0,.573,-.327,4.754,.657,.141,.056);
  for (let i=0;i<4;i++) bench.rounded(i===0?m.ochre:m.fabric,(i-1.5)*1.161,.386,.082,1.137,.138,.581,.064);
  roundTable(k,bench.at(-.767,0,1.357),.524,m.pearl,.602);
  roundTable(k,bench.at(1.456,0,1.334),.414,m.ink,.463);
  const console=f.at(.351,0,-19.695,-.233);
  console.box(m.ink,0,.486,0,.72,.973,.356);
  console.box(m.chrome,0,1.314,0,.768,.738,.166);
  console.box(m.display,0,1.312,.086,.697,.659,.022);
  console.text(m.pearl,'23',0,1.396,.099,.326,.141,.007);
  for (const s of signs) console.box(m.lamp,s*.118,1.151,.099,.172,.017,.006);
  for (const x of [-8.944,6.518]) planter(k,f.at(x,0,-25.191),.329,1.526);
  for(let i=-1;i<=1;i++) {
    const rail=f.at(-4.166+i*1.944,0,-21.824);
    rail.box(m.ink,0,3.123,0,.082,.105,3.781);
    for(const v of [-1.44,0,1.44]) {
      rail.disk(m.ink,0,2.963,v,.083,.246,8);
      rail.disk(m.lamp,0,2.835,v,.069,.026,8);
    }
  }
}

export function headquarters(k: Kit) {
  const upper=k.frame(0,publicFloor,0), lower=k.frame(0,studioFloor,0);
  floor(k,upper,true);
  floor(k,lower,false);
  connector(k,upper,lower);
  reception(k,upper);
  offices(k,upper,lower);
  flatSix(k,lower.at(-10.318,0,-8.977,pi/2));
}
