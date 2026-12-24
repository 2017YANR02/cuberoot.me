import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, type Face } from './space-shanghai-block';
import { at, both, each, face, rect, type Studio } from './space-bund-red-hall-craft';
import { windowWall } from './space-bund-red-hall-windows';

// The grey hall has a flat street frontage and an L-shaped court behind.
// Coordinates follow the same two survey axes as the elevated red hall.
const street=localFace(-.3,-38.5,Math.PI);
const bay=5.26;
const bays=[-2,-1,0,1,2];
const width=40.8;
const cornice=22.662;
const pavement=-.441;
const threshold=1.173;
type Opening=Parameters<typeof windowWall>[3][number];

function roofLine(yard:Studio,f:Face,w:number) {
  const {m,box}=yard;
  box(f,0,22.939,-.124,w,.697,.259,m.grey);
  for(const [y,h,d,mat] of [
    [18.388,.102,.098,m.ochre],[18.516,.131,.193,m.greyEdge],[18.688,.147,.272,m.grey],
    [22.082,.098,.143,m.greyEdge],[22.199,.098,.237,m.grey],
    [22.339,.182,.492,m.greyEdge],[22.482,.097,.427,m.ochre],
    [22.576,.113,.549,m.gutter],[23.327,.092,.095,m.greyEdge],
  ] as const) box(f,0,y,(d-.268)/2,w+.92*d,h,d+.268,mat);
}

function entry(yard:Studio,font:Font) {
  const {g,m,box,rod}=yard;
  const f=street;
  const holes:Opening[]=[];
  for(const j of bays){
    const x=bay*j;
    for(const [lo,hi] of [[7.751,9.811],[11.777,13.811],[15.772,17.809]]) {
      holes.push({x,bottom:lo,top:hi,w:3.082,kind:'sash'});
    }
    if(Math.abs(j)<2) {
      holes.push({x,bottom:threshold+.009,top:6.245,w:2.483,kind:'door',paint:m.window[j===0?2:0]});
      // The fanlight above each double leaf has a second steel frame,
      // a bronze door closer and a shallow diamond grille.
      for(const s of both) {
        box(f,x+1.332*s,3.727,.055,.185,5.347,.217,m.greyEdge);
        box(f,x+1.289*s,3.745,.197,.077,5.113,.108,m.ochre);
      }
      box(f,x,6.349,.065,2.939,.174,.196,m.greyEdge);
      box(f,x,6.478,.078,3.115,.093,.243,m.ochre);
      box(f,x,4.424,-.177,2.39,.791,.104,m.rail);
      for(const y of [4.105,4.767])box(f,x,y,-.112,2.413,.043,.052,m.brass);
      for(let i=-2;i<=2;i++) {
        for(const s of both) {
          const u=x+i*.437;
          rod(f,[u,5.213,-.115],[u+s*.209,5.651,-.115],.033,m.rail);
          rod(f,[u+s*.209,5.651,-.115],[u,6.064,-.115],.033,m.rail);
        }
      }
      box(f,x,6.193,-.116,.51,.047,.221,m.gold);
      box(f,x,threshold+.023,-.097,2.536,.048,.669,m.trim);
    } else {
      holes.push({x,bottom:2.874,top:6.198,w:2.667,kind:'sash'});
      holes.push({x,bottom:-.117,top:1.01,w:2.632,kind:'basement',paint:m.window[0]});
      for(const s of both)box(f,x+1.459*s,4.521,.041,.226,3.733,.188,m.greyEdge);
      for(const y of [2.723,6.357])box(f,x,y,.082,3.169,.249,.231,m.greyEdge);
      for(const i of each(10))box(f,x+(i-4.5)*.243,.466,.056,.026,1.28,.066,m.rail);
    }
    for(const s of both)holes.push({x:x+.823*s,bottom:19.593,top:21.469,w:1.343,kind:'sash'});
    box(f,x,7.337,.064,3.702,.173,.247,m.greyEdge);
    for(const s of both)box(f,x+s*1.209,7.177,.077,.177,.191,.172,m.grey);
  }
  for(const s of both)for(const u of [15.582,18.375]) {
    for(const [bottom,top] of [[-.145,1.068],[2.888,5.987],[7.313,9.824],
      [11.368,13.821],[15.384,17.809],[19.535,21.443]]) {
      holes.push({x:u*s,bottom,top,w:1.548,kind:bottom<0?'basement':'sash'});
    }
  }
  windowWall(yard,f,rect(0,-.752,cornice,width),holes,m.grey,-.346);
  roofLine(yard,f,width);
  for(const i of each(6)) {
    const u=(i-2.5)*bay;
    const pilaster=at(f,u);
    box(pilaster,0,9.237,.142,1.679,17.66,.418,m.grey);
    for(const [y,h,w,d,mat] of [
      [.282,1.427,1.964,.515,m.greyEdge],[1.101,.219,1.856,.474,m.grey],
      [1.27,.131,1.791,.426,m.greyEdge],[17.983,.182,1.786,.421,m.ochre],
      [18.109,.162,1.881,.461,m.greyEdge],[18.234,.089,2.007,.549,m.grey],
    ] as const)box(pilaster,0,y,d*.499,w,h,d,mat);
    // Closely spaced flat reeds cast narrow slots along the shaft.
    for(const k of each(10)) {
      const x=(k-4.5)*.165;
      box(pilaster,x,9.588,.353,.124,16.686,.099,m.greyEdge);
      box(pilaster,x,17.901,.373,.151,.257,.107,m.greyEdge);
    }
    for(const dy of [1.334,6.427,10.942,14.606])
      box(pilaster,0,dy,.381,1.69,.033,.051,m.grey);
    // The address remains legible without carrying historical hotel signs.
    if(Math.abs(u)>7&&Math.abs(u)<9) {
      box(pilaster,0,3.036,.438,.963,.68,.077,m.brass);
      box(pilaster,0,3.036,.482,.856,.552,.023,m.ochre);
      box(pilaster,0,3.036,.498,.811,.514,.019,m.plaque);
      lettering(g,pilaster,font,'106',[0,3.039,.535],.585,.231,m.shadow,.042);
    }
    if(Math.abs(u)<9) {
      box(pilaster,0,1.399,.603,.407,.093,.391,m.rail);
      box(pilaster,0,1.465,.603,.294,.051,.207,m.gold);
    }
  }
  // Two places to wait on either side of the three doors.
  const rise=(threshold-pavement)/10;
  box(f,0,(threshold+pavement)/2,.956,17.354,threshold-pavement,2.48,m.trim);
  for(const i of each(10)) {
    const y=threshold-rise*i,z=2.37+.355*i,w=16.762+i*.039;
    box(f,0,(y+pavement)/2,z,w,y-pavement,.356,m.paving);
    box(f,0,y-.046,z+.176,w+.049,.064,.046,m.greyEdge);
  }
  for(const s of both) {
    const x=s*8.534;
    rod(f,[x,1.321,2.166],[x,-.297,5.755],.297,m.greyEdge,.346);
    for(const z of [2.239,3.919,5.63]){
      const y=1.219-.448*(z-2.165);
      box(f,x,y+.374,z,.051,.99,.053,m.rail);
    }
    rod(f,[x,2.121,2.163],[x,.493,5.799],.059,m.brass,.067);
  }
}

function back(yard:Studio) {
  const {box,m,gutter}=yard;
  box(face,-.3,10.671,-30.965,39.959,23.033,14.201,m.shadow);
  box(face,14.001,10.673,-19.519,11.398,23.025,7.691,m.shadow);
  const sections:[Face,number,number,number][]=[
    [localFace(-20.7,-30.965,Math.PI/2),15.07,3,1.396],
    [localFace(-6.385,-23.43,0),28.63,6,2.331],
    [localFace(7.93,-19.385,Math.PI/2),8.09,2,1.689],
    [localFace(14.015,-15.34,0),12.17,3,2.376],
    [localFace(20.1,-26.92,-Math.PI/2),23.16,5,1.582],
  ];
  for(const [k,[f,w,n,span]] of sections.entries()) {
    const holes:Opening[]=[];
    for(const j of each(n)){
      const x=(j-(n-1)/2)*(w-.418)/n;
      for(const i of each(6)){
        const door=(k===1&&(j===0||j===4)||k===0&&j===2)&&i===0;
        const bottom=door?pavement+.021:i*3.734+.463;
        const top=door?2.436:bottom+(k===0?2.274:1.999);
        holes.push({x,bottom,top,w:door?1.573:span,kind:door?'door':'sash'});
      }
    }
    windowWall(yard,f,rect(0,-.712,cornice,w),holes,m.grey,-.305);
    roofLine(yard,f,w);
    if(k>1)box(f,0,-.229,.067,w-.015,.481,.166,m.trim);
    if(k===1||k===3)gutter(f,k===1?-w/2+.424:-.5*(w-.418)/n,-.316,22.411,.183);
  }
  // The raised western headhouse and the flatter middle lantern interrupt
  // an otherwise horizontal line when approached from the river.
  box(face,-.299,22.477,-30.967,40.416,.351,14.821,m.trim);
  box(face,14.007,22.493,-19.421,11.718,.329,7.792,m.trim);
  for(const [x,z,w,d,hi] of [[-16.001,-29.499,7.51,8.601,25.332],[.617,-31.482,21.386,8.473,24.003]]) {
    box(face,x,(22.481+hi)/2,z,w,hi-22.481,d,m.grey);
    box(face,x,hi+.058,z,w+.357,.128,d+.397,m.greyEdge);
    box(face,x,hi+.163,z,w+.214,.093,d+.254,m.trim);
    const count=x<0?2:4;
    for(const s of both)for(const j of each(count)) {
      const y=hi-.779,u=x+(j-(count-1)*.5)*w/(count+.104);
      box(face,u,y,z+s*(d/2+.023),x<0?1.379:2.638,1.263,.065,m.rail);
      for(let k=-1;k<=1;k++)box(face,u+(x<0?.417:.825)*k,y,z+s*(d/2+.066),x<0?.367:.779,1.078,.034,m.window[3]);
    }
  }
  box(face,-16.353,26.123,-30.772,3.529,1.297,3.416,m.rail);
  for(let j=0;j<7;j++)box(face,-16.353,25.609+j*.179,-30.771,3.726,.076,3.601,m.rib);
  for(const s of both)box(face,-16.357+s*3.302,26.819,-29.376,.046,3.315,.051,m.gutter);
}

// Narrow glass return between the two halls, then a deeper glazed bridge
// across the service street. Keep both floors clear of the courtyard below.
function links(yard:Studio) {
  const {m,box}=yard;
  function curtain(f:Face,w:number,n:number,bottom:number,top:number) {
    const h=top-bottom;
    const y=(top+bottom)/2;
    box(f,0,y,-.114,w,h,.208,m.window[3]);
    for(const j of each(n+1)) {
      const u=(j/n-.5)*w;
      box(f,u,y,.044,.095,h,.197,m.gutter);
      box(f,u,y,.161,.051,h,.064,m.brass);
    }
    for(const i of each(4)){
      const v=bottom+h*i/3;
      box(f,0,v,.013,w,.146,.127,m.gutter);
      if(i<3)box(f,0,v+.2,.018,w,.206,.071,m.copper);
      if(i===0)box(f,0,v-.056,.107,w,.027,.049,m.gold);
    }
  }
  const low=5.582,high=16.394;
  for(const s of both) {
    curtain(localFace(26.45,-19.635+s*3.965,s<0?Math.PI:0),12.7,9,low,high);
    curtain(localFace(14.73+s*3.43,-13.57,-s*Math.PI/2),3.54,3,4.287,15.913);
  }
  box(face,26.45,5.501,-19.635,12.7,.204,8.171,m.trim);
  box(face,26.45,16.471,-19.635,12.7,.158,8.14,m.rib);
  box(face,14.73,4.204,-13.57,7.053,.174,3.54,m.trim);
  box(face,14.73,15.992,-13.57,7.077,.159,3.54,m.rib);
  for(const j of each(5))box(face,21.351+j*2.549,5.491,-19.635,.192,.164,7.956,m.gutter);
}

export function greyHall(yard:Studio,font:Font) {
  entry(yard,font);
  back(yard);
  links(yard);
}
