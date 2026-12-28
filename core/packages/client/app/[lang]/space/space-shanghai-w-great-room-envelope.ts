import type { Material } from 'three';
import { length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import type { Events } from './space-shanghai-w-great-room-kit';
import {
  east, entry, great, greatDoors, greatHead, left, mega, megaDoors, megaHead, north, south, voidEdge,
  west, wingHead, type Halls,
} from './space-shanghai-w-great-room-plan';

export function along(level: Face, a: Point,b: Point) {
  return at(level,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));
}

function plates(k: Events, h: Halls) {
  function slab(level: Face, plan: Plan, y: number, thickness: number, finish: Material, well=false) {
    const atLevel = (p: Plan) => p.map(([x,z])=>planPoint(level,x,z));
    k.g.extrude({points:atLevel(plan),holes:well?[atLevel(voidEdge)]:[]},level(0,y)[1],thickness,finish);
  }
  slab(great,h.deck,-.266,.266,k.m.plum);
  slab(great,h.vault,greatHead,.112,k.m.ivory);
  slab(great,h.soffit,wingHead,.094,k.m.ivory,true);
  slab(mega,h.sky,-.253,.253,k.m.cream,true);
  slab(mega,h.sky,megaHead,.137,k.m.ivory);
  for(let i=1;i<h.seam.length;i++) {
    const a=h.seam[i-1], b=h.seam[i], head=(greatHead+wingHead)/2;
    const f=along(great,a,b), w=length(a,b);
    k.box(f,[w,.682,.067],[0,head,0],k.m.brass);
    k.box(f,[w,.041,.073],[0,wingHead-.01,.044],k.m.amber);
  }
}

// A shallow folded fabric face on each acoustic panel. The light grazes
// alternate facets. Only the corner and transom mouldings project further.
function wall(k: Events, f: Face, w: number, h: number, deep=false) {
  const {box,m,batch}=k;
  box(f,[w+.035,h,.167],[0,h/2,0],deep?m.walnut:m.brass);
  box(f,[w,.17,.219],[0,.085,0],m.black);
  box(f,[w,.123,.224],[0,h-.126,0],m.mirror);
  const bays=Math.max(1,Math.round(w/(deep?1.278:1.643)));
  const step=w/bays, y0=.199,y1=h-.244;
  for(let i=0;i<bays;i++) {
    const x=-w/2+step*i+.016, r=x+step-.032;
    const t=.143+.024*(i%2);
    const skin=batch(deep?i%4===2?m.mirror:m.walnut:i%8===3?m.stone:m.silk);
    skin.triangle(f(x,y0,.093),f(r,y0,.093),f(r,y1,t));
    skin.triangle(f(x,y0,.093),f(r,y1,t),f(x,y1,.093));
    if(i>0)batch(m.gold).strut(f(x-.016,y0,.117),f(x-.016,y1,.117),.036,4,.072);
  }
  batch(deep?m.gold:m.brass).strut(f(-w/2,.204,.134),f(w/2,.204,.134),.061);
  batch(m.amber).strut(f(-w/2,h-.207,.144),f(w/2,h-.207,.144),.036);
}

function run(k: Events, level: Face, coords: Plan, h: number, deep=false) {
  for(let i=1;i<coords.length;i++) {
    const a=coords[i-1], b=coords[i];
    wall(k,along(level,a,b),length(a,b),h,deep);
  }
}

function portal(k: Events, f: Face, index: number, h: number) {
  const {m,box,batch}=k;
  const tall=h>5, clear=tall?3.739:3.28;
  box(f,[4.316,h-clear,.39],[0,(h+clear)/2,0],m.walnut);
  box(f,[4.381,.191,.59],[0,clear+.075,0],m.brass);
  box(f,[3.458,.052,.264],[0,clear-.032,0],m.pearl);
  for(const s of [-1,1]) {
    box(f,[.514,clear,.57],[1.869*s,clear/2,0],m.brass);
    box(f,[.349,clear-.096,.606],[1.87*s,clear/2,0],m.black);
    box(f,[.039,clear-.13,.617],[1.763*s,clear/2,0],m.amber);
    // The two leaves are pinned to the outer jambs and swung into the recess.
    const door=at(f,1.573*s,.223,-s*1.143);
    box(door,[1.544,clear-.123,.098],[-s*.772,clear/2,0],m.walnut);
    for(const face of [-1,1]) {
      box(door,[1.394,clear-.305,.036],[-s*.772,clear/2,.054*face],m.brass);
      box(door,[1.33,clear-.38,.036],[-s*.772,clear/2,.068*face],m.mirror);
      const rail=batch(m.gold);
      rail.strut(door(-1.362*s,.623,.193*face),door(-1.362*s,1.861,.193*face),.047,6);
      for(const y of [.743,1.741])rail.strut(door(-1.362*s,y,.078*face),door(-1.362*s,y,.193*face),.038);
    }
  }
  const label=tall?'GREAT ROOM':'MEGA ROOM';
  k.label(f,label,[0,clear+.415,.208],2.41,.192,m.gold);
  box(f,[.462,.695,.084],[1.889,1.686,.343],m.brass);
  k.label(f,String(index+1),[1.889,1.686,.393],index===0?.103:.174,.294,m.black);
}

// Match the folded lobby-side piers and three splayed door throats on
// the venue's level 2 plan. Keep each opening usable from both sides.
function greatFront(k: Events, corner: Point) {
  let inside: Point=[left-.095,entry], outside: Point=[14.793,-8.183];
  for(const [i,x] of greatDoors.entries()) {
    const y=-12.551+.263*i, v=-8.64+.517*i;
    run(k,great,[[x-2.133,y],[x-3.161,entry],inside],greatHead);
    run(k,great,[outside,[x-3.914,v],[x-2.133,y]],greatHead,true);
    run(k,great,[[x+3.161,entry],[x+2.133,y]],greatHead);
    run(k,great,[[x+2.133,y],[x+3.925,v+.07]],greatHead,true);
    portal(k,at(great,x,y),i,greatHead);
    inside=[x+3.161,entry];
    outside=[x+3.925,v+.07];
  }
  run(k,great,[[71.539,-21.157],[69.513,-18.841],[69.509,entry],inside],greatHead);
  run(k,great,[outside,[65.485,-6.513],[72.541,-6.513],corner],greatHead,true);
  run(k,great,[[left-.095,entry],[14.793,-8.183]],greatHead,true);
}

function megaFront(k: Events) {
  const landing: Plan=[[east+.095,-25.368],[east+.095,south-1.19],[east-1.108,south],
    [west+1.376,south],[west,south-1.23]];
  run(k,mega,landing,megaHead);
  let bottom=south-1.23;
  for(const [i,z] of megaDoors.entries()) {
    portal(k,at(mega,west,z,Math.PI/2),1-i,megaHead);
  }
  for(const z of [...megaDoors].reverse()) {
    run(k,mega,[[west,bottom],[west,z+2.132]],megaHead);
    bottom=z-2.132;
  }
  run(k,mega,[[west,bottom],[west-.095,-43.839]],megaHead);
  // Vertical trims make the two meeting-room corners independent of
  // the outer lift-lobby wall, even when viewed through an open leaf.
  for(const z of [north+1.692,south-1.271]) k.disc(mega(west,megaHead/2,z),.153,megaHead,k.m.gold,9);
}

export function envelope(k: Events, h: Halls) {
  plates(k,h);
  run(k,great,h.curtain.slice().reverse(),greatHead);
  run(k,great,[[left-.095,entry],[left-.095,-25.368]],greatHead);
  run(k,great,[h.lower[0],...h.core],wingHead,true);
  run(k,mega,[h.balcony[0],...h.upper],megaHead);
  greatFront(k,h.curtain[0]);
  megaFront(k);
}
