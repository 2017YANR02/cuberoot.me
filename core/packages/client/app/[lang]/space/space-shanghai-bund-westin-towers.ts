import { doorWidth, northDoor, stairCut } from './space-shanghai-bund-westin-core';
import { front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import {
  back, both, bridgeNorth, bridgeSouth, bridgeX, floorPitch, insideEdge, low, northEnd,
  outerFront, pi, podium, roof, roomRow, rows, southEnd, west, type Westin,
} from './space-shanghai-bund-westin-kit';

// The street ends are split down the middle. Half of each end turns
// towards the door, leaving a narrow, deeply recessed vertical slot.
function wing(end: number): Plan {
  const d = Math.sign(end);
  return [[outerFront,end],[back,end],[back,d*insideEdge],[-22.25,d*insideEdge],
    [-25.48,d*31],[-21.5,d*31],[-21.5,d*32.05],[outerFront,d*32.05]];
}

function windows(k: Westin, f: Face, width: number, count: number, start: number, seed: number,
  studio: boolean) {
  const { m, rect, sheet } = k;
  const bay = width/count, aperture = bay*.659;
  const pier = bay-aperture, base = low+floorPitch*start;
  // Tall jambs and continuous floor beams form real 220 mm deep reveals.
  // The room windows share the outer wall with their opaque neighbours.
  for (let i=0; i<=count; i++) {
    const edge = i===0 || i===count;
    const u = (i-count/2)*bay + (i===0 ? pier/4 : i===count ? -pier/4 : 0);
    rect(m.stone,f,u,(base+roof)/2,-.2,edge ? pier/2 : pier,roof-base,.4);
  }
  for (let j=start; j<=rows; j++) {
    const y = low+floorPitch*j;
    const b = j===start ? y : y-.63, t = j===rows ? y : y+.51;
    rect(m.stone,f,0,(b+t)/2,-.204,width-.016,t-b,.424);
    if (j===rows) break;
    for (let i=0; i<count; i++) {
      const u = (i+.5-count/2)*bay, l = u-aperture/2, r = u+aperture/2;
      const b = y+.509, t = y+floorPitch-.629;
      const open = studio && j===roomRow && i>=2 && i<=3;
      sheet(open ? m.glass : m.guest,f,l-.006,r+.006,b,t,-.223,seed+i,j+1);
      // Narrow side lights stop at a transom below the lintel.
      sheet(m.bronze,f,l,r,t-.322,t-.245,-.185);
      for (const s of both) {
        const x=u+s*aperture*.307;
        if (j<7 || open || s===1) sheet(m.bronze,f,x-.028,x+.028,b,t-.32,-.196);
        if (open) {
          rect(m.steel,f,x,(b+t-.32)/2,-.201,.052,t-b-.32,.073);
          rect(m.bronze,f,u+s*aperture/2,(b+t)/2,-.273,.108,t-b,.238);
        }
      }
      if (open) {
        rect(m.bronze,f,u,t-.28,-.25,aperture,.081,.177);
        rect(m.ivory,f,u,b+.034,-.425,aperture+.135,.077,.429);
        rect(m.steel,f,u,y+1.023,-.354,aperture+.034,.041,.047);
      }
    }
  }
}

function shopfront(k: Westin, f: Face, width: number, count: number) {
  const { m, rect, sheet } = k;
  const bay = width/count;
  rect(m.stone,f,0,8.85,-.84,width,17.81,.78);
  for (const [b,t] of [[.36,5.68],[7.24,11.53],[13,16.1]]) {
    sheet(m.shop,f,-width/2,width/2,b,t,-.263,3,b,Math.ceil(width/1.55));
    for (let i=1;i<count*4;i++) {
      const u=(i/4-count/2)*bay;
      if (i%4) sheet(m.bronze,f,u-.036,u+.036,b,t,-.137);
    }
    rect(m.steel,f,0,t-.195,-.18,width-.038,.088,.186);
  }
  for (let i=0;i<=count;i++) {
    const w = i===0 || i===count ? .61 : .98;
    const u=(i-count/2)*bay+(i===0?w/2:i===count?-w/2:0);
    rect(m.stone,f,u,8.88,-.18,w,17.85,.492);
    for (const h of [.4,1.11,1.75,3.67]) rect(m.black,f,u,h,-.155,w+.036,h<1?.23:.084,.469);
  }
  for (const [b,t] of [[0,.36],[5.67,7.25],[11.52,13.01],[16.09,low]]) {
    rect(m.stone,f,0,(b+t)/2,-.236,width-.009,t-b,.54);
    rect(m.steel,f,0,t-.082,.046,width,.142,.194);
    if (b>0) rect(m.trim,f,0,b+.213,.01,width+.026,.432,.457);
  }
}

function crown(k: Westin, end: number, footprint: Plan) {
  const { m, box, drum, slab, rect, sheet, sign } = k;
  const z=(end+Math.sign(end)*insideEdge)/2, d=Math.sign(end);
  slab(m.inset,footprint,roof-.114,.462);
  sides(footprint,(a,b,_,w) => {
    const f=front(a,b);
    const inner = Math.abs(a[1])<=31 && Math.abs(b[1])<=31 && w>10 && w<14;
    const h=inner?2.21:1.04;
    rect(m.stone,f,0,roof+h*.5,-.146,w,h,.314);
    rect(m.steel,f,0,roof+h,-.131,w+.018,.103,.413);
    if (inner) sign(m.flame,f,'WESTIN',[0,roof+1.033,.04],8.54,1.326);
    if (w>40) {
      for (const s of both) {
        const p=f(s*(w/2-.613),roof+1.195,-.14);
        drum(m.flame,...p,.097,.384,.131,8);
      }
    }
  });
  // The inset lantern storey leaves a roof walk around the four sides.
  const upper: Plan=[[-20.6,z-9.6],[19.2,z-9.6],[19.2,z+9.6],[-20.6,z+9.6]];
  slab(m.stone,upper,roof+.341,4.522);
  sides(upper,(a,b,_,w) => {
    const f=front(a,b), count=Math.round(w/2.12);
    sheet(m.shop,f,-w/2,w/2,roof+1.15,roof+3.736,.022,6,24,count);
    for (let i=0;i<=count;i++) rect(m.trim,f,(i/count-.5)*w,roof+2.44,.106,.185,2.6,.207);
    rect(m.steel,f,0,roof+4.089,0,w+.151,.139,.34);
    rect(m.trim,f,0,roof+4.846,0,w+.328,.198,.476);
    if (w>30 && Math.sign(f(0,0,1)[2]-f(0,0)[2])===d)
      sign(m.flame,f,'WESTIN',[0,roof+4.962,.308],9.13,1.512);
  });
  box(m.inset,-2.25,roof+5.534,z,17.59,1.492,8.72);
  box(m.trim,-2.25,roof+6.304,z,17.894,.149,9.098);
  for (const s of both) {
    box(m.steel,12.59,roof+5.468,z+s*4.68,6.5,1.333,5.5);
    for (let j=0;j<2;j++) {
      const x=11.1+j*3;
      drum(m.bronze,x,roof+6.23,z+s*4.68,1.228,.254,1.228,16);
      drum(m.inset,x,roof+6.374,z+s*4.68,1.017,.127,1.09,16);
      for (let i=0;i<4;i++) box(m.steel,x,roof+6.462+.011*i,z+s*4.68,2.3,.047,.045,pi*i/4);
    }
    box(m.steel,-3.72,roof+5.317,z+s*6.594,22.27,.967,.924);
    for (let i=0;i<6;i++) box(m.inset,-14.32+4.14*i,roof+5.303,z+s*6.594,.129,1.094,1.11);
  }
}

export function hotelTowers(k: Westin) {
  const { m, box, rect, sheet, span, slab, drum }=k;
  let cell=1;
  for (const end of [northEnd,southEnd]) {
    const footprint=wing(end);
    sides(footprint,(a,b,_,w)=>{
      const f=front(a,b);
      if (w<6) {
        rect(m.inset,f,0,roof/2,-.081,w,roof,.192);
        if (w<1.5) {
          sheet(m.shop,f,-w/2,w/2,1,roof-.1,.023,cell,0,1,23);
          for (let i=1;i<23;i++) rect(m.steel,f,0,3.53*i,.106,w,.111,.19);
        }
        return;
      }
      const outer=a[1]===end && b[1]===end;
      const court=Math.abs(a[1])===insideEdge && Math.abs(b[1])===insideEdge;
      const long=w>40;
      const bays=long?13:w>20?6:3;
      windows(k,f,w,bays,court?1:0,cell,outer && end===northEnd);
      cell+=bays+3;
      if (court) {
        rect(m.stone,f,0,(podium+low+floorPitch)/2,-.207,w,.17,.46);
      } else if (a[0]===back && b[0]===back) {
        // A short section of each east wall is enclosed by the shared podium.
        const join=end<0 ? bridgeNorth : bridgeSouth;
        const s=Math.sign(end);
        const side=localFace(back,(end+join)/2,-pi/2);
        shopfront(k,side,Math.abs(end-join),2);
        const cap=localFace((back+bridgeX)/2,join,s<0?pi:0);
        rect(m.ivory,cap,0,podium/2,-.812,bridgeX-back,podium,.207);
        for (let i=0;i<4;i++) {
          rect(m.stone,cap,0,.68+5.31*i,-.24,bridgeX-back,1.37,.38);
          sheet(m.shop,cap,-3.825,3.825,1.353+5.31*i,5.323+5.31*i,-.29,12,i,4);
          for(const b of both) rect(m.stone,cap,b*3.53,2.655+5.31*i,-.335,.589,5.32,.627);
        }
        rect(m.stone,cap,0,podium+.375,-.214,bridgeX-back,.75,.423);
        // Return into the guest tower just above the first podium cladding.
        const infill=localFace(back,(s*insideEdge+join)/2,-pi/2);
        rect(m.stone,infill,0,low/2,-.21,Math.abs(join)-insideEdge,low,.421);
      } else {
        shopfront(k,f,w,long?7:2);
      }
    });
    // A short strip below the first room floor belongs to the fourth
    // gallery. Stop the slab at its back wall, clear of that corridor.
    const soffit: Plan=footprint.map(([x,z])=>[x,Math.sign(z)*Math.max(20.713,Math.abs(z))]);
    slab(m.stone,soffit,low-.164,.158,end===northEnd?[stairCut]:undefined);
    crown(k,end,footprint);
    // Close off service spaces behind the street bays without closing
    // the shared central lobby or its upper galleries.
    const s=Math.sign(end);
    if (s>0) box(m.ivory,2.32,podium/2,20.52,45.882,podium,.41);
    else {
      const l=northDoor-doorWidth/2,r=northDoor+doorWidth/2;
      span(m.ivory,-20.621,l,0,podium,-20.725,-20.315);
      span(m.ivory,r,25.261,0,podium,-20.725,-20.315);
      span(m.ivory,l,r,0,14.912,-20.725,-20.315);
      span(m.ivory,l,r,17.51,podium,-20.725,-20.315);
      for (const d of both) box(m.walnut,northDoor+d*(doorWidth/2+.063),16.255,-20.26,.156,2.514,.146);
      box(m.walnut,northDoor,17.591,-20.26,doorWidth+.298,.175,.15);
      box(m.lamp,northDoor,17.716,-20.234,1.264,.095,.128);
    }
    for (const x of [-14.1,6.7,17.85]) {
      if (s>0 && x<0) continue;
      box(m.walnut,x,2.14,20.195*s,4.12,4.285,.289);
      box(m.bronze,x,2.056,20.016*s,3.625,3.987,.157);
      for (const q of both) {
        box(m.steel,x+q*.844,1.954,19.917*s,1.642,3.86,.077);
        box(m.gold,x+q*.142,1.17,19.81*s,.042,.683,.072);
      }
      box(m.lamp,x,4.019,19.904*s,3.47,.065,.069);
    }
    for (let i=0;i<3;i++) {
      const h=5+5*i;
      for (const x of [-15.25,-5.5,4.25,14]) {
        if (i===2 && x===14 && s<0) continue;
        box(m.walnut,x,h+1.624,s*20.235,5.51,3.246,.212);
        box(m.shop,x,h+1.54,s*20.074,4.91,3.054,.185);
        box(m.lamp,x,h+3.361,s*20.194,5.604,.066,.098);
      }
    }
    span(m.trim,24.96,25.104,0,podium,Math.min(20.5*s,18.85*s),Math.max(20.5*s,18.85*s));
    // Corner pilasters frame the two portico ends.
    rect(m.stone,west,s*18.34,10.615,20.952,1.04,21.25,2.751);
    rect(m.ivory,west,s*19.637,podium/2,19.73,1.813,podium,.257);
    for(const h of [.37,1.3,1.84,3.665]) rect(m.black,west,s*18.34,h,20.962,1.095,.121,2.794);
    drum(m.lamp,-23.819,5.53,s*24.59,.779,.18,.712,16);
  }
}
