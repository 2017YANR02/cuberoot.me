import { localFace, type Face } from './space-shanghai-block';
import { backZ, east, frontZ, ground, lintel, north, signs, south, west, type Kit } from './space-shanghai-info-tower-kit';
import { telecom } from './space-shanghai-info-tower-crown';

const shoulder = 130.81;
const stripStart = 43.71, stripPitch = 4.35;
const roofSlab = 181.81;
const slope = (15.38 - 6.92) / 68.6;
const sunFace = (x: number) => 6.92 + (x + 37) * slope;
const ribbonDepth = 15.38;

// The service block is square to Century Avenue. Above it the glass
// runs obliquely, following way 525374009 and exposing a triangular ledge.
function ribbons(k: Kit, face: Face, rear: boolean) {
  const { m, window, rect } = k;
  const d = rear ? 14.85 : ribbonDepth;
  const a = rear ? -18.2 : -23.2, b = rear ? 23.2 : 18.2;
  const c = (a + b) / 2, w = b - a;
  const from = rear ? -25.45 : -31.24, to = rear ? 31.24 : 25.45;
  const back = rear ? 12.05 : 6;
  const pier = (u: number, v: number, low: number, high: number, out: number) => {
    rect(m.panel,face,(u+v)/2,(low+high)/2,(out+back)/2,v-u,high-low,out-back);
  };

  pier(from, to, lintel, stripStart, d);
  pier(rear ? b : from, rear ? to : a, stripStart, shoulder, d);
  if (rear) pier(from, a, stripStart, shoulder, d);
  for (let row = 0; row < 17; row++) {
    const low = stripStart + stripPitch * row, top = low + 1.257;
    const end = row === 16 ? 117.41 : low + stripPitch;
    window(m.strip,face,a,b,low,top,d-.433,28,1,rear ? 40 : 0,row+8);
    rect(m.seam,face,c,top-.063,d-.207,w,.127,.484);
    rect(m.frame,face,c,low+.048,d-.144,w,.094,.704);
    pier(a,b,top,end,d);
    if (!rear) rect(m.frame,face,b-.051,(low+top)/2,d-.4,.09,1.24,1.196);
  }
  // A two-storey clerestory sits below the white upper lintel.
  const bottom = 117.41, top = 125.89;
  pier(a,b,top,shoulder,d);
  window(m.blue,face,a,b,bottom,top,d-1.084,28,2,8,25);
  for (let i = 0; i <= 14; i++) {
    const x = a + w * i/14;
    rect(m.frame,face,x,(bottom+top)/2,d-.873,.119,top-bottom,.516);
    if ((i % 2) === 1) {
      rect(m.spine,face,x,bottom+2.56,d-.519,.435,2.69,.41);
      rect(m.lamp,face,x,bottom+3.909,d-.519,.422,.161,.394);
    }
  }
  for (const h of [bottom+.09,bottom+1.36,top-1.13,top-.095]) {
    rect(m.steel,face,c,h,d-.433,w,.148,.981);
  }
  for (const x of [a,b]) rect(m.frame,face,x,(bottom+top)/2,d-.58,.138,top-bottom,1.14);
}

function sideCores(k: Kit) {
  const { m, rect, drum, window, box } = k;
  for (const side of signs) {
    const isEast = side > 0, f = isEast ? east : west;
    const edge = isEast ? 31.65 : 36.97;
    const high = isEast ? 211.21 : 190.51;
    const z = isEast ? 13.73 : 6.83;
    const front = isEast ? -z : z;
    const slot = isEast ? .48 : -.38;
    const last = isEast ? 14.58 : -14.58;
    const left = Math.min(slot,last), right = Math.max(slot,last);
    const center = (left+right)/2, width = right - left;
    const head = isEast ? 194.86 : 179.64;
    const rows = isEast ? 36 : 33;
    const trim = (start: number, end: number, y0: number, y1: number, depth: number) =>
      rect(m.panel,f,(start+end)/2,(y0+y1)/2,edge-depth/2,Math.abs(end-start),y1-y0,depth);
    // Separate aluminium cheeks, a black full-height joint and a
    // cylindrical nose on the avenue side of each lift and stair core.
    trim(front,front*.321,ground,high,2.82);
    trim(front*.321 + side*.503,slot,ground,high,2.77);
    rect(m.vents,f,front*.321+side*.251,high/2,edge-.239,.507,high,.207);
    trim(slot,last,ground,36.024,2.61);
    trim(slot,last,head,high-8.02,2.58);
    trim(slot,last,high-2.6,high-.937,2.59);
    for (const u of [slot,last]) rect(m.spine,f,u,high/2,edge-.21,.53,high-1.91,.825);
    window(m.strip,f,left,right,high-8.02,high-2.6,edge-.833,9,1);
    rect(m.vents,f,center,high-5.26,edge-.63,width-.66,4.08,.079);
    for (const v of [-1,1]) {
      rect(m.frame,f,center,high-5.26+v*2.21,edge-.436,width,.14,.938);
    }
    for (let i = 0; i < rows; i++) {
      const pitch = (head-36.024)/rows, y = 36.024 + i*pitch;
      trim(slot,last,y,y+pitch-1.071,2.64);
      window(m.strip,f,left,right,y+pitch-1.071,y+pitch,edge-.473,8,1,33,i);
      rect(m.frame,f,center,y+pitch-1.036,edge-.13,width,.13,.89);
    }
    const outer = side * (edge-1.32);
    drum(m.spine,outer,high/2,z,1.315,high,20);
    drum(m.frame,outer,high-.122,z,1.331,.103,20);
    const gx = isEast ? 26.795 : -32.947;
    const level = isEast ? 184.9 : 173.45;
    const lower = isEast ? stripStart : shoulder;
    const upperSlot = (low:number, top:number, d:number) => {
      const count = Math.round((top-low)/4.047);
      window(m.strip,south,gx-1.415,gx+1.415,low,top,d-.125,2,count,70,0);
      for (let j = 0; j < count; j++) {
        const y = low + (top-low)*j/count;
        rect(m.panel,south,gx,y+.721,d+.048,2.817,1.437,.532);
        rect(m.frame,south,gx,y+1.503,d+.189,2.821,.131,.544);
        rect(m.spine,south,gx,y+2.96,d+.149,2.803,.083,.345);
      }
    };
    upperSlot(lower,level,z-.03);
    upperSlot(0,lower,ribbonDepth-.336);
    box(m.frame,gx-1.432,level/2,z+.154,.206,level,.317);
    box(m.frame,gx+1.395,level/2,z+.191,.201,level,.355);
    const returnX = side*(edge-4.391);
    const n = high-1.8;
    box(m.panel,returnX,n/2,-14.314,3.7,n,.937);
    box(m.vents,returnX,n/2,-14.861,.627,n,.265);
    const webZ = z-.628;
    const webX = side*(edge-4.08);
    if (isEast) {
      // The lattice legs bear on the plant deck. Leave the service
      // slot behind the eastern cheek open all the way up to the cap.
      box(m.seam,webX,(roofSlab+lintel)/2,(webZ-14.37)/2,3.606,roofSlab-lintel,webZ+14.37);
      box(m.seam,26.18,roofSlab-.154,.809,7.974,.297,7.964);
      for (const [a,b] of [[-14.37,-3.183],[4.791,webZ]]) {
        box(m.seam,webX,(n+roofSlab)/2,(a+b)/2,3.606,n-roofSlab,b-a);
        box(m.vents,25.726,195.52,(a+b)/2,.123,23.973,b-a-1.107);
        for (let i=0; i<7; i++) box(m.frame,25.604,183.422+i*4.023,(a+b)/2,.229,.208,b-a-.221);
      }
    } else {
      box(m.seam,webX,(n+lintel)/2,(webZ-14.37)/2,3.606,n-lintel,webZ+14.37);
      box(m.frame,gx,shoulder-.071,11.118,2.979,.136,8.887);
    }
    box(m.frame,side*(edge-1.247),n/2,-14.601,2.513,n,.242);
    telecom(k,f,front*.662,high-5.82,edge+.115,isEast ? 4.77 : 3.67,true);
  }
}

// The UV grid follows the real head heights. Clipping the sloping
// transom per bay would turn the top storey into a set of raked blinds.
function upperGlass(k: Kit) {
  const { m, box, slab, window } = k;
  const bay = 1.79, pitch = 3.82;
  const start = -31.24;
  const cut = start + 16*bay;
  const end = 25.45;
  const height = (x: number, upper: boolean) => (upper ? 192.67 : 180.29) + (x-cut)*.296;
  function pane(x1:number, x2:number, y:number, y1:number, y2:number) {
    const u = (x:number) => (x-start)/bay, v = (h:number) => 27 + (h-shoulder)/pitch;
    const p = (x:number,h:number):[number,number,number]=>[x,h,sunFace(x)];
    m.blue.triangle(p(x2,y),p(x2,y2),p(x1,y1),u(x2),v(y),u(x2),v(y2),u(x1),v(y1));
    m.blue.triangle(p(x2,y),p(x1,y1),p(x1,y),u(x2),v(y),u(x1),v(y1),u(x1),v(y));
    for (const s of [0,.3]) {
      m.frame.strut([x1,y1-s,sunFace(x1)],[x2,y2-s,sunFace(x2)],s ? .128 : .278);
    }
  }
  pane(start,cut,shoulder,height(start,false),height(cut,false));
  pane(cut,end,shoulder,height(cut,true),height(end,true));
  pane(18.2,end,stripStart,shoulder,shoulder);
  // The reverse of the weather screen is visible above the air plant
  // from the exchange side. Give it a steel lining and raking braces.
  const lining = (x:number,y:number,d:number):[number,number,number] => [x,y,sunFace(x)-d];
  for (let i=0; i<6; i++) {
    const a=cut+(end-cut)*i/6, b=cut+(end-cut)*(i+1)/6;
    const p = height(a,true)-.119, q = height(b,true)-.119;
    m.seam.quad(lining(a,181.73,.196),lining(a,p,.196),lining(b,q,.196),lining(b,181.73,.196));
    m.frame.strut(lining(a,181.68,.37),lining(a,p,.37),.238);
    m.frame.strut(lining(a,p,.37),lining(b,q,.37),.236);
    m.steel.strut(lining(a,182,.381),lining(b,q-.344,.381),.173);
    m.steel.strut(lining(a,p-.344,.381),lining(b,182,.381),.164);
  }
  box(m.frame,end+.147,191.22,sunFace(end)-.173,.48,19.526,.44);
  // Glossy vertical return of the blue curtain beside the mechanical bays.
  window(m.strip,east,-ribbonDepth,-sunFace(18.2),stripStart,shoulder,18.215,1,22);
  for (let j = 0; j <= 32; j++) {
    const x = Math.min(end, start+j*bay), top = height(x, x>=cut);
    const base = x > 18.2 ? stripStart : shoulder;
    box(m.frame,x,(top+base)/2,sunFace(x)+.059,.078,top-base,.182);
  }
  for (let j = 1; j <= 36; j++) {
    const y = shoulder+pitch*j/2;
    const from = y>height(cut,false) ? Math.max(cut, cut+(y-height(cut,true))/.296) : Math.max(start,cut+(y-height(cut,false))/.296);
    if (from < end) m.frame.strut([from,y,sunFace(from)+.098],[end,y,sunFace(end)+.098],j%2 ? .047 : .067);
  }
  const wallTop = 180.53;
  window(m.blue,north,-end,-start,shoulder,wallTop,14.85,32,13,50,27);
  for (let i = 0; i <= 16; i++) {
    const x = start + (end-start)*i/16;
    box(m.frame,x,(wallTop+shoulder)/2,-14.924,.127,wallTop-shoulder,.16);
  }
  // The west edge of the roof drops behind the white baffles.
  slab(m.seam,[[start,-14.67],[end,-14.67],[end,11.3],[cut,5.47],[start,2.61]],roofSlab-.741,.719);
  box(m.panel,-2.93,181.07,-14.423,end-start,1.08,.91);
  box(m.vents,-17.31,175.18,2.546,27.84,10.25,.39);
  box(m.seam,11.47,184.21,8.971,27.01,5.236,.38);
  for (let j = 0; j < 4; j++) {
    const x = start+(j+.5)*7.15, top = 187.62+j*1.497;
    const foot = 169;
    // Four separate canted air deflectors. The gap between successive
    // panels is visible from the west.
    const front = localFace(x,sunFace(x)-2.761,-.381);
    k.rect(m.spine,front,0,(foot+top)/2,0,7.128,top-foot,.477);
    k.rect(m.frame,front,0,top-.147,.035,7.186,.251,.544);
    k.rect(m.steel,front,0,top-3.535,-1.21,.437,7.07,2.05);
  }
  // The steel grillage tying the east corner to the mast is open to sky.
  for (const s of [0,1,2,3]) {
    const a = 21.96 + 1.822*s;
    const y = 187.71+4.22*s;
    m.frame.strut([a,y,4.61],[a,y,13.62],.312);
    m.frame.strut([a,y,4.61],[a,y-6.08,13.62],.183);
  }
}

export function infoShaft(k: Kit) {
  const { box, m } = k;
  // Inner concrete web between the two projecting service cores.
  box(m.seam,-2.74,82.8,-2.64,61.4,95.18,17.0);
  box(m.panel,-2.73,lintel+.22,-.279,62.03,.44,frontZ-backZ);
  box(m.panel,-2.73,lintel+4.211,-15.69,62.13,8.42,3.077);
  box(m.panel,-2.935,lintel+4.208,15.662,56.69,8.416,1.991);
  box(m.panel,-2.63,shoulder-.216,10.54,57.045,.414,9.653);
  box(m.panel,-35.729,shoulder/2,9.71,2.486,shoulder,11.325);
  box(m.panel,29.148,17.61,14.905,1.468,35.22,2.957);
  ribbons(k,south,false);
  ribbons(k,north,true);
  sideCores(k);
  upperGlass(k);
}
