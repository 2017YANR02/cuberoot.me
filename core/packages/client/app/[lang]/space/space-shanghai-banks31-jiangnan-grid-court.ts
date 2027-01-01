import { localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkingBay } from './space-shanghai-banks31-jiangnan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import { gridAngle, gridCars, gridCourtKey, gridOrigin, gridRows,
  gridWay } from './space-shanghai-banks31-jiangnan-workshops-plan';

// Jumen Road bends away from the former exhibition hall. End the
// street trees before the two service entrances and the separate slip.
function jumen(k:Landscape) {
  const {strip,alley,shrubs,lawn,paving,granite}=k;
  const verge:Plan=[[-23.847,-36.203],[-11.069,-16.066],[-7.967,11.338],
    [-7.062,96.918],[-6.187,161.082],[-6.181,171.704],[2.798,185.681],[3.121,226.376]];
  strip(paving,verge,7.173,-.071,-2.911);
  strip(granite,verge,.217,-.036,-5.185);
  for(const [a,b,n] of [
    [1,2,4],[2,3,11],[3,4,8],[6,7,5],
  ]) {
    const p=verge[a],q=verge[b];
    const d=b===3 ? 6.4 : 0;
    const v:Plan=[[p[0],p[1]+(a===3?5.4:0)],[q[0],q[1]-d]];
    strip(lawn,v,3.257,.018);
    alley(v[0],v[1],n,7.524,.523);
    if(a!==2)shrubs(v[0],v[1],1.322);
  }
  for(const [x,z] of [[-7.871,-12.446],[-5.723,4.472],[-5.11,22.521],[-5.316,42.965],
    [-5.372,64.873],[-4.468,86.146],[-4.521,105.247],[-4.486,128.363],[-4.464,150.613],
    [-3.937,168.638],[5.513,211.162]])k.lamp([x,z],5.725);
  strip(paving,[[-7.681,166.152],[2.692,186.037],[38.312,185.945]],4.232,-.027);
}

// Paired behind the planted verge on Longhua East Road. Keep the
// old park polygon east of the pavilion and its original tree seeds.
function longhua(k:Landscape) {
  const {alley,lawn,strip,shrubs,granite,paving,box,fill}=k;
  const curb:Plan=[[-23.521,-34.752],[76.034,-21.344],[184.526,-8.253],[197.458,-6.624]];
  strip(paving,curb,5.668,-.048,-2.373);
  strip(granite,curb,.416,-.028,-4.631);
  for(const [x,z,u,v,n] of [[-18.688,-33.64,26.74,-27.361,6],[36.147,-26.323,73.14,-21.34,5],
    [84.543,-19.69,138.85,-13.24,7],[150.875,-11.61,184.866,-7.768,5]]) {
    strip(lawn,[[x,z],[u,v]],2.951,.021);
    alley([x,z],[u,v],n,8.154);
    shrubs([x+1.532,z-.2],[u-1.733,v-.276],1.438);
  }
  fill(lawn,[[-8.847,-18.338],[4.316,-18.389],[30.041,-14.881],[30.055,-5.781],
    [6.827,-4.451],[-5.538,-6.931]],-.028);
  alley([-5.011,-10.225],[28.371,-10.331],5,6.912);
  shrubs([8.117,-7.761],[26.814,-7.481],2.183);
  strip(paving,[[-8.843,-3.315],[40.137,-3.224],[68.117,-.312]],3.817,-.009);
  strip(granite,[[-8.842,-3.038],[40.144,-2.941],[68.149,-.011]],.158,.012);
  // A strip of worn service paving, then the light path along the
  // boundary of the former stand. Avoid placing a 2010 hall on it.
  fill(granite,[[55.911,-13.764],[151.592,-4.972],[170.231,.332],
    [179.116,8.461],[163.272,10.177],[129.663,4.291],[55.216,.553]],-.086);
  strip(paving,[[58.982,-5.714],[58.863,76.241],[64.044,89.175],[92.904,89.751]],4.94,-.016);
  const edge:Plan=[[63.282,77.517],[62.527,17.146],[65.521,14.129],[171.038,12.424]];
  strip(granite,edge,.484,.013);
  strip(paving,edge,2.921,-.041,1.715);
  for(let i=0;i<9;i++) {
    const x=73.866+6.133*i,z=14.081-.014*x;
    box(granite,x,.103,z-.731,.48,.332,.52);
    box(k.steel,x,.527,z-.731,.137,.753,.14);
    box(k.light,x,.924,z-.731,.173,.128,.176);
  }
  for(const [x,z] of [[-3.41,-26.244],[27.114,-22.54],[52.128,-20.114],[84.58,-15.252],
    [118.034,-11.683],[149.029,-6.735],[177.46,-4.257]])k.lamp([x,z],5.477);
}

function hardstand(k:Landscape) {
  const {fill,strip,paving,granite,box}=k;
  const asphalt=k.paint('Worn asphalt',0x595956,.052,.728,.074,'tarmac');
  const white=k.paint('Faded paint',0xe1dbcd,.061,.789,.132);
  fill(granite,[[-2.942,56.233],[53.782,55.483],[55.416,78.678],[45.472,82.738],
    [12.132,82.433],[-2.752,78.121]],-.031);
  fill(paving,[[-4.127,91.717],[74.357,91.663],[76.417,144.982],[-1.742,144.563]],-.031);
  fill(granite,[[77.24,98.172],[136.427,98.24],[135.173,131.378],[126.421,143.816],
    [80.427,145.713]],-.022);
  strip(granite,[[1.429,92.273],[1.728,145.642],[71.884,145.71],[72.349,92.36]],.418,-.013);
  for(let i=0;i<6;i++) {
    const z=93.513+9.874*i;
    strip(granite,[[2.917,z],[71.431,z+.036]],.142,-.014);
  }
  // Existing short lines are sparse in the southern half; keep the
  // drive spanning to the north stair free from parked vehicles.
  const cross:Plan=[[88.211,95.445],[100.409,107.529],[123.417,130.753],[136.169,143.613]];
  strip(paving,cross,1.445,.006);
  strip(white,cross,.183,.017,-.617);
  fill(asphalt,[[.661,147.23],[72.417,146.941],[76.478,152.413],[73.106,160.637],
    [46.132,182.357],[28.458,184.121],[20.421,175.028],[.727,163.612]],-.028);
  for(const [j,{x,z,count,filled}] of gridRows.entries()) {
    const l=x-parkingBay/2,r=l+count*parkingBay;
    if(j===2)fill(asphalt,[[l-.117,z-3.182],[r+.092,z-3.182],[r+.198,z+3.262],[l-.117,z+3.262]],-.023);
    const s=j%2===0?-1:1;
    const bay=j<5 || j===6 ? 2.418 : 2.643;
    strip(white,[[l,z+bay*s],[r,z+bay*s]],.081,.003);
    for(let i=0;i<=count;i++) {
      const u=l+i*parkingBay;
      strip(white,[[u,z-2.497],[u,z+2.5]],.097,.009);
      if(j>=6||i===count||filled.includes(i)||(i+j)%2)continue;
      for(const sign of signs)box(granite,u+parkingBay/2+sign*.711,.031,z+2.172*s,.464,.147,.199);
    }
  }
  parkedCars(k,white,asphalt,gridCars(parkingBay),localFace(0,0,Math.PI/2));
  // Sparse traffic islands and the final row on the service lane.
  for(const [x,z,w,d] of [[-1.451,66.752,2.528,16.428],[.244,108.278,2.486,18.521],
    [73.631,112.53,2.681,23.55],[75.353,139.644,2.642,8.582]]) {
    const a:Plan=[[x-w/2,z-d/2+1],[x-w/2+.633,z-d/2],[x+w/2-.616,z-d/2],[x+w/2,z-d/2+.854],
      [x+w/2,z+d/2-.919],[x+w/2-.636,z+d/2],[x-w/2+.599,z+d/2],[x-w/2,z+d/2-.964]];
    k.pad(granite,a,.094);
    k.fill(k.lawn,a.map(([u,v])=>[x+(u-x)*.804,z+(v-z)*.932]),.117);
    k.alley([x,z-d*.482],[x,z+d*.452],Math.round(d/6.811),6.302);
  }
  for(const [x,z] of [[1.498,58.014],[1.218,77.427],[39.945,81.487],[71.902,91.162],
    [77.165,118.643],[71.492,147.698],[5.311,155.738],[131.651,126.42]])k.lamp([x,z]);
}

export const gridCourt: ShanghaiSite={
  key:gridCourtKey,ways:[],requires:[gridWay],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan State Grid Forecourt',gridOrigin,gridAngle,lots,material,roads);
    const {strip,paving,granite}=k;
    k.pad(granite,[[-31.879,-43.521],[81.138,-29.345],[196.433,-15.263],
      [210.314,114.427],[176.514,155.772],[106.227,197.971],[32.383,235.133],
      [-2.912,222.113],[-3.752,186.539],[-14.795,168.445],[-13.041,163.151],
      [-14.781,10.571],[-19.129,-19.183]],-.157);
    jumen(k);
    longhua(k);
    hardstand(k);
    const entry:Plan=[[34.434,55.452],[53.443,55.452],[53.443,29.461]];
    strip(paving,entry,1.219,.013,-.662);
    strip(granite,entry,.141,.022,-1.177);
    strip(paving,[[54.914,30.209],[54.997,62.883],[51.588,69.347],[34.713,69.499]],2.218,-.011);
    strip(granite,[[54.821,30.211],[54.92,62.866],[51.621,69.547]],.183,.016);
    strip(paving,[[59.622,86.211],[127.961,88.083],[149.54,91.884]],3.873,-.002);
    strip(granite,[[59.622,86.24],[127.961,88.123],[149.54,91.884]],.198,.023);
    return k.build();
  },
};
