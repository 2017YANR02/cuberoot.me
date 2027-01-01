import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bocuiExtras } from './space-shanghai-huabin-bocui-plan';
import { offsetPoint } from './space-shanghai-plan-path';

// See design/space/references/huabin-survey.md. Records are from grid 2435
// of 3D-GloBFP v3, registered against the road edges and the 2025 rooftops.
type Roof = 'red' | 'clay' | 'charcoal' | 'flat' | 'metal';
// Each pair gives the east end of a wall and its setback from the
// bounding rectangle. A recessed entrance is marked on the north edge.
type Cut = [right:number,inset:number,door?:boolean];
type Outline = { north:Cut[]; south?:Cut[] };
type Options = { floors?: number; roof?: Roof; steps?: number[]; way?: number; outline?: Outline };
function sideBays(width:number,depth:number,sign:number,cuts:Cut[]=[[width/2,0]]) {
  return cuts.map(([end,inset,door],i)=>{
    const start=i?cuts[i-1][0]:-width/2;
    return {start,end,mid:(start+end)/2,width:end-start,v:sign*(depth/2-inset),door};
  });
}
function row(record:number, x:number, z:number, bearing:number, width:number, depth:number,
  { floors=6, roof='red', steps=[0], way, outline }:Options={}) {
  const angle=-bearing*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
  const at=(u:number,v:number):Point=>[x+c*u-s*v,z+s*u+c*v];
  const length=width/steps.length;
  // Adjacent staircase bays touch. Trace their outer perimeter only, so
  // the jogs in the roof and the collision polygon agree at every landing.
  const edge=(v:number)=>steps.flatMap((step,i)=>[
    at(length*i-width/2,step+v),at(length*(i+1)-width/2,step+v),
  ]);
  const profile=outline?{
    north:sideBays(width,depth,-1,outline.north),south:sideBays(width,depth,1,outline.south),
  }:undefined;
  const outlineAt=(side:ReturnType<typeof sideBays>)=>side.flatMap(({start,end,v})=>[at(start,v),at(end,v)]);
  const points=profile?[...outlineAt(profile.north),...outlineAt(profile.south).reverse()]:
    [...edge(-depth/2),...edge(depth/2).reverse()];
  const sections=steps.map((step,i)=>at(length*(i+.5)-width/2,step));
  const eave=.51+floors*(roof==='metal'?3.32:2.91);
  const rise=roof==='flat'?.64:roof==='metal'?.86:Math.min(2.42,depth*.17);
  return {record,way,points,sections,angle,length,depth,floors,roof,eave,rise,profile};
}
export type YuannanRow = ReturnType<typeof row>;
type Lane = { points:Plan; width:number };
const lane=(points:Plan,width=3.8):Lane=>({points,width});

export type YuannanBlock = {
  key:string; anchor:Point; requires:number[]; rows:YuannanRow[];
  ground:Plan; lanes:Lane[]; trees:Plan;
  court?:Plan; smallTrees?:Plan;
};

// South of the lane in Yuannan No. 2. The six pale roofs differ from
// the red roofs on the staggered rows closer to Shangzhong Road.
const east:YuannanBlock={
  key:'huabinYuannanEast', anchor:[-5840,12348], requires:[1365674804],
  rows:[
    row(646074,-5925,12296,30,20,15,{roof:'flat'}),
    row(646056,-5896,12292,30,20,15,{roof:'flat'}),
    row(646058,-5867,12288,30,20,15,{roof:'flat'}),
    row(459515,-5911,12329,31,20,15,{roof:'flat'}),
    row(646054,-5883,12323,31,19,15,{roof:'flat'}),
    row(459516,-5857,12323,31,19,15,{roof:'flat'}),
    row(459511,-5856,12363,27.7,40,13),
    row(459509,-5846,12391,27.7,40,13),
    row(459507,-5832,12416,28.7,33,13),
    row(646055,-5817,12321,28,31,12.4,{steps:[2.2,-2.2]}),
    row(459514,-5806,12349,28,32,12.4,{steps:[2.2,-2.2]}),
    row(459500,-5796,12378,28,34,13,{steps:[2.4,-2.4]}),
    row(459499,-5788,12408,23,29,11),
    row(646048,-5775,12294,27.5,39,13,{roof:'clay'}),
    row(646044,-5766,12319,27,38,13,{roof:'clay'}),
    row(459506,-5756,12344,27,37,13,{roof:'clay'}),
    row(459501,-5747,12370,27,37,13,{roof:'clay'}),
  ],
  ground:[[-5947,12286],[-5867,12276],[-5757,12266],[-5731,12332],[-5718,12384],
    [-5848,12454],[-5876,12351],[-5890,12345],[-5921,12357]],
  lanes:[
    lane([[-5840,12268],[-5835,12288],[-5845,12314],[-5837,12339],[-5829,12363],[-5801,12428]],4.4),
    lane([[-5816,12267],[-5800,12298],[-5788,12332],[-5765,12388],[-5758,12404]],4.1),
    lane([[-5935,12317],[-5899,12307],[-5866,12306],[-5840,12300]],3),
    lane([[-5868,12352],[-5837,12339],[-5828,12345],[-5800,12330],[-5793,12319],[-5751,12297]],2.7),
    lane([[-5860,12384],[-5829,12368],[-5820,12369],[-5800,12358],[-5776,12342],[-5740,12322]],2.7),
    lane([[-5848,12408],[-5818,12392],[-5810,12399],[-5790,12388],[-5770,12371],[-5731,12349]],2.7),
    lane([[-5838,12437],[-5801,12428],[-5755,12401],[-5723,12382]],3),
  ],
  trees:[
    [-5935,12287],[-5910,12287],[-5887,12281],[-5875,12279],[-5857,12278],
    [-5927,12329],[-5899,12343],[-5870,12336],[-5853,12338],[-5862,12346],
    [-5832,12310],[-5808,12295],[-5800,12309],[-5850,12375],[-5838,12398],
    [-5849,12426],[-5817,12435],[-5804,12364],[-5795,12395],[-5755,12385],
    [-5773,12305],[-5758,12304],[-5766,12333],[-5758,12356],[-5749,12352],
    [-5834,12276],[-5817,12274],[-5794,12272],[-5772,12270],[-5757,12273],
    [-5748,12296],[-5739,12319],[-5732,12340],[-5765,12403],[-5799,12423],
    [-5837,12445],[-5847,12447],[-5857,12409],[-5864,12385],[-5922,12347],
    [-5939,12300],[-5924,12309],[-5914,12303],[-5892,12303],[-5884,12299],
    [-5866,12301],[-5856,12295],[-5910,12342],[-5897,12334],[-5882,12336],
    [-5846,12330],[-5860,12377],[-5841,12367],[-5849,12405],[-5830,12395],
    [-5835,12430],[-5818,12421],[-5822,12338],[-5814,12334],[-5810,12326],
    [-5802,12323],[-5812,12368],[-5796,12359],[-5788,12354],[-5803,12399],
    [-5785,12388],[-5778,12382],[-5781,12309],[-5774,12336],[-5751,12324],
    [-5764,12362],[-5741,12349],[-5732,12375],
  ],
};

// Yuannan No. 3 is two outer rings of OSM relation 19625995. Leave the
// notch beside the school unfilled and run the access lane around it.
export const streetRows=[
  row(646110,-5753,12111,7,54,11.8,{steps:[4.5,0,-4.5]}),
  row(646111,-5695,12104,7,46,11.1,{steps:[-1.6,1.6]}),
  row(645895,-5636,12095,8,33,12),
];
export const secondRows=[
  row(646108,-5754,12140,8,35,12,{steps:[2.3,-2.3]}),
  row(646109,-5692,12133,7,47,11.2,{steps:[-1.7,1.7]}),
  row(645894,-5628,12122,6,39,11.5),
];
export const thirdRows=[
  row(646106,-5743,12165,7,55,11.8,{steps:[4.5,0,-4.5]}),
  row(645859,-5678,12172,24,38,11.8,{roof:'clay'}),
  row(645858,-5671,12195,24,37,11.8,{roof:'clay'}),
];
// Use the GloBFP notches within the existing street setbacks. The two
// short blocks face a transverse lane, the longer pair has two stairs.
export const courtRows=[
  row(646093,-5714,12191,22,22,11.5,{floors:5,outline:{
    north:[[-9.13,4.68],[-.92,0],[1.62,6.24,true],[9.01,0],[11,4.22]]}}),
  row(646089,-5705,12219,22,20,11.5,{outline:{
    north:[[-8.32,4.78],[-.78,0],[1.74,6.31,true],[8.21,0],[10,4.14]]}}),
  row(645850,-5661,12236,18,38,14.5,{outline:{
    north:[[-10.91,0],[-4.77,1.9,true],[5.4,0],[11.76,1.9,true],[19,0]],
    south:[[-14.73,5.93],[16.84,0],[19,6.48]]}}),
  row(646085,-5714,12255,20,35,14,{outline:{
    north:[[-10.2,0],[-3.77,2.79,true],[3.4,0],[6.42,1.84],[17.5,4.77,true]],
    south:[[-14.37,5.22],[17.5,0]]}}),
  row(646051,-5728,12291,16,23,11),
  row(646045,-5718,12315,14,18,10,{floors:4}),
];
export const lowRows=[
  row(646091,-5749,12201,19,39,8.5,{roof:'clay',floors:3}),
  row(646088,-5741,12221,18,39,11.1,{roof:'flat',floors:4}),
  row(646086,-5737,12238,16,40,5.3,{roof:'flat',floors:2}),
];
// Reuse the drive centrelines so the short walks to the entrances end
// on the paved lane even where the rows turn towards Pingfu Road.
const secondLane=lane([[-5781,12131],[-5751,12125],[-5721,12118],[-5683,12119],[-5656,12114],[-5608,12108]],2.9);
const thirdLane=lane([[-5777,12157],[-5747,12152],[-5719,12145],[-5685,12149],[-5651,12142]],3.2);
const upperBend=lane([[-5770,12188],[-5743,12182],[-5703,12173],[-5653,12150]],2.8);
const lowerBend=lane([[-5759,12217],[-5727,12207],[-5696,12195],[-5644,12172]],2.8);
const courtBend=lane([[-5751,12237],[-5718,12223],[-5711,12235],[-5684,12219],[-5636,12197]],2.8);
const courtSouth=lane([[-5751,12266],[-5740,12276],[-5710,12268],[-5681,12257],[-5633,12241]],3.7);
export const yuannanDoorLanes=new Map<YuannanRow,Lane>([
  ...secondRows.map(r=>[r,secondLane] as const),
  [thirdRows[0],thirdLane],[thirdRows[1],upperBend],[thirdRows[2],lowerBend],
  [courtRows[0],upperBend],[courtRows[1],lowerBend],
  [courtRows[2],courtBend],[courtRows[3],courtBend],[courtRows[4],courtSouth],
]);
const north:YuannanBlock={
  key:'huabinYuannanNorth', anchor:[-5698,12194], requires:[1203106017],
  rows:[
    ...streetRows,...secondRows,...thirdRows,
    ...courtRows.slice(0,2),...lowRows,...courtRows.slice(2),
  ],
  ground:[[-5789,12102],[-5609,12080],[-5601,12131],[-5649,12138],[-5644,12174],[-5633,12206],
    [-5621,12230],[-5611,12238],[-5629,12249],[-5711,12274],[-5698,12323],[-5730,12330],
    [-5755,12256],[-5772,12210]],
  lanes:[
    // Neither north-south aisle crosses the street wall. Cars enter at
    // the dark brick gate on the west side of the compound.
    lane([[-5723.2,12096.8],[-5721,12115],[-5719,12142],[-5707,12157],[-5703,12176],
      [-5696,12195],[-5684,12219],[-5686,12234],[-5691,12260]],4.6),
    lane([[-5658.56,12088.35],[-5657,12108],[-5653,12132],[-5647,12168],[-5635,12207],[-5621,12236]],4.3),
    secondLane,thirdLane,upperBend,lowerBend,
    courtBend,
    lane([[-5751,12266],[-5761,12238],[-5774,12198],[-5778,12153]],3),
    courtSouth,
    lane([[-5740,12276],[-5745,12294],[-5731,12328]],3.4),
  ],
  trees:[
    [-5774,12105],[-5749,12100],[-5707,12095],[-5674,12093],[-5612,12092],
    [-5760,12132],[-5731,12134],[-5695,12122],[-5664,12122],[-5624,12107],
    [-5756,12157],[-5713,12156],[-5700,12153],[-5671,12155],[-5655,12147],
    [-5749,12187],[-5726,12186],[-5694,12189],[-5672,12181],[-5644,12191],
    [-5747,12209],[-5734,12206],[-5702,12208],[-5652,12201],[-5670,12209],
    [-5747,12250],[-5731,12269],[-5703,12240],[-5680,12250],[-5632,12222],
    [-5640,12247],[-5705,12270],[-5730,12304],[-5711,12301],
    [-5776.87,12107.59],[-5763,12102],[-5719,12096],[-5683,12092],[-5666,12092],
    [-5607,12111],[-5612,12130],[-5633,12133],[-5619,12240],[-5658,12255],
    [-5677,12261],[-5697,12267],[-5711,12284],[-5710,12323],[-5729,12324],
    [-5747,12265],[-5770,12199],[-5772,12181],[-5773.25,12136.05],[-5775.93,12126.38],
    [-5773,12133],[-5757,12122],[-5748,12121],[-5739,12115],[-5729,12114],
    [-5712,12115],[-5699,12113],[-5689,12115],[-5676,12113],[-5644,12107],
    [-5766,12159],[-5749,12148],[-5739,12146],[-5708,12143],[-5696,12142],
    [-5686,12144],[-5672,12142],[-5642,12133],[-5763,12183],[-5747,12176],
    [-5736,12175],[-5729,12169],[-5719,12168],[-5684,12186],[-5664,12177],
    [-5679,12210],[-5661,12202],[-5716,12206],[-5695,12229],[-5757,12213],
    [-5753,12235],[-5724,12242],[-5720,12299],[-5720,12325],
  ],
};

export const innerRows=[
  row(645851,-5568,12230,27,55,12.6,{roof:'clay'}),
  row(645848,-5568,12258,29.5,41,11.8),
];
// All four western rows run their window bays along the long side.
// Keep that convention for the narrow north-south hall as well.
export const serviceRows=[
  row(459326,-5656,12278,16,28,16,{roof:'flat',floors:2}),
  row(645844,-5627,12281,105,47,10,{roof:'flat',floors:3}),
  row(459320,-5676,12306,16,57,10,{roof:'metal',floors:3}),
  row(459316,-5674,12326,15,55,16,{roof:'flat',floors:2}),
];
const south:YuannanBlock={
  key:'huabinYuannanSouth', anchor:[-5598,12283], requires:[],
  rows:[
    ...innerRows,
    // The Pingfu corner is two square wings: the south half shifts
    // east 3.64 m. Their shared seam and the footprint use one offset.
    row(459334,-5482.22,12230.15,-85,21.48,11.08,{roof:'clay',steps:[1.82,-1.82]}),
    // The two plots on Shangzhong Road already have surveyed collision
    // polygons. Keep both originals, including their recessed stair bays.
    row(459330,-5560.8,12291.2,24.6,50.6,14.7,{way:1203106017}),
    row(459331,-5515.5,12267.7,24.8,50.2,14.7,{way:1203106018}),
    ...serviceRows,
  ],
  ground:[[-5711,12274],[-5629,12249],[-5609,12240],[-5498,12184],[-5467,12240],[-5473,12256],
    [-5716,12383],[-5731,12331],[-5698,12323]],
  lanes:[
    lane([[-5707,12276],[-5683,12271],[-5642,12256],[-5611,12245],[-5600,12266],[-5594,12294],[-5589.6,12304.32],[-5585.84,12312.66]],4),
    lane([[-5705,12322],[-5645,12306],[-5630,12311],[-5618,12309],[-5594,12294]],3.6),
    lane([[-5726,12336],[-5714.72,12357.05],[-5708.03,12363.46],[-5703.06,12363.01],
      [-5689.65,12352.58],[-5646.42,12334.31],[-5611.65,12324.63]],3.8),
    // Both paths skirt the angled south wing of the public building.
    lane([[-5604,12259],[-5565,12238],[-5538.77,12226.47],[-5517.49,12236.29],[-5505.43,12235.47],[-5499,12226]],3.3),
    lane([[-5595,12284],[-5550,12262],[-5503,12239],[-5499,12226],[-5490,12213.52],[-5482.16,12207.71]],3.9),
    lane([[-5540,12258],[-5547,12241],[-5538.77,12226.47]],2.6),
  ],
  trees:[
    [-5690,12284],[-5678,12290],[-5642,12264],[-5616,12271],[-5613,12288],
    [-5709,12343],[-5668,12349],[-5643.53,12340.18],[-5631,12327],[-5695.86,12352.38],[-5710,12371],
    [-5597,12241],[-5594,12250],[-5560.94,12241.25],[-5560,12271],[-5519,12240],
    [-5503.97,12223.44],[-5495.49,12232.84],[-5509,12229],[-5495,12211],[-5472,12247],
    [-5579,12309],[-5592,12315],
    [-5524.35,12202.5],[-5517.3,12198.7],[-5520.12,12194.29],[-5481,12257],[-5601,12318],
    [-5676.63,12352.02],[-5689,12366],[-5714,12379],[-5723,12349],[-5704,12290],
    [-5576,12248],[-5549,12234],[-5572,12277],[-5487,12246],[-5660,12292],
    [-5645,12288],[-5621.82,12316.19],[-5611.9,12301.47],[-5686,12342],[-5655,12334],
  ],
};

// The September 2025 photograph shows the four indentations and roof
// tanks of the long southern block before clearance. Use the same offsets
// for the approach paths, front elevation and ground collision polygon.
export const baiseBays=[-20.82,-6.7,6.7,20.82];
const baiseSouth=row(645877,-5327,12109,26.5,58,16.6,{roof:'flat'});
export const baiseRecess=5.98;
function courtPoint(u:number,v:number):Point {
  const [[x,z]]=baiseSouth.sections,c=Math.cos(baiseSouth.angle),s=Math.sin(baiseSouth.angle);
  return [x+c*u-s*v,z+s*u+c*v];
}
export const baiseWalkups:YuannanRow={
  ...baiseSouth,rise:2.51,points:[
    courtPoint(-29,-8.3),
    ...baiseBays.flatMap(u=>[courtPoint(u-2.84,-8.3),courtPoint(u-2.84,-baiseRecess),
      courtPoint(u+2.84,-baiseRecess),courtPoint(u+2.84,-8.3)]),
    courtPoint(29,-8.3),courtPoint(29,.94),courtPoint(26.86,.94),
    courtPoint(26.86,8.3),courtPoint(-29,8.3),
  ],
};
const baiseFrontTrees=[-26,-16.8,-12.5,-2.4,2.1,11,16.2,25.4].map(u=>courtPoint(u,-10.71));
const branchDrive=lane([[-5371,12107],[-5355,12102],[-5314,12083],[-5300,12083]],3.8);
const baise:YuannanBlock={
  key:'huabinBaise', anchor:[-5335,12080], requires:[1302204265],
  rows:[
    row(645905,-5343,12035,21,26,10,{roof:'charcoal',floors:4}),
    row(645904,-5334,12054,21,27,10,{roof:'charcoal',floors:5}),
    row(645783,-5326,12073,21,27,10,{roof:'charcoal',floors:5}),
    row(645883,-5371,12054,4,15,16,{roof:'charcoal'}),
    row(645879,-5362,12080,4,15,16,{roof:'charcoal'}),
    baiseWalkups,
  ],
  ground:[[-5349,12146],[-5382,12069],[-5382,12050],[-5372,12036],[-5363,12028],
    [-5333,12020],[-5318,12052],[-5282,12110]],
  lanes:[
    lane([[-5367,12024],[-5362,12034],[-5356,12053],[-5349,12073],[-5339,12095]],3.4),
    lane([[-5376,12068],[-5362,12064],[-5356,12053],[-5323,12040]],2.8),
    lane([[-5351,12075],[-5314,12060]],2.8),
    branchDrive,
    ...baiseBays.map(u=>lane([courtPoint(u,-6.38),courtPoint(u,-17.39+.029*u)],2.29)),
  ],
  court:[courtPoint(-26.8,-17.5),courtPoint(27.7,-16.39),
    courtPoint(27.7,-11.45),courtPoint(-26.8,-11.45)],
  smallTrees:baiseFrontTrees,
  trees:[
    [-5373,12041],[-5354,12029],[-5334,12041],[-5317,12058],[-5307,12074],
    [-5375,12074],[-5369,12092],[-5346,12088],[-5330,12084],[-5295,12107],
    [-5316,12121],[-5350,12138],
    [-5366,12100],[-5373,12083],[-5292,12099],[-5286,12109],[-5306,12120],
    [-5323,12129],[-5340,12138],[-5347,12046],[-5338,12066],[-5325,12061],
    [-5315,12079],[-5365,12068],[-5357,12092],[-5336,12128],[-5304,12111],
    ...baiseFrontTrees,
  ],
};
export const yuannanBlocks=[east,north,south,baise];

export function yuannanPaving({points,width}:Lane):Plan {
  const edge=(w:number)=>points.map((_,i)=>offsetPoint(points,i,w));
  return [...edge(-width/2),...edge(width/2).reverse()];
}
// Share the same grade between paving and the walk index. Slight vertical
// offsets keep crossing lanes legible, including the Baise Branch Road ramp.
function laneSurface(lane:Lane,i:number) {
  return {points:yuannanPaving(lane),bottom:-.27,top:.044+i*.003,
    finish:lane.width>3.5?'warm-grey-asphalt':'fine-granite'};
}
export function yuannanSurfaces({ground,lanes,court}:YuannanBlock) {
  return [
    {points:ground,bottom:-.44,top:.023,finish:'park-grass'},
    ...lanes.map(laneSurface),
    ...court?[{points:court,bottom:-.25,top:.041,finish:'fine-grey-pavers'}]:[],
  ];
}
export const baiseBranchEntrance=laneSurface(branchDrive,baise.lanes.indexOf(branchDrive));
export const yuannanWays=({rows}:YuannanBlock)=>rows.flatMap(row=>row.way?[row.way]:[]);
export function huabinYuannanExtras(sites:ReadonlySet<string>) {
  const extras:ShanghaiPolygon[]=bocuiExtras(sites);
  for (const {key,rows,trees} of yuannanBlocks) {
    if (!sites.has(key)) continue;
    for (const row of rows) if (!row.way)
      extras.push({id:key+'/'+row.record,kind:'building',height:row.eave+row.rise,
        points:[...row.points,row.points[0]]});
    trees.forEach(([x,z],i)=>{
      const r=.17;
      extras.push({id:key+'/yardTree/'+i,kind:'building',height:3.3,
        points:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]});
    });
  }
  return extras;
}
