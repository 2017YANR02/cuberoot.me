import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  back, bedroom, count, crown, entryX, entryZ, setback, floor, lobby, lodging, newBundHotel, parapet, pi, pitch, seam, sides, tower,
  type Artyzen, type Frame,
} from './space-shanghai-qiantan-artyzen-kit';
import { arrival } from './space-shanghai-qiantan-artyzen-arrival';
import { reception, room } from './space-shanghai-qiantan-artyzen-stay';

// P&T and Shun Tak's finished complex. The hotel and the adjoining
// theatre share OSM 1203106016. Only this module retires the 12 m infill.
export function qiantanArtyzen(lots: Lot, material: MaterialFactory, font: Font) {
  const k = newBundHotel(lots,material,font);
  hotelTower(k);
  podium(k);
  arrival(k);
  return k.group();
}

export function qiantanArtyzenStay(lots: Lot, material: MaterialFactory, font: Font) {
  const k = newBundHotel(lots,material,font,'Artyzen New Bund 31 Guest Floors');
  reception(k);
  room(k);
  return k.group();
}

function hotelTower({frame,m}: Artyzen) {
  const f = frame();
  const n = lodging.near;
  // Measured from the typical guest floor. Two south risers flank a
  // three-bay inset, with the first and last corner suites projecting.
  const plan: Plan = [
    [0,n],[58,n],[58,10.5],[58.8,10.5],[58.8,19.12],
    [47.85,19.12],[47.85,20.5],[35.45,20.5],[35.45,19.12],
    [21.15,19.12],[21.15,20.5],[10.15,20.5],[10.15,19.12],
    [-.8,19.12],[-.8,10.5],[0,10.5],
  ];
  f.slab(m.iron,plan,lobby+6.06,lobby+6.49);
  f.slab(m.iron,plan,parapet-.24,parapet+.14);
  let address = 0;
  plan.forEach(([x,z],i) => {
    const [u,v] = plan[(i+1)%plan.length];
    const length = Math.hypot(x-u,z-v);
    const face = frame(u,0,v,Math.atan2(z-v,x-u));
    const core = i===6 || i===10 || length<1.5;
    const cells = Math.max(1,Math.round(length/1.45));
    const unit = length/cells;
    const glass = (left:number, right:number, low:number, high:number) => {
      face.pane(core ? m.core : m.bay,left,right,low,high,0,(right-left)/unit,(high-low)/pitch,address+left/unit,(low-tower)/pitch);
    };
    if (i===0) {
      const a=length-lodging.right, b=length-lodging.left;
      glass(0,a,tower,parapet);
      glass(b,length,tower,parapet);
      glass(a,b,tower,bedroom);
      glass(a,b,bedroom+pitch,parapet);
      // L15 is a cut-out in the glass skin, with an insulated sill and
      // head. No illuminated hotel pane sits behind its clear window.
      face.fill(m.iron,a,b,bedroom-.015,bedroom+.18,-.12,.019);
      face.fill(m.iron,a,b,bedroom+3.64,bedroom+pitch,-.12,.023);
      face.pane(m.clear,a,b,bedroom+.165,bedroom+3.65,-.012);
    } else glass(0,length,tower,parapet);
    face.pane(m.core,0,length,lobby+6.44,tower,0,cells,1,address,-1);
    face.fill(m.iron,0,length,lobby+6.04,lobby+6.42,-.04,.094);
    for (const j of count(cells)) {
      face.box(j%4===0?m.iron:m.trim,j*unit,(parapet+lobby+6.4)/2,.029,j%4===0?.085:.043,parapet-lobby-6.4,.097);
    }
    if (length>1.5) {
      for (const j of count(15)) {
        const h=tower+j*pitch;
        face.box(m.iron,length/2,h-.076,.039,length-.015,.153,.094);
        face.box(m.trim,length/2,h+.184,.053,length-.021,.042,.081);
        if (!core) face.box(m.iron,length/2,h+.874,.023,length-.041,.043,.058);
      }
    }
    address+=cells;
  });

  // The open maintenance screen and the recessed dark plant enclosure
  // are separate. The illuminated battens continue down the two corners.
  function fence(face:Frame, w:number, cells:number, lit:boolean) {
    const height=crown-parapet;
    for (const i of count(cells)) {
      const x=i*w/cells+.022;
      face.box(m.iron,x,parapet+height/2,.022,.126,height,.265);
      if (lit || i%2===0) face.box(m.amber,x,parapet+height/2,.165,.081,height-.22,.033);
    }
    for (const i of count(5)) {
      face.box(m.trim,w/2,parapet+.15+(height-.23)*i/4,-.097,w-.034,.121,.14);
    }
  }
  const front=frame(58,0,n,pi);
  fence(front,58,40,true);
  fence(frame(0,0,20.5),58,40,true);
  fence(frame(0,0,n,pi/2),20.5-n,14,false);
  fence(frame(58,0,20.5,-pi/2),20.5-n,14,false);
  for (const x of [.23,57.77]) {
    front.box(m.iron,x,(parapet+lobby+6.12)/2,.142,.42,parapet-lobby-6.12,.305);
    front.box(m.amber,x,(parapet+lobby+6.23)/2,.299,.114,parapet-lobby-6.23,.046);
  }
  const label = (face:Frame) => {
    face.box(m.iron,19.42,crown-3.51,.235,22.64,3.79,.132);
    face.sign('ARTYZEN',[19.48,crown-3.46,.31],21.69,2.53,m.sign,.179);
    face.box(m.iron,3.36,crown-3.53,.229,4.24,4.25,.128);
    face.relief(m.sign,[[-1.74,-1.49],[-.68,1.64],[.51,1.64],[1.59,-1.49],[.6,-.862],[0,-.75],[-.71,-.85]],.16,3.36,crown-3.55,.31);
    face.disc(m.sign,3.36,crown-1.18,.398,.263,.31);
  };
  label(front);
  f.fill(m.screen,3.28,54.73,parapet+.122,crown-1.85,3.15,17.4);
  f.fill(m.iron,3.06,54.9,crown-1.91,crown-1.52,3.02,17.57);
  for (const x of [7,12,17,40,45,50]) {
    f.box(m.screen,x,crown-.97,10,4.03,1.24,9.3);
    for (const z of [7.75,12.23]) {
      f.disc(m.iron,x,crown-.316,z,1.71,.105,1.71,20);
      f.disc(m.trim,x,crown-.258,z,.34,.21,.34,12);
      for (const j of count(8)) f.at(x,crown-.237,z,j*pi/4).box(m.trim,1,0,0,1.28,.048,.098);
    }
  }
  for (const x of [19.4,36.64]) f.box(m.trim,x,crown-.982,10.24,.53,1.15,13.73);
  f.box(m.screen,28.11,crown-1.032,10.4,13.98,1.02,8.7);
  for (const z of [4.05,16.16]) f.box(m.trim,28.1,crown-1.16,z,16.96,.67,.62);
}

function podium({frame,m}: Artyzen) {
  const f=frame(), north=frame(seam,0,0,pi), south=frame(0,0,back);
  const west=frame(0,0,0,pi/2), east=frame(seam,0,back,-pi/2);
  const h=floor+5.56;
  f.fill(m.iron,0,seam,lobby-.42,lobby,0,back);
  f.fill(m.iron,0,seam,lobby+5.97,lobby+6.28,0,back);
  for (const [face,w] of [[north,seam],[west,back],[south,seam]] as const) {
    const bays=Math.round(w/1.63);
    if (face===south) {
      // A high, south-facing light slot opens into the triple bronze drum.
      face.pane(m.lobby,0,19.2+entryX,h,lobby,0,13,3);
      face.pane(m.lobby,24.05+entryX,w,h,lobby,0,15,3,16);
      face.pane(m.clear,19.2+entryX,24.05+entryX,h,9.32);
      face.pane(m.core,19.2+entryX,24.05+entryX,9.32,lobby,0,3,2,12);
    } else face.pane(m.lobby,0,w,h,lobby,0,bays,3);
    for (const i of count(bays)) {
      const x=w*i/bays;
      face.box(m.iron,x,(lobby+h)/2,.071,.098,lobby-h,.215);
      if (i%2===0) face.box(m.trim,x,(lobby+h)/2,.185,.081,lobby-h-.06,.035);
    }
    for (const y of [h,h+5.81,h+11.31,lobby-.32]) {
      face.box(m.iron,w/2,y,-.022,w-.024,.384,.35);
      face.box(m.trim,w/2,y+.12,.186,w-.012,.088,.092);
    }
    // The reception counters and lounge see the actual plaza. Behind
    // the lift core and service bays the backing is intentionally opaque.
    const service = face===south;
    if (!service) face.pane(m.clear,0,w,lobby,lobby+5.99);
    else face.pane(m.core,0,w,lobby,lobby+5.99,0,bays,1);
    for (const i of count(bays)) {
      face.box(m.iron,i*w/bays,lobby+3,.019,.081,6.01,.144);
    }
    for (const y of [lobby+.139,lobby+5.884]) face.box(m.iron,w/2,y,.034,w-.04,.227,.157);
  }
  // The podium continues east into the theatre instead of ending in
  // a freestanding glass box. The L5 corridor remains open at the seam.
  east.fill(m.iron,0,back,.18,lobby-.34,-.17,-.026);
  east.fill(m.stone,0,back-10.98,lobby,lobby+5.985,-.19,-.031);
  east.fill(m.stone,back-7.6,back,lobby,lobby+5.985,-.19,-.031);
  east.fill(m.white,back-10.98,back-7.6,lobby+3.22,lobby+5.956,-.19,-.031);
  // Until the glazed east gallery turns towards the ballroom the copper
  // leaves sit closed on the hotel side, in their own recessed reveal.
  for (const side of sides) {
    const u=back-9.29+side*.838;
    east.box(m.walnut,u,lobby+1.614,-.137,1.659,3.196,.051);
    east.box(m.brass,u-side*.719,lobby+1.22,-.201,.043,.77,.043);
  }
  f.fill(m.iron,0,setback,h-.45,h-.12,0,back);
  for (const z of [1.14,19.86]) {
    f.disc(m.bronze,1.44,(h+floor-.45)/2,z,.56,h-floor-.45,.56,24);
    f.disc(m.shadow,1.44,floor+.118,z,.588,.236,.588,24);
  }
  // The north half of the podium is the low western end in the OSM ring.
  // Keep the ground-floor bronze portal open to the forecourt.
  for (const face of [north,south]) {
    const a=face===north ? 0 : setback;
    const b=face===north ? seam-setback : seam;
    const runs=face===north ? [[a,seam-entryX-17.73],[seam-entryX-16.1,b]] : [[a,b]];
    for(const [l,r] of runs) {
      face.fill(m.white,l,r,floor,h-.174,-.22,-.008);
      face.box(m.shadow,(l+r)/2,floor+.169,.012,r-l,.334,.042);
      const bays=Math.round((r-l)/1.661);
      for(const j of count(bays)) {
        const x=l+(r-l)*j/bays;
        face.box(m.stone,x,(h+floor)/2,.003,.043,h-floor-.17,.032);
        for(const inc of [.334,.663,.992,1.321]) {
          if (x+inc<r-.042) face.box(m.white,x+inc,(h+floor+.144)/2,.015,.027,h-floor-.492,.062);
        }
      }
    }
    if(face===north) {
      face.fill(m.white,seam-entryX-17.73,seam-entryX-16.1,floor+2.809,h-.174,-.22,-.002);
      face.box(m.brass,seam-entryX-16.915,floor+2.822,-.121,1.754,.143,.305);
      for(const x of [16.157,17.67]) face.box(m.bronze,seam-entryX-x,floor+1.417,-.116,.107,2.834,.291);
    }
  }
  f.fill(m.white,setback-.04,17.37+entryX,h-.181,h+.06,.059,back-.031);
  f.fill(m.white,25.83+entryX,seam,h-.181,h+.06,.059,back-.031);
  f.fill(m.white,17.369+entryX,25.831+entryX,h-.181,h+.06,.059,11.45+entryZ);
  f.fill(m.iron,setback,seam,9.57,9.84,.11,back-.08);
}
