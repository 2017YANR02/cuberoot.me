import { localFace, planPoint, type Plan } from './space-shanghai-block';

export const squareKey='jiangnanBinfenSquare',sportsKey='jiangnanBinfenTennis';
export const gardenKey='jiangnanRihuiGarden';

// Pavement edge sits just inside the existing six-metre roads, and
// 5.63 metres south of the centreline of Longhua East Road.
export const square:Plan=[
  [-66.429,37.412],[-147.229,-139.647],[-92.776,-163.992],[-68.78,-175.713],
  [-45.289,-188.36],[-20.506,-202.539],[12.756,-222.294],[39.73,-238.356],
  [63.429,-252.48],[73.314,-258.036],[83.487,-262.744],[84.808,-253.726],
  [86.991,-242.822],[93.954,-211.658],[97.607,-198.25],[100.045,-188.762],
  [106.156,-169.751],[113.108,-152.319],[142.519,-89.238],[148.402,-74.511],
  [153.593,-59.74],[158.574,-42.794],[162.815,-26.097],[176.23,36.383],
  [-52.435,36.383],
];
export const boxSeats=[
  [19.934,-168.334,3.754,-0.489],[32.658,-176.527,4.016,-0.471],[47.548,-186.386,3.973,-0.467],
  [62.27,-193.843,3.286,-0.407],[80.821,-202.42,3.576,-0.407],[68.163,-212.573,3.062,0.561],
  [74.812,-222.613,3.016,0.561],[-8.657,-108.723,2.746,0.239],[-15.768,-119.132,2.665,0.238],
  [5.679,-24.533,3.114,0.59],[24.772,-11.977,3.213,0.477],[42.618,-6.727,3.852,0.168],
  [56.297,-20.464,3.793,-0.196],[66.623,5.842,3.713,1.261],
].map(([x,z,w,angle])=>({x,z,w,angle,d:w*.811,h:.648}));
export const roundSeats=[
  [-35.626,-67.896,2.817,0],[-4.061,-73.378,2.817,0],
].map(([x,z,w,angle])=>({x,z,w,angle,d:w,h:.593}));
export const streetArt=[
  [75.311,-195.185,3.111,-0.339],[56.144,-185.888,3.156,-0.321],
].map(([x,z,w,angle])=>({x,z,w,angle,d:w*.671,h:1.19}));
export const lights=[
  [87.047,-187.553],[68.767,-183.477],[51.77,-176.377],[35.616,-168.233],
  [12.716,-149.679],[3.28,-139.023],[-18.911,-110.134],[-10.171,-101.561],
  [-2.453,-45.617],[12.06,-20.691],[34.28,-12.679],[54.88,-8.617],
  [62.728,8.239],[69.113,19.298],[74.889,26.812],[87.635,25.441],
  [113.55,27.665],[149.231,28.636],
].map(([x,z])=>({x,z,w:.314,d:.314,angle:0,h:4.16}));
export const squareFeet=[...boxSeats,...roundSeats,...streetArt,...lights];

// A single, compact court at the NE gate is visible from both streets.
// The playing field and surrounding plaza stay at the same grade. Only
// the fence panels and the net block movement. The two gaps remain open.
export const tennis={x:63.22,z:-228.76,angle:-1.028,w:32.874,d:11.38};
export const tennisFrame=localFace(tennis.x,tennis.z,tennis.angle);
const side=tennis.w/2,end=tennis.d/2;
export const fenceLines=[
  [-side,-end,side,-end],[side,-end,side,end],[side,end,14.12,end],[12.04,end,-11.86,end],
  [-13.93,end,-side,end],[-side,end,-side,-end],
];
export const netSpan=4.994;
export const tennisFeet=[...fenceLines,[0,-netSpan,0,netSpan]].map(([a,b,c,d],i)=>{
  const [x,z]=planPoint(tennisFrame,(a+c)/2,(b+d)/2);
  return {x,z,w:Math.hypot(c-a,d-b),d:i===fenceLines.length?.15:.211,h:i===fenceLines.length?1.04:3.989,
    angle:tennis.angle+Math.atan2(d-b,c-a)};
});

// The white slab at 666 Dapu runs along the street frontage, with
// the cross-drive below it. Its seaward end faces the garden wall.
export const gateAngle=Math.atan2(27.136,12.61);
export const gateFrame=localFace(114.466,-117.618,gateAngle);
export const gatePiers=[-13.47,-2.987,4.882,13.46].flatMap(u=>[-1.657,1.657].map(v=>{
  const [x,z]=planPoint(gateFrame,u,v);
  return {x,z,w:.529,d:.558,h:4.213,angle:gateAngle};
}));
export const gateBooth={x:.942,z:.281,w:6.324,d:2.254,h:3.163};
export const gardenSeats=[
  [40.419,-79.924,-.42],[67.518,-89.663,-.421],[82.566,-90.518,-.14],[102.343,-74.592,.291],
  [-72.813,-117.416,-.416],[-95.158,-66.718,1.161],[-103.439,-149.642,-.415],
].map(([x,z,angle])=>({x,z,w:2.424,d:.878,h:.941,angle}));
const [gateX,gateZ]=planPoint(gateFrame,gateBooth.x,gateBooth.z);
export const gardenFeet=[...gatePiers,{...gateBooth,x:gateX,z:gateZ,angle:gateAngle},...gardenSeats];

export const garageKey='jiangnanBinfenParking';
export const parkingAngle=-.423;
export const parkingFrame=localFace(-113.92,-133.41,parkingAngle);
export const parkingAxis=localFace(-113.92,-133.41,parkingAngle+Math.PI/2);
export const parkPitch=2.622;
export const aisles=[
  [-4.551,1,[0,3,6,7,11,14]],
  [9.112,-1,[2,4,8,12]],
  [14.479,1,[1,6,10,11]],
  [35.943,-1,[0,3,5,9,14,15]],
] as const;
export const bayCars=aisles.flatMap(([v,face,indices])=>indices.map(i=>({
  x:v,z:11.707-i*parkPitch,d:4.452+(i%5)*.102,w:1.831+(i%3)*.053,h:i%3===2?1.693:1.503,face:i%7?face:-face,
})));
export const parkingLights=[-13.982,33.181].flatMap(u=>[-6.814,11.763,u<0?33.013:37.11].map(v=>{
  const [x,z]=planPoint(parkingFrame,u,v);
  return {x,z,u,v,w:.393,d:.414,h:5.838,angle:parkingAngle};
}));
export const garageFeet=[...parkingLights,...bayCars.map(p=>{
  const [x,z]=planPoint(parkingAxis,p.x,p.z);
  return {x,z,w:p.w,d:p.d,h:p.h,angle:parkingAngle};
})];
