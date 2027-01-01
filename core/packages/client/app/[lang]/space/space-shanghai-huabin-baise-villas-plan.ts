import { offsetPoint } from './space-shanghai-plan-path';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Hotel grounds along the botanical garden. Numbered six-digit records
// come from 3D-GloBFP grid 2435. Keep the OSM lots for all other buildings.
export const villaAnchor:Point=[-5351,11831];
export const parkingAnchor:Point=[-5425,11880];
export const villaService=1267862840;
function building(id:number,x:number,z:number,degrees:number,width:number,depth:number,height:number) {
  const angle=-degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const points:Plan=([[-1,-1],[1,-1],[1,1],[-1,1]] as const).map(([i,j])=>
    [x+(c*i*width-s*j*depth)/2,z+(s*i*width+c*j*depth)/2]);
  return {id,x,z,angle,width,depth,height,points};
}
type Entry={door:0|1|2|3; run:number; ash?:boolean; record?:boolean};
function cabin(id:number,x:number,z:number,degrees:number,width:number,depth:number,{door,run,ash=false,record=false}:Entry) {
  const height=6.36+Math.min(2.58,Math.min(width,depth)*.242);
  const shell=building(id,x,z,degrees,width,depth,height);
  const {angle}=shell;
  const yaw=angle-door*Math.PI/2,span=door%2?depth:width,half=(door%2?width:depth)/2;
  const count=Math.max(2,Math.round(span/3.19));
  const centre=count%2?0:span/(2*count);
  const at=(u:number,d:number):Point=>[x+Math.cos(yaw)*(u+centre)-Math.sin(yaw)*(d+half),
    z+Math.sin(yaw)*(u+centre)+Math.cos(yaw)*(d+half)];
  const walk:Plan=[at(0,.78),at(0,run)];
  if(id===1267862853)walk.push([-5375.2,11872.9],[-5384,11874],[-5396.8,11873.4]);
  const edge=(w:number)=>walk.map((_,i)=>offsetPoint(walk,i,w));
  const approach=[...edge(-.704),...edge(.704).reverse()];
  const columns=[-1,1].map(s=>at(s*1.022,1.26));
  return {...shell,record,door,ash,approach,columns};
}
export type Cabin=ReturnType<typeof cabin>;
export const hotelCottages={
  huabinBaiseVillasNorth:[
    cabin(1267862841,-5400.2,11832.6,11.8,14.68,10.78,{door:0,run:3}),
    cabin(1267862842,-5384.5,11827.1,15.6,9.27,14.4,{door:0,run:3.55}),
    cabin(1267862843,-5362,11802.6,36.2,8.04,13.35,{door:0,run:9.55}),
    cabin(1267862844,-5351.4,11796.9,22.7,7.82,12.58,{door:0,run:5.91}),
    cabin(1267862845,-5335.1,11794.5,5.1,14.94,10.98,{door:0,run:4.75,ash:true}),
    cabin(1267862846,-5318.4,11791.7,4.3,10.12,11.1,{door:0,run:4.1,ash:true}),
    cabin(646253,-5371.6,11818.3,23,6.47,11.03,{record:true,door:0,run:9.06}),
    cabin(646209,-5306.2,11793.3,-6.2,7.4,11.57,{record:true,door:0,run:3.59,ash:true}),
    cabin(646207,-5295.2,11800.7,19.8,8.91,7.83,{record:true,door:3,run:4.45}),
    cabin(646206,-5293.4,11811.1,16,8.3,8.22,{record:true,door:3,run:2.59}),
  ],
  huabinBaiseVillasSouth:[
    cabin(1267862847,-5350.8,11836.3,-34.2,14.37,8.36,{door:0,run:5.19}),
    cabin(1267862848,-5342.9,11827.6,42.1,7.44,12.92,{door:2,run:2.4}),
    cabin(1267862849,-5332.1,11821.1,30.7,8.48,14.29,{door:2,run:3.8,ash:true}),
    cabin(1267862850,-5317.7,11817.7,12.9,14.43,10.7,{door:2,run:4.8}),
    cabin(1267862851,-5383.7,11855.8,9.7,8.26,10.43,{door:2,run:6.31}),
    cabin(645932,-5374,11856.5,7.4,8.56,11.6,{record:true,door:2,run:8.35}),
    cabin(645933,-5364.3,11855.3,8.2,8.2,9.51,{record:true,door:2,run:9.58}),
    cabin(1267862852,-5384.5,11884.3,9,16.94,11.62,{door:3,run:2.95}),
    cabin(1267862853,-5368,11878.6,19,8.28,10.19,{door:3,run:2.0,ash:true}),
    cabin(645930,-5359.2,11873.3,23.7,8.2,11.1,{record:true,door:1,run:7.6}),
    cabin(1267862854,-5335.4,11849.9,12.6,18.41,13.38,{door:3,run:3.77}),
    cabin(1267862855,-5290.4,11828.5,9.4,10.8,17.06,{door:0,run:8.37}),
    cabin(1267862856,-5311.2,11837.7,13.2,12.82,14.71,{door:1,run:3.4,ash:true}),
  ],
};
export type VillaKey=keyof typeof hotelCottages;
export const villaWays={
  huabinBaiseVillasNorth:hotelCottages.huabinBaiseVillasNorth.filter(r=>!r.record).map(r=>r.id),
  huabinBaiseVillasSouth:hotelCottages.huabinBaiseVillasSouth.filter(r=>!r.record).map(r=>r.id),
  huabinBaiseCourt:[villaService],
};
const mapped=Object.values(hotelCottages).flat().filter(row=>!row.record);
export const villaHeights:Record<number,number>={
  [villaService]:11.84,...Object.fromEntries(mapped.map(r=>[r.id,r.height])),
};
export const villaFootprints:Record<number,Plan>=Object.fromEntries(mapped.map(r=>[r.id,r.points]));
export const villaGround={
  huabinBaiseVillasNorth:{
    lawns:[
      [
        [-5409.0,11838.0],[-5410.7,11811.0],[-5374.0,11797.7],[-5296.7,11770.0],[-5272.0,11854.0],
        [-5276.7,11851.3],[-5278.3,11842.7],[-5292.7,11844.0],[-5300.7,11807.3],[-5308.0,11799.3],
        [-5345.0,11806.7],[-5356.7,11817.7],[-5367.7,11833.0],[-5400.7,11839.7],
      ],
    ],
    trees:[
      [-5407.7,11818.3],[-5397.7,11818.0],[-5390.0,11809.7],[-5379.7,11806.0],[-5379.3,11817.3],
      [-5373.0,11805.3],[-5376.3,11811.3],[-5351.7,11811.3],[-5331.7,11785.7],[-5321.0,11781.0],
      [-5309.7,11779.3],[-5303.7,11778.0],[-5299.0,11785.7],[-5341.3,11803.0],[-5364.7,11815.7],
      [-5403.3,11819.7],[-5354.0,11809.7],[-5312.3,11780.7],[-5291.3,11787.3],[-5291.7,11817.7],
      [-5283.0,11816.7],[-5278.7,11837.0],[-5284.7,11840.3],
    ],
  },
  huabinBaiseVillasSouth:{
    lawns:[
      [
        [-5360.0,11837.7],[-5351.3,11825.0],[-5341.7,11814.0],[-5312.0,11806.7],[-5306.7,11811.7],
        [-5299.7,11853.7],[-5288.0,11855.7],[-5337.0,11871.0],[-5341.0,11871.0],[-5341.7,11861.7],
      ],
      [
        [-5399.0,11847.7],[-5367.7,11841.7],[-5349.7,11864.0],[-5349.7,11886.0],[-5349.3,11888.0],
        [-5363.3,11897.3],[-5395.3,11890.3],
      ],
    ],
    trees:[
      [-5342.7,11841.7],[-5334.7,11836.0],[-5325.3,11829.3],[-5322.7,11849.0],[-5321.3,11858.7],
      [-5313.3,11857.0],[-5307.3,11850.3],[-5338.3,11861.7],[-5331.7,11860.0],[-5314.7,11826.7],
      [-5301.3,11849.3],[-5311.3,11827.7],[-5391.0,11861.7],[-5393.3,11852.7],[-5383.7,11869.0],
      [-5374.0,11870.7],[-5364.3,11862.7],[-5355.0,11863.0],[-5351.7,11873.0],[-5355.0,11883.3],
      [-5370.0,11889.7],[-5373.3,11892.3],[-5385.3,11894.3],[-5351.3,11882.7],
    ],
  },
  huabinBaiseCourt:{
    lawns:[
      [
        [-5469.3,11841.3],[-5451.0,11825.3],[-5411.7,11811.0],[-5408.3,11841.3],[-5451.3,11842.0],
        [-5457.3,11842.0],
      ],
    ],
    trees:[
      [-5465.0,11840.3],[-5456.3,11833.0],[-5443.0,11831.0],[-5440.3,11821.3],[-5426.3,11818.0],
      [-5414.7,11817.0],[-5410.0,11843.0],[-5421.7,11843.0],[-5445.0,11841.7],
    ],
  },
} satisfies Record<keyof typeof villaWays,{lawns:Plan[];trees:Plan}>;
export const parkingLot:Plan=[
  [-5446.1,11847.4],[-5408,11840],[-5403.9,11872.9],[-5435.9,11878.6],
];
// The access between the two rows of bays opens to way 1267862820.
export const parkingEntry:Plan=[
  [-5407.5,11852.3],[-5398.3,11850.6],[-5397.75,11856.4],[-5407,11858.1],
];
export const serviceAnnex=[
  building(645928,-5421.3,11880.9,8.7,16.2,7.19,4.28),
  building(645926,-5419.4,11893.5,10,9.46,14.5,7.13),
];
export function villaExtras(sites:ReadonlySet<string>):ShanghaiPolygon[] {
  const extra:ShanghaiPolygon[]=[];
  const solid=(id:string,points:Plan,height:number)=>extra.push({
    id,kind:'building',points:[...points,points[0]],height,
  });
  for(const [key,rows] of Object.entries(hotelCottages))
    if(sites.has(key))for(const r of rows) {
      if(r.record)solid(key+'/'+r.id,r.points,r.height);
      r.columns.forEach(([x,z],i)=>solid(key+'/'+r.id+'/post/'+i,
        [[x-.085,z-.085],[x+.085,z-.085],[x+.085,z+.085],[x-.085,z+.085]],2.65));
    }
  for(const [key,{trees}] of Object.entries(villaGround))if(sites.has(key))
    trees.forEach(([x,z],i)=>solid(key+'/tree/'+i,[[x-.16,z-.16],[x+.16,z-.16],[x+.16,z+.16],[x-.16,z+.16]],3.45));
  if(sites.has('huabinBaiseCourt')) {
    for(const r of serviceAnnex)solid('huabinBaiseCourt/'+r.id,r.points,r.height);
  }
  return extra;
}

export function villaSurfaces(sites:ReadonlySet<string>,lay:(p:Plan,h:number)=>void) {
  for(const [key,{lawns}] of Object.entries(villaGround))if(sites.has(key))
    for(const p of lawns)lay(p,.044);
  for(const [key,rows] of Object.entries(hotelCottages))
    if(sites.has(key))for(const r of rows)lay(r.approach,.084);
  if(sites.has('huabinBaiseCourt')) {
    lay(parkingLot,.053);
    lay(parkingEntry,.059);
  }
}
