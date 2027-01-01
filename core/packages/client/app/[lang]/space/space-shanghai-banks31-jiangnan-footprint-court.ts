import { localFace, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkingBay } from './space-shanghai-banks31-jiangnan-plan';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import { footprintAngle, footprintCourtKey, footprintOrigin, footprintWay, longhuaAngle, longhuaCars,
  longhuaParking } from './space-shanghai-banks31-jiangnan-workshops-plan';

// The present aerial shows turf north of the hall and the traces of
// former stands south of it. The large, separate exhibition shed in the
// 2009 construction photographs is absent from the aerial and the map.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107141/219530
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107142/219531
function northField(k:Landscape,sand:Landscape['paving']) {
  const {box,fill,lawn,paving,granite,strip,alley,shrubs}=k;
  const road=localFace(...longhuaParking,longhuaAngle);
  const inward=localFace(...longhuaParking,longhuaAngle+Math.PI/2);
  const at=(u:number,v:number)=>planPoint(road,u,v);
  const white=paving;
  const asphalt=k.paint('Asphalt',0x50555a,.037,.817,.077,'tarmac');
  fill(sand,[[-47.266,-14.225],[-55.306,-82.997],at(-17.21,7.465),at(150.673,7.465),
    [137.865,-97.564],[138.649,-16.775],[83.271,-13.687],[48.118,-8.937]],-.081);
  fill(lawn,[[-33.971,-19.065],[-28.619,-42.456],[-42.544,-75.681],[-34.182,-96.46],
    [-8.136,-107.744],[34.293,-108.962],[63.552,-111.841],[82.791,-99.727],
    [116.035,-112.813],[137.651,-89.627],[138.275,-23.839],[118.804,-20.281],
    [90.953,-21.461],[56.647,-11.284],[14.041,-25.914]],-.046);
  // Preserve the lawn as a single walkable field. The little access
  // paths and tree rows run around it, not through the middle.
  const walk:Plan=[[-49.715,-11.664],[-48.422,-52.871],[-53.654,-94.951],at(-22.573,7.216),
    at(147.348,7.216),[135.852,-98.741],[136.056,-8.473]];
  strip(paving,walk,2.776,-.024);
  strip(granite,walk,.152,-.008,1.296);
  const curb:Plan=[[-53.219,-10.273],[-53.154,-52.537],[-59.588,-106.074],[-67.865,-152.312]];
  strip(lawn,curb,4.146,.014);
  alley([-53.528,-14.674],[-53.182,-51.674],5,7.62);
  alley([-54.122,-52.726],[-63.67,-136.113],10,7.131);
  shrubs([-54.433,-62.284],[-58.27,-97.456],1.69);

  // North-facing parking bays and a shallow drive along Longhua East.
  const drive=[at(-23.687,-6.471),at(149.212,-6.471)];
  strip(asphalt,drive,5.923,-.036);
  for(const u of [-22.616,61.873,147.311])
    strip(asphalt,[at(u,-17.207),at(u,-6.49)],5.931,-.017);
  for(const [l,r] of [[0,22],[27,49]]) {
    const a=(l-.5)*parkingBay,b=(r+.5)*parkingBay;
    fill(asphalt,[at(a,-3.917),at(b,-3.917),at(b,3.151),at(a,3.151)],-.042);
    strip(white,[at(a,2.616),at(b,2.616)],.097,-.011);
    for(let j=l;j<=r+1;j++) {
      const u=(j-.5)*parkingBay;
      strip(white,[at(u,-2.527),at(u,2.607)],.088,-.009);
    }
  }
  parkedCars(k,white,asphalt,longhuaCars(parkingBay),inward);
  for(const [p,q,n] of [[-16.917,56.673,9],[67.371,142.119,9]]) {
    strip(lawn,[at(p,-10.763),at(q,-10.763)],2.467,.021);
    alley(at(p,-10.675),at(q,-10.675),n,6.925);
    shrubs(at(p+1.697,-10.89),at(q-2.735,-10.89),1.217);
  }
  for(const u of [-20.569,1.626,24.922,49.416,65.629,88.971,113.747,139.577])k.lamp(at(u,4.731),5.43);
  for(const u of [5.211,8.934,12.658,47.177,72.883,118.614]) {
    box(granite,u,.112,5.986,.52,.354,.548,road);
    box(k.steel,u,.614,5.989,.177,.829,.17,road);
    box(k.light,u,1.021,5.989,.218,.138,.206,road);
  }
}

function westEntry(k:Landscape,sand:Landscape['paving']) {
  const {box,fill,lawn,paving,granite,strip,shrubs,alley}=k;
  // Western grid of warm and pale stones, with a band of mottled,
  // smaller pavers outside the corrugated vestibule.
  fill(paving,[[-55.893,-13.168],[-1.132,-12.712],[4.216,-4.718],[4.317,68.427],
    [-8.087,75.527],[-48.52,75.388],[-55.268,67.791]],-.065);
  for(let i=0;i<5;i++) {
    const x=-46.684+8.132*i;
    for(let j=0;j<9;j++) {
      const z=-6.527+8.126*j;
      const m=(i+j)%2===0 ? sand : paving;
      fill(m,[[x,z],[x+8.124,z],[x+8.124,z+8.118],[x,z+8.118]],-.044);
    }
  }
  for(let i=0;i<7;i++) {
    const x=-9.411+1.317*i;
    for(let j=0;j<33;j++) {
      const z=-1.212+j*2.091;
      const n=(i*29+j*17+j*i)%11;
      const m=n<3 ? sand : n>7 ? granite : paving;
      fill(m,[[x,z],[x+1.295,z],[x+1.295,z+2.077],[x,z+2.077]],-.022);
    }
  }
  const walk:Plan=[[-48.492,-15.762],[-48.892,119.872],[-43.197,125.778]];
  strip(paving,walk,4.616,-.016);
  strip(granite,walk,.253,-.004,2.116);
  for(const x of [-45.814,-41.161,-36.509,-31.852,-27.201,-22.552,-17.895,-13.239])
    strip(granite,[[x,64.291],[x,116.991]],.252,-.019);

  const trunk:Plan=[[-53.414,-14.31],[-53.716,115.661]];
  for(const [a,b,n] of [[-9.117,8.019,2],[22.761,50.879,4],[60.178,84.913,3],[93.366,115.712,3]]) {
    strip(lawn,[[-53.742,a],[-54.136,b]],4.221,.025);
    alley([-53.731,a],[-54.101,b],n,7.971);
    shrubs([-54.617,a+.822],[-54.86,b-.933],1.459);
  }
  strip(granite,trunk,.217,.026,-2.461);
  for (const z of [-2.673,28.983,55.512,79.188,99.863,116.522])
    k.lamp([-50.788,z],5.474);

  // The surviving door photograph shows high-branched trees.
  // Keep the main line across Mengzi Road and its westward exit clear.
  for (const [x,z] of [[-13.976,5.836],[-12.837,21.156],[-13.658,51.862],[-13.474,62.654]]) {
    box(granite,x,.039,z,2.785,.152,2.781);
    box(lawn,x,.134,z,2.495,.084,2.517);
    k.tree([x,z],7.787,.178);
    for(const s of signs)box(k.steel,x+s*1.261,.167,z,.086,.131,2.585);
  }
  for(const [x,z] of [[-25.39,3.282],[-35.053,58.167],[-16.72,63.133],[-16.719,68.338]])
    k.bench([x,z-1.559],[x,z+1.559]);
  for(let i=0;i<9;i++) {
    const z=8.142+6.153*i;
    if(i===4||i===5)continue;
    box(k.steel,-8.673,.469,z,.166,1.137,.174);
    box(k.light,-8.673,.969,z,.181,.178,.185);
  }
}

// The concrete slab and the two linear tree rows follow Jumen Road
// around its bend. The pale seams follow the old industrial yard.
export const footprintCourt: ShanghaiSite = {
  key:footprintCourtKey, ways:[], requires:[footprintWay],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Footprint Court',footprintOrigin,footprintAngle,lots,material,roads);
    const {paving,granite,lawn,strip,fill,alley,shrubs}=k;
    const curb:Plan=[[-45.831,126.527],[62.687,123.894],[76.682,122.495],[93.611,118.754],
      [114.211,108.887],[126.218,95.457],[137.816,78.221],[142.244,62.466],[141.571,-86.218],
      [137.398,-117.041],[126.217,-136.974]];
    k.pad(granite,[[-60.863,133.678],[-59.39,-35.19],[-59.074,-51.616],[-65.147,-103.695],
      [-79.61,-171.421],[.642,-162.132],[132.61,-143.102],[145.173,-118.571],[149.211,-88.086],
      [149.788,63.984],[143.714,81.492],[131.795,99.623],[117.827,114.402],[95.561,125.653],
      [78.713,129.519],[63.867,130.898]],-.137);
    fill(paving,[[-46.181,-11.376],[134.856,-12.113],[144.544,-6.771],[144.886,66.731],
      [130.313,83.735],[-45.982,81.225]],-.112);
    fill(granite,[[-42.704,69.452],[73.382,69.668],[95.449,74.127],[96.072,113.264],
      [82.257,121.435],[-42.584,121.934]],-.076);
    for(let i=0;i<14;i++) {
      const x=-40.017+9.765*i;
      strip(paving,[[x,69.619],[x+1.021,120.974]],.374,-.032);
    }
    for(let i=0;i<5;i++) {
      const z=75.189+9.089*i;
      strip(paving,[[-45.229,z],[94.883,z-.359]],.299,-.028);
    }
    strip(paving,curb,5.716,-.031,3.808);
    strip(granite,curb,.194,-.009,1.16);
    strip(lawn,curb,4.435,.012);
    alley([-45.834,126.207],[62.677,123.728],13,7.16);
    alley([63.684,123.178],[92.33,118.813],4,7.373);
    alley([94.973,117.608],[115.181,107.344],3,6.461);
    alley([118.421,103.079],[137.617,77.313],4,7.851);
    alley([142.103,60.622],[141.429,-87.623],18,7.773);
    alley([139.763,-93.372],[129.821,-131.731],5,7.352);
    shrubs([142.267,58.171],[142.034,18.871],1.829);
    shrubs([142.237,-17.084],[141.584,-82.351],1.783);
    for(const i of [0,1,3,5,7,8,9])k.lamp(k.parallel(curb,2.754)[i],5.477);
    fill(lawn,[[94.877,74.423],[134.414,74.783],[128.631,86.332],
      [111.677,104.613],[95.709,112.216]],-.043);
    shrubs([99.186,82.821],[122.369,83.802],2.561);
    shrubs([99.622,88.413],[102.178,104.163],2.124);
    const sand=k.paint('Warm paving',0xac927a,.075,.724,.118,'promenade');
    northField(k,sand);
    westEntry(k,sand);
    return k.build();
  },
};
