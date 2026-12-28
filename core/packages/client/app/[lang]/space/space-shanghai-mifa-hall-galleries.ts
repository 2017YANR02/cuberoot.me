import type { Point } from './space-shanghai-block';
import {
  balcony, courts, east, eastHead, eastReturn, gallery, northEdge, shops, southEdge,
  upper, west, westFoot, westHead, westReturn, westWall, type Yard,
} from './space-shanghai-mifa-hall-kit';
import { axis, half } from './space-shanghai-mifa-hall-escalators';

const mainBridge: Point = [54.08,57.39];
const eastBridge: Point = [-31.96,-28.87];

function ground(k: Yard) {
  const { m, slab, box } = k;
  // A single slab avoids stacked floors at the two cross-atria. It clears
  // the existing 15 Foundation by 7 mm and does not enter Unit 104.
  slab([
    [east,2.72],[eastReturn,2.72],[eastReturn,22.32],[westReturn,22.32],
    [westReturn,2.72],[westWall,2.72],[westWall,22.32],[west,22.32],
    [west,35.35],[westWall,35.35],[westWall,42.19],[westReturn,42.19],
    [westReturn,35.35],[eastReturn,35.35],[eastReturn,42.19],[east,42.19],
  ],0,.045);
  for (const [a,b] of shops) {
    for (const y of [25.073,32.865]) {
      box(m.iron,(a+b)/2,y,.001,b-a,.071,.004);
      box(m.bronze,(a+b)/2,y+.057,.002,b-a,.016,.004);
    }
  }
  for (const [a,b] of courts) {
    for (const y of [4.042,40.71]) {
      const center = (a+b)/2;
      box(m.mesh,center,y,.003,7.184,1.654,.009);
      for (let j=0;j<14;j++) box(m.iron,center,y-.75+j*.115,.01,7.153,.014,.007);
      for (const s of [-1,1]) box(m.zinc,center+s*3.59,y,.008,.047,1.705,.014);
    }
  }
}

function overhead(k: Yard, a: number, b: number, y: number, z: number, spacing: number) {
  const { m, box } = k;
  const count = Math.max(1,Math.round((b-a)/spacing));
  box(m.iron,(a+b)/2,y,z,b-a,.175,.155);
  for (let j=0; j<count; j++) {
    const x = a+(b-a)*(j+.5)/count;
    box(m.black,x,y,z-.13,.216,.156,.129);
    box(m.spot,x,y,z-.207,.146,.109,.028);
  }
}

function deckSide(k: Yard, a: number, b: number, y: number, h: number, facing: number, woven = false) {
  const { box,m,rail } = k;
  const middle = (a+b)/2;
  box(m.mesh,middle,y+.04*facing,h-.375,b-a,.156,.811);
  box(m.web,middle,y+.126*facing,h-.745,b-a,.062,.094);
  box(m.iron,middle,y+.134*facing,h-.037,b-a,.062,.101);
  box(m.strip,middle,y+.108*facing,h-.676,b-a-.202,.045,.027);
  for (let j=0, n=Math.max(1,Math.round((b-a)/3)); j<n; j++) {
    box(m.iron,a+(b-a)*(j+.5)/n,y+.128*facing,h-.346,.038,.068,.674);
  }
  rail([a,y-.078*facing],[b,y-.078*facing],h,woven);
}

function northern(k: Yard, h: number) {
  const { slab, rail, m, box, beam } = k;
  const { plan, distance } = axis(westFoot,westHead);
  const westLanding: Point[] = [
    [66.95,2.884],[66.95,9.026],[70.54,9.026],[70.54,11.17],
    plan(distance,half),plan(distance,-half),
    [66.98,13.95],[66.98,19.40],[71.85,19.40],
    plan(0,-half),plan(0,half),
    [76.15,18.95],[81.75,18.95],[81.75,2.884],
  ];
  const plate: Point[] = [
    [eastReturn,16.8],[westReturn,16.8],[westReturn,2.884],
    ...westLanding,[westWall,2.884],[westWall,16.8],[west,16.8],
    [west,northEdge],[eastReturn,northEdge],
  ];
  slab(plate,h,.358);
  // The two landings are cut on the actual diagonal of the west flights.
  // A closed rail at the uppermost level prevents access to a missing rise.
  for (let j=1; j<westLanding.length; j++) {
    const a = westLanding[j-1], b = westLanding[j];
    if (j===5 || (j===10 && h===upper)) continue;
    rail(a,b,h);
    beam(m.web,[...a,h-.207],[...b,h-.207],.107,.417);
  }
  for (const [a,b] of [[eastReturn,mainBridge[0]],[mainBridge[1],west]]) {
    deckSide(k,a,b,northEdge,h,1,h===gallery);
  }
  for (const [a,b] of shops) {
    overhead(k,a,b,21.926,h-.485,3.148);
    box(m.iron,(a+b)/2,19.662,h-.476,b-a,.161,.318);
    const n = Math.round((b-a)/4.525);
    for (let i=0;i<n;i++) box(m.iron,a+(b-a)*(i+.5)/n,20.63,h-.476,.119,4.276,.257);
  }
  overhead(k,westReturn,westWall,22.031,h-.539,3.31);
  // First gallery beside the auditorium. The east flight reaches this
  // slab square-on, while the west side continues to the main concourse.
  k.span(m.paving,east,eastReturn,20.35,26.846,h-.295,h);
  if (h===upper) {
    rail([east,20.418],[eastHead[0]-half,20.418],h);
    rail([eastHead[0]+half,20.418],[eastReturn,20.418],h);
  } else {
    rail([east,20.418],[eastReturn,20.418],h);
  }
  rail([eastReturn-.065,northEdge],[eastReturn-.065,26.803],h);
  for (const [a,b] of [[east,eastBridge[0]],[eastBridge[1],eastReturn]]) {
    deckSide(k,a,b,26.846,h,1);
  }
  overhead(k,east+.351,eastReturn-.291,24.115,h-.416,2.863);
}

function southern(k: Yard, h: number) {
  const { m, span, box, rail } = k;
  span(m.paving,east,west,southEdge,37.38,h-.376,h);
  for (const [a,b] of [[east,eastBridge[0]],[eastBridge[1],mainBridge[0]],[mainBridge[1],west]]) {
    deckSide(k,a,b,southEdge,h,-1,h===upper);
    overhead(k,a,b,32.681,h-.552,3.039);
    box(m.iron,(a+b)/2,34.113,h-.447,b-a,.117,.141);
  }
  for (const [a,b] of courts) {
    // The southern vestibules remain double height behind the landings.
    rail([a,37.294],[b,37.294],h);
    box(m.web,(a+b)/2,37.354,h-.251,b-a,.142,.495);
  }
  for (const [a,b] of shops) {
    const n = Math.round((b-a)/4.291);
    for (let i=0;i<n;i++) box(m.iron,a+(b-a)*(i+.5)/n,34.154,h-.447,.088,4.275,.194);
  }
}

function crossover(k: Yard, h: number, x: Point, start: number) {
  const { m, span, rail, box } = k;
  const [a,b] = x;
  const d = (start+southEdge)/2, length = southEdge-start;
  // Low bridge depth maintains clearance over the original south runway.
  span(m.paving,a,b,start,southEdge,h-.214,h);
  for (const [u,s] of [[a,1],[b,-1]]) {
    box(m.web,u,d,h-.116,.103,length,.247);
    box(m.strip,u-s*.063,d,h-.165,.024,length-.114,.023);
    rail([u+s*.062,start],[u+s*.062,southEdge],h);
  }
}

function upperReturns(k: Yard) {
  const { m, span, rail, box } = k;
  for (const [a,b] of shops) {
    span(m.paving,a,b,16.82,northEdge,balcony-.337,balcony);
    deckSide(k,a,b,northEdge,balcony,1);
    for (const x of [a+.05,b-.05]) rail([x,19.16],[x,northEdge],balcony);
    overhead(k,a,b,21.08,balcony-.451,3.716);
    box(m.panel,(a+b)/2,20.706,17.457,b-a,4.362,.085);
    overhead(k,a,b,21.042,17.324,3.749);
    span(m.panel,a,b,southEdge,37.41,12.979,13.063);
    overhead(k,a,b,33.295,12.851,3.947);
  }
}

export function publicGalleries(k: Yard) {
  ground(k);
  for (const h of [upper,gallery]) {
    northern(k,h);
    southern(k,h);
    crossover(k,h,mainBridge,northEdge);
    crossover(k,h,eastBridge,26.846);
  }
  upperReturns(k);
}
