import { type Kit, type Frame, type Batch, signs, pi, tourEnd } from './space-shanghai-pudong-porsche-kit';

// Local seats face +Z. Curved corners on the cushions, slim feet and the
// reveal under the plinth stay legible in the pedestrian views.
export function settee({m}: Kit, f: Frame, w: number, upholstery: Batch, pillows = true) {
  f.rounded(m.ink,0,.159,0,w-.19,.16,.674,.092);
  f.rounded(upholstery,0,.314,0,w,.22,.826,.102);
  f.rounded(upholstery,0,.596,-.334,w-.012,.434,.183,.075);
  for (const s of signs) {
    f.rounded(upholstery,s*(w/2-.09),.486,.075,.175,.26,.649,.071);
    for (const z of [-.29,.29]) f.line(m.chrome,[s*(w/2-.22),0,z],[s*(w/2-.22),.12,z],.054);
  }
  if (w>1.48) f.box(m.graphite,0,.424,.073,.013,.004,.615);
  if (pillows) {
    for (const s of signs) {
      const pad=f.at(s*(w/2-.461),0,-.084,.155*s);
      pad.rounded(m.ochre,0,.607,0,.41,.365,.183,.08);
    }
  }
}

export function roundTable({m}: Kit, f: Frame, radius: number, top: Batch, h=.411) {
  f.disk(m.graphite,0,.036,0,radius*.58,.07,12,radius*.69);
  f.line(m.chrome,[0,.038,0],[0,h-.023,0],.076,8);
  f.disk(top,0,h-.026,0,radius,.052,16,radius-.023);
}

export function planter({m}: Kit, f: Frame, r: number, height: number, n=14) {
  f.disk(m.black,0,r*.665,0,r,1.35*r,14,r*.801);
  f.disk(m.graphite,0,1.33*r,0,.92*r,.058,12);
  f.disk(m.edge,0,r*.195,0,.842*r,.021,14);
  for (let i=0;i<n;i++) {
    const a=f.at(0,r*1.33,0,i*2.39996);
    const h=(height-1.33*r)*(.56+.44*(i%5)/4), w=r*(.54+1.28*((i*3)%7)/6);
    const root=a.p(r*.19,0,0), spine=a.p(w*.52,h*.68,0), tip=a.p(w,h*(.73+.23*(i%3)/2),.05);
    const left=a.p(w*.61,h*.63,-r*.225), right=a.p(w*.61,h*.63,r*.225);
    m.leaf.triangle(root,spine,left);
    m.leaf.triangle(left,spine,tip);
    m.leaf.triangle(root,right,spine);
    m.leaf.triangle(spine,right,tip);
  }
}

export function monitors({m}: Kit, f: Frame, pair: boolean) {
  f.box(m.chrome,0,.015,0,.26,.029,.18);
  f.box(m.graphite,0,.216,0,.048,.417,.051);
  if (pair) f.box(m.chrome,0,.342,0,.721,.061,.042);
  for (const s of pair ? signs : [0]) {
    const screen=f.at(s*.313,0,.09,-s*.145);
    screen.box(m.ink,0,.386,0,.61,.36,.056);
    screen.panel(m.display,-.283,.283,.228,.546,.0295);
    screen.panel(m.glow,-.283,-.021,.515,.532,.0312);
    screen.panel(m.silver,-.21,.168,.375,.383,.0312);
    screen.panel(m.silver,-.21,.07,.338,.346,.0312);
  }
  f.box(m.ink,-.02,.012,.33,.351,.024,.128);
  f.box(m.chrome,.25,.014,.326,.062,.026,.092);
}

// The through lift lobby is repeated only at the actual walkable levels.
// Both banks are recessed, so the double-height volume can be crossed.
export function liftBank({m}: Kit, f: Frame, ground=false) {
  const room=ground ? 9.82 : 3.25;
  const front=ground?m.stone:m.ceiling;
  for (const s of signs) {
    const span=!ground && s>0 ? tourEnd-2.29 : 10.96;
    f.box(front,0,room/2,s*(2.23+span/2),15.28,room,span);
    const a=f.at(0,0,s*2.23,s===1?pi:0);
    for (let i=0; i<5; i++) {
      const c=(i-2)*2.97;
      a.box(m.graphite,c,1.363,.038,1.786,2.726,.078);
      a.box(m.chrome,c,1.188,.084,1.502,2.377,.026);
      a.box(m.ink,c,1.186,.102,.017,2.358,.016);
      a.box(m.edge,c,2.431,.097,1.635,.08,.096);
      for (const j of signs) a.box(m.edge,c+j*.799,1.19,.093,.067,2.379,.117);
      a.box(m.lamp,c,2.586,.101,.24,.051,.021);
      a.box(m.ink,c+.989,1.137,.055,.156,.41,.039);
      a.box(m.glow,c+.989,1.211,.081,.073,.078,.012);
    }
    for (const end of signs) {
      const port=f.at(end*7.65,0,0,-end*pi/2);
      port.box(m.graphite,s*2.27,1.637,.034,.221,3.27,.173);
      port.box(m.edge,s*2.179,1.572,.124,.054,3.15,.031);
      port.box(m.chrome,-end*s*(2.23+span/2),.079,.041,span-.24,.158,.082);
    }
  }
  if (ground) {
    f.box(front,0,6.58,0,15.28,6.48,4.47);
    for (const s of signs) {
      const port=f.at(s*7.65,0,0,-s*pi/2);
      port.box(m.graphite,0,3.279,.024,4.77,.18,.191);
      port.box(m.lamp,0,3.211,.119,4.36,.036,.039);
    }
  }
  f.box(m.ink,0,3.186,0,15.17,.122,4.425);
  for (const s of signs) f.box(m.lamp,0,3.119,s*1.486,14.61,.025,.091);
  for(let i=-2;i<=2;i++) f.box(m.ceiling,i*2.945,3.097,0,2.871,.059,2.721);
}
