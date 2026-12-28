import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { pi, sides, type Sassoon, type Surface } from './space-bund-sassoon-kit';

// A folded central escutcheon with a projecting ridge, fluted shoulders and
// stepped ears. The much smaller repeats along the stringcourse are flat.
export function escutcheon(k: Sassoon, f: Face, y: number, v: number, scale: number) {
  const { relief, box, cut, shade, edgeStone, bar } = k;
  const s = scale;
  const outline: Point[] = [[-.345,.94],[-.36,.89],[-.295,.16],[-.24,.045],[0,0],
    [.24,.045],[.295,.16],[.36,.89],[.345,.94]];
  relief(f, outline.map(([x,b]) => [x*s, y+b*s]), v, .172*s, cut);
  for (const side of sides) {
    const x = side*s;
    const ear: Point[] = [[.27,.14],[.39,.23],[.419,.39],[.55,.39],[.55,.91],[.307,.91]];
    relief(f, ear.map(([a,b]) => [a*x,y+b*s]), v-.013*s, .138*s, shade);
    for (let j = 0; j < 3; j++) {
      box(f,.485*x,y+(.46+.165*j)*s,v+.13*s,.127*s,.129*s,.076*s,edgeStone);
    }
    bar(f,[.272*x,y+.14*s,v+.175*s],[.316*x,y+.9*s,v+.185*s],.037*s,edgeStone);
    bar(f,[.319*x,y+.244*s,v+.138*s],[.387*x,y+.89*s,v+.141*s],.044*s,cut);
    const bevel: Point[] = [[.046,.05],[.17,.1],[.161,.829],[.12,.902],[.077,.842]];
    relief(f,bevel.map(([a,b]) => [a*x,y+b*s]),v+.171*s,.032*s,edgeStone);
  }
  box(f,0,y+.461*s,v+.202*s,.057*s,.865*s,.118*s,cut);
  box(f,0,y+.939*s,v+.113*s,1.154*s,.066*s,.262*s,edgeStone);
}

// The clock and grille spokes are separate from the colour on the glass.
// Seen from inside, the east fan has a cool inner face and two leaded rings.
export function fanlight(k: Sassoon, f: Face, y: number, v: number, r: number, glass: Surface, inner = false) {
  const { arc, relief, ring, bar, iron, patina, copper, blue } = k;
  relief(f,arc(0,y,r,32),v,0,glass);
  if (inner) {
    ring(f,0,y,v+.006,r*.75,r*.132,0,k.opal);
    ring(f,0,y,v+.01,r*.607,r*.063,0,blue);
    ring(f,0,y,v+.014,r*.872,.037,.033,patina);
  }
  ring(f,0,y,v+.008,r*.23,.045,.067,patina);
  ring(f,0,y,v+.012,r*.59,.055,.079,iron);
  ring(f,0,y,v+.008,r*.696,.16,.055,iron);
  ring(f,0,y,v+.044,r*.768,.022,.047,copper);
  ring(f,0,y,v+.026,r-.088,.096,.098,patina);
  for (let i=1; i<8; i++) {
    const a=i*pi/8, c=Math.cos(a), s=Math.sin(a);
    const p=(ratio:number): Vec3 => [r*ratio*c,y+r*ratio*s,v+.052];
    bar(f,p(.23),p(.698),.039,iron);
    if (!(i % 2)) bar(f,p(.77),p(.984),.063,iron);
    else if(inner) bar(f,p(.77),p(.984),.027,patina);
  }
}

export function clock(k: Sassoon, f: Face, y: number, z: number) {
  const { g, relief, bar, arc, iron, copper, ivory, patina } = k;
  const disc = (r: number, front: number, m: Surface) =>
    relief(f,arc(0,y,r,36,0,pi*2).slice(0,-1),front,0,m);
  const housing = new THREE.CylinderGeometry(.475, .51, .22, 36).rotateX(pi/2);
  const a=f(0,0), b=f(1,0);
  k.box(f,0,y,z-.272,.276,.198,.179,iron);
  g.add(housing.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0])),iron,f(0,y,z-.105));
  disc(.453,z+.009,copper);
  disc(.424,z+.018,patina);
  disc(.401,z+.022,ivory);
  const at = (n:number, d:number, front:number): Vec3 =>
    [d*Math.sin(n*pi/30), y+d*Math.cos(n*pi/30), z+front];
  for (let n=0; n<60; n++) {
    const tick = n%5===0 ? .077 : .022;
    if (n%5) {
      relief(f,[at(n-.18,.355,.03),at(n+.18,.355,.03),at(n,.377,.03)].map(([x,b])=>[x,b]),z+.03,0,patina);
    } else bar(f,at(n,.381-tick,.032),at(n,.381,.032),.022,iron);
  }
  // A fixed indication for the static export, with a short counterweight.
  bar(f,at(51,-.051,.05),at(51,.22,.05),.034,iron);
  bar(f,at(10,-.077,.07),at(10,.329,.07),.022,iron);
  disc(.038,z+.086,copper);
}

// Art Deco leaves fold over an embossed rib. Each half has its own plane,
// catching the low riverfront light even on the dark lacquered gate.
export function leafPair(k: Sassoon, f: Face, x: number, y: number, z: number, s: number) {
  const { relief, bar, patina, copper } = k;
  for (const side of sides) {
    const p=(a:number,b:number):Point=>[x+side*a*s,y+b*s];
    relief(f,[p(.006,.022),p(.022,.164),p(.183,.345),p(.26,.376),p(.216,.261),p(.084,.105)],
      z,.021,patina);
    relief(f,[p(.03,.012),p(.146,.068),p(.27,.21),p(.21,.189),p(.125,.125)],
      z+.002,.026,patina);
    bar(f,[...p(.018,.04),z+.023],[...p(.213,.318),z+.023],.014*s,copper);
  }
}

export function ironGate(k: Sassoon) {
  const { east:f, box, bar, rim, iron, patina, copper, relief } = k;
  const z = -.182;
  for (const side of sides) {
    const cx=1.257*side;
    box(f,cx, .268,z,2.479,.404,.134,iron);
    box(f,cx,4.21,z,2.477,.254,.14,iron);
    rim(f,cx,2.22,z,2.493,4.345,.085,.109,patina);
    rim(f,cx,.281,z+.073,2.226,.246,.023,.021,patina);
    for (const r of [-1,1]) {
      const x=cx+r*1.117;
      box(f,x,2.295,z,.095,4.49,.171,iron);
      box(f,x,2.302,z+.097,.043,4.46,.029,patina);
      for (const h of [.503,3.617,4.036,4.468]) box(f,x,h,z+.011,.162,.068,.197,copper);
      relief(f,[[x-.071,4.495],[x,4.631],[x+.071,4.495]],z-.032,.111,patina);
    }
    for (let j=-4; j<=4; j++) {
      const x=cx+.246*j;
      box(f,x,2.279,z-.018,.041,3.658,.069,iron);
      if (j%2===0) {
        const b=.526+Math.abs(j)*.031;
        for (const t of sides) {
          bar(f,[x,.46,z],[x+t*.109,b+.33,z],.026,patina);
          bar(f,[x+t*.109,b+.33,z],[x,b+.548,z],.028,patina);
          bar(f,[x,3.57,z],[x+t*.109,3.811,z],.026,patina);
          bar(f,[x+t*.109,3.811,z],[x,4.089,z],.026,patina);
        }
        box(f,x,3.818,z+.025,.072,.093,.082,copper);
      }
    }
    for (const dy of [1.132,3.551]) box(f,cx,dy,z,2.229,.073,.09,patina);
    const stripe = cx + side*.248;
    box(f,stripe,2.298,z+.002,.475,2.444,.077,iron);
    for(let q=0; q<5; q++) leafPair(k,f,stripe,1.15+q*.472,z+.051,.902);
    for(let q=-2;q<=2;q++) {
      const x=cx+q*.43;
      relief(f,[[x-.178,4.211],[x,4.298],[x+.178,4.211],[x,4.128]],z+.079,.022,patina);
      relief(f,[[x-.111,4.211],[x,4.26],[x+.111,4.211],[x,4.162]],z+.108,0,iron);
    }
    // The two smaller fittings belong to the retained door hardware meshes.
    const pull = .233*side;
    bar(f,[pull,1.283,z+.145],[pull,1.913,z+.145],.043,copper,true);
    for(const y of [1.31,1.885]) bar(f,[pull,y,z],[pull,y,z+.15],.052,patina);
  }
}
