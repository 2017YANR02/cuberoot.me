import { CircleGeometry, CylinderGeometry } from 'three';
import { type Face, type Point, planPoint, wordmark } from './space-shanghai-block';
import { landingPad } from './space-shanghai-roofs';
import { sheet } from './space-shanghai-residential';
import { box, level, s1, s2, shift, signs, threshold, type Bfc } from './space-shanghai-bund-bfc-kit';
import { officeFace, plinth, seam } from './space-shanghai-bund-bfc-facade';
import { riverOffice } from './space-shanghai-bund-bfc-office';
import { entrance, lobby } from './space-shanghai-bund-bfc-lobby';

const quadrant = 22.68;
const channel = 2.64;
const offset = (quadrant+channel)/2;
const radius = quadrant+channel/2;
const heights = [180, level(42), level(40)];

// The landing decks sit on opposite outside corners of the two buildings.
// Opposite the deck a low grille encloses the plant and exhaust stacks.
function roof(k: Bfc, f: Face, sx: number, sz: number, index: number) {
  const {g,m} = k;
  const top = heights[index];
  box(f,m.roof,0,top-.67,0,quadrant-.42,.845,quadrant-.41);
  for (const side of signs) {
    box(f,m.frame,side*(quadrant/2-.45),top-.228,0,.092,.147,quadrant-.64);
    box(f,m.frame,0,top-.227,side*(quadrant/2-.45),quadrant-.64,.142,.094);
  }
  // Close only the exposed parts of the two internal returns. The top of
  // the shared central casing is below all four quadrant roofs.
  const inner = heights[2]-1.53;
  const h = top-inner;
  box(f,m.vent,-sx*(quadrant/2-.19),top-h/2,0,.38,h,quadrant-.39);
  box(f,m.vent,0,top-h/2,-sz*(quadrant/2-.194),quadrant-.38,h,.388);
  if (!index) {
    const pad = shift(f, -sx*1.835, -sz*1.835);
    g.add(new CylinderGeometry(12.32,12.24,.215,56),m.frame.material,pad(0,top-.149));
    landingPad(g,planPoint(pad,0),top,12.04,Math.atan2(36.3,37.2),
      m.roof.material,m.ivory.material,m.led.material);
    return;
  }
  const air = shift(f, -sx*2.72, -sz*3.15);
  box(air,m.vent,0,top+.524,0,12.79,1.612,9.42);
  box(air,m.frame,0,top+1.354,0,12.9,.11,9.47);
  for (const s of signs) for (let i=-1;i<=1;i++) {
    const centre = shift(air, i*4.11, s*2.18);
    g.add(new CylinderGeometry(1.599,1.72,.469,12,1,true),m.vent.material,centre(0,top+1.62));
    g.add(new CircleGeometry(1.602,12).rotateX(-Math.PI/2),m.shade.material,centre(0,top+1.854));
    for (let j=0;j<4;j++) {
      const bar=shift(centre,0,0,j*Math.PI/4);
      const y=top+1.857+j*.003;
      m.frame.quad(bar(-1.519,y,.078),bar(1.519,y,.078),bar(1.519,y,-.078),bar(-1.519,y,-.078));
    }
  }
  for (const s of signs) {
    box(f,m.frame,7.1*s,top+.36,sz*6.81,2.54,1.24,2.28);
    box(f,m.vent,7.1*s,top+.951,sz*6.81,2.69,.243,2.42);
  }
}

function tower(k: Bfc, centre: Point, leading: number) {
  const {m,frame,font,g} = k;
  const [x,z] = centre;
  const active = leading < 0;
  const index = (sx: number,sz: number) => Number(sx!==leading)+Number(sz===leading);
  const base = frame(x,z);
  box(base,m.roof,0,heights[2]-1.237,0,45.54,.46,45.6);
  // Each mass has two street elevations. The four shadows between them
  // continue down to grade, unlike the bands of the service floors.
  for (const sx of signs) {
    const east = frame(x+sx*radius,z,-sx*Math.PI/2);
    const city = frame(x,z+sx*radius,sx===1 ? 0 : Math.PI);
    seam(k,east,channel,heights[Math.max(index(sx,-1),index(sx,1))]-.213);
    seam(k,city,channel,heights[Math.max(index(-1,sx),index(1,sx))]-.217);
    for (const sz of signs) {
      const n = index(sx,sz), top = heights[n];
      const front = frame(x+sx*offset,z+sz*radius,sz===1 ? 0 : Math.PI);
      const side = frame(x+sx*radius,z+sz*offset,-sx*Math.PI/2);
      const entry = sz===-leading;
      const seed = (active?415:23) + (sx===1?96:0) + (sz===1?48:0);
      const common = {base: level(n===2?5:6), top, bays: 7, width: quadrant};
      const view = active && sx===-1 && sz===-1;
      officeFace(k,front,{...common,seed,view});
      officeFace(k,side,{...common,seed:seed+23});
      if (view) riverOffice(k,front);
      plinth(k,front,quadrant,common.base,entry,seed,active && entry && sx===-leading);
      plinth(k,side,quadrant,common.base,false,seed+17);
      if (entry) {
        if (sx===-leading) entrance(k,front,active);
        else {
          sheet(m.clear,front,threshold,11.757,-9.49,9.49,-.533);
          for(let j=-5;j<=5;j++) box(front,m.frame,1.58*j,6.01,-.47,.108,11.5,.167);
          for(const y of [4.33,7.86,11.684]) box(front,m.copper,0,y,-.473,18.944,.125,.174);
          if (!active) {
            sheet(m.display,front,.22,12.1,-10,10,-2.169,32,0,43,2);
            for(const s of signs) box(front,m.copper,s*9.58,5.96,-1.23,.299,11.85,1.937);
            box(front,m.marble,0,.151,-1.28,19.2,.203,1.884);
            box(front,m.ivory,0,11.77,-1.277,19.06,.214,2.16);
          }
        }
      }
      roof(k,frame(x+sx*offset,z+sz*offset),sx,sz,n);
    }
  }
  if (active) lobby(k,frame(x,z+radius));
  const street = frame(x,z-leading*radius,active?0:Math.PI);
  const name = active?'S2':'S1';
  box(street,m.shade,0,3.016,-1.032,2.46,1.442,.22);
  wordmark(g,street,font,name,[0,3.016,-.889],1.433,.724,m.pearl.material,{depth:.053,weight:0,curveSegments:2});
}

export function southTowers(k: Bfc) {
  tower(k,s1,1);
  tower(k,s2,-1);
}
