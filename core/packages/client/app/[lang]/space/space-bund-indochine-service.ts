import * as THREE from 'three';
import { between, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';

function serviceWindows(k: BankKit, f: Face, span: number, count: number, main: boolean, entry?: number) {
  const { m, box, pane, strip } = k;
  const levels = main ? [3.541,10.467,15.442] : [2.925,7.289,11.71,16.121];
  for (const [j,y] of levels.entries()) for (const i of seq(count)) {
    const x = ((i+.5)/count-.5)*span;
    if (entry===i && !j) {
      serviceDoor(k,f,x);
      continue;
    }
    const width = main ? 1.588 : 1.409, h = main && !j ? 3.656 : main ? 2.563 : 2.084;
    const light = (i*3+j*5)%13===1 ? m.room : (j*17+i*3)%7<2 ? m.blinds : m.glass;
    pane(f,x,y,.018,width,h,light);
    strip(f,x,y,.079,.059,h-.031,.106,m.iron,'y');
    pane(f,x,y+.236*h,.116,width-.038,.048,m.iron);
    for (const s of pair) strip(f,x+s*(width/2+.049),y,.094,.121,h+.164,.258,m.shade,'y');
    strip(f,x,y+h/2+.037,.074,width+.275,.124,.193,m.carving);
    strip(f,x,y-h/2-.054,.076,width+.357,.141,.264,m.carving);
  }
  box(f,0,.298,-.08,span+.066,.738,.305,m.shade);
  box(f,0,main?19.73:19.212,-.074,span+.176,.226,.429,m.carving);
  box(f,0,main?20.172:19.644,-.088,span+.045,.706,.245,m.aggregate);
}

function serviceDoor(k: BankKit, f: Face, x: number) {
  const { m, box, strip } = k;
  box(f,x,1.483,.123,1.689,2.822,.128,m.iron);
  box(f,x,2.989,.13,2.064,.141,.478,m.carving);
  for (const s of pair) {
    box(f,x+s*.887,1.407,.147,.144,2.979,.312,m.shade);
    box(f,x+s*.397,1.366,.209,.744,2.486,.099,m.zinc);
    for (const i of seq(7))
      strip(f,x+s*.389,.319+.084*i,.242,.603,.041,.087,m.iron,'x');
  }
}

// The western service wing is only about half as wide as the banking
// block. Keep the real dog-leg and the open slot behind the south wall.
export function rearWing(k: BankKit, f: Face, plan: Plan, north: Point, depth: number) {
  const { m, g, box, strip } = k;
  const [a,b,c,d,e,south] = plan;
  const span = length(south,north);
  const rear = front(south,north);
  g.extrude({points:[a,b,c,d,e,north]},-.577,19.77,m.aggregate);
  box(rear,0,9.666,-.217,span-.069,20.187,.433,m.aggregate);
  const westEnd=front(b,a), yard=front(c,b), northWall=front(a,north);
  const backWall=front(south,e), link=front(e,d);
  k.join(westEnd,yard);
  k.join(westEnd,northWall);
  k.join(backWall,link);
  serviceWindows(k,backWall,length(south,e),4,true);
  serviceWindows(k,westEnd,length(b,a),3,false);
  serviceWindows(k,yard,length(c,b),8,false,0);
  serviceWindows(k,link,length(e,d),2,false);
  serviceWindows(k,northWall,length(a,north),10,false);
  // Survey imagery shows an inset equipment area and a quieter, pale
  // flat western roof. Room heights and plant layouts here are estimates.
  box(f,5.253,19.203,-53.857,10.882,.058,25.449,m.aggregate);
  box(f,.481,19.713,-54.123,.315,.986,25.478,m.zinc);
  box(f,7.477,20.047,-41.664,4.214,1.709,6.328,m.shade);
  box(f,7.477,20.924,-41.664,4.354,.111,6.426,m.zinc);
  box(f,6.42,20.744,-36.923,7.974,3.157,7.088,m.aggregate);
  box(f,6.419,22.363,-36.921,8.198,.171,7.374,m.carving);
  box(f,.261,21.008,-depth+1.774,5.439,2.479,4.032,m.aggregate);
  box(f,.261,22.281,-depth+1.774,5.661,.134,4.229,m.zinc);
  box(f,.26,22.706,-depth+1.781,3.162,.757,2.383,m.aggregate);
  box(f,.26,23.126,-depth+1.782,3.317,.12,2.489,m.carving);
  for (const s of pair) {
    box(f,1.317*s+.268,21.113,-depth+3.821,1.896,1.021,.128,m.iron);
    for (const j of seq(6))
      strip(f,1.317*s+.268,20.716+j*.167,-depth+3.895,1.839,.078,.16,m.zinc,'x');
    box(f,5.311+s*3.982,19.324,-54.008,.178,.217,21.357,m.zinc);
  }
  for (const i of seq(3)) {
    const z = -44.357-7.721*i;
    box(f,8.796,19.368,z,1.712,.299,1.234,m.zinc);
    g.add(new THREE.CylinderGeometry(.488,.416,.657,10),m.iron,f(8.796,19.624,z));
    g.add(new THREE.CylinderGeometry(.495,.518,.121,10),m.aggregate,f(8.796,19.986,z));
  }
}

export function rainHeads(k: BankKit, f: Face, width: number) {
  const { m, g, box } = k;
  for (const x of [-width/2+.092,-6.709,6.709,width/2-.117]) {
    g.add(new THREE.CylinderGeometry(.071,.071,19.267,7),m.iron,f(x,9.581,.392));
    box(f,x,18.94,.349,.244,.278,.302,m.zinc);
    for (const h of [1.292,7.331,13.964]) box(f,x,h,.169,.185,.105,.543,m.zinc);
  }
}

// A wrought gate closes the 3.4 m gap to the Glen Line Building. No new
// passage or pavement extends into the neighbouring block.
export function southGate(k: BankKit, east: Face, halfWidth: number) {
  const { g, m, box } = k;
  const f = move(east,-halfWidth-1.688,-1.041);
  for (const s of pair) {
    const leaf = move(f,.847*s);
    for (const j of seq(9)) {
      const x = (j-4)*.167, h = 3.667-.385*((x+.847*s)/1.677)**2;
      box(leaf,x,h*.5+.039,0,.046,h-.037,.049,m.iron);
      g.add(new THREE.ConeGeometry(.067,.189,5),m.iron,leaf(x,h+.117,0));
    }
    for (const y of [.217,.886,1.032,2.696]) box(leaf,0,y,.012,1.684,.065,.093,m.iron);
    for (const i of seq(6)) {
      const a = i/6, b=(i+1)/6;
      g.beam(f(s*a*1.69,3.613-.389*a*a,0),f(s*b*1.69,3.613-.389*b*b,0),.081,m.iron,.101);
    }
    for (const u of [.055,1.671]) box(f,s*u,1.822,-.02,.102,3.668,.128,m.iron);
  }
}

export function bankFootprint(plan: Plan) {
  const east = front(plan[7],plan[6]);
  const width = length(plan[7],plan[6]), depth = length(plan[5],plan[6]);
  const north = between(plan[7],plan[0],depth/length(plan[7],plan[0]));
  const main = [plan[7],plan[6],plan[5],north];
  return { east, width, depth, north, main };
}
