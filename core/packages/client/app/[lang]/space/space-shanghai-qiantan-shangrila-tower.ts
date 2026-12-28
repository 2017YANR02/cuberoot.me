import * as THREE from 'three';
import { length, offsetPoint, ribbon, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, closed, firstDeck, garden, pitch, pi, quad, room, samples, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// A straight northerly room wall, raked short ends and the gently convex
// south elevation are independent survey edges. The change in depth is
// much larger at the centre of the south side than at either end.
function outline(k: ShangriLa) {
  const p=k.hotel;
  const tip: Point=[p[0][0]-.41,p[0][1]+.23];
  const start: Point=[7.8,room.z], end:Point=[87.9,room.z];
  const far:Point=[p[2][0]-.58,p[2][1]-.98];
  const corner:Point=[p[3][0]-2.1,p[3][1]-.11];
  const heel:Point=[p[7][0]+.42,p[7][1]-.39];
  const west:Point=[p[10][0]+.58,p[10][1]-.53];
  const foot:Point=[p[12][0]+.47,p[12][1]-.01];
  const north=samples(54,t=>[start[0]+80.1*t,start[1]]);
  const south=samples(56,t=>[corner[0]+t*(heel[0]-corner[0]),
    (1-t)*corner[1]+t*heel[1]+(p[4][1]-19.47)*4*t*(1-t)]);
  const a:Plan=[];
  for (const part of [north,quad(end,[90.62,-1.25],tip,4),
    samples(11,t=>[tip[0]+(far[0]-tip[0])*t,tip[1]+(far[1]-tip[1])*t]),
    quad(far,[95.08,18.71],corner,4),south,quad(heel,[.04,18.72],west,6),
    samples(9,t=>[west[0]+(foot[0]-west[0])*t,west[1]+(foot[1]-west[1])*t]),
    quad(foot,[5.99,-1.25],start,4)]) a.push(...part.slice(0,-1));
  return closed(a);
}

function crest(k: ShangriLa, f: Face, width: number, height: number) {
  const { m,g,font }=k, {box,solid}=tools(k,f);
  // Two gold folds on a separate rail, with the dark mountain cut-out.
  const u = -width*.5-height*.82;
  for(const side of [-1,1]) {
    const shape=new THREE.Shape();
    shape.moveTo(-.37,.013); shape.lineTo(-.37,.44);
    shape.lineTo(-.11,.6); shape.quadraticCurveTo(0,.67,.115,.595);
    shape.lineTo(.365,.46);shape.lineTo(.365,.079);
    shape.quadraticCurveTo(.175,.014,.006,.21);
    shape.lineTo(-.19,.069);shape.lineTo(.25,.07);
    shape.lineTo(-.163,.006);shape.closePath();
    const emblem=new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false,curveSegments:3});
    solid(m.script,[u,0,.02],emblem.scale(height,height,height).rotateZ(side<0?pi:0));
  }
  wordmark(g,f,font,'SHANGRI-LA',[0,0,.01],width,height,m.script,
    {depth:height*.058,weight:0,spacing:.011,curveSegments:4});
  if (height<1) return;
  for (let i=0;i<13;i++) {
    const x = u+(width*.5-u)*i/12;
    // The mounting rack follows the tangent of the curved southern wall.
    for(const h of [-.35,.34]) box(m.metal,[x,height*h,-.69],[.087,.081,1.32]);
    box(m.metal,[x,0,-.12],[.092,height*.8,.112]);
  }
  for (const h of [-.30,.29]) box(m.metal,[(u+width*.5)/2,height*h,-.075],[width*.5-u+.25,.092,.12]);
}

export function hotelMark(k: ShangriLa, f: Face) { crest(k,f,6.5,.62); }

export function tower(k: ShangriLa) {
  const { f,g,m }=k, {box,strip,plate,drum}=tools(k);
  const line=outline(k), ring=line.slice(0,-1);
  const joined=[ring.at(-1)!,...line,ring[1]];
  const distance=[0];
  for(let i=1;i<line.length;i++) distance.push(distance[i-1]+length(line[i],line[i-1]));
  const perimeter=distance[distance.length-1];
  const track = (height:(x:number,t:number)=>number, displace:(x:number,t:number)=>number) =>
    line.map(([x],i)=>{
      const t=distance[i]/perimeter;
      const [u,v]=offsetPoint(joined,i+1,-displace(x,t));
      return f(u,height(x,t),v);
    });
  const constant = (h: number) => () => h;
  // The bright upper fold and its cooler return come to an undulating
  // arris. Each remains attached to a straight insulated glass unit.
  function fold(y: number, row: number) {
    const phase=(t:number)=>t*pi*2*15+row*1.47;
    const low=track(constant(y-.465),constant(.004));
    const high=track(constant(y+.466),constant(.004));
    const radius=(_:number,t:number)=>.44+.108*Math.sin(phase(t)+1.08);
    const middle=(_:number,t:number)=>y+.275*Math.cos(phase(t));
    const bottom=track((x,t)=>middle(x,t)-.058,radius);
    const top=track((x,t)=>middle(x,t)+.058,radius);
    ribbon(g,low,bottom,m.shadow);
    ribbon(g,bottom,top,m.pearl);
    ribbon(g,top,high,m.pearl);
  }
  // An apartment-sized opening is omitted from the opaque guest shader.
  // The actual clear pane and the handrail are part of the exterior.
  for(let row=0;row<20;row++) {
    const y=firstDeck+row*pitch;
    fold(y,row);
    const panels=(a:number,b:number,clear=false)=>{
      const run=line.slice(a,b+1);
      const li=run.map(([x,z])=>f(x,y,z)), hi=run.map(([x,z])=>f(x,y+pitch,z));
      ribbon(g,li,hi,clear?m.clear:m.panes,(s,v)=>[(distance[a]+s)/(4.45/3),8+row+v]);
    };
    if (Math.abs(y-room.h)<.001) {
      panels(0,18);
      panels(18,21,true);
      panels(21,line.length-1);
      box(m.metal,[room.x+room.w/2,y+1.11,room.z+.091],[room.w,.043,.047]);
      box(m.shadow,[room.x+room.w/2,y+.069,room.z+.075],[room.w,.14,.141]);
      box(m.shadow,[room.x+room.w/2,y+pitch-.168,room.z+.081],[room.w,.341,.175]);
    } else panels(0,line.length-1);
  }
  const roof=firstDeck+20*pitch;
  fold(roof,20);
  const top=(x:number)=>109.54+1.09*Math.cos((x-36)*.136)+.36*Math.sin((x-24)*.073);
  const ribbonHeight=(x:number)=>104.13+.83*Math.cos((x-31)*.21)-.28*Math.cos((x-15)*.14);
  const brim=track(top,constant(.06));
  ribbon(g,track(constant(roof),constant(-.008)),brim,m.louvre);
  for(const height of [ribbonHeight,top]) {
    const low=track(x=>height(x)-.68,constant(.018));
    const edge=track(x=>height(x)-.13,constant(.48));
    const high=track(x=>height(x)+.048,constant(.48));
    ribbon(g,low,edge,m.shadow);
    ribbon(g,edge,high,m.pearl);
    ribbon(g,high,track(x=>height(x)+.095,constant(-.17)),m.pearl);
    ribbon(g,track(x=>height(x)-.06,constant(.482)),track(x=>height(x)+.012,constant(.482)),m.line);
  }
  for(let i=0;i<ring.length;i++) {
    const [x,z]=ring[i], [a,b]=ring[(i+1)%ring.length];
    const yaw=Math.atan2(b-z,a-x);
    box(m.metal,[x,(roof+firstDeck)/2,z],[.059,roof-firstDeck,.096],0,yaw);
    box(m.shadow,[x,(roof+top(x))/2,z],[.088,top(x)-roof,.21],0,yaw);
    // Vertical blades read against the shadow screen at the roofline.
    for (const u of [.33,.66]) {
      const t=x+u*(a-x),h=top(t);
      box(m.metal,[t,(roof+h)/2,z+u*(b-z)],[.037,h-roof-.09,.12],0,yaw);
    }
  }
  // A few control points replace collinear samples on the flat frontage.
  const cap = ring.filter((_,i)=>i===0 || i>=54 && i<=58 || i>=69 && i<=135 || i>=144);
  plate(m.metal,cap,roof+.05,.24);
  plate(m.shadow,cap,firstDeck+.025,.23);
  // A lowered secondary roof closes the otherwise hollow screen above
  // the mechanical plant while keeping the full double wave in silhouette.
  plate(m.louvre,cap,107.08,.145);
  for (const x of [23,47,71]) {
    box(m.shadow,[x,107.5,10.7],[16.4,.85,6.8]);
    for (const u of [-4.8,0,4.8]) {
      drum(m.metal,[x+u,108,10.7],1.85,.2,1.92,14);
      for (let j=-3;j<=3;j++) {
        const gap=j*.41;
        box(m.shadow,[x+u,108.112,10.7+gap],[2*Math.sqrt(3.27-gap*gap),.041,.13]);
      }
    }
  }
  // Bearings and glazing below the bottom fold connect to the planted terrace.
  const collar: Plan=[[5.1,1.12],[89.12,1.12],[92.1,18.03],[62.1,20.82],[34.3,20.43],[3.92,18.01]];
  strip(m.retail,closed(collar),garden,firstDeck,1.53,6);
  for(const x of [15,28,35,49,59,68,82]) {
    const z = x<34.3 ? 18.01+(x-3.92)*2.42/30.38 : x<62.1 ? 20.43+(x-34.3)*.39/27.8 : 20.82-(x-62.1)*2.79/30;
    const a = x<34.3 ? .0795 : x<62.1 ? .014 : -.0928;
    for (const dx of [-.93,0,.93]) box(m.champagne,[x+dx,garden+1.27,z+.103+dx*a],[.052,2.54,.072],0,a);
    box(m.champagne,[x,garden+2.54,z+.103],[1.9,.055,.071],0,a);
  }
  towerMarks(k);
}

export function towerMarks(k: ShangriLa) {
  const {f}=k;
  // Position derived from the left-hand quarter in the south elevation.
  crest(k,at(f,23.52,102.69,22.884,.081),23.65,3.15);
  crest(k,at(f,24.76,102.82,-2.44,pi),23.65,3.15);
}
