import { localFace,planPoint,type Plan,type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { bundAngle,bundOrigin,officeA,riHuiNorth,riHuiSouth } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { gardenKey,gardenSeats,gateAngle,gateBooth,gateFrame,gatePiers } from './space-shanghai-banks31-jiangnan-haiwaitan-square-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Curved lawn edges set back from the public gallery and stoops.
// The openings between the planting beds remain passable at grade.
const lawns:Plan[]=[
  [
    [-119.98,-94.91],[-138.8,-134.55],[-136.94,-139.54],[-90.55,-161.08],
    [-87.8,-156.24],[-130.96,-136.41],[-131.87,-132.44],[-116.13,-97.92],
  ],
  [
    [-83.47,-156.42],[-77.03,-158.38],[-67.6,-140.58],[-61.84,-123.86],
    [-65.29,-121.89],[-72.92,-135.19],
  ],
  [
    [-105.612,-91.292],[-101.433,-75.411],[-91.063,-45.071],[-99.686,-44.292],
    [-118.981,-88.017],
  ],
  [
    [-61.32,12.62],[-52.19,7.61],[-50.91,14.43],[-46.293,23.664],
    [-52.321,30.849],[-59.104,30.246],
  ],
  [
    [19.174,-127.919],[36.613,-132.774],[48.129,-124.23],[49.232,-112.127],
    [59.397,-102.347],[56.163,-93.432],[41.831,-87.312],[33.747,-86.571],
    [28.221,-98.274],
  ],
  [
    [63.205,-106.517],[78.973,-109.274],[102.103,-115.412],[110.783,-106.298],
    [99.538,-98.013],[86.44,-94.673],[75.701,-95.735],
  ],
  [
    [128.264,-109.712],[138.753,-84.744],[131.72,-71.526],[114.633,-73.714],
    [98.956,-81.632],[111.291,-97.637],[123.731,-103.435],
  ],
  [
    [43.028,-56.843],[60.461,-52.673],[69.741,-42.239],[62.019,-29.874],
    [50.241,-29.638],
  ],
  [
    [79.122,-59.235],[98.311,-72.651],[115.974,-65.515],[126.632,-59.624],
    [96.173,-51.351],[85.032,-49.792],
  ],
];
const avenues:[Point,Point,number,number][]=[
  [[-118.332,-96.666],[-135.877,-134.128],5,7.67],
  [[-135.136,-137.366],[-89.334,-158.403],7,7.98],
  [[-80.937,-157.642],[-63.431,-122.554],5,7.69],
  [[-114.672,-87.851],[-96.691,-46.513],7,7.37],
  [[-61.721,11.478],[-52.974,28.928],3,7.11],
  [[23.155,-126.098],[30.132,-103.816],3,6.76],
  [[35.216,-128.898],[45.542,-114.271],3,6.34],
  [[33.684,-95.727],[49.999,-97.784],3,6.55],
  [[66.733,-104.653],[101.017,-111.546],5,6.78],
  [[81.213,-98.693],[99.18,-101.543],3,6.22],
  [[131.172,-104.104],[134.398,-79.742],4,6.73],
  [[112.128,-79.151],[124.021,-96.811],3,7.02],
  [[46.487,-53.018],[55.411,-35.217],3,6.41],
  [[87.861,-55.658],[104.913,-65.709],3,6.835],
  [[99.218,-57.823],[118.461,-61.751],3,6.256],
];
const rows:[Point,Point,number][]=[
  [[-76.347,-167.222],[-41.182,-186.238],5],
  [[-21.791,-197.594],[30.631,-228.593],6],
  [[-90.143,-31.49],[-81.592,-13.87],3],
  [[-76.143,-.216],[-66.927,19.937],3],
  [[-43.479,32.084],[-16.279,32.384],4],
  [[-13.989,31.67],[24.292,31.724],6],
  [[106.983,-143.214],[112.888,-134.511],2],
  [[138.58,-75.472],[145.529,-54.126],3],
  [[150.652,-46.074],[157.398,-26.758],3],
  [[158.393,-24.458],[167.767,15.546],5],
  [[74.449,31.861],[117.217,31.894],6],
  [[129.591,31.292],[160.477,31.658],5],
];

function clusters(k:Landscape) {
  const {lawn,granite,strip,fill,shrubs,alley}=k;
  const boundary=(p:Plan)=>[...p,p[0]];
  for(const [i,p] of lawns.entries()) {
    fill(lawn,p,-.027);
    strip(granite,boundary(p),.263,-.016);
    for(let j=0;j<p.length;j++) {
      if((j+i)%3===1)continue;
      shrubs(p[j],p[(j+1)%p.length],i<3?1.167:1.386);
    }
  }
  for(const [a,b,n,h] of avenues)alley(a,b,n,h,1.17);
  for(const [a,b,n] of rows) {
    strip(granite,[a,b],2.04,-.059);
    strip(lawn,[a,b],1.612,-.029);
    alley(a,b,n,6.804,.296);
    shrubs(a,b,.996);
  }
  // Dark curved inlays follow the routes between the garden beds.
  const walks:Plan[]=[
    [[17.711,-134.353],[35.111,-136.916],[51.483,-136.623],[57.667,-139.006],[80.724,-139.085]],
    [[30.951,-85.877],[38.873,-82.193],[52.031,-88.934],[69.841,-91.661],[85.844,-91.394],[108.018,-98.034]],
    [[34.071,-75.622],[39.077,-61.767],[53.064,-58.799],[70.569,-64.011],[87.127,-75.356]],
    [[74.768,-43.873],[87.834,-45.543],[123.615,-52.297],[135.179,-57.259]],
  ];
  for(const way of walks)for(const s of signs)strip(granite,way,.161,-.052,s*1.42);
}

function security(k:Landscape) {
  const f=gateFrame;
  const {steel,granite,light,bark,box,paving}=k;
  const pane=k.paint('Gate glazing',0x354b55,.354,.187,.037,'glass');
  const stone=k.paint('Pale portal',0xd5cdb8,.164,.626,.117,'cladding');
  for(const {x,z,w,d,h,angle} of gatePiers) {
    const column=localFace(x,z,angle);
    box(stone,0,(h-.12)/2,0,w,h+.312,d,column);
    box(granite,0,.193,0,.626,.673,.646,column);
    box(light,0,h-.437,0,.563,.134,.576,column);
  }
  const {x,z,w,d,h}=gateBooth;
  box(stone,x,(h-.151)/2,z,w,h+.341,d,f);
  box(granite,x,.429,z,w+.084,.163,d+.076,f);
  box(bark,x,h-.179,z,w+.367,.204,d+.363,f);
  for(const s of signs) {
    const face=localFace(...planPoint(f,x,z+s*(d/2+.049)),gateAngle+(s>0?0:Math.PI));
    sheet(pane,face,.704,2.652,-w*.444,w*.444,.021);
    for(let i=-3;i<=3;i++)box(steel,i*.149*w,1.686,.037,.092,2.047,.137,face);
  }
  box(steel,0,3.982,0,30.172,.241,4.65,f);
  box(stone,0,4.33,0,30.223,.594,4.742,f);
  box(granite,0,4.65,0,29.873,.072,4.341,f);
  for(let j=0;j<12;j++) {
    const u=(j-5.5)*2.472;
    box(light,u,3.837,-1.141,.677,.092,.134,f);
    box(steel,u,4.694,0,.077,.059,4.415,f);
  }
  const a=planPoint(f,-8.496,-11.694),b=planPoint(f,-8.496,9.365);
  k.strip(granite,[a,b],6.193,-.037);
  for(const s of signs)k.strip(paving,[a,b],.187,-.017,s*2.776);
}

export const rihuiGarden:ShanghaiSite={
  key:gardenKey,ways:[],requires:[riHuiNorth,riHuiSouth,officeA],
  build(lots,material,_font,roads) {
    const k=landscape('Haipo Rihui grounds',bundOrigin,bundAngle,lots,material,roads,true);
    clusters(k);
    security(k);
    for(const {x,z,w,angle} of gardenSeats) {
      const at=localFace(x,z,angle);
      k.bench(planPoint(at,-w/2,0),planPoint(at,w/2,0));
      k.box(k.bark,0,.736,.388,w,.431,.139,at);
      for(const s of signs)k.box(k.steel,s*w*.441,.524,0,.089,.183,.816,at);
    }
    return k.build();
  },
};
