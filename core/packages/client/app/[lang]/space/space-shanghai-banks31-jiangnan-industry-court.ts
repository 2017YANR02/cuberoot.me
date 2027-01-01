import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { axis, signs } from './space-shanghai-banks31-jiangnan-kit';
import { industryAngle, industryCourtKey, industryPoint, worksPlan,
  yardBoxes, yardCars } from './space-shanghai-banks31-jiangnan-industry-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';

// South pavement of Longhua East Road. The line changes direction
// opposite the red roof. Keep a clear driveway along the west gable.
// https://mt1.google.com/vt/lyrs=s&x=439072&y=214280&z=19
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214280/439071
function town(k:Landscape,street:Plan) {
  const {box,fill,pad,paving,granite,lawn,steel,strip,shrubs,alley,lamp,light}=k;
  const white=k.paint('Porcelain',0xd8d5ca,.244,.665,.157);
  const rim=k.paint('Tarmac',0x393c40,.108,.692,.076,'tarmac');
  pad(granite,[...street,[-21.66,143.096],[-169.523,124.58],[-270.24,123.598],
    [-281.671,-33.67],[-303.717,-63.672]],-.102);
  if(street.length>1) {
    strip(paving,street,6.839,-.041,-9.03);
    strip(granite,street,.404,-.023,-5.981);
    strip(granite,street,.307,-.02,-12.145);
  }
  fill(paving,[[-153.441,-117.19],[-106.855,-113.599],[-59.681,-106.702],
    [-59.681,-84.982],[-161.22,-85.042],[-159.774,-90.765],[-152.811,-94.067]],-.057);
  strip(granite,[[-146.887,-93.511],[-95.924,-95.123]],.416,-.031);
  for(let j=0;j<18;j++)strip(granite,[[-145.418+j*2.781,-96.783],[-145.418+j*2.781,-86.316]],.071,-.028);
  strip(paving,[[-224.463,-141.15],[-192.638,-128.771],[-137.272,-115.339]],3.666,-.046);
  for(const [a,b,n] of [
    [[-223.167,-143.394],[-198.381,-135.115],3],
    [[-140.541,-122.37],[-112.978,-118.513],3],
    [[-107.814,-117.651],[-94.043,-115.677],2],
    [[-59.79,-109.577],[-29.578,-108.331],4],
  ] as [Point,Point,number][]) {
    strip(lawn,[a,b],3.984,.024);
    alley(a,b,n,7.319,.584);
    shrubs(a,b,1.514);
  }
  for(const [x,z] of [[-233.368,-154.619],[-204.172,-143.582],[-170.611,-134.824],
    [-137.947,-124.755],[-98.376,-119.323],[-68.143,-113.286],[-32.769,-110.513]])lamp([x,z],6.586);
  // Small parking bay at the end of the gallery and two cars by the
  // works approach. All use the same footprint data as the ground map.
  fill(rim,[[-152.29,-113.816],[-145.717,-113.816],[-145.717,-94.891],[-152.29,-94.891]],-.039);
  for(let j=0;j<7;j++) box(white,-148.946,-.02,-113.041+j*3.011,5.971,.021,.113);
  for(let j=0;j<6;j++) box(white,-145.982,-.018,-111.543+j*3.011,.109,.021,3.016);
  for(const {x,z} of yardCars.slice(2)) box(rim,x,-.059,z,6.329,.049,3.119);
  parkedCars(k,white,rim,yardCars,axis);
  for(const [x,z] of [[-145.496,-93.55],[-132.554,-93.96],[-117.918,-94.41],[-99.912,-94.98]]) {
    box(steel,x,.363,z,.278,.946,.274);
    box(light,x,.785,z,.302,.158,.294);
    box(steel,x,.901,z,.321,.081,.314);
  }
}

function path(k:Landscape) {
  const {box,steel,bark,lawn,granite,strip}=k;
  // Leave the axis of the gates unfurnished. The wooden containers
  // and the dark portable screens run beside the cycle lane.
  // https://images.shobserver.com/img/2025/06/24/l_CB20250624204959258095.jpg
  const run=worksPlan.slice(7,12);
  strip(granite,run,5.924,-.043,3.004);
  for(const entry of yardBoxes) {
    const f=localFace(entry.x,entry.z,entry.angle);
    const p:Point=[entry.box.x,entry.box.z],u=0;
    box(granite,u,.055,3.318,3.538,.254,2.314,f);
    for(let n=0;n<6;n++) box(bark,u,.195+n*.136,3.318,3.466,.118,2.271,f);
    box(lawn,u,.931,3.318,3.307,.111,2.136,f);
    k.tree(p,6.137,.837);
    for(const s of signs) {
      const [x,z]=planPoint(f,u+s*1.103,3.318);
      k.crown(k.hedge,x,1.278,z,.916,.835);
      for(const t of signs) {
        box(steel,u+s*1.675,.529,3.318+t*1.072,.109,.943,.123,f);
        steel.strut(f(u+s*.913,.928,3.318+t*.953),f(u+s*.101,3.611,3.318+t*.117),.086);
      }
    }
    // A separate short length of removable crowd fence in front.
    const x=u-1.937,y=u+1.937,v=5.157;
    for(const t of [.182,.956])box(steel,u,t,v,3.931,.052,.063,f);
    for(let t=1;t<20;t++)box(steel,x+(y-x)*t/20,.571,v,.029,.758,.034,f);
    for(const t of [x,y]) {
      box(steel,t,.517,v,.061,.956,.074,f);
      for(const s of signs)steel.strut(f(t,-.031,v+s*.321),f(t,.104,v),.058);
    }
  }
}

export const industryCourt:ShanghaiSite={
  key:industryCourtKey,ways:[],requires:[307448821,307448822],
  build(lots,material,_font,roads) {
    const k=landscape('Industrial Museum Public Edges',industryPoint(0,0),industryAngle,lots,material,roads,true);
    const street=roads.find(r=>r.id===57396980)?.points.map(k.project)
      .filter(([x])=>x>=-296&&x<=-24).sort((a,b)=>a[0]-b[0]);
    if(street?.length)town(k,street);
    path(k);
    return k.build();
  },
};
