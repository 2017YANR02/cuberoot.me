import { CylinderGeometry } from 'three';
import { type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { box, shift, signs, type Bfc } from './space-shanghai-bund-bfc-kit';

export function palm({g,m}: Bfc, f: Face, x: number, y: number, z: number, scale: number) {
  const pot = shift(f,x,z);
  const h = scale*.66;
  g.add(new CylinderGeometry(.365*scale,.264*scale,h,12),m.copper.material,pot(0,y+h/2));
  g.add(new CylinderGeometry(.335*scale,.335*scale,.048,12),m.shade.material,pot(0,y+h));
  for (let j=0;j<14;j++) {
    const blade = shift(pot,0,0,2.39996*j);
    const height = (.72+.53*(j%5)/4)*scale, spread = scale*(.66-.078*(j%5));
    const v = y+h;
    const base = blade(.027,v,0);
    const ankle = blade(spread*.37,v+height*.86,0);
    const end = blade(spread,v+height*.72,0);
    const a = blade(spread*.41,v+height*.786,-.083*scale);
    const b = blade(spread*.41,v+height*.786,.083*scale);
    m.hedge.triangle(base,ankle,a);
    m.hedge.triangle(base,b,ankle);
    m.hedge.triangle(ankle,end,a);
    m.hedge.triangle(ankle,b,end);
  }
}

// A five-spoke task chair in the meeting room, broader sleds in reception.
export function seat(k: Bfc, f: Face, x: number, y: number, z: number, angle: number, lounge=false) {
  const {m} = k;
  const chair = shift(f,x,z,angle);
  const r = lounge?.395:.257;
  const h = lounge?.407:.482;
  const hide = lounge?m.leather:m.frame;
  box(chair,hide,0,y+h-.056,0,r*2,.124,r*1.975);
  box(chair,hide,0,y+h+.183,-r+.018,r*2,.447,lounge?.153:.081);
  if (!lounge) {
    m.frame.strut(chair(0,y+.1),chair(0,y+h-.086),.087,6);
    for (let j=0;j<5;j++) {
      const leg=shift(chair,0,0,2*Math.PI*j/5);
      m.frame.strut(leg(0,y+.125),leg(.285,y+.05),.055);
      box(leg,m.leather,.285,y+.031,0,.056,.065,.066);
    }
  }
  for (const s of signs) {
    if (lounge) {
      box(chair,m.gold,s*r*.867,y+.148,0,.037,.294,r*1.684);
      box(chair,hide,s*(r+.012),y+h+.066,0,.145,.433,r*1.88);
    } else {
      m.frame.strut(chair(s*r,y+h-.065),chair(s*r,y+h+.155),.027);
      box(chair,m.leather,s*r,y+h+.171,.015,.051,.046,.305);
    }
  }
}

export function consoleScreen({m}: Bfc, f: Face, x: number, y: number, z: number, angle = 0) {
  const screen = shift(f,x,z,angle);
  box(screen,m.frame,0,y+.012,0,.316,.024,.229);
  box(screen,m.frame,0,y+.163,.024,.056,.279,.047);
  box(screen,m.shade,0,y+.327,0,.577,.327,.046);
  sheet(m.frame,screen,y+.197,y+.476,-.272,.272,.025);
  sheet(m.shade,screen,y+.198,y+.474,-.271,-.172,.027);
  for (let i=0;i<5;i++) {
    const lo=y+.227+i*.042;
    sheet(i===4?m.gold:m.roof,screen,lo,lo+.013,-.14,.204-(i%3)*.076,.028);
  }
  box(screen,m.frame,.024,y+.023,.24,.355,.036,.123);
  for (let i=0;i<4;i++) box(screen,m.roof,.034,y+.044,.205+.023*i,.304,.008,.009);
  box(screen,m.leather,.294,y+.024,.235,.063,.044,.099);
}
