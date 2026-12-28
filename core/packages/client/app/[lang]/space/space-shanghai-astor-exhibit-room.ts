import { lobby, pair, seq, shift } from './space-bund-astor-kit';
import { sconces } from './space-bund-astor-crystal';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { barCenter, displayX, displayZ, room, rotunda, southLight, westLights } from './space-shanghai-astor-exhibit-plan';
import { half, readingWindow } from './space-shanghai-astor-exhibit-windows';
import { crystal } from './space-shanghai-astor-exhibit-light';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';

const {left,right,rear,front,top,bar}=room;
const tangent = rotunda+2.66;
const uWest=lobby(left,0,-Math.PI/2);
const uSouth=lobby(0,front,Math.PI);
const uEast=lobby(right,0,Math.PI/2);

function roomDeck(k: ReadingKit) {
  const {m,deck,box}=k;
  // Leave the external chamfer free. The circular terrazzo floor covers
  // the open corner and sits twenty-two millimetres above the oak boards.
  for(const [x0,x1,z0,z1] of [[left-.08,right+.08,rear-.09,-rotunda],[rotunda,right+.08,-rotunda,front+.08]]) {
    const w=x1-x0,d=z1-z0;
    const at=lobby((x0+x1)/2,(z0+z1)/2);
    deck(at,0,0,0,w,d,m.wood,.472);
    const count=Math.ceil(w/.188);
    const floor:Face=(x,y,z=0)=>at(x,z,-y);
    for (let i=1; i<count; i++) {
      const x=(i/count-.5)*w;
      k.print(floor,x,0,.002,.006,d,m.leather);
      for(let h=-d/2+.16+((i*7919)%103)*.017;h<d/2;h+=2.164) {
        k.print(floor,x-w/(2*count),h,.0022,w/count-.008,.005,m.leather);
      }
    }
    box(at,0,top+.07,0,w,.14,d,m.ivory,Math.ceil(w/1.016),1,Math.ceil(d/1.016));
  }
}

function side(k: ReadingKit, f: Face, a: number, b: number, lights: number[]) {
  const {box,m}=k;
  let last=a;
  const span = (x: number, y: number) => {
    const w=y-x;
    box(f,(x+y)/2,top/2,-.109,w,top,.218,m.plaster,Math.ceil(w/1.173),4);
    box(f,(x+y)/2,.079,.023,w,.158,.049,m.wood);
    box(f,(x+y)/2,.174,.035,w,.041,.068,m.oak);
  };
  for(const q of [...lights].sort((x,y)=>x-y)) {
    span(last,q-half);
    const inner=shift(f,q,0,0);
    const sash=f===uWest ? localFace(0,-q,Math.PI/2) : localFace(-q,0,0);
    readingWindow(k,sash,inner);
    last=q+half;
  }
  span(last,b);
}

// A pointed cartouche and hand-drawn, mirrored floral scrolls. Four
// related colourways keep the rhythm of the photographed painted panels.
function mural(k: ReadingKit, f: Face, width: number, variant: number) {
  const {m,cutout,diamond}=k;
  const w=width*.5;
  const shape=(d:number):Point[]=>{
    const h=w-d;
    return [[-h,1.307+d],[h,1.307+d],[h,4.126-d],[h*.862,4.239-d],[h*.462,4.371-d],
      [h*.152,4.429-d],[0,4.554-d],[h*-.152,4.429-d],[h*-.462,4.371-d],[-h*.862,4.239-d],[-h,4.126-d]];
  };
  k.section(f,shape(0),.002,.047,m.ivory);
  cutout(f,shape(.049),.051,m.cloth);
  cutout(f,shape(.066),.053,m.mist);
  for(const j of [-2,-1,0,1,2]) diamond(f(j*.053,4.527-Math.abs(j)*.068,.047),.045,.108,m.gilt);
  const motif: Face=(u,h,v=0)=>f(u*w,.01+h,v+.058);
  const strong=[m.blue,m.pine,m.russet,m.ink][variant%4];
  const light=[m.gilt,m.russet,m.sky,m.gilt][variant%4];
  for(const s of pair){
    const turn:Face=(u,h,v=0)=>motif(s*u,h,v);
    const leaf:Point[]=[[.02,2.193],[.053,2.477],[.191,2.641],[.346,2.683],
      [.522,2.609],[.592,2.421],[.431,2.552],[.3,2.567],[.178,2.49]];
    cutout(turn,leaf,.002,strong);
    cutout(turn,[[.013,2.349],[.152,2.627],[.121,2.942],[.253,3.04],
      [.271,2.816],[.167,2.588],[.054,2.366]],.003,m.pine);
    cutout(turn,[[0,2.811],[.123,3.087],[.347,3.206],[.408,3.145],
      [.473,3.109],[.436,3.222],[.286,3.256],[.108,3.137]],.006,light);
    cutout(turn,[[.017,3.338],[.084,3.577],[.293,3.648],[.49,3.584],[.267,3.569]],.007,strong);
    cutout(turn,[[0,3.819],[.106,4.002],[.271,4.009],[.313,3.899],[.206,3.952]],.006,light);
    cutout(turn,[[0,1.594],[.203,1.703],[.392,1.747],[.475,1.879],[.382,1.841],[.198,1.822]],.009,strong);
    const curl = (t:number,r:number):Point => [.363+r*Math.cos(3.6*t),3.344+r*.71*Math.sin(3.6*t)];
    const pts=seq(19).map(i=>curl(.47+.091*i,.236-i*.01));
    for(let i=0;i<pts.length;i++)k.stroke(turn,i?pts[i-1]:[0,3.16],pts[i],.013,.017,strong);
  }
  cutout(motif,[[-.261,2.308],[.261,2.308],[.124,2.062],[-.124,2.062]],.021,m.russet);
  for(const y of [2.52,3.064,3.588,4.037]) diamond(motif(0,y,.028),.038,.086,light);
  k.print(motif,0,3.2,.017,.021,1.768,strong);
  sconces(k,shift(f,0,1.926,.062),false);
}

function uprights(k: ReadingKit) {
  const {box,m}=k;
  for (const f of [
    ...displayX.map(x=>lobby(x,displayZ)),
    lobby(left+.115,-6.495),lobby(6.495,front-.115),lobby(right-.125,front-.125),
    lobby(right-.1,displayZ-2.475),lobby(right-.1,displayZ+2.475),
    lobby(left+.093,displayZ-.013),lobby(left+.123,bar+.132),
  ]) {
    const middle=displayX.some(x=>f(0,0)[0]===x);
    const w=middle?.816:.492;
    box(f,0,2.461,0,w,4.922,w,m.goldStone,2,8,2);
    for(const [y,h,extra,mat] of [[.107,.214,.09,m.wood],[.243,.069,.129,m.oak],
      [4.668,.052,.047,m.ivory],[4.739,.094,.127,m.ivory],[4.837,.106,.202,m.cloth],
      [4.934,.103,.278,m.ivory],[5.036,.112,.362,m.ivory]] as const)
      box(f,0,y,0,w+extra,h,w+extra,mat);
  }
}

function crownMoulding(k: ReadingKit, f: Face, span: number) {
  const {box,m}=k;
  for(const [y,h,w,mat] of [[4.764,.056,.122,m.cloth],[4.816,.074,.18,m.ivory],
    [4.926,.176,.226,m.ivory],[5.041,.071,.312,m.ivory],[5.129,.121,.341,m.cloth],
    [5.216,.058,.429,m.ivory],[5.267,.069,.506,m.ivory],[5.327,.059,.647,m.ivory]] as const) {
    box(f,0,y,w*.5-.017,span,h,w,mat,Math.ceil(span/2.887));
  }
  const count = Math.round(span/.323);
  k.brackets(shift(f,0,5.013,.206),count,span/count,.099,.131,.081,m.gilt);
}

function coffer(k: ReadingKit, f: Face, span: number) {
  const {m,box}=k;
  box(f,0,5.134,0,span,.479,.432,m.ivory,Math.ceil(span/.62));
  box(f,0,4.902,0,span,.056,.556,m.ivory);
  for(const s of pair) {
    box(f,0,5.022,s*.249,span,.151,.084,m.cloth);
    box(f,0,5.083,s*.307,span,.047,.147,m.ivory);
    box(f,0,5.293,s*.247,span,.153,.069,m.ivory);
    const n=Math.floor(span/.451);
    k.brackets(shift(f,0,5.239,.213*s,s<0?Math.PI:0),n,span/n,.087,.133,.077,m.gilt);
  }
}

export function roomJoinery(k: ReadingKit) {
  roomDeck(k);
  side(k,uWest,tangent,-rear,westLights.map(z=>-z));
  side(k,uSouth,-right,-tangent,[-southLight]);
  side(k,uEast,rear,front,[]);
  side(k,lobby(0,rear),left,right,[]);
  side(k,lobby(0,-tangent,Math.PI),-rotunda,-left,[]);
  side(k,lobby(tangent,0,-Math.PI/2),-front,rotunda,[]);
  for(const [i,z] of [-7.449,-11.084].entries()) mural(k,shift(uWest,-z,0,0),1.41,1+i);
  for(const [i,x] of [7.799,11.52].entries()) mural(k,shift(uSouth,-x,0,0),1.54,2+i);
  for(const [i,z] of [-2.243,-4.72,-12.208].entries()) mural(k,shift(uEast,z,0,0),1.582,i);
  uprights(k);
  crownMoulding(k,lobby(left,(-tangent+rear)/2,-Math.PI/2),-tangent-rear);
  crownMoulding(k,lobby((tangent+right)/2,front,Math.PI),right-tangent);
  crownMoulding(k,lobby(right,(front+rear)/2,Math.PI/2),front-rear);
  crownMoulding(k,lobby(barCenter,rear),right-left);
  crownMoulding(k,lobby(barCenter,bar+.09),right-left);
  coffer(k,lobby(barCenter,displayZ),right-left);
  for (const [i,x] of displayX.entries()) {
    const end=i===0?-tangent:front;
    coffer(k,lobby(x,(end+bar)/2,Math.PI/2),end-bar);
  }
  for (const [x,z,h] of [[2.739,-11.332,3.312],[7.49,-11.332,3.141],[12.066,-11.332,3.321],
    [7.49,-6.11,3.253],[7.49,-3.021,3.326],[12.066,-6.11,3.306],[12.066,-3.021,3.294]]) {
    crystal(k,lobby(x,z),top,h);
  }
}
