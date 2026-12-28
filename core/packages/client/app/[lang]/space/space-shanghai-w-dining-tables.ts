import type { Material } from 'three';
import { type Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { circle, samples, type Dining } from './space-shanghai-w-dining-kit';

// Each chair faces inward (-v). The outer and inner backs share their
// rolled top edge and wrap around the seat, leaving clearance for knees.
export function tubChair(k: Dining, f: Face, cloth: Material, raised = 0) {
  const { m, disc, batch } = k;
  const frame = batch(m.walnut), shell = batch(cloth);
  for (const side of [-1,1]) for (const end of [-1,1]) {
    frame.strut(f(side*.194,.001,end*.196), f(side*.148,.421+raised,end*.149),.036);
  }
  if (raised) {
    batch(m.brass).chain([f(-.179,.304,.177),f(-.179,.304,-.177),f(.179,.304,-.177),f(.179,.304,.177)],.022);
  }
  disc(f(0,.434+raised),.261,.103,cloth,10,.243);
  const rim = (i: number, r: number, h: number) => {
    const t = (i-3)*.556;
    return f(Math.sin(t)*r, raised + h, Math.cos(t)*r-.01+(h-.43)*.09);
  };
  const rows = samples(7, i => {
    const breadth = Math.abs(i-3)/3;
    const h = .926-.264*Math.pow(breadth,2);
    return [rim(i,.28,.407),rim(i,.305,h-.027),rim(i,.284,h),rim(i,.248,h-.022),rim(i,.225,.46)];
  });
  for (let i=1;i<rows.length;i++) {
    const last=rows[i-1], next=rows[i];
    for (let j=1;j<last.length;j++) shell.quad(last[j-1],next[j-1],next[j],last[j]);
  }
  for (const i of [0,6]) {
    const [a,b,c,d,e] = i===6 ? rows[i].slice().reverse() : rows[i];
    shell.quad(a,b,d,e);
    shell.triangle(b,c,d);
  }
}

function setting(k: Dining, f: Face, formal: boolean) {
  const { m, turned, box, batch } = k;
  const h = .762;
  turned(f(0,h),[[.086,0],[.134,.017],[.128,.025],[.091,.012]],m.china,10,true);
  if (formal) {
    turned(f(0,h+.012),[[.036,0],[.073,.058],[.066,.061],[.038,.023]],m.blue,8,true);
    box(f,[.062,.016,.026],[.173,h+.008,.037],m.honey);
    for (const x of [.166,.181]) {
      batch(m.coal).strut(f(x,h+.012,-.13),f(x,h+.023,.11),.007);
    }
    turned(f(-.161,h,-.096),[[.032,0],[.045,.059],[.038,.063],[.029,.016]],m.china,8,true);
  } else {
    box(f,[.077,.014,.224],[-.184,h+.007,-.003],m.flax);
    for (const x of [-.202,-.168,.168]) {
      batch(m.steel).strut(f(x,h+(x<0?.019:.005),-.09),f(x,h+(x<0?.019:.005),.081),.012,4,.006);
    }
  }
  const p = f(.121,h,-.141);
  if (formal) {
    turned(p,[[.032,.001],[.007,.009],[.006,.086],[.039,.113],[.031,.174]],m.clear,7);
  } else {
    turned(p,[[.028,.002],[.037,.107]],m.clear,8);
  }
}

export function teapot(k: Dining, f: Face, h: number) {
  const { m, turned, disc, batch } = k;
  turned(f(0,h),[[.058,0],[.098,.046],[.093,.101],[.063,.13]],m.china,12);
  disc(f(0,h+.139),.05,.021,m.blue,10,.071);
  disc(f(0,h+.161),.021,.024,m.honey,8,.012);
  batch(m.china).chain([f(.072,h+.049), f(.128,h+.082), f(.165,h+.147)],.043,7);
  batch(m.brass).chain(samples(9,i=>f(-.086-.079*Math.sin(i*Math.PI/8),h+.088+.06*Math.cos(i*Math.PI/8))),.013,6);
}

export function roundTable(k: Dining, f: Face, r: number, count: number, cloth: Material, lazy = false) {
  const { m, disc, turned } = k;
  const drum = r*.38;
  turned(f(0,0),[[drum+.057,0],[drum+.046,.059],[drum,.085],[drum*.68,.701]],m.brass,12);
  disc(f(0,.729),r,.064,m.china,24,r-.017);
  for (let i=0;i<count;i++) {
    const bearing = -circle*i/count;
    const bay = at(f,0,0,bearing);
    tubChair(k,at(bay,0,r+.313),cloth);
    setting(k,at(bay,0,r-.203),true);
  }
  if (lazy) {
    disc(f(0,.78),r*.34,.042,m.honey,20);
    disc(f(0,.814),r*.604,.024,m.clear,24);
    disc(f(0,.824),r*.604+.004,.01,m.brass,24);
    disc(f(0,.834),r*.59,.013,m.blue,24);
    for (const dx of [-.411,.411]) {
      turned(f(dx,.841),[[.131,0],[.19,.052],[.171,.056],[.127,.031]],m.china,12,true);
      for (let i=0;i<4;i++) {
        const t=circle*i/4;
        disc(f(dx+.077*Math.cos(t),.895,.077*Math.sin(t)),.051,.049,m.amber,7,.042);
      }
    }
    teapot(k,at(f,0,.473,.13),.841);
    turned(f(0,.841,-.093),[[.073,0],[.112,.126],[.049,.233],[.053,.33]],m.jade,12);
    for (let i=0;i<7;i++) {
      const t=2.4*i, x=.159*Math.cos(t), z=.149*Math.sin(t);
      const y=1.442+.16*Math.sin(8*t);
      k.batch(m.jade).strut(f(0,1.166,-.093),f(x,y,z-.093),.009);
      disc(f(x,y,z-.093),.067,.092,m.oxblood,6,.038);
    }
  } else teapot(k,f,.761);
}

export function cafeTable(k: Dining, f: Face, cloth: Material, count = 2, formal = false) {
  const { box, m, disc } = k;
  const w = count===2 ? .853 : 1.488;
  for (const x of (count===2 ? [0] : [-.423,.423])) {
    disc(f(x,.028),.238,.054,m.coal,8,.259);
    disc(f(x,.379),.049,.65,m.brass,8,.081);
  }
  box(f,[w-.022,.024,.856],[0,.715,0],m.coal);
  box(f,[w,.041,.877],[0,.74,0],formal?m.china:m.cream);
  for (const sign of [-1,1]) {
    const edge = at(f,0,0,sign>0?0:Math.PI);
    for (const x of count===2 ? [0] : [-.365,.365]) {
      tubChair(k,at(edge,x,.793),cloth);
      setting(k,at(edge,x,.232),formal);
    }
  }
  if (count>2) teapot(k,f,.761);
}

// A trim ring, ceramic shoulder and offset paper label keep the smaller
// pieces legible even where a back bar is several metres from the camera.
export function bottle(k: Dining, f: Face, x: number, h: number, d: number, i: number) {
  const { m, turned, disc }=k;
  const rise=.18+.016*(i%4);
  const glaze=[m.jade,m.blue,m.oxblood,m.coal,m.amber][i%5];
  turned(f(x,h,d),[[.047,0],[.046,rise],[.019,rise+.034],[.018,rise+.108]],glaze,6);
  disc(f(x,h+rise+.108,d),.021,.022,m.honey,6);
  turned(f(x,h+.046,d),[[.049,0],[.048,.084]],i%3?m.flax:m.honey,6);
}
