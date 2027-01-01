import { between, length, sides, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { hallBack, hallPlan, hallRiver, industryHallKey } from './space-shanghai-banks31-jiangnan-industry-plan';
import { worksite, type Worksite } from './space-shanghai-banks31-jiangnan-industry-kit';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';

// The seven above-ground levels include partial service and office
// floors. Leave the taller exhibition spaces and the west atrium open.
// Floor heights and grid pitch are estimated from the construction views.
// https://www.shhcpm.com/new/detail-2.htm?YID=26&tid=4556
const levels=[.184,6.874,12.577,17.753,22.836,27.582,32.578];
const roofStart=-157.194,roofEnd=-63.948;
const wave=(x:number)=>40.384-4.483*Math.cos((x-roofStart)*4*Math.PI/(roofEnd-roofStart));

function interior(k:Worksite) {
  const {g,shade,box,beam,concrete,flange,foundation}=k;
  g.extrude({points:hallPlan},footing,levels[0]-footing,concrete.material);
  for(let i=1;i<levels.length;i++) {
    const y=levels[i];
    if(i%2===0) {
      g.extrude({points:hallPlan},y-.237,.237,concrete.material);
      sides(hallPlan,(a,b)=>k.edge(a,b,y));
    } else {
      // Intermediate floors stop short of the open east galleries.
      for(const z of [hallBack,hallRiver]) {
        const t=z<0 ? 1 : -1;
        const a:Point=[-148.211,z+3.614*t],b:Point=[-78.983,a[1]];
        box(concrete,-113.597,y-.119,z+15.872*t,69.228,.238,24.516);
        k.edge(t>0?a:b,t>0?b:a,y,2.878);
        for(let j=0;j<6;j++) box(beam,-146.04+j*12.996,y-.572,z+15.75*t,.553,.79,24.06);
      }
      box(concrete,-83.781,y-.117,.889,9.445,.234,98.754);
      box(beam,-79.196,y-.519,.852,.452,.74,99.151);
    }
  }
  for(const z of [-58.421,61.19]) for(const x of [-139.278,-85.125]) {
    foundation(shade,x,33.447,z,10.285,12.409);
    for(const side of signs) box(concrete,x+side*4.28,16.924,z,1.21,33.673,12.827);
  }
  for(const x of [-146.041,-117.57,-81.98]) {
    for(const z of [-71.095,-58.421,-47.027,49.884,61.19,73.16])
      box(beam,x,16.223,z,.881,32.61,.87);
    if(x!==-117.57) {
      box(flange,x,15.931,1.376,.838,31.881,1.216);
      for(const y of [12.014,22.273,31.795])box(beam,x,y,.526,.937,1.091,98.05);
    }
  }
}

// Silver-painted primary sections, visible black webs, and red temporary
// supports below the troughs remain exposed in the latest site photographs.
// https://www.51ldb.com/picture/9e236a90-2653-48f4-b7a2-7025820d1109.jpg
function frame(k:Worksite) {
  const {box,beam,flange,red}=k;
  sides(hallPlan,(a,b,i)=>{
    const n=Math.ceil(length(a,b)/12.184);
    for(let j=0;j<n;j++) {
      const [x,z]=between(a,b,j/n);
      const h=wave(x)-.463;
      box(beam,x,h/2,z,.874,h+.043,.572);
      for(const s of signs) box(flange,x,h/2,z+s*.349,1.052,h+.114,.122);
      for(const y of [12.381,22.643,32.339])
        box(flange,x,y,z,1.156,.182,1.058);
      const end=between(a,b,(j+1)/n);
      if((j===0||j===n-1)&&n>3) {
        const from:Vec3=[x,.148,z],to:Vec3=[end[0],11.879,end[1]];
        flange.strut(from,to,.412);
        flange.strut([end[0],.148,end[1]],[x,11.879,z],.374);
      }
      if(i%2===0 && j%2===1) {
        const u=(x+end[0])/2,top=wave(u)-.312;
        box(red,u,top/2,z,.628,top-.121,.638);
        box(red,u,top-.183,z,1.28,.295,1.032);
      }
    }
  });
  for(const [x,z] of [[-150.799,-55.362],[-148.798,50.711],[-79.31,-23.655],[-78.967,54.823]]) {
    for(const s of signs) box(red,x+s*1.67,16.394,z,.812,32.663,.945);
    for(let i=0;i<13;i++) {
      const y=.282+i*2.477,u=i%2 ? -1 : 1;
      beam.strut([x+u*1.67,y,z],[x-u*1.67,y+2.477,z],.179);
    }
  }
}

function roof(k:Worksite) {
  const {box,beam,flange,silver}=k;
  const n=44,m=12;
  const profile=(u:number,z:number,h=0):Vec3=>{
    const x=roofStart+(roofEnd-roofStart)*u/n;
    return [x,wave(x)+h,z];
  };
  const p=(u:number,j:number,h=0)=>profile(u,hallBack-3.489+(hallRiver-hallBack+6.11)*j/m,h);
  for(const x of [-151.278,-73.917,-66.141]) {
    box(beam,x,wave(x)-.583,1.153,.658,.861,157.79);
    box(flange,x,wave(x)-.975,1.153,1.162,.158,157.95);
  }
  for(let i=0;i<n;i++) {
    for(const z of [hallBack,hallRiver]) {
      for(const y of [-.243,-.871])
        flange.strut(profile(i,z,y),profile(i+1,z,y),.864,4,.107);
      beam.strut(profile(i,z,-.542),profile(i+1,z,-.542),.354,4,.614);
    }
    // Lengthwise purlins land on each transverse frame. Deliberately
    // leave parts of the cassette grid open to the steel lattice below.
    beam.strut(p(i,0,-.266),p(i,m,-.266),.237,4,.32);
    for(let j=0;j<=m;j++) {
      const border=!j||j===m;
      flange.strut(p(i,j,-.394),p(i+1,j,-.394),.414,4,.608);
      if(border||j%4===1) {
        beam.strut(p(i,j,-1.583),p(i+1,j,-1.583),.313,4,.212);
        flange.strut(p(i,j,i%2 ? -1.583 : -.394),p(i+1,j,i%2 ? -.394 : -1.583),.16);
      }
      if(j===m)continue;
      if((i<4 && j<5)||(i>31&&j>=8)||(i>15&&i<22&&j===6)) {
        flange.strut(p(i,j),p(i+1,j+1),.134);
        continue;
      }
      silver.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));
      beam.quad(p(i,j,-.108),p(i+1,j,-.108),p(i+1,j+1,-.108),p(i,j+1,-.108));
    }
  }
  for(const i of [0,n]) beam.strut(p(i,0,-.1),p(i,m,-.1),.312,4,.492);
}

export const industryHall:ShanghaiSite={
  key:industryHallKey,ways:[],requires:[307448822,307448821],
  build(lots,material) {
    const k=worksite('Industrial Museum Gallery Frames',lots,material);
    interior(k);
    frame(k);
    roof(k);
    return k.build();
  },
};
