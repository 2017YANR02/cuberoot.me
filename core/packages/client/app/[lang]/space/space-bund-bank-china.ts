import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { length, localFace, type Face, type Lot } from './space-shanghai-block';
import { bankKit, centreZ, floor, frontPlane, pair, range, shift, shoulderInset, type BankKit, type Mat, type Opening } from './space-bund-bank-china-kit';
import { cloudBand, coinScreen } from './space-bund-bank-china-ornament';
import { bankEntrance, sideDoor } from './space-bund-bank-china-entry';
import { bankWing } from './space-bund-bank-china-wing';
import { bankRoof } from './space-bund-bank-china-roof';
import { bundFlag } from './space-bund-flag';

// No. 23, Zhongshan East 1st Road. Reconstructed against the repaired
// elevation, with the roof and flag datums from the restoration architect.
// The three connected strips are real, deep shuttered openings. On either
// side a separate course of stone screens admits light through a coin motif.
const base = 12.36, top = 61.58;
const shoulder = 43.04, step = 51.01, poleDeck = 57.43;
const crownWidth = 4.8;

function strip(k: BankKit, f: Face, x: number, z: number, start: number, end: number, w=1.17) {
  const {m,box,panel,meetingRail,glass}=k;
  const h = 1.74, recess = .321;
  const b = floor(start)-h/2, t=floor(end)+h/2;
  for (let i=start; i<=end; i++) {
    const y = floor(i);
    panel(f,x,y,z-recess,w,h,glass(x+.003*z,y));
    meetingRail(f,x,y,z-recess,w,h);
    if (i===end) continue;
    const mid=(y+floor(i+1))/2;
    box(f,x,mid,z-.256,w,3.31-h,.139,m.spandrel);
    for (const side of pair) k.bar(f,x,mid+side*.74,z-.178,w,.041,.045,m.frame);
  }
  return { x, y:(b+t)/2, w, h:t-b, depth:recess, kind:'slot' } satisfies Opening;
}

function centralFacade(k: BankKit, f: Face, half: number, river: boolean) {
  const { m,wall,quad,seal,text }=k;
  const w = crownWidth, recess = -.322, lip = 56.484;
  const centre: Opening[]=[];
  const pitch=1.932;
  // A five-window base course, eleven levels of connected spandrels,
  // five individual windows at the logo and three under the eaves.
  for (let j=-2; j<=2; j++) {
    const x=j*pitch, width=Math.abs(j)===2 ? 1.058 : 1.167;
    if (Math.abs(j)<2) centre.push(strip(k,f,x,recess,river ? 1 : 3,11,width));
    for (let i=river ? 0 : 2; i<=12; i++) {
      if (i>(river ? 0 : 2) && i<12 && Math.abs(j)<2) continue;
      centre.push({ x,y:floor(i),w:width,h:1.739 });
    }
  }
  wall(f,-w,w,river ? base : 19.74,lip,recess,centre);
  for (const side of pair) {
    const l = side<0 ? -half : w, r = side<0 ? -w : half;
    const x=side*7.147;
    const coins: Opening[] = [];
    for (let i=river ? 0 : 2; i<=12; i++) {
      coins.push({x,y:floor(i),w:.964,h:1.716,depth:.226,kind:'coin',material:m.coin});
      coinScreen(k,f,x,floor(i));
    }
    wall(f,l,r,river ? base : 19.74,lip,0,coins);
    const back=f(side*w,lip,recess), outside=f(side*w,lip,0);
    const start=river ? base : 19.74;
    if (side<0) quad(f(-w,start,0),f(-w,start,recess),back,outside,m.shade);
    else quad(f(w,start,recess),f(w,start,0),outside,back,m.shade);
    if (river) cloudBand(k,f,l,r,55.82,.005,5);
  }
  quad(f(-w,lip,recess),f(w,lip,recess),f(w,lip),f(-w,lip),m.shade);
  if (!river) {
    // The recessed bridge joins the public stair to the banking hall.
    k.sheet(f,-half,half,-.63,4.286,0,m.shade);
    k.sheet(f,-half,-2.9,4.286,8.416,0,m.shade);
    k.sheet(f,2.9,half,4.286,8.416,0,m.shade);
    k.sheet(f,-half,half,8.416,19.74,0,m.shade);
    quad(f(-w,19.74,0),f(w,19.74,0),f(w,19.74,recess),f(-w,19.74,recess),m.carving);
  }
  const attic:Opening[]=(river ? [-1,0,1] : [-2,-1,0,1,2]).map(i=>({x:i*pitch,y:floor(13),w:1.17,h:1.764}));
  // The extra pair beside the five attic sashes can be seen looking east
  // along Dianchi Road. The river-facing attic has only three sashes.
  if (!river) for (const s of pair) {
    attic.push({x:s*7.147,y:floor(13),w:.964,h:1.716,depth:.226,kind:'coin',material:m.coin});
    coinScreen(k,f,s*7.147,floor(13));
  }
  wall(f,-half,half,lip,top,0,attic);
  if (river) {
    seal(f,-3.086,55.731,recess-.009,1.519,.171);
    text(f,'中国银行',[.911,55.714,recess-.008],5.98,1.353,m.name,.158,.267,.134);
  }
}

function endBays(k: BankKit, f: Face, half: number, radius: number, river: boolean) {
  const { m,wall,quad,sheet }=k;
  for (const side of pair) {
    const left=side<0 ? -radius : half, right=side<0 ? -half : radius;
    const z=-shoulderInset, x=side*11.252;
    const windows: Opening[] = [];
    const first=river ? -2 : 2;
    for (let i=first; i<9; i++) windows.push({x,y:floor(i),w:1.192,h:i===-2 ? 1.207 : 1.758});
    wall(f,left,right,river ? 5.77 : -.63,shoulder,z,windows);
    if (river) sideDoor(k,f,side,left,right,z);
    // This short return at the chamfer of the front shoulders is visible
    // over the granite entrance from the opposite river bank.
    k.jog(f,side*half,river ? base : -.63,shoulder,side<0 ? z : 0,side<0 ? 0 : z,m.shade);
    const inside=radius-.36;
    const l=side<0 ? -inside : half, r=side<0 ? -half : inside;
    const set=-2.266;
    wall(f,l,r,shoulder,step,set,[9,10].map(i=>({x,y:floor(i),w:1.174,h:1.712})));
    quad(f(left,shoulder,z),f(right,shoulder,z),f(right,shoulder,set),f(left,shoulder,set),m.deck);
    sheet(f,left,right,shoulder,44.64,z,m.wall);
    const closeL=left+(side<0 ? .164 : 0), closeR=right-(side>0 ? .164 : 0);
    quad(f(left,44.64,z),f(right,44.64,z),f(closeR,44.64,z-.164),f(closeL,44.64,z-.164),m.carving);
    quad(f(closeR,shoulder,z-.164),f(closeL,shoulder,z-.164),f(closeL,44.64,z-.164),f(closeR,44.64,z-.164),m.shade);
    const inset=shift(f,0,0,set);
    k.course(inset,l,r,step-.117,.161,-.046,.152,m.carving,side<0 ? [1,0] : [0,1]);
    k.course(inset,l+.012,r-.012,step-.384,.323,-.004,.031,m.frieze,[0,0]);
    // Outer parapet end and the step return.
    const xa=side*half;
    const returnFace=localFace(f(xa,0)[0],f(xa,0)[2],(river ? -1 : 1)*side*Math.PI/2);
    const u=-side;
    sheet(returnFace,Math.min(0,u*set),Math.max(0,u*set),shoulder,step,0,m.wall);
  }
}

function flank(k: BankKit, side: number, half: number, radius: number, landing: number) {
  const { m,wall,box,sheet,quad,panel,text,seal }=k;
  const f=localFace(side*radius,centreZ,-side*Math.PI/2);
  const wide=-centreZ+frontPlane-shoulderInset, a=wide-1.805, b=4.214;
  const h=half-radius, setback=landing-radius;
  const windows: Opening[] = [-2.059,0,2.059].map(x=>strip(k,f,x,0,-2,9,1.178));
  for (const x of [-2.059,0,2.059]) windows.push({x,y:floor(10),w:1.178,h:1.71});
  windows.push({x:0,y:1.771,w:2.17,h:3.542,kind:'clear',depth:.585});
  wall(f,-b,b,-.63,step,0,windows);
  // The small entrance looks down Dianchi Road. The double leaf sits
  // behind the granite reveal and a recessed dark bronze transom.
  panel(f,0,1.771,-.585,2.17,3.542,m.blackout);
  for (const sign of pair) {
    box(f,sign*.512,1.564,-.558,.993,2.826,.099,m.bronze);
    panel(f,sign*.512,1.872,-.502,.846,1.826,m.glass[2]);
    box(f,sign*.082,1.353,-.45,.043,.69,.046,m.patina);
    box(f,sign*1.139,1.832,.058,.134,3.664,.166,m.carving);
  }
  box(f,0,3.633,.06,2.406,.191,.164,m.carving);
  box(f,0,.022,-.145,2.197,.292,.927,m.treads,true);
  if (side<0) {
    box(f,1.484,2.592,.036,.428,.247,.06,m.patina);
    text(f,'22',[1.484,2.602,.07],.228,.142,m.frame,.011);
  }
  for (const sign of pair) {
    const x=sign*6.787, lo=sign<0 ? -wide : b, hi=sign<0 ? -b : wide;
    const sideWindows: Opening[]=range(12).map(i=>({x,y:floor(i-3),w:1.052,h:1.703}));
    sideWindows.push({x,y:2.712,w:1.091,h:1.62});
    wall(f,lo,hi,-.63,shoulder,0,sideWindows);
    k.course(f,lo,hi,1.32,.193,0,.177,m.base,[0,0]);
    sheet(f,lo,hi,shoulder,44.64,0,m.wall);
    const closeL=lo+(sign<0 ? .164 : 0), closeR=hi-(sign>0 ? .164 : 0);
    quad(f(lo,44.64,0),f(hi,44.64,0),f(closeR,44.64,-.164),f(closeL,44.64,-.164),m.carving);
    quad(f(closeR,shoulder,-.164),f(closeL,shoulder,-.164),f(closeL,44.64,-.164),f(closeR,44.64,-.164),m.shade);
    const left=sign<0 ? -a : b, right=sign<0 ? -b : a;
    // Solid end cheeks frame the higher opening on the east and west.
    sheet(f,left,right,shoulder,step,-.36,m.wall);
    quad(f(left,shoulder,0),f(right,shoulder,0),f(right,shoulder,-.36),f(left,shoulder,-.36),m.deck);
    const q=sign*b;
    if (sign<0) quad(f(q,shoulder,-.36),f(q,shoulder,0),f(q,step,0),f(q,step,-.36),m.shade);
    else quad(f(q,shoulder,0),f(q,shoulder,-.36),f(q,step,-.36),f(q,step,0),m.shade);
    quad(f(left,step,-.36),f(right,step,-.36),f(right,step,h),f(left,step,h),m.deck);
    k.course(shift(f,0,0,-.36),left,right,step-.117,.161,-.046,.152,m.carving,sign<0 ? [1,0] : [0,1]);
    cloudBand(k,f,left+.012,right-.012,step-.515,-.354,4);
    const c=sign*6.358;
    const wallL=sign<0 ? centreZ-frontPlane : b;
    const wallR=sign<0 ? -b : -centreZ+frontPlane;
    wall(f,wallL,wallR,step,top,h,[52.037,54.667].map(y=>({x:c,y,w:1.062,h:1.705})));
    const bridge=sign*b;
    if (sign<0) quad(f(bridge,step,h),f(bridge,step,setback),f(bridge,poleDeck,setback),f(bridge,poleDeck,h),m.wall);
    else quad(f(bridge,step,setback),f(bridge,step,h),f(bridge,poleDeck,h),f(bridge,poleDeck,setback),m.wall);
    cloudBand(k,f,wallL,wallR,55.82,h+.004,6);
    if (sign===-side) {
      seal(f,sign*6.884,58.88,h+.006,1.684,.123);
      text(f,'BANK OF CHINA',[sign*6.884,57.523,h+.009],4.035,.369,m.name,.097);
    } else {
      const x=sign*7.084;
      // The shorter horizontal lattice on the rear half of the head.
      for (const i of [-1,0,1]) for (const j of [-1,1]) {
        panel(f,x+i*.363,58.88+j*.175,h+.018,.221,.194,m.coin);
      }
    }
  }
  quad(f(-b,step,0),f(b,step,0),f(b,step,setback),f(-b,step,setback),m.deck);
  k.course(f,-b,b,step-.12,.164,0,.126,m.carving,[0,0]);
  cloudBand(k,f,-b+.012,b-.012,step-.531,.012,9);
  wall(f,-b,b,step,poleDeck,setback,[-2.059,0,2.059].map(x=>({x,y:53.54,w:1.187,h:4.31})));
  quad(f(-b,poleDeck,setback),f(b,poleDeck,setback),f(b,poleDeck,h),f(-b,poleDeck,h),m.deck);
  wall(f,-b,b,poleDeck,top,h,[-2.059,0,2.059].map(x=>({x,y:58.49,w:1.167,h:1.52})));
  k.course(f,-b,b,poleDeck-.155,.176,setback,setback+.095,m.carving,[0,0]);
  for (const y of [57.78,58.21]) box(f,0,y,setback-.135,b*2,.052,.052,m.frame,true);
  for (const i of range(8)) box(f,-b+.135+i*(2*b-.27)/7,57.818,setback-.135,.058,.807,.058,m.frame,true);
}

export function bankChina(lots: Lot, material: MaterialFactory, font: Font) {
  const k = bankKit(lots,material,font);
  const footprint=k.plan(177995050), cap=k.plan(177995048);
  const radius=length(footprint[2],footprint[3])/2;
  const half=(cap[6][0]-cap[4][0])/2;
  const fixed=new Set<Mat>();
  const flagMaterial: typeof k.finish=(...args)=>{
    const mat=k.finish(...args);
    fixed.add(mat);
    return mat;
  };
  for (const side of pair) {
    const river=side===1;
    const f=localFace(0,river ? frontPlane : 2*centreZ-frontPlane,river ? 0 : Math.PI);
    centralFacade(k,f,half,river);
    endBays(k,f,half,radius,river);
    const landing=side<0 ? -cap[1][0] : cap[8][0];
    flank(k,side,half,radius,landing);
    bundFlag(k.g,flagMaterial,k.world(side*(landing-.246),poleDeck,centreZ),73.6-poleDeck,3.35);
  }
  bankEntrance(k,half);
  bankRoof(k,half,top);
  bankWing(k,k.plan(177998983));
  return k.bake(fixed);
}
