import * as THREE from 'three';
import { bundFlag } from './space-bund-flag';
import { planPoint, ribbon, wordmark, type block, type Face, type Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';
import { balustrade, cartouche } from './space-bund-indochine-relief';

// November 2026 street photographs show the bilingual white channels and
// striped red-to-violet device rather than the earlier six gilt characters.
function nameplate(k: BankKit, f: Face) {
  const { g, m, box, font, place } = k;
  for (const y of [17.982,18.483]) box(f,-.047,y,.344,7.451,.034,.132,m.zinc);
  for (const s of pair) for (const i of [1,3.44])
    box(f,s*i,18.296,.137,.061,.646,.428,m.zinc);
  const z = .408;
  wordmark(g,f,font,'中国光大银行',[1.328,18.48,z],4.916,.632,m.white,
    {depth:.123,weight:.012,spacing:-.011,curveSegments:3});
  const subtitle = new THREE.ExtrudeGeometry(font.generateShapes('CHINA EVERBRIGHT BANK',1),{
    depth:.062, bevelEnabled:false, curveSegments:2,
  });
  subtitle.computeBoundingBox();
  const size = subtitle.boundingBox!.getSize(new THREE.Vector3());
  subtitle.center().scale(4.805/size.x,.231/size.y,1);
  place(f,subtitle,[1.328,17.981,z+.031],m.white);
  wordmark(g,f,font,'ank',[-2.122,18.23,z],1.86,.832,m.violet,{depth:.121,weight:.006,spacing:-.016});
  box(f,-3.826,18.291,.455,.156,1.043,.171,m.logo);
  const widths = [.741,.772,.752,.688,.584,.45,.544,.647,.711,.733,.696,.607,.449];
  for (const [i,w] of widths.entries()) {
    const h = 17.824+i*.078;
    box(f,-3.778+w/2,h,.473,w,.058,.137,m.logo);
  }
}

function attic(k: BankKit, f: Face, width: number) {
  const { m, box, thread, place } = k;
  box(f,0,20.599,-.061,width,1.445,.639,m.block);
  box(f,0,21.352,-.052,width+.101,.111,.732,m.edge);
  box(f,0,21.455,-.049,width*.575,.23,.572,m.carving);
  box(f,0,21.555,-.053,width*.602,.09,.649,m.edge);
  cartouche(k,f,0,20.797,.265,.677);
  for (const side of pair) {
    const s = (x: number) => x*side;
    // Two suspended leaf swags and drop ornaments, tied to the outside scrolls.
    thread(f,[[s(.317),20.954,.32],[s(.838),20.653,.315],[s(1.38),20.628,.342],
      [s(1.905),20.852,.344],[s(2.122),21.081,.319]],.068,m.edge,10);
    for (const i of seq(9)) {
      const t = i/8;
      place(f,new THREE.IcosahedronGeometry(1).scale(.126,.182,.131).rotateZ(side*(t-.5)*2.47),
        [s(.486+1.504*t),20.519+.317*((t-.49)*2)**2,.31],m.carving);
    }
    for (const j of seq(3)) place(f,new THREE.IcosahedronGeometry(1)
      .scale(.118-.015*j,.13,.105),[s(2.047),20.782-.181*j,.307],m.edge);
  }
}

export function entablature(k: BankKit, f: Face, width: number, east: boolean) {
  const { m, box, course, relief, strip, g } = k;
  const turn = east ? 6.046 : 10.018, wing = width/2-turn;
  box(f,0,18.492,-.233,width+.162,1.53,.747,m.block);
  course(f,0,17.617,0,width+.217,[[0,-.268],[0,.174],[.065,.293],[.131,.294],
    [.131,.232],[.247,.189],[.27,-.268]],m.carving);
  course(f,0,18.781,0,width+.469,[[0,-.317],[0,.155],[.127,.232],[.165,.389],
    [.245,.414],[.341,.342],[.467,.322],[.515,.495],[.76,.621],[.852,.523],[.861,-.317]],m.carving);
  const n = Math.round(width/.522);
  for (const i of seq(n))
    strip(f,(i+.5-n/2)*width/n,19.221,.431,.218,.231,.448,m.edge);
  box(f,0,19.628,.037,width+1.351,.173,1.306,m.edge);
  box(f,0,19.774,-.064,width+1.171,.15,1.297,m.block);
  for (const s of pair) {
    const face = move(f,s*(turn+wing*.5));
    course(f,s*(turn+wing*.5),17.736,0,wing+.136,[[0,-.138],[0,.377],[.152,.389],[.228,.351],
      [.312,.419],[.558,.486],[.739,.493],[.882,.454],[1.014,.378],[1.172,.42],
      [1.267,.388],[1.285,-.138]],m.carving);
    if (east) attic(k,face,wing+.022);
    else {
      // The only triangular pediments are on the short ends of the return
      // pavilions. A gable across the main sign would change the skyline.
      const half = wing*.5+.031;
      relief(face,[[-half,19.832],[half,19.832],[0,21.415]],-.312,.511,m.carving);
      for (const side of pair) {
        for (const [y,z,w,d] of [[19.824,.172,.156,.582],[19.968,.205,.062,.474]])
          g.beam(face(side*(half+.153),y,z),face(0,y+1.626,z),w,m.edge,d);
      }
      cartouche(k,face,0,20.407,.192,.526);
    }
    if (east) k.spot(face,0,19.828,.392,.43);
  }
  const piers = east ? [-2.354,2.354] : [-6.27,-2.454,2.454,6.27];
  for (const x of piers) {
    box(f,x,20.371,-.092,.742,1.149,.52,m.carving);
    box(f,x,20.932,-.09,.847,.116,.598,m.edge);
  }
  const ends = [-turn-.371,...piers,turn+.371];
  for (const j of seq(ends.length-1)) {
    const w = ends[j+1]-ends[j]-.742;
    balustrade(k,f,(ends[j]+ends[j+1])/2,19.821,-.073,w,1.048,Math.round(w/(east ? .333 : .419)),true);
  }
  if (east) nameplate(k,f);
}

// Retain the opaque outer lining and the zinc curb. The clear glass,
// blinds and inner returns belong to bund29Gallery above the upper hall.
function skyPlan(f: Face, half: number, start: number, end: number): Point[] {
  return [planPoint(f,half,-start),planPoint(f,-half,-start),
    planPoint(f,-half,-end),planPoint(f,half,-end)];
}
const skyOpening = (f: Face) => [skyPlan(f,3.631,11.993,28.672)];

// The published repair section distinguishes a shallow exterior roof light
// from the lower luminous barrel vault. A floor separates the two structures.
function roofLight(k: BankKit, f: Face) {
  const { m, g, box } = k;
  const start = 11.855, end = 28.81, span = end-start, y = 20.144;
  const points: Point[] = seq(17).map(i => {
    const a = (i-8)*.092;
    return [5.522*Math.sin(a),y+5.522*(Math.cos(a)-Math.cos(.736))];
  });
  g.extrude({points:skyPlan(f,3.8265,start-.158,end+.158),holes:[skyPlan(f,3.601,12.018,28.647)]},19.7565,.397,m.zinc);
  const arc = (d: number) => points.map(([u,h]) => f(u,h,-d));
  for (const s of pair) {
    const edge = move(f,0,s<0 ? -end : -start,s<0 ? Math.PI : 0);
    box(f,4.532*s,20.078,-(start+end)/2,1.454,.582,span-.308,m.aggregate);
    box(f,4.532*s,20.401,-(start+end)/2,1.532,.089,span-.163,m.cream);
    for (const d of [start+3.588,end-3.588]) {
      box(f,4.581*s,20.463,-d,1.188,.174,1.554,m.iron);
      for (const i of seq(5)) box(f,4.594*s,20.554,-d+i*.284-.576,1.142,.045,.143,m.zinc);
    }
    for (const [x,h] of points.slice(10,16).filter((_,i)=>i%2===0)) {
      box(edge,x,h-.883,-.042,.051,1.873,.179,m.iron);
      box(edge,-x,h-.883,-.046,.052,1.872,.178,m.iron);
    }
  }
  for (const [x,h] of points.filter((_,i)=>i%2===0))
    box(f,x,h+.018,-(start+end)/2,.058,.079,span+.161,m.zinc);
  for (const i of seq(13)) {
    const d = start+span*i/12;
    ribbon(g,arc(d+.043).map(([x,y,z])=>[x,y+.042,z]),arc(d-.043).map(([x,y,z])=>[x,y+.042,z]),m.zinc);
  }
}

export function bankRoof(k: BankKit, f: Face, plan: Point[], finish: ReturnType<typeof block>['finish']) {
  const { m, box, g } = k;
  g.extrude({points:plan,holes:skyOpening(f)},19.752,.062,m.roof);
  for (const s of pair) {
    box(f,8.388*s,20.377,-3.282,4.126,1.149,6.335,m.aggregate);
    box(f,8.388*s,20.992,-3.281,4.251,.097,6.434,m.zinc);
    box(f,8.449*s,20.334,-29.868,4.099,1.089,6.38,m.aggregate);
    box(f,8.449*s,20.926,-29.873,4.149,.113,6.466,m.zinc);
    for (const d of [6.459,26.685]) box(f,8.378*s,20.164,-d,4.34,.65,.23,m.block);
    for (const d of [3.3,29.901])
      box(f,s*6.254,20.15,-d,.258,.677,6.57,m.block);
    box(f,s*9.862,19.888,-16.576,.134,.159,20.025,m.zinc);
  }
  roofLight(k,f);
  box(f,0,20.04,-1.217,.771,.513,.847,m.carving);
  bundFlag(g,finish,f(0,20.274,-1.217),5.37,2.58,.036);
}
