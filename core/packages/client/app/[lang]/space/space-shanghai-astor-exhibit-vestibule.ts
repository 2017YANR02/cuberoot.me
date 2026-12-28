import * as THREE from 'three';
import { pair, seq, shift, tau, type Mat } from './space-bund-astor-kit';
import { onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';
import { crystal } from './space-shanghai-astor-exhibit-light';
import { axis, outsideDepth, radiusIn as R, ringFace, room, sideLights } from './space-shanghai-astor-exhibit-plan';
import { field, readingWindow } from './space-shanghai-astor-exhibit-windows';
import { vestibuleCollection } from './space-shanghai-astor-exhibit-objects';

const outer = R + .2;
const aDoor = Math.asin(.81/R), aArch = Math.asin(.898/R);
const aWindow = Math.atan2(4.65*Math.cos(Math.PI/12)*.5, outsideDepth-4.65*Math.cos(Math.PI/12)*(1-Math.cos(Math.PI/6)));
const halfWindow = Math.asin(.567/R);

const arc = (start: number, end: number, r: number, y: number, count: number) =>
  seq(count+1).map(i => {
    const t = start + (end-start) * i/count;
    return axis(r*Math.sin(t), y, r*Math.cos(t));
  });

// Alternating exposed brick and ashlar courses survive in the turret.
// The bond follows the radius so the vertical joints turn with the wall.
function drum(k: ReadingKit, start: number, end: number) {
  const {m,g}=k;
  const left=Math.min(start,end), right=Math.max(start,end);
  const n=Math.ceil((right-left)/.124);
  const band = (r: number, y: number, top: number, mat: Mat) =>
    ribbon(g,arc(left,right,r,y,n),arc(left,right,r,top,n),mat);
  band(R,0,room.top,m.marble);
  for (const i of seq(7)) {
    const y=.264+.536*i;
    band(R-.011,y,y+.315,m.russet);
    for (let row=0;row<4;row++) {
      const low=y+.079*row;
      if (row) band(R-.016,low-.005,low+.004,m.ivory);
      const span=.242/R, off=row%2?.5:1;
      for (let t=left+off*span;t<right-.01;t+=span) {
        k.print(ringFace(t,R-.023),0,low+.039,0,.01,.069,m.ivory);
      }
    }
  }
  band(R-.032,.034,.161,m.cool);
  band(R-.048,.151,.176,m.ivory);
}

function pier(k: ReadingKit, a: number, w: number) {
  const {m,box}=k;
  const f=ringFace(a,R-.019);
  box(f,0,2.163,.008,w,4.308,.164,m.marble,1,6);
  for(const [y,h,d,b] of [[.076,.154,.156,.094],[.175,.048,.128,.057],
    [4.153,.066,.13,.065],[4.252,.129,.177,.127],[4.344,.058,.22,.17]]) {
    box(f,0,y,d*.52,w+b,h,d,m.cool);
  }
}

function circularTrim(k: ReadingKit) {
  const {m,g,box}=k;
  const cornice = [[4.316,2.448],[4.379,2.389],[4.444,2.387],[4.477,2.314],
    [4.564,2.296],[4.591,2.254],[4.788,2.249],[4.821,2.168],[4.934,2.071],
    [4.986,2.045],[5.035,1.916]] as const;
  for(let i=1;i<cornice.length;i++){
    const [a,b]=cornice[i-1], [c,d]=cornice[i];
    ribbon(g,arc(0,tau,b,a,48),arc(0,tau,d,c,48),i<4?m.marble:m.ivory);
  }
  for (const j of seq(32)) {
    const a=j*tau/32;
    const f=ringFace(a,2.23);
    box(f,0,4.698,.029,.091,.136,.118,m.gilt);
    box(f,0,4.71,.086,.043,.107,.04,m.bronze);
  }
  // The painted ceiling remains closed. A scalloped blue centre and a
  // hazy edge evoke its cloud field without cutting a false skylight.
  const ceiling: Face = (x,h,v=0)=>axis(x,5.047-v,h);
  k.cyl(axis,0,5.092,0,2.061,.09,m.mist,2.06,48);
  const cloud = (r:number, seed:number, n=80): Point[] => seq(n).map(i=>{
    const a=tau*i/n;
    const d=r*(1+.074*Math.cos(a*7+seed)+.047*Math.cos(a*13+seed)+.03*Math.sin(29*a));
    return [d*Math.cos(a),d*Math.sin(a)];
  });
  k.cutout(ceiling,cloud(1.602,.45),.006,m.sky);
  for (const j of seq(8)) {
    const f=shift(axis,1.594*Math.sin(.7854*j),0,1.594*Math.cos(.7854*j),-.7854*j);
    const paint: Face = (x,y,v=0)=>f(x,5.034-v,y);
    k.cutout(paint,cloud(.213,j,24).map(([x,y]):Point=>[x*1.48,y]),.004,m.mist);
  }
  crystal(k,axis,5.03,3.094,true);
}

function floor(k: ReadingKit) {
  const {g,m}=k;
  k.cyl(axis,0,-.006,0,outer+.017,.056,m.terrazzo,outer+.017,56);
  const tessera=(a:number,b:number,h:number,mat:Mat)=>{
    const ring = a === 0 ? new THREE.CircleGeometry(b,52) : new THREE.RingGeometry(a,b,52);
    onFace(g,axis,ring.rotateX(-Math.PI/2).translate(0,h,0),mat);
  };
  tessera(0,.444,.024,m.russet);
  tessera(.444,.455,.024,m.bronze);
  tessera(.455,.834,.024,m.gilt);
  tessera(.834,.844,.024,m.cool);
  for (const j of seq(3)) {
    const f=shift(axis,0,.028,0,.37+j*tau/3);
    const surface: Face=(x,y,z=0)=>f(x,z,-y);
    k.cutout(surface,[[0,.016],[-.101,.235],[0,.422],[.101,.235]],0,m.mist);
  }
}

// Both pairs park against their jambs, leaving each passage open. In
// this frame +Z points into the vestibule for either pair of door leaves.
function foldedDoors(k: ReadingKit, f: Face, gap: number, low: number, high: number, pivot: number) {
  const {box,sheet,m,g}=k;
  const span=gap-.071, h=high-low-.027, mid=low+.014+h/2;
  for (const s of pair) {
    const leaf=shift(f,s*(gap-.056),mid,pivot+span/2,s*Math.PI/2);
    for (const side of pair) {
      box(leaf,side*(span/2-.041),0,0,.082,h,.064,m.oak);
      box(leaf,side*(span/2-.082),.051,.001,.014,h-.298,.081,m.bronze);
    }
    box(leaf,0,-h/2+.101,0,span-.164,.202,.064,m.oak);
    box(leaf,0,h/2-.057,0,span-.164,.114,.064,m.oak);
    box(leaf,0,-h/2+.056,.034,span-.196,.081,.019,m.bronze);
    sheet(leaf,0,.044,0,span-.16,h-.315);
    for (const y of [.553,1.523,2.032]) {
      k.cyl(leaf,-s*(span/2-.041),y-h/2,0,.023,.117,m.bronze,.023,6);
    }
    const t=s*(span/2-.05);
    g.beam(leaf(t,1.023-mid,.122),leaf(t,1.581-mid,.122),.027,m.bronze,.027,true);
    for(const y of [1.023,1.581]) box(leaf,t,y-mid,.078,.044,.044,.107,m.gilt);
  }
}

function streetDoor(k: ReadingKit) {
  const {box,m}=k;
  const f=ringFace(0,outsideDepth);
  const recess=outsideDepth-R*Math.cos(aDoor);
  box(f,0,.047,.427,1.657,.136,1.117,m.cool);
  box(f,0,.114,.436,1.641,.016,1.112,m.marble);
  box(f,0,.091,.984,1.651,.049,.044,m.terrazzo);
  for (const s of pair) {
    box(f,s*.862,1.443,recess*.6,.162,2.887,recess*.83,m.marble);
    box(f,s*.782,1.505,recess,.079,2.798,.126,m.wood);
  }
  box(f,0,2.902,recess*.64,1.665,.112,recess*.806,m.wood);
  box(f,0,4.154,recess+.021,1.63,2.462,.252,m.marble);
  // Interior timber glazing bars frame the existing dark street transom.
  box(f,0,3.528,recess+.162,1.425,1.138,.057,m.ink);
  for(const i of [-2,-1,0,1,2]) box(f,i*.35,3.518,recess+.192,.04,1.189,.055,m.wood);
  for(const y of [2.951,3.631,4.096]) box(f,0,y,recess+.207,1.534,.068,.076,m.wood);
  foldedDoors(k,f,.762,.135,2.843,.353);
}

function innerArch(k: ReadingKit) {
  const {box,m,section,cutout,g}=k;
  const f=ringFace(Math.PI,R*Math.cos(aArch));
  const y=2.432,w=.895,rise=.82;
  const curve=(e:number)=>field(w,y,rise,e);
  section(f,[...curve(0),[.898,room.top],[-.898,room.top]],-.329,.329,m.marble);
  cutout(f,curve(0),-.124,m.glass);
  for(const s of pair) {
    // The curved masonry is thicker than the glazing. Close the
    // wedge between the inner arch and the outside of the drum.
    box(f,s*.951,3.879,-.146,.138,2.962,.275,m.marble);
    const side = shift(f,0,0,s===1?.022:-.363,s===1?0:Math.PI);
    for (const [off,d,mat] of [[-.049,.066,m.wood],[.047,.145,m.marble],[.161,.091,m.ivory],
      [.216,.13,m.marble],[.298,.064,m.cool]] as const) {
      k.arch(side,curve(off),curve(off+d),-.068,.104+off*.19,mat);
    }
    for(const i of pair) {
      box(side,i*1.043,1.219,-.058,.302,2.438,.235,m.marble);
      for(const [h,scale] of [[.099,1],[.229,.874],[2.292,.85],[2.408,1.037]]) {
        box(side,i*1.043,h,.01,.357*scale,.114,.273,m.ivory);
      }
      for(const n of [-1,0,1]) box(side,i*1.043+n*.078,2.652,.021,.047,.43,.157,m.cool);
    }
  }
  const band = (r: number) => field(r,y,r*.92);
  section(f,[...band(.402),...band(.449).reverse()],-.178,.125,m.oak);
  for (const a of [-.816,0,.816]) {
    g.beam(f(.419*Math.sin(a),y+.387*Math.cos(a),-.119),
      f(.86*Math.sin(a),y+.814*Math.cos(a),-.119),.045,m.wood,.074);
  }
  box(f,0,y,-.143,1.789,.104,.441,m.wood);
  for(const s of pair)box(f,.854*s,1.218,-.174,.097,2.436,.422,m.wood);
  box(f,0,.012,-.141,1.804,.045,.745,m.marble);
  foldedDoors(k,f,.817,.046,2.377,.042);
}

export function vestibule(k: ReadingKit) {
  floor(k);
  const cut=aWindow-halfWindow, far=aWindow+halfWindow;
  for(const s of pair) {
    drum(k,s*aDoor,s*cut);
    drum(k,s*far,s*(Math.PI-aArch));
    for(const [a,width] of [[.419,.321],[1.108,.393],[1.992,.489],[2.683,.183]]) pier(k,s*a,width);
    const a=s>0?Math.PI*.75:-Math.PI+aArch;
    const b=s>0?Math.PI-aArch:-Math.PI*.75;
    for(const [r,y,h,mat] of [[outer,0,room.top,k.m.plaster],[outer+.028,0,.16,k.m.wood],
      [outer+.023,4.792,4.941,k.m.ivory]] as const){
      ribbon(k.g,arc(a,b,r,h,8),arc(a,b,r,y,8),mat);
    }
  }
  for(const [i,s] of pair.entries()){
    const win=ringFace(s*aWindow,R*Math.cos(halfWindow));
    readingWindow(k,sideLights[i],win,.567);
  }
  circularTrim(k);
  streetDoor(k);
  innerArch(k);
  vestibuleCollection(k);
}
