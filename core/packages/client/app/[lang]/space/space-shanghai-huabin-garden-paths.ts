import type { Plan, Point } from './space-shanghai-block';
import { huabinHouses } from './space-shanghai-huabin-homes-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { contains } from './space-shanghai-sightlines';
import { huabinGateBack, huabinGateStation, huabinRoadLevel, huabinStreetPoint } from './space-shanghai-huabin-street-plan';
import { grades, kerb, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { between, cubic } from './space-xuhui-survey';

// OSM way 1431475998 and the house fronts along the south service street.
// The two breaks step back from the shop aprons and the gate planting.
export const land: Plan = [
  [-5067.1,12183.4],[-5092.7,12174.8],[-5110.1,12180.7],[-5122.9,12195.9],
  [-5162.4,12287.8],[-5187.9,12315.2],[-5213.4,12350.4],[-5221.2,12367.1],
  [-5223.6,12385.3],[-5218.9,12449.8],[-5205.1,12497.7],[-5196.4,12547.2],
  [-5210.5,12588.9],[-5208.5,12598.4],[-5083,12562],[-5086,12550],[-4990,12522],
  [-4981,12519],[-5034.3,12350.1],[-5048.7,12286.4],[-5053.1,12210.6],
];

const gate: Plan = [
  huabinStreetPoint(huabinGateStation, huabinGateBack),
  huabinStreetPoint(huabinGateStation, huabinGateBack-20.6),
  [-5066.5,12505.8],
];
const gardenWalk: Plan = [
  [-5081.8,12508.2],[-5087.6,12498.6],[-5099.8,12486.8],[-5106.2,12483.8],[-5113,12468.5],
];

export const huabinGardenRoute: Plan = [...gate, ...gardenWalk];

// Match the internal crossroads, the teardrop turnaround and the pedestrian
// loops in the 2018 aerial. Short spurs stop at the north-facing vestibules.
export const drives: Plan[] = [
  gate,
  [[-5066.5,12505.8],[-5081.8,12508.2],[-5103,12515.4],[-5124,12522.8],[-5137.6,12526]],
  [[-5059.5,12523],[-5050.5,12520],[-5004,12503.6],[-4991,12499.5]],
  [[-5138,12549],[-5137.6,12526],[-5136.5,12501],[-5134,12488],[-5130.7,12465],
    [-5130.4,12453],[-5134.6,12442],[-5145,12424],[-5148,12405],[-5146,12381],
    [-5140,12363],[-5129,12354],[-5105,12346],[-5073,12335.5],[-5053,12327]],
  [[-5068,12191],[-5065,12257],[-5061,12293],[-5053,12327],[-5043,12360],
    // The lane ends in the planting behind the corner shop. The raised
    // public forecourt starts on the other side of the estate wall.
    [-5031,12391],[-5016,12433],[-5003,12466],[-4991,12499.5],huabinStreetPoint(7.56,-28.5)],
  [[-5068,12191],[-5082,12188],[-5105,12189]],
  [[-5065,12257],[-5082,12256],[-5105,12257.3]],
  [[-5058,12306],[-5085,12301],[-5123,12295],[-5156,12300.6],[-5170,12303.3]],
  [[-5145,12378],[-5166,12377],[-5213,12378.4]],
  [[-5139,12434],[-5110,12420],[-5054,12396],[-5032,12388]],
  [[-5134,12443],[-5147,12446],[-5197,12448]],
  [[-5012,12444],[-5037,12449],[-5077,12471]],
  [[-5136,12498],[-5150,12497],[-5192,12504.6]],
  [[-5138,12549],[-5151,12547],[-5192,12557.5]],
  [
    ...cubic([-5145,12378],[-5165,12369],[-5189,12350],[-5163,12346],14),
    ...cubic([-5163,12346],[-5148,12344],[-5135,12349],[-5129,12354],9).slice(1),
  ],
];

export const walks: Plan[] = [
  gardenWalk,
  [[-5134,12443],[-5125,12448],[-5115,12455],[-5113,12468.5]],
  [[-5133.5,12485],[-5128,12479],[-5120.5,12471],[-5113,12468.5]],
  [[-5099.3,12470.3],[-5092,12474],[-5087,12473],[-5077,12471]],
  [[-5105,12458],[-5095,12455],[-5087,12454],[-5059,12442],[-5033,12435],[-5016,12433]],
  cubic([-5137.6,12526],[-5168,12537],[-5184,12544],[-5192,12557.5]),
  cubic([-5136.5,12501],[-5168,12478],[-5174,12483],[-5192,12504.6]),
  cubic([-5147,12411],[-5175,12418],[-5189,12429],[-5197,12448]),
  [
    ...cubic([-5141,12369],[-5128,12377],[-5133,12390],[-5114,12391],15),
    ...cubic([-5114,12391],[-5105,12394],[-5081,12388],[-5098,12383],13).slice(1),
    ...cubic([-5098,12383],[-5107,12381],[-5116,12387],[-5114,12391],8).slice(1),
  ],
  [
    ...cubic([-5179,12377],[-5200,12343],[-5167,12332],[-5134,12339],16),
    ...cubic([-5134,12339],[-5100,12352],[-5083,12305],[-5053,12327],16).slice(1),
  ],
  [[-5162,12346],[-5157.81,12351.94],[-5154,12353.2],[-5150.19,12354.46],[-5141,12369]],
  cubic([-5112,12297],[-5123,12292],[-5138,12294],[-5138.3,12277.3]),
  cubic([-5131.9,12262.7],[-5128,12251],[-5117,12253],[-5105,12257.3]),
  [...cubic([-5065,12257],[-5090,12231],[-5121,12254],[-5120,12198]),[-5115,12191],[-5105,12189]],
  cubic([-5086,12308],[-5073,12309],[-5060,12320],[-5053,12327]),
  cubic([-5091,12312],[-5109,12309],[-5117,12315],[-5123,12295]),
  [[-5162,12346],[-5161.63,12337.44]],
];

export const lawn = -.716;
export const huabinAsphalt = [0x5a5c5f,.025,.925,.06] as const;
export const paving = -.624;
export const lane = -.653;
export const width = (i: number) => i === 0 ? 7.2 : i < 5 ? 6.4 : 5.2;
export const walkWidth = (i: number) => i === 0 ? 3 : i < 5 ? 2.6 : 1.92;

// Fit the approach to the same flat-ended, mitered carriageway that
// is drawn. A distance-to-line test would add an invisible semicircle
// at the end of a lane, leaving grass between the walk and the asphalt.
const wheelways=drives.map((road,i)=>border(road,width(i)-.12));
function kerbEnd(path: Plan,half:number): Plan {
  // Use the whole leading edge at diagonal junctions. Clipping only
  // the centre would leave an open triangle under one side of a walk.
  function inside([x,z]:Point,i:number) {
    const [a,b]=path[i-1],[c,d]=path[i],k=half/Math.hypot(c-a,d-b);
    const u=(b-d)*k,v=(c-a)*k;
    return wheelways.some(road=>contains(road,x+u,z+v) && contains(road,x-u,z-v));
  }
  if (!inside(path[0],1)) {
    const [x,z]=path[0],[a,b]=path[1];
    if (!drives.some(road=>road.at(-1)![0]===x && road.at(-1)![1]===z)) return path;
    // At a blind end only half of the approach may meet the kerb.
    // Let the other half finish on its own paving, including the seam.
    return [between(path[0],path[1],-.024/Math.hypot(a-x,b-z)),...path.slice(1)];
  }
  let i=1;
  while (i<path.length && inside(path[i],i)) i++;
  if (i===path.length) return path;
  let a=path[i-1], b=path[i];
  for (let j=0;j<15;j++) {
    const mid=between(a,b,.5);
    if (inside(mid,i)) a=mid;
    else b=mid;
  }
  const rest=path.slice(i);
  if (rest.length>1 && Math.hypot(rest[0][0]-a[0],rest[0][1]-a[1])<.15) rest.shift();
  return [a,...rest];
}
export const pavedWalks=walks.map((path,i)=>{
  const half=walkWidth(i)/2;
  return kerbEnd(kerbEnd(path,half).slice().reverse(),half).reverse();
});

// The entrance and the two outer elbows change width as they turn.
// Round the outside of the bend and overlap the two square ends only
// on the inside, without a visible pinhole on their shared diameter.
function turning(first:number,next:number,reverse=false) {
  const line=drives[first],p=reverse ? line[0] : line[line.length-1];
  const a=reverse ? line[1] : line[line.length-2],b=drives[next][1];
  const u=p[0]-a[0],v=p[1]-a[1],x=b[0]-p[0],z=b[1]-p[1];
  const angle=Math.atan2(u*z-v*x,u*x+v*z);
  const start=Math.atan2(v,u)-Math.sign(angle)*Math.PI/2;
  const at=(t:number,r:number): Point=>[p[0]+r*Math.cos(start+angle*t),p[1]+r*Math.sin(start+angle*t)];
  const arc=(extra=0): Plan=>Array.from({length:17},(_,i)=>{
    const t=i/16;
    return at(t,(width(first)*(1-t)+width(next)*t)/2+extra);
  });
  return {p,arc,road:[at(.5,-.42),...arc()],curb:[...arc(),...arc(.27).reverse()]};
}
export const {p:bend,arc:bendArc,road:bendRoad,curb:bendCurb}=turning(0,1);
export const outerTurns=[turning(3,13,true),turning(4,5,true)];

// Fold the side kerbs around each blind end. A short overlap beneath
// the asphalt also absorbs rounding at the end of a surveyed centreline.
export const driveEnds=[4,5,6,7,8,10,11,12,13].map(i=>{
  const path=drives[i],p=path[path.length-1],a=path[path.length-2];
  const d=Math.hypot(p[0]-a[0],p[1]-a[1]);
  return border([between(a,p,1-.12/d),between(a,p,1+.24/d)],width(i)+.54);
});
export const endLevel=lane-.006;

// Rows face the drive on their right. The two extra widths are the
// approaches between the end marks and the changing edge of the drive.
export type ParkingRow=[a: Point,b: Point,bays: number,start: number,end: number];
export const courtParking: ParkingRow[] = [
  [[-5124.64,12460.21],[-5125,12468.01],3,.46,.59],
  [[-5141.91,12403.61],[-5139.65,12418.99],6,.62,.48],
];
// The second row crosses the western wing's apron and sits flush with
// that surface instead of disappearing beneath its paving.
export const courtParkingLevel=lane+.013;
export const parking: ParkingRow[] = [
  [[-5140.11,12380.83],[-5141.9,12403],9,.19,.33],
  [[-5154.3,12407.4],[-5155.9,12387],8,1.09,3.86],
  [[-5093,12335.3],[-5076,12329.7],7,.83,.85],
  [[-5122,12515.6],[-5091,12504.6],12,.54,.78],
  [[-5021.6,12503.5],[-5009.1,12499],5,.35,.43],
  [[-5176.2,12494.4],[-5161,12491.8],6,2.22,2.08],
];
// The end lines straddle the surveyed row. Continue both surfaces just
// beyond the paint so the full stripe rests on paving at a grass edge.
function bayExtent([a,b]:ParkingRow):Plan {
  const t=.057/Math.hypot(a[0]-b[0],a[1]-b[1]);
  return [between(a,b,-t),between(a,b,1+t)];
}
export const bayPad=(row:ParkingRow)=>border(bayExtent(row),5.1);
export function bayApproach(row:ParkingRow): Plan {
  const [,,,start,end]=row,edge=bayExtent(row);
  return [offsetPoint(edge,0,2.53),offsetPoint(edge,1,2.53),
    offsetPoint(edge,1,2.55+end),offsetPoint(edge,0,2.55+start)];
}

// The first nine bays beside the west wing meet the six on the return.
// Keep the pads within one paver joint and drop the fronts to the drive.
const northBayLevel=courtParkingLevel-.005,roadLip=lane-.005;
export function baySurface(row:ParkingRow,base:number) {
  const level=row===parking[0]?northBayLevel:base;
  const points=bayPad(row),approach=bayApproach(row),[a,b,c,d]=approach;
  const faces:StreetGrade[]=[],sides:StreetGrade[]=[];
  let rear:Plan|undefined;
  if(row===parking[0] || row===courtParking[1]) {
    const [p,q]=points,high=level-.002;
    const line=[between(p,q,-.001),between(p,q,1.001)];
    rear=border(line.map((_,i)=>offsetPoint(line,i,-.037)),.146);
    faces.push(...grades([a,high],[b,high],[c,roadLip],[d,roadLip]));
    kerb(sides,lane-.014,[a,high],[d,roadLip]);
    kerb(sides,lane-.014,[c,roadLip],[b,high]);
  }
  return {points,level,approach,faces,sides,rear};
}

// At the turn beside the west wing, the backs of the two parking rows
// overlap but the fronts are a metre apart. End the infill at the actual
// crossing of the two end stripes. Carry both levels to the road edge.
function westJoint() {
  // Rebates run a centimetre under the end stripes. The 3D terrain
  // classifier and the projected float vertices need the same overlap.
  const cap=(row:ParkingRow,t:number)=>{
    const [a,b,c,d]=bayPad(row),[,,e,f]=bayApproach(row);
    return [between(a,b,t),between(d,c,t),between(f,e,t)];
  };
  const [a,b,roadA]=cap(parking[0],.9994),[c,d,roadB]=cap(courtParking[1],.0008);
  const side=([x,z]:Point)=>(x-c[0])*(d[1]-c[1])-(z-c[1])*(d[0]-c[0]);
  const tip=between(a,b,side(a)/(side(a)-side(b)));
  const y=northBayLevel-.001;
  return [
    ...grades([tip,northBayLevel],[b,y],[d,courtParkingLevel-.002]),
    ...grades([b,y],[roadA,roadLip],[roadB,roadLip],[d,courtParkingLevel-.002]),
  ];
}
export const westBayJoint=westJoint();

// The paving and the walking index use the same mitered edges. The ramp
// at the gate reaches lane grade before the first painted centre line.
export const gateLevel = huabinRoadLevel - .65;

export const courtLevel = paving + .038;
export const walkLevel = (i: number) => i < 5 ? paving : paving - .011;
export function border(path: Plan, span: number): Plan {
  const row = (d: number) => path.map((_,i) => offsetPoint(path,i,d));
  return [...row(-span/2),...row(span/2).reverse()];
}

// A walk that returns to its own stem (north of the low hall) overlaps
// itself at the junction. Both ear clipping and the terrain's odd-even
// test need simple outlines. Split across the far side of the loop,
// keeping the same miter on both halves.
export function walkBorders(path: Plan, span: number): Plan[] {
  const outline=border(path,span),[u,v]=path[path.length-1];
  const root=path.findIndex(([x,z])=>x===u && z===v);
  if (root===path.length-1) return [outline];
  const cut=Math.floor((root+path.length-1)/2);
  return [[...outline.slice(0,cut+1),...outline.slice(-cut-1)],outline.slice(cut,-cut)];
}

// The northern door canopies project over the back of these aprons.
export const aprons = huabinHouses.map(({way,x,z,angle,width,depth}) => {
  const yaw=-angle*Math.PI/180, v=2-depth/2, half=width/2+.87;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const at=(u:number,d:number):Point=>[x+u*c-(v+d)*s,z+u*s+(v+d)*c];
  // The western end of the riverfront tower meets the diagonal bank.
  // Clip the paving itself so its lower plane cannot cover the river walk.
  const west=way===1302204175?[at(-half,-2.59),at(-half+8.13,-8.5)]:[at(-half,-8.5)];
  return { way,points:[...west,at(half,-8.5),at(half,8.5),at(-half,8.5)], level:-.674 };
});
