import { offsetPoint } from './space-shanghai-plan-path';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

function grid([x,z]:Point,bearing:number) {
  const angle=-bearing*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  return {angle,origin:[x,z] as Point,at:([u,v]:Point):Point=>[x+u*c-v*s,z+u*s+v*c]};
}
// OSM 1431475993 places the red court behind the Tianran club. The
// access opens towards the footway inside that compound, away from the
// car park of the neighbouring hotel. Ownership was not surveyed.
export const tennisCourt={centre:[36.55,-26.3] as Point,width:18,depth:36.2};
function tennisAt([u,v]:Point) {
  const [x,z]=tennisCourt.centre;
  return tianranGrid.at([x+u,z+v]);
}
export const hotelGrid=grid([-5366,11945],11);
export const hotelWay=1267862817;
// In the north-east notch a porte cochère extends over drive 1267862818.
// OSM wraps its canopy into the main polygon. Free up the drive at grade.
export const hotelWalls:Plan=[
  [-36.2,40.3],[-34.1,40.1],[-34.3,41.8],[-25.9,41.5],[-26.1,39.4],[-20.2,40.1],
  [-20.1,37.4],[-13.1,37.4],[-13.2,34.7],[-4.8,35.2],[-4.6,28.6],[40.3,28.7],
  [40.2,9.3],[24.5,10.3],[4.8,-9.6],[4.8,-18.8],[23.6,-18.5],[26.6,-21.7],
  [27.6,-31.7],[9.3,-31.4],[5.7,-35.4],[1,-35.1],[1.1,-38.6],[-20.7,-37],
  [-20.9,-30.1],[-38.6,-30.4],
];
export const hotelPorch=grid(hotelGrid.at([14.65,.35]),146);
export const hotelPiers:Plan=[[-6.18,5.74],[6.18,5.74],[-6.18,19.4],[5.71,19.4]];
export const hotelGround:Plan=[
  [-30.1,67.8],[-34.2,53.6],[-40,-37],[-35,-45],[-16,-44],[3,-46],
  [18,-40],[24.8,-38],[25.7,-15.3],[20.7,-8.4],[35,5],[45.3,4.1],[40.8,29.4],[32.2,60.2],
];
export const hotelGroves:Plan=[
  [-31,48],[-25,55],[-19,58],[-8,54],[2,57],[10,55],[17,54],[27,54],
  [-21,46],[-12,44],[-1,43],[9,43],[22,42],[33,37],[34,50],
  [-37,-35],[-30,-38],[-25,-37],[6,-41],[18,-36],[23,-35],
  [37,6.5],[42.4,6.15],[-31,60.7],[-7,60],[18,46],[22,58],
];
export const tianranGrid=grid([-5470,11960],15.5);
export const tianranFloorCount:Record<number,number>={
  1267862828:13,1267862829:13,1267862830:14,1267862831:16,1267862832:16,1267862833:17,
};
export const tianranStreet=1267862839;
export const streetTower={x:28.13,z:53.79,width:30.92,depth:15.44,top:33.91};
export const streetShops:Plan=[[-59.3,70.5],[-59.2,54.8],[12.67,55.3],[12.67,70.84]];
export const streetSign:Point=[-59.4,74.1];

// The three east-west drives in OSM are visible between rows. Recess
// the eaves of the original polygons to clear those six-metre drives.
// A gap through rows 36 and 37 separates the shorter western homes.
function terrace(way:number,x:number,z:number,width:number,depth:number,count:number,west=false) {
  const points=rect([x,z],width,depth).slice(0,-1).map(tianranGrid.at);
  return {way,x,z,width,depth,count,points,west};
}
export const tianranRows=[
  terrace(1267862834,-6,-96.46,55,16,3),
  terrace(1267862835,-7.5,-66.62,54.4,16.63,3),
  terrace(1267862836,-2,-36,43.7,18.2,3),
  terrace(1267862836,-48.7,-36,24.3,18.2,2,true),
  terrace(1267862837,-10,-5.5,55.3,18.3,3),
  terrace(1267862837,-52.5,-5.5,19.1,18.3,1,true),
  terrace(1267862838,-7.2,25,55.8,16.82,3),
];
export type TianranRow=typeof tianranRows[number];

export const tianranGardens={
  huabinTianranWest:{
    lawns:[[[-258,44],[-256,28],[-249.6,5.5],[-175,15.6],[-111.4,13.2],[-108,7],[-72,7],[-69,70],[-167,59.2]]],
    trees:[[-245,44],[-235,46],[-226,47],[-222,34],[-222,40],[-210,51],[-198,52],
      [-185,52],[-170,56],[-156,56],[-140,58],[-127,59],[-116,59],[-106,59],[-95,63],[-83,65],
      [-75,64],[-74,52],[-83,47],[-93,47],[-105,44],[-115,45],[-116,35],[-109,28],[-127,24],
      [-140,24],[-149,20],[-174,25],[-201,18],[-217,20],[-239,11],[-245,12],[-118,20]],
  },
  huabinTianranNorth:{
    lawns:[[[-105,-115],[-45,-117],[-41,-85],[-74,-82],[-72.9,-56],[-72,7],[-108,7],[-111.4,13.2],[-104.7,-61]]],
    trees:[[-102,-106],[-85,-107],[-70,-110],[-53,-111],[-46,-110],[-91,-65],[-100,-62],
      [-101,-52],[-89,-51],[-77,-54],[-74,-64],[-84,-58],[-79,-50],[-102,-27],[-101,-20],
      [-92,-13],[-84,-14],[-79,-8],[-90,-5],[-96,1],[-105,4]],
  },
  huabinTianranCourt:{
    lawns:[
      [[-45,-117],[29,-122],[27,-87.7],[-41,-84.1]],
      [[-65.9,-74.43],[29,-80.9],[29,-54.1],[-65.1,-56.2]],
      [[-64.8,-49.4],[22.7,-47.7],[24.7,-23.5],[-64,-23.9]],
      [[-64.2,-16.8],[26,-16.9],[26.8,8.2],[-63,5.5]],
      [[-63,12.3],[27.3,15.2],[27.9,38],[-61.7,37.1]],
      [[29,-43.3],[47,-43.3],[50,38.1],[28,38.1]],
    ],
    trees:[[-60,-65],[-52,-68],[-50,-59],[-41,-61],[-41,-70],[-31,-111],[-20,-113],[-6,-113],
      [8,-110],[22,-110],[26,-99],[26,-88],[26,-68],[25,-60],[26,-39],[26,-29],
      [-27,-43],[-33.6,-34],[-32,-28],[-46,17],[-49,30],[-59,19],[-51,23],[-43,25],
      [-55,33],[-46,32],[28,6],[29,22],[28,32],[41,2],[39,26]],
  },
  huabinTianranStreet:{
    lawns:[[[-60,45],[51,46],[55,76],[3,77],[-60,74]]],
    trees:[[-55,49],[-47,50],[-40,48],[-32,50],[-20,49],[-10,48],[0,47],[9,47],
      [52,49],[51.9,57],[48,66],[45,71],[32,71],[19,71]],
  },
} satisfies Record<string,{lawns:Plan[];trees:Plan}>;

const hotelDrive:Plan=[[6.2,-23.8],[36,-21],[38,-15],[31,-9],[37,-1.2],[51,-4],[52,2],[33.5,5.4],[32,12.3],[7,16.1],[-2,-12]];
const hotelIsland:Plan=[[30.8,-8.1],[36.5,-15],[43.8,-13.7],[46.2,-4.2],[44.5,-3.4],[36.3,-2.3]];
type BaiseWalk={points:Plan;top:number;finish:string};
export type TianranKey=keyof typeof tianranGardens;
export const baisePaving:Record<string,BaiseWalk[]>={
  huabinBaiseHotel:[
    {points:hotelGround.map(hotelGrid.at),top:.039,finish:'park-grass'},
    {points:hotelDrive.map(hotelGrid.at),top:.072,finish:'fine-granite'},
    {points:hotelIsland.map(hotelGrid.at),top:.14,finish:'park-grass'},
  ],
};
for (const [key,{lawns}] of Object.entries(tianranGardens))
  baisePaving[key]=lawns.map(l=>({points:l.map(tianranGrid.at),top:.04,finish:'park-grass'}));

// Narrow paths join each tower entrance to the nearest OSM lane. Keep
// right-angle crossings visually separate from car-width roads.
function footway(key:TianranKey,path:Plan,width=2.23,top=.089) {
  const side=(d:number)=>path.map((_,i)=>offsetPoint(path,i,d));
  const points=[...side(-width/2),...side(width/2).reverse()].map(tianranGrid.at);
  baisePaving[key].push({points,top,finish:'fine-granite'});
}
const west='huabinTianranWest',north='huabinTianranNorth',court='huabinTianranCourt',street='huabinTianranStreet';
footway(west,[[-256,48],[-224,52.7],[-167,60.7],[-123,66.7],[-68.5,73.5]],3.95,.083);
footway(west,[[-242.5,41.8],[-243.5,50]]);
footway(west,[[-203.2,47.9],[-204.2,55.4]]);
footway(west,[[-165,52.7],[-165,61.2]]);
footway(west,[[-137.6,52.7],[-137.6,64.6]]);
footway(west,[[-82.9,22.1],[-79.5,27.3],[-69.9,27.4]]);
footway(north,[[-79.7,-26.5],[-76.1,-21.6],[-71.2,-21.5]]);
footway(north,[[-87,-75.5],[-83,-70],[-73.5,-70.2]]);
footway(north,[[-62,-83.65],[-61.96,-81.8]]);
footway(court,[[24.2,-4.19],[36.55,-4.83],[36.55,-8.3]],1.87,.071);
footway(court,[[-30.1,-48.8],[-30,-23.8]]);
footway(court,[[-40.1,-17.1],[-40,6.5]]);
footway(court,[[23,-46],[23.1,-24.1]]);
footway(court,[[23.5,-16.3],[24.83,7.8]]);
footway(court,[[24.85,15],[25.4,37.7]]);
footway(court,[[-38,-74.65],[-37.6,-55.4]]);
footway(court,[[-39,12.9],[-39,37.4]]);
for (const {x,z,count,width,depth} of tianranRows) {
  for(let i=0;i<count;i++) {
    const u=x+width*((i+.5)/count-.5);
    footway(court,[[u,z+depth/2+1.8],[u,z+depth/2+3.85]],2.64);
  }
}
footway(street,[[12.9,64.8],[43.4,64.8],[48,60.6],[48,43.8]],3.55,.096);
footway(street,[[22,65],[22,60.9]],2.69,.101);
footway(street,[[35,65],[35,60.9]],2.69,.101);
footway(street,[[-60.7,73.1],[12.67,73.71]],5.84,.12);

export const baiseWays={
  huabinTianranWest:[1267862828,1267862829,1267862830],
  huabinTianranNorth:[1267862831,1267862832,1267862833],
  huabinTianranCourt:tianranRows.filter(r=>!r.west).map(r=>r.way),
  huabinTianranStreet:[tianranStreet],
  huabinBaiseHotel:[hotelWay],
};
export const baiseHeights:Record<number,number>={
  [hotelWay]:22.16,
  ...Object.fromEntries(Object.entries(tianranFloorCount).map(([id,n])=>[id,n*3.08+.8])),
  ...Object.fromEntries(tianranRows.map(row=>[row.way,12.98])),
  [tianranStreet]:12.6,
};
export const baiseFootprints:Record<number,Plan>={
  [hotelWay]:hotelWalls.map(hotelGrid.at),
  ...Object.fromEntries(tianranRows.filter(row=>!row.west).map(row=>[row.way,row.points])),
  [tianranStreet]:streetShops.map(tianranGrid.at),
};

function rect([x,z]:Point,w:number,d:number):Plan {
  const a=w/2,b=d/2;
  return [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b],[x-a,z-b]];
}
export function baiseExtras(sites:ReadonlySet<string>) {
  const extra:ShanghaiPolygon[]=[];
  if (sites.has('huabinBaiseHotel')) {
    const shape=(id:string,points:Plan,height:number,minHeight=0)=>extra.push({
      id:'huabinBaiseHotel/'+id,kind:'building',points,height,minHeight,
    });
    hotelPiers.forEach((p,i)=>shape('pier/'+i,rect(p,.72,.72).map(hotelPorch.at),4.8));
    shape('porch',rect([0,10.5],15.2,21.5).map(hotelPorch.at),5.56,4.8);
    hotelGroves.forEach((p,i)=>shape('tree/'+i,rect(p,.34,.34).map(hotelGrid.at),3.44));
  }
  for(const [key,{trees}] of Object.entries(tianranGardens)) {
    if(!sites.has(key))continue;
    trees.forEach((p,i)=>extra.push({id:key+'/tree/'+i,kind:'building',height:3.43,
      points:rect(p,.34,.34).map(tianranGrid.at)}));
  }
  if(sites.has('huabinTianranStreet')) {
    const {x,z,width,depth,top}=streetTower;
    extra.push({id:'huabinTianranStreet/tower',kind:'building',height:top,
      points:rect([x,z],width,depth).map(tianranGrid.at)});
    extra.push({id:'huabinTianranStreet/sign',kind:'building',height:1.9,
      points:rect(streetSign,3.66,.48).map(tianranGrid.at)});
  }
  if(sites.has('huabinTianranCourt')) {
    const edge=(i:number,x:number,z:number,w:number,d:number,height=3.53)=>
      extra.push({id:'huabinTianranCourt/fence/'+i,kind:'building',height,
        points:rect([x+w/2,z+d/2],w,d).map(tennisAt)});
    const a=tennisCourt.width/2,b=tennisCourt.depth/2;
    edge(0,-a,-b,.11,2*b); edge(1,a-.11,-b,.11,2*b);
    edge(2,-a,-b,2*a,.11); edge(3,-a,b-.11,a-1,.11); edge(4,1,b-.11,a-1,.11);
    edge(5,-6.4,-.06,12.8,.12,1.01);
    for(const {west,way,points} of tianranRows)if(west)
      extra.push({id:'huabinTianranCourt/west/'+way,kind:'building',height:12.98,points:[...points,points[0]]});
  }
  return extra;
}

export function tennisSurfaces(lay:(points:Plan,y:number)=>void) {
  lay(rect([0,0],tennisCourt.width,tennisCourt.depth).slice(0,4).map(tennisAt),.064);
  lay(rect([0,0],15.28,30.84).slice(0,4).map(tennisAt),.08);
}
