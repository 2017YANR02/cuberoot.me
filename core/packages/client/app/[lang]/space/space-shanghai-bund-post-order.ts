import * as THREE from 'three';
import { front, length, onFace, type Face } from './space-shanghai-block';
import { offices, pavement, quarters, signs, terrace, threshold, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';

// Measured counts in the published architectural account (Wenhui, 2022):
// eleven shafts to the creek, six on Sichuan Rd, two on the NE return.
function giantOrder(k: PostOffice, f: Face, x: number) {
  const {g,box,m,lathe,disc,relief}=k;
  const out=.23;
  box(f,x,.886,out,1.87,1.37,1.81,m.granite);
  box(f,x,1.615,out,1.94,.175,1.91,m.light);
  lathe(f(x,0,out),[[.85,1.69],[.872,1.79],[.822,1.887],[.73,1.923],[.76,2.05],[.695,2.131]],m.shaft,12);
  // Recess the centre of each channel without introducing a forest of
  // separate applied mouldings. Carry unit-height UVs for the shaft wash.
  const flute=new THREE.CylinderGeometry(.622,.709,12.489,48,1,true);
  const pos=flute.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const lift=i%49%3===1?.943:1;
    pos.setXYZ(i,lift*pos.getX(i),pos.getY(i),lift*pos.getZ(i));
  }
  onFace(g,f,flute.translate(x,8.355,out),m.shaft);
  lathe(f(x,0,out),[[.62,14.57],[.689,14.62],[.677,14.727],[.596,14.772],
    [.652,15.23],[.86,15.622],[.867,15.766]],m.shaft,10);
  // Two staggered rows of acanthus leaves curl out from the bell.
  for(let row=0;row<2;row++) for(let i=-3;i<=2;i++) {
    const a=(i+(row?.5:0))*Math.PI/4;
    const frond=turn(f,x,out,a), y=14.71+row*.28, r=.671+row*.081;
    const leaf=new THREE.PlaneGeometry(.39,.52,2,2);
    const v=leaf.attributes.position;
    for(let j=0;j<v.count;j++) {
      const t=1-Math.floor(j/3)/2, ridge=j%3===1;
      v.setXYZ(j,v.getX(j)*(.7+Math.sin(t*Math.PI)*.39),y+.52*t+(ridge?.135:0),
        r-.093+.17*t*t+(ridge?.066:0));
    }
    onFace(g,frond,leaf,m.light);
  }
  for (const s of signs) {
    relief(f,[[x+s*.32,15.21],[x+s*.82,15.35],[x+s*.897,15.707],[x+s*.24,15.71]],.615,.209,m.light);
    disc(f,x+s*.72,15.53,.858,.151,0,m.shaft,10);
  }
  box(f,x,15.846,out,1.925,.185,1.916,m.light);
  box(f,x,16.121,out,2.058,.372,2.026,m.stone);
}

// A separate pediment sits over the two smaller side doors. The glazed
// verticals and medallions continue behind the great order.
function smallDoor(k: PostOffice,f: Face,wide: boolean) {
  const {m,box,sheet,relief,g}=k;
  const h=wide?5.984:4.688,w=wide?1.372:1.155;
  box(f,0,(threshold+h)/2,-.552,2*w,h-threshold,.13,m.teak);
  for (const s of signs) {
    for(let j=0;j<4;j++) {
      const dy=(h-threshold)/4;
      box(f,s*w/2,threshold+dy*(j+.5),-.459,w-.19,dy-.18,.07,m.teak);
    }
    box(f,s*(w+.146),(h+.74)/2,-.19,.36,h-.74,.69,m.light);
    box(f,s*(w+.08),h-.37,.197,.21,.447,.167,m.shaft);
  }
  sheet(f,0,h-.317,-.398,2*w-.21,.439,m.pane);
  box(f,0,h+.074,-.105,2*w+1,.32,.81,m.light);
  const r=w+.646;
  relief(f,[[-r,h+.194],[r,h+.194],[0,h+.223+.455*r]],-.415,.622,m.stone);
  for(const s of signs) g.beam(f(s*r,h+.21,.244),f(0,h+.224+.455*r,.244),.148,m.light,.288);
  for(let i=0;i<5;i++) {
    const y=pavement+(threshold-pavement)*(i+1)/5;
    box(f,0,(pavement+y)/2,-.311+.26*(4-i),2*w+.77,y-pavement,.264,m.granite);
  }
}

function sashBay(k: PostOffice,f: Face,pitch: number,index: number,sideDoor: boolean) {
  const {m,box,sheet,disc}=k;
  const w=pitch-1.12;
  const base=(a: number,b: number) => box(f,0,(a+b)/2,-.864,pitch+.013,b-a,.542,m.stone);
  base(5.18,6.62);
  base(10.71,12.19);
  base(15.463,16.616);
  if (sideDoor) {
    smallDoor(k,f,false);
    for(const s of signs) box(f,s*(w/4+.763),2.71,-.856,w/2-1.473,5.05,.66,m.stone);
  } else {
    box(f,0,.751,-.575,pitch+.012,1.131,.815,m.granite);
    box(f,0,1.47,-.445,pitch+.011,.348,.894,m.light);
    // Iron air grilles at the low basement lights.
    sheet(f,0,.843,-.156,w*.67,.615,m.metal);
    for(let i=0;i<4;i++) sheet(f,0,.641+i*.136,-.123,w*.66,.033,m.granite);
  }
  for (let level=sideDoor?1:0;level<3;level++) {
    const bottom=[1.604,6.564,12.128][level],top=[5.206,10.773,15.489][level];
    const h=top-bottom,y=(top+bottom)/2,open=level===1;
    const pane=open?m.glass:(index*7+level)%5===1?m.lit:m.pane;
    sheet(f,0,y,-.836,w+.062,h,pane);
    // Carry depth through the clear public floor. The dark upper and
    // basement sashes only need the exposed faces of their narrow bars.
    for(const s of signs) {
      box(f,s*(w/2-.024),y,-.752,.117,h+.011,.266,m.metal);
      if(open) box(f,s*w*.251,y,-.75,.082,h+.029,.15,m.metal);
      else sheet(f,s*w*.251,y,-.675,.082,h+.029,m.metal);
    }
    for(const v of [bottom+.056,top-.933,top-.042]) {
      if(open) box(f,0,v,-.725,w+.025,.101,.16,m.metal);
      else sheet(f,0,v,-.645,w+.025,.101,m.metal);
    }
  }
  for (let band=0;band<2;band++) {
    const y=band?11.43:5.898;
    box(f,0,y,-.49,w,1.347,.244,m.copper);
    box(f,0,y,-.345,w-.147,1.018,.121,m.aqua);
    for(const s of signs) {
      box(f,0,y+s*.584,-.27,w+.063,.076,.148,m.metal);
      sheet(f,s*w*.448,y,-.275,.062,.853,m.light);
    }
    if (!band && !sideDoor) {
      disc(f,0,y,-.215,.472,.134,m.shaft);
      disc(f,0,y,-.139,.384,0,m.copper);
      disc(f,0,y,-.131,.291,0,m.aqua);
    }
  }
  // The fourth floor is recessed behind a walkable open loggia.
  box(f,0,18.638,-2.027,pitch+.018,3.67,.33,m.stone);
  sheet(f,0,18.62,-1.855,w-.74,2.312,index%3?m.pane:m.lit);
  for(const s of signs) sheet(f,s*(w-.74)*.168,18.621,-1.829,.076,2.348,m.metal);
  box(f,0,17.189,.236,pitch+.019,.428,.609,m.stone);
  box(f,0,17.435,.236,pitch+.024,.099,.719,m.light);
  box(f,0,20.014,-.931,.3,.143,.291,m.metal);
  box(f,0,19.921,-.931,.208,.093,.196,m.lamp);
}

function rusticated(k: PostOffice,f: Face,w: number) {
  const {box,sheet,m}=k;
  box(f,0,10.47,-.365,w,20.576,.808,m.stone);
  box(f,0,1.027,.12,w+.047,1.71,.45,m.granite);
  box(f,0,1.948,.114,w+.106,.179,.547,m.light);
  for(let n=0;n<21;n++) sheet(f,0,2.23+n*.651,.05,w-.007,.046,m.granite);
  for(const s of signs) {
    box(f,s*(w/2-.298),8.926,.095,.621,13.937,.312,m.stone);
    for(let i=0;i<20;i++) sheet(f,s*(w/2-.295),2.276+.676*i,.253,.619,.056,m.granite);
  }
  for (const [y,h] of [[14,2.471],[18.63,2.04]]) {
    sheet(f,0,y,.063,1.741,h,m.pane);
    for(const s of signs) box(f,s*.935,y,.138,.152,h+.14,.221,m.shaft);
    box(f,0,y-h/2,.121,2.164,.181,.33,m.light);
    box(f,0,y+h/2,.115,2.284,.23,.347,m.light);
    sheet(f,0,y,.073,.076,h,m.aqua);
  }
}

export function streetFronts(k: PostOffice) {
  const {ring,box,m,sheet,disc,relief,lathe}=k;
  for (const south of [true,false]) {
    const i=south?6:1,j=south?5:0;
    const face=front(ring[i],ring[j]), span=length(ring[i],ring[j]);
    const ends=south?4.61:4.015, bays=south?12:7, pitch=(span-2*ends)/bays;
    for(const s of signs) rusticated(k,turn(face,s*(span-ends)/2,0),ends+.016);
    for(let b=0;b<=bays;b++) {
      const x=(b-bays/2)*pitch;
      box(face,x,8.411,-.761,1.162,16.459,.877,m.stone);
      box(face,x,18.649,.13,1.147,3.319,.852,m.stone);
      box(face,x,19.954,.161,1.498,.264,1.066,m.light);
      if (b && b<bays) giantOrder(k,face,x);
      if (b<bays) sashBay(k,turn(face,x+pitch/2,0),pitch,b,south?b===bays-1:b===0);
    }
  }
  const end=front(ring[2],ring[1]),w=length(ring[2],ring[1]);
  for (const s of signs) {
    giantOrder(k,end,s*3.485);
    rusticated(k,turn(end,s*(w/4+1.992),0),w/2-3.957);
    lathe(end(s*4.166,16.958,.392),[[.671,0],[.672,.24],[.533,.399],[.696,.521],[.702,.892],
      [.536,1.042],[.552,1.154],[.292,1.321],[.099,1.815],[.056,1.864]],m.stone);
  }
  box(end,0,8.832,-.933,8.26,17.304,.667,m.stone);
  smallDoor(k,end,true);
  sheet(end,0,11.615,-.577,5.04,4.6,m.pane);
  disc(end,0,13.194,-.562,2.512,0,m.pane,28);
  box(end,0,10.219,-.396,5.056,1.021,.227,m.aqua);
  for(const s of signs) {
    sheet(end,s*1.269,11.47,-.529,.153,4.108,m.copper);
    box(end,s*2.397,10.27,-.371,.192,6.196,.37,m.shaft);
  }
  box(end,0,19.689,-.343,w,5.379,.921,m.stone);
  sheet(end,0,19.512,.138,5.323,1.85,m.pane);
  for(const s of signs) box(end,s*.945,19.57,.194,.357,2.19,.357,m.light);
  box(end,0,22.345,-.448,w+.318,.276,1.714,m.light);
  relief(end,[[-w/2,22.48],[w/2,22.48],[0,23.916]],-1.066,1.033,m.stone);

  for(let i=0;i<ring.length;i++) {
    if (i===5) continue; // party wall
    const j=i===0?6:i-1;
    const f=front(ring[i],ring[j]),span=length(ring[i],ring[j]);
    const rear=i===3||i===4;
    for(const [y,h,d] of [[trading,.168,.38],[offices,.144,.334],[15.988,.34,1.44],[16.232,.16,1.741],
      [16.501,.332,1.677],[quarters-.175,.315,2.238],[20.172,.285,1.085],[20.642,.486,1.46],[terrace-.298,.601,1.936]]) {
      if(!rear && (y===trading||y===offices)) continue;
      box(f,0,y,-.021,span+(i===6||i===4?.014:.33),h,d,rear||h<.314?m.light:m.stone);
    }
    if(rear) continue;
    const n=Math.round(span/.791);
    for(let c=0;c<n;c++) {
      const u=span*((c+.5)/n-.5);
      for(const [y,d] of [[20.344,.738],[16.649,.91]]) {
        // A dentil is bedded into the cornice at the top and rear.
        const tooth=new THREE.BoxGeometry(.212,.183,.318);
        const ix=tooth.index!.array;
        tooth.setIndex([...ix.slice(0,12),...ix.slice(18,30)]);
        onFace(k.g,f,tooth.translate(u,y,d),m.light);
      }
    }
  }
}

