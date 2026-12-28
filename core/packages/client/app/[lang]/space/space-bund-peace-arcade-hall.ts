import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face } from './space-shanghai-block';
import { bays, ceiling, drumZ, flank, floorY, hallWidth, offset, origin, outerCeiling, rearZ, shoulder, sides, type Arcade } from './space-bund-peace-arcade-kit';
import { ovalBand, upperWindow } from './space-bund-peace-arcade-doors';

type Mat = THREE.Material;

// Measured from the same pier lines as the pendants and reception desks.
export function pavementBorder(a: Arcade, f: Face, w: number, d: number, width: number, mat: Mat) {
  for (const s of sides) {
    a.deck(f,0,floorY+.005,(d-width)/2*s,w,width,mat,.682);
    a.deck(f,(w-width)/2*s,floorY+.005,0,width,d-width*2,mat,.682);
  }
}

function stoneBorders(a: Arcade) {
  const {m,deck,text} = a;
  deck(origin,0,floorY,(8+drumZ)/2,hallWidth,drumZ-8,m.floor,.273);
  for (const z of bays) {
    const bay = localFace(0,z,0);
    pavementBorder(a,bay,5.914,6.56,.047,m.line);
    pavementBorder(a,bay,5.82,6.466,.147,m.tan);
    pavementBorder(a,bay,5.526,6.172,.036,m.line);
  }
  deck(origin,0,floorY+.011,19.458,2.329,3.74,m.black,.316);
  const rug: Face = (u,y,v=0) => [u,floorY+.015+v,19.476-y];
  text(rug,'Fairmont',0,.086,0,1.271,.326,m.brass,.281);
  text(rug,'PEACE HOTEL',0,-.239,0,1.429,.14,m.biscuit);
}

function coffer(a: Arcade, f: Face, top: number, w: number, d: number, small = false) {
  const {g,m,box,deck} = a;
  // Short rails are turned into their own coordinates. The gold interlace
  // on all four sides therefore runs along, not across, the moulding.
  for (let i=0; i<4; ++i) {
    const along = (i%2 ? d : w)-.004, across = (i%2 ? w : d)-.004;
    const e = offset(f,0,0,i*Math.PI/2);
    const t = (inset: number) => across/2-inset;
    const length = (inset: number, width: number) => along-2*inset+(i%2 ? -width : width);
    const bead = (h: number, far: number, width: number, depth: number, mat: Mat) =>
      box(e,0,top-h,t(far),length(far,width),depth,width,mat);
    bead(.103,.055,.11,.217,m.ivory);
    bead(.088,.133,.062,.185,small ? m.biscuit : m.rose);
    bead(.054,.177,.047,.119,m.ivory);
    const span = length(.264,.118);
    const gilding = new THREE.PlaneGeometry(span,.118).rotateX(Math.PI/2);
    const uv = gilding.getAttribute('uv');
    for (let k=0; k<uv.count; ++k) uv.setX(k,uv.getX(k)*Math.round(span/.122));
    onFace(g,e,gilding.translate(0,top-.021,t(.264)),m.chain);
    if (small) continue;
    bead(.032,.332,.03,.079,m.biscuit);
    deck(e,0,top-.012,t(.477),length(.477,.091),.091,m.rose,0,false);
    bead(.014,.551,.038,.033,m.ivory);
  }
}

function hallCeiling(a: Arcade) {
  const { m,box,deck,pendant,glow } = a;
  const pitch = (drumZ-8)/6;
  deck(origin,0,ceiling,(8+drumZ)/2,hallWidth,drumZ-8,m.ivory,.5,false);
  // The last two rows taper to the oblique exterior. They meet the
  // clerestory at a continuous edge, even on the short east return.
  for (let i=-1; i<=1; ++i) {
    const x = i*hallWidth/3;
    for (let j=0; j<6; ++j)
      coffer(a,localFace(x,8+(j+.5)*pitch,0),ceiling,hallWidth/3,pitch);
    const dz = (rearZ(x)-drumZ)/2;
    for (const k of [0,1]) {
      const warped: Face = (u,y,v=0) =>
        [x+u,y,drumZ+(rearZ(x+u)-drumZ)*(k+.5+v/dz)/2];
      coffer(a,warped,k ? outerCeiling : ceiling,hallWidth/3,dz);
    }
  }
  for (const z of bays) {
    pendant([0,ceiling,z],1.314,2.443);
    for (const s of sides) glow([s*2.868,7.109,z],.341);
  }
  for (const s of sides) {
    box(origin,s*3.134,7.443,(8+drumZ)/2,.165,.115,drumZ-8,m.ivory);
    box(origin,s*3.124,7.371,(8+drumZ)/2,.159,.035,drumZ-8,m.brass);
  }
}

function pier(a: Arcade, side: number, z: number) {
  const {m,panel,box} = a;
  const f = flank(side,shoulder,z);
  box(f,0,3.83,-.228,.794,7.641,.432,m.slab);
  panel(f,0,3.851,.001,.772,7.596,m.ivory,.379);
  for (const s of sides) {
    ovalBand(a,f,s*.322,3.883,.007,7.094,true,.144);
    box(f,s*.182,3.839,.012,.019,7.047,.023,m.iron);
    box(f,s*.131,3.839,.018,.034,7.081,.031,m.biscuit);
    const reveal = offset(f,s*.398,-.228,-s*Math.PI/2);
    panel(reveal,0,1.996,.005,.429,3.449,m.ivory,.377);
    box(reveal,0,2.033,.014,.037,3.355,.034,m.biscuit);
  }
  box(f,0,.229,-.203,.914,.382,.538,m.iron);
  box(f,0,.437,-.204,.879,.036,.494,m.dark);
  box(f,0,.458,-.211,.823,.021,.476,m.brass);
  box(f,0,7.332,-.229,.814,.082,.49,m.biscuit);
}

// Air returns over the two open bays on each side carry nested flattened
// hexagons. Keep all the space below them open up to the column faces.
function lintel(a: Arcade, side: number, z: number, w: number) {
  const {g,m,panel,box,frame} = a;
  const f = flank(side,shoulder,z);
  box(f,0,5.536,-.234,w,4.211,.431,m.slab);
  panel(f,0,5.547,.004,w,4.184,m.slab,.413);
  const span = (w-.347)/4;
  for (let j=0; j<4; ++j) {
    const vent = offset(f,span*(j-1.5),.021);
    const width = span-.122;
    panel(vent,0,3.991,0,width,.705,m.black);
    frame(vent,0,3.991,.018,width+.018,.721,.048,.05,m.dark);
    const outline = (r: number) => [[-.48,0],[-.261,.224],[.261,.224],[.48,0],
      [.261,-.224],[-.261,-.224],[-.48,0]].map(([x,y])=>vent(x*width*r,3.991+y*r,.034));
    for (const scale of [.94,.691,.439])
      ribbon(g,outline(scale+.024),outline(scale-.024),m.oxide);
    for (const dx of [-.031,.031]) box(vent,dx,3.991,.054,.021,.625,.013,m.oxide);
  }
  box(f,0,3.428,-.222,w+.039,.1,.512,m.biscuit);
  box(f,0,3.352,-.219,w+.043,.057,.521,m.ivory);
  frame(f,0,4.891,.038,w-.653,.626,.044,.047,m.dark);
  for (const s of sides) box(f,s*(w/2-.18),4.891,.041,.121,.626,.053,m.dark);
  upperWindow(a,f,w-.168,5.441,7.232,.041);
  box(f,0,5.367,.073,w-.055,.093,.169,m.slab);
  ovalBand(a,f,0,7.319,.049,w-.118,false,.129);
}

export function arcadeHall(a: Arcade) {
  stoneBorders(a);
  hallCeiling(a);
  const piers = [8.47,14.95,21.46];
  for (const s of sides) {
    for (const z of piers) pier(a,s,z);
    for (const i of [0,1]) {
      const z = (piers[i]+piers[i+1])/2;
      lintel(a,s,z,piers[i+1]-piers[i]-.778);
    }
  }
}

export const wingEnd = (s: number) => s>0 ? 25.313 : drumZ;
export const back = 9.726;

export function sideRoom(a: Arcade, s: number) {
  const {m,panel,box,deck,glow,pendant} = a;
  const end = wingEnd(s), begin = 8.108, d = end-begin, w = back-shoulder;
  const f = localFace(s*(shoulder+back)/2,(begin+end)/2,0);
  deck(f,0,floorY,0,w,d,m.floor,.288);
  deck(f,0,3.781,0,w,d,m.ivory,.511,false);
  const wall = flank(s,back,(begin+end)/2);
  panel(wall,0,1.903,0,d,3.793,m.wood,.376);
  box(wall,0,.183,.036,d,.312,.081,m.iron);
  box(wall,0,3.561,.066,d,.137,.157,m.dark);
  for (const sign of sides) {
    const cap = offset(f,0,sign*d/2,sign>0 ? Math.PI : 0);
    panel(cap,0,1.911,0,w,3.763,sign>0 && s>0 ? m.silk : m.wood,.357);
    box(cap,0,.176,.038,w,.311,.087,m.iron);
    for (const dx of [-1.881,0,1.881])
      a.frame(cap,dx,1.94,.048,1.799,2.909,.046,.062,sign>0 && s>0 ? m.biscuit : m.dark);
  }
  const tangent = flank(s,shoulder+.644,(begin+drumZ)/2);
  box(tangent,0,3.393,-.055,drumZ-begin,.133,.198,m.ivory);
  const ceilingBay = (z: number, depth: number) => {
    // Set the first rail behind the face of the grille. A full-width
    // coffer would protrude through its lower row when viewed across the hall.
    const axis = localFace(s*6.47,z,0);
    coffer(a,axis,3.781,6.356,depth,true);
    for (const sign of sides) {
      box(axis,sign*2.854,3.571,0,.101,.143,depth-.66,m.ivory);
      box(axis,sign*2.812,3.643,0,.051,.058,depth-.73,m.wick);
      box(axis,0,3.58,sign*(depth/2-.379),5.73,.122,.115,m.ivory);
      box(axis,0,3.64,sign*(depth/2-.336),5.695,.063,.046,m.wick);
      glow(axis(sign*2.58,3.441,0),.36);
    }
    pendant([s*6.21,3.781,z],.811,1.075);
  };
  for (const z of bays) {
    const tile = localFace(s*6.48,z,0);
    pavementBorder(a,tile,6.041,6.345,.043,m.line);
    pavementBorder(a,tile,5.955,6.259,.087,m.tan);
    pavementBorder(a,tile,5.781,6.085,.038,m.line);
    ceilingBay(z,6.95);
  }
  if (s>0) {
    ceilingBay((drumZ+end)/2,end-drumZ);
    const edge = flank(-1,-shoulder,(drumZ+end)/2);
    panel(edge,0,1.909,0,end-drumZ,3.768,m.wood,.361);
  }
}
