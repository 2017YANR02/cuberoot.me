import { between, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import type { Members } from './space-shanghai-tower-members';
import { apronCars, apronDepth, apronFence, apronPitch, apronRow, apronSouth, expoApronKey } from './space-shanghai-banks31-jiangnan-deck-apron-plan';
import { expoStairs, type ExpoStair } from './space-shanghai-banks31-jiangnan-deck-plan';
import { stairEdges } from './space-shanghai-banks31-jiangnan-deck-stairs';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';

// Extend a landing only as far as the clear space beyond the lower
// flight. In particular, the east gate looks directly into the shop.
function toe(k:Landscape,stair:ExpoStair,iron:Members) {
  const edge=stairEdges(stair),width=stair.width,w=width/2;
  const run=length(stair.points[0],stair.points[1]);
  const shade=stair.id===441873564?2.256:4.341;
  const plan=(u:number,d:number):Point=>k.project(between(edge(0,d),edge(1,d),u/run));
  const f:Face=(d,y,out=0)=>{
    const [x,z]=plan(-out,d);
    return [x,y,z];
  };
  const {box,paving,granite,steel,light}=k;
  box(granite,0,-.116,shade/2,width+.493,.245,shade,f);
  box(paving,0,.012,shade/2,width-.137,.03,shade-.213,f);
  const n=Math.ceil(width/.941);
  for(let i=1;i<n;i++) {
    const d=width*(i/n-.5);
    k.strip(granite,[plan(-shade+.119,d),plan(-.145,d)],.021,.034);
  }
  const channel=.406;
  box(iron,0,.032,channel,width-.194,.026,.221,f);
  for(const s of signs) {
    box(steel,0,.047,channel+s*.108,width-.143,.033,.033,f);
    const u=s*(w+.099);
    box(granite,u,.251,.128,.358,.551,.418,f);
    box(steel,u,.583,.139,.259,.987,.252,f);
    box(steel,u,1.249,.132,.312,.092,.339,f);
    box(light,u,1.131,.136,.217,.183,.233,f);
    for(const v of [1.336,shade-.227])box(steel,u,.084,v,.134,.128,.187,f);
  }
  const bars=Math.floor((width-.283)/.104);
  for(let j=0;j<bars;j++) {
    const d=.104*(j-(bars-1)/2);
    steel.quad(f(d-.019,.051,channel+.097),f(d+.019,.051,channel+.097),
      f(d+.019,.051,channel-.097),f(d-.019,.051,channel-.097));
  }
}

// The surveyed extent is a long boundary, not a continuous opaque
// screen. Keep the sight lines and both pedestrian openings intact.
// https://www.openstreetmap.org/way/442024452
function fence(k:Landscape) {
  const {paint,box,steel,granite,light}=k;
  const wire=paint('Entry wire',0x888884,.469,.596,.069);
  wireNet(wire.material);
  for(const {x,z,w,d,h} of apronFence) {
    const span=Math.max(w,d),n=Math.ceil(span/3.069),pitch=span/n;
    const f=localFace(x,z,w>d?0:Math.PI/2);
    box(granite,0,-.048,0,span,.347,.311,f);
    for(const y of [.227,h-.031])box(steel,0,y,0,span,.078,.075,f);
    for(let i=0;i<=n;i++) {
      const u=i*pitch-span/2;
      box(steel,u,h/2,0,.098,h,.097,f);
      box(granite,u,.138,0,.271,.218,.273,f);
      if(i===0||i===n) {
        box(steel,u,h+.108,0,.165,.255,.169,f);
        box(light,u,h+.257,0,.153,.076,.151,f);
      }
      if(i)wire.quad(f(u-pitch,.218),f(u-pitch,h-.036),f(u,h-.036),f(u,.218),0,0,pitch,h-.254);
    }
  }
}

// The diagonal path, row of square slabs and two parked cars appear in
// the western stair tile. The service aisle lies behind the short return.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214285/439064
function west(k:Landscape,white:Members,iron:Members) {
  const {strip,fill,granite,paving,lawn,alley,shrubs,lamp}=k;
  k.pad(granite,[[-343.89,47.06],[-320.21,48.143],[-303.41,46.3],[-262.82,31.713],
    [-225.61,22.9],[-218.84,142.17],[-240.94,151.115],[-334.722,150.43],[-342.147,146.33]],-.026);
  const walk:Plan=[[-344.2,115.211],[-316.723,112.584],[-293.813,110.617],[-266.158,99.438],
    [-246.615,85.217],[-230.133,67.124]];
  strip(paving,walk,7.421,.003);
  for(const s of signs) {
    strip(granite,walk,.161,.021,s*3.446);
    strip(paving,walk,.52,-.006,s*3.961);
  }
  strip(paving,[[-329.526,145.531],[-325.343,122.038],[-322.114,112.241]],4.281,.007);
  strip(granite,[[-330.113,145.42],[-325.93,121.921],[-322.701,112.129]],.164,.012);
  for(let i=0;i<8;i++) {
    const x=-307.731+10.567*i,z=131.73+(i<3?.26:1.381);
    fill(paving,[[x-3.451,z-4.341],[x+3.387,z-4.327],[x+3.432,z+4.412],[x-3.389,z+4.328]],-.014);
    strip(granite,[[x,z-4.317],[x,z+4.29]],.062,.008);
    if(i%3===0)lamp([x+4.712,z+7.239],5.367);
  }

  const bay=apronPitch;
  const start=apronDepth-bay/2,end=start+bay*15;
  fill(iron,[[apronRow-3.57,start-1.02],[apronRow+4.32,start-1.03],
    [apronRow+4.41,end+.994],[apronRow-3.53,end+1.03]],-.018);
  strip(white,[[apronRow-2.483,start],[apronRow-2.483,end]],.097,.014);
  for(let j=0;j<=15;j++) {
    const z=start+j*bay;
    strip(white,[[apronRow-2.483,z],[apronRow+2.581,z]],.093,.009);
    if(j%2===0)k.box(granite,apronRow-2.111,.079,z+bay/2,.22,.187,1.771);
  }
  for(let j=0;j<=6;j++) {
    const x=-326.302+bay*j;
    strip(white,[[x,139.181],[x,144.34]],.097,.006);
  }
  strip(white,[[-326.302,144.32],[-310.198,144.32]],.098,.017);
  parkedCars(k,white,iron,apronCars,localFace(0,0,0));
  parkedCars(k,white,iron,apronSouth,localFace(0,0,Math.PI/2));

  const edge:Plan=[[-339.43,68.574],[-316.019,54.027],[-296.781,43.014],[-257.511,20.184]];
  strip(paving,edge,3.427,-.011);
  strip(granite,edge,.26,.005,-1.301);
  for(const [a,b,n] of [
    [-329.011,-293.001,5],[-288.521,-261.017,4],[-256.372,-235.052,3],
  ]) {
    const l:Point=[a,148.381],r:Point=[b,148.779];
    strip(lawn,[l,r],3.214,.071);
    shrubs(l,r,1.372);
    alley(l,r,n,6.92,.527);
  }
  for(const [x,z,h] of [[-329.13,108.177,5.471],[-310.021,117.957,4.785],[-269.021,106.42,5.177],
    [-252.67,95.638,4.921],[-311.93,81.393,4.877],[-265.882,78.742,4.813]])lamp([x,z],h);
  // Low rectangular planters flank the stairs without narrowing the
  // landing. Keep the main group of crowns away from the upper deck.
  for(const [x,z,u,v] of [[-328.81,99.364,-319.137,88.49],[-304.921,111.307,-295.483,100.676],
    [-266.427,77.711,-258.147,70.083],[-253.369,91.651,-246.422,85.462]]) {
    const path:Plan=[[x,z],[u,v]];
    strip(granite,path,2.697,.094);
    strip(lawn,path,2.321,.12);
    shrubs([x,z],[u,v],1.766);
    if(x<-275)alley([x,z],[u,v],3,5.232,.129);
  }
}

export const expoAprons:ShanghaiSite={
  key:expoApronKey,ways:[],requires:[441878350,441878356,1459898017],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Expo Stair Entrances',dockOrigin,dockAngle,lots,material,roads);
    const iron=k.paint('Asphalt',0x5e5e5e,.11,.727,.078,'tarmac');
    const white=k.paint('Parking paint',0xe3e1db,.08,.623,.139);
    west(k,white,iron);
    fence(k);
    for(const stair of expoStairs)toe(k,stair,iron);
    return k.build();
  },
};
