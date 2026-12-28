import * as THREE from 'three';
import {
  front, length, localFace, onFace, planPoint, type Face, type Plan,
} from './space-shanghai-block';
import {
  apron, eaves, half, hands, joint, lobby, pi, pitch, podium, span, stair, turn, wing, xy, yPlan, type Hotel, type Mat,
} from './space-shanghai-bund-ocean-hotel-kit';

// Four round, horizontal-louvred openings above each bank of paired
// windows. The white cheeks and brass rims have actual reveals.
function portholes(k: Hotel, f: Face) {
  const {m,g,solid}=k;
  const sheet=new THREE.Shape();
  const lo=lobby+7.4, hi=podium-.85, y=lobby+9.24, r=1.32;
  sheet.moveTo(-span/2,lo); sheet.lineTo(span/2,lo); sheet.lineTo(span/2,hi);
  sheet.lineTo(-span/2,hi); sheet.closePath();
  for (let i=0;i<4;i++) {
    const x=(i-1.5)*pitch;
    const hole=new THREE.Path();
    hole.absarc(x,y,r,0,2*pi,true); sheet.holes.push(hole);
    onFace(g,f,new THREE.CircleGeometry(r+.031,24).translate(x,y,-.26),m.panes);
    onFace(g,f,new THREE.RingGeometry(r-.029,r+.066,24).translate(x,y,.03),m.copper);
    for (let j=-5;j<=5;j++) {
      const z=.218*j, w=2*Math.sqrt(r*r-z*z);
      solid(f,m.steel,x,y+z,-.047,w,.046,.154);
    }
    solid(f,m.trim,x,y,.024,.151,2*r,.139);
    for (let j=-4;j<=4;j++) k.plane(f,m.dark,x-.026,x+.026,y+j*.245-.025,y+j*.245+.025,.095);
  }
  const shell=new THREE.ExtrudeGeometry(sheet,{depth:.257,bevelEnabled:false,curveSegments:12});
  onFace(g,f,shell.translate(0,0,-.245),m.ivory);
}

function base(k: Hotel) {
  const {m,g,plane,solid}=k;
  g.extrude({points:yPlan},0,lobby,m.marble);
  g.extrude({points:yPlan},lobby+7.29,.11,m.cream);
  g.extrude({points:yPlan},podium-.23,.23,m.steel);
  for (const i of [0,1,3,7,9]) {
    const a=yPlan[i],b=yPlan[(i+1)%yPlan.length],w=length(a,b),f=front(a,b);
    // The masked ends of the podium continue behind the guest wings.
    solid(f,m.ivory,0,podium/2,-.161,w,podium,.307);
    const n=Math.round(w/3.9);
    for (let j=0;j<n;j++) {
      const x=w*((j+.5)/n-.5);
      for (let h=0;h<3;h++) {
        const lo=lobby+1.08+h*3.63;
        plane(f,h===2 ? m.air : m.azure,x-1.424,x+1.424,lo,lo+2.24,.014,i*10+j,h,2);
        solid(f,m.trim,x,lo-.078,.086,3.11,.129,.224);
      }
    }
    solid(f,m.trim,0,podium-.254,-.026,w,.498,.473);
  }
  for (const s of hands) {
    const f=wing(s), t=turn(f,s*span/2,0);
    portholes(k,t);
    for (let j=0;j<4;j++) {
      const x=pitch*(j-1.5);
      for (const [lo,hi] of [[0,.48],[3.09,4.08],[6.79,7.4]]) {
        solid(t,m.ivory,x,lobby+(lo+hi)/2,-.111,pitch-.043,hi-lo,.233);
      }
      for (const [lo,hi] of [[.48,3.09],[4.08,6.79]]) {
        plane(t,m.clear,x-pitch/2,x+pitch/2,lobby+lo,lobby+hi,-.141);
        for (const d of [-1,0,1])
          solid(t,d===0 ? m.trim : m.dark,x+d*.962,lobby+(lo+hi)/2,-.118,d===0?.159:.069,hi-lo,.185);
        solid(t,m.dark,x,lobby+lo+.347,-.099,3.68,.065,.131);
        solid(t,m.dark,x,lobby+hi-.435,-.099,3.67,.065,.13);
        solid(t,m.trim,x,lobby+lo-.029,-.146,pitch-.037,.096,.557);
      }
      solid(t,m.cove,x,lobby+3.917,.064,3.491,.047,.084);
    }
    for (let j=0;j<5;j++)
      solid(t,m.trim,(j-2)*pitch,lobby+5.678,-.03,.38,11.35,.53);
    solid(t,m.ivory,0,podium-.425,-.112,span,.85,.274);
    solid(f,m.ivory,s*(span+stair/2),podium/2,-.151,stair,podium,.298);
    plane(f,m.azure,s*(span+stair/2)-.54,s*(span+stair/2)+.54,lobby+.1,podium,.007,0,0,1,5);
    solid(f,m.trim,s*(span+stair)/2,podium-.185,-.041,span+stair,.413,.676);
    solid(f,m.cove,s*span/2,podium-.426,.204,span,.076,.084);
  }
}

// The sign font has 洋宾馆, but not the first character. Draw the two
// strokes of the lid, the legs of 元 and the sweeping walk radical.
function yuan(k: Hotel, f: Face, x: number, y: number, z: number, scale: number, mat: Mat) {
  const strokes = [
    [[-.126,.422],[.392,.446]], [[-.193,.21],[.46,.232]],
    [[.021,.202],[-.011,-.014],[-.071,-.123],[-.204,-.221]],
    [[.232,.212],[.185,-.154],[.204,-.217],[.39,-.214],[.441,-.147],[.443,-.049]],
    [[-.444,.446],[-.283,.314]], [[-.501,.102],[-.312,.116],[-.328,-.233],[-.455,-.316]],
    [[-.431,-.291],[-.33,-.266],[-.136,-.323],[.103,-.397],[.46,-.4],[.53,-.371]],
  ];
  for (const line of strokes)
    k.parts(mat).chain(line.map(([u,h])=>f(x+scale*u,y+scale*h,z+.049*scale)),.093*scale,6);
}

function lettering(k: Hotel, f: Face, z: number) {
  const {m,sign,solid}=k;
  const y=8.224;
  for (const [i,c] of [...'洋宾馆'].entries()) sign(f,c,[(i-.5)*1.809,y,z],1.24,.99,m.cove,.082);
  yuan(k,f,-2.7135,y,z,1.036,m.cove);
  sign(f,'OCEAN  HOTEL',[0,7.461,z-.006],4.57,.363,m.cove,.067);

  // In the night view the neon hotel name spans the two parapets,
  // flanking the paired observation lifts. The canopy sign is white.
  const roof=eaves+1.193;
  yuan(k,wing(-1),-10.679,roof,.411,2.674,m.neon);
  for (const [i,c] of [...'洋宾馆'].entries()) {
    const s=i===0 ? -1 : 1;
    sign(wing(s),c,[[-1.873,1.873,10.679][i],roof,.431],2.976,2.419,m.neon,.189);
  }
  for (const s of hands) for (const u of [1.873,10.679])
    for (const h of [.772,1.734]) solid(wing(s),m.steel,s*u,eaves+h,.213,1.132,.069,.45);
}

function portico(k: Hotel) {
  const {m,plane,solid,disc,sign,parts}=k;
  const f=localFace(0,joint,0);
  const w=10.64, d=13.66;
  // The canopy projects clear of the main drip line. Its fluted fascia
  // sits on four stone posts, enclosing a deep illuminated coffer grid.
  solid(f,m.ivory,0,7.978,d/2,w,2.34,d);
  solid(f,m.trim,0,9.194,d/2,w+.19,.197,d+.19);
  solid(f,m.dark,0,9.312,d/2,w+.29,.057,d+.29);
  solid(f,m.cove,0,8.995,d+.076,w+.074,.085,.142);
  solid(f,m.cove,0,6.983,d+.065,w+.11,.082,.157);
  for (const s of hands) {
    solid(f,m.cove,s*(w/2+.022),6.988,d/2,.131,.074,d-.11);
    solid(f,m.cove,s*(w/2+.047),8.99,d/2,.126,.091,d-.11);
    for (const z of [.49,d-.778]) {
      solid(f,m.ivory,s*4.695,(lobby+6.84)/2,z,1.138,6.84-lobby,1.221);
      solid(f,m.paving,s*4.695,(apron+lobby+.911)/2,z,1.184,lobby-apron+.911,1.284);
      solid(f,m.copper,s*4.695,lobby+.923,z,1.192,.033,1.292);
    }
    solid(f,m.trim,s*4.657,6.723,d/2,1.328,.216,d-.062);
  }
  lettering(k,f,d+.06);
  solid(f,m.steel,0,9.353,d/2,w-.247,.044,d-.171);
  for (let i=-4;i<=4;i++) solid(f,m.dark,i*1.115,9.387,d/2,.041,.032,d-.192);
  solid(f,m.dark,0,6.738,d/2,8.04,.187,d-.167);
  solid(f,m.opal,0,6.642,d/2,7.804,.048,d-.51);
  for (let i=-4;i<=4;i++)
    solid(f,m.walnut,.969*i,6.528,d/2,.128,.228,d-.394);
  for (let i=0;i<=14;i++)
    solid(f,m.copper,0,6.478,.231+(d-.462)*i/14,7.883,.192,.114);
  // Three 140 mm risers with a level landing under the glass doors.
  solid(f,m.paving,0,(lobby+apron)/2,(d-.8685)/2,10.843,lobby-apron,d-.8685);
  for (let j=0;j<3;j++) {
    const z=d-.679+j*.379,y=lobby-.14*j;
    solid(f,m.paving,0,(y+apron)/2,z,8.17,y-apron,.379);
    solid(f,m.copper,0,y-.033,z+.187,8.152,.018,.029);
  }
  // The glazing on either side of the open centre is stationary.
  for (const s of hands) {
    solid(f,m.ivory,s*4.783,lobby+3.642,-.23,1.64,7.284,.4);
    plane(f,m.clear,s*2.675-1.389,s*2.675+1.389,lobby,lobby+2.765,.055);
    solid(f,m.copper,s*1.292,lobby+1.393,.066,.126,2.783,.136);
    solid(f,m.copper,s*3.224,lobby+1.393,.044,.088,2.786,.128);
    solid(f,m.dark,s*3.837,lobby+1.421,.049,.226,2.846,.174);
    const angles=Array.from({length:11},(_,i)=>s*(.776+i*(pi-1.552)/10));
    const at=(a: number,y: number)=>f(1.72*Math.sin(a),y,1.72*Math.cos(a));
    for (let i=0;i<10;i++) {
      const a=angles[i],b=angles[i+1];
      parts(m.clear).quad(at(a,lobby),at(a,3.22),at(b,3.22),at(b,lobby));
    }
    for (const h of [lobby+.07,3.16]) parts(m.copper).chain(angles.map(a=>at(a,h)),.062);
    for (const a of [angles[0],angles[5],angles[10]]) parts(m.copper).strut(at(a,lobby),at(a,3.26),.089);
    solid(f,m.copper,s*1.427,lobby+1.089,1.138,.061,.74,.067);
    for (const h of [.833,1.357])
      parts(m.copper).strut(at(.898*s,lobby+h),f(s*1.427,lobby+h,1.138),.044);
  }
  disc(f,m.copper,0,3.317,0,1.812,.227,1.812,32);
  disc(f,m.opal,0,3.201,0,1.549,.018,1.549,32);
  solid(f,m.copper,0,3.318,-.014,7.985,.263,.339);
  plane(f,m.clear,-4.217,4.217,3.411,6.908,-.158);
  for (const h of [4.711,4.968,5.224,6.286]) solid(f,m.copper,0,h,-.121,8.065,.072,.127);
  for (let i=-3;i<=3;i++) solid(f,m.dark,i*1.127,5.062,-.175,.052,3.42,.125);
  solid(f,m.ivory,0,(podium+6.821)/2,-.12,2*half,podium-6.821,.332);
  solid(f,m.dark,-4.69,lobby+1.915,1.118,.671,.402,.064);
  sign(f,'1171',[-4.69,lobby+1.913,1.165],.534,.178,m.opal,.021);
  k.light(f(0,3.096,0),1.33);
}

// Level landings between the canopy columns allow an uninterrupted
// route around the three front steps. The handrails follow the slope.
function approach(k: Hotel, s: number) {
  const {m,parts,disc,solid}=k;
  const f=localFace(0,joint,0);
  const a=4.56, b=7.4, c=15.78, end=apron+.004, low=apron-.043;
  const l=s===1 ? 5.4215 : -7.495, r=s===1 ? 7.495 : -5.4215;
  const bin=parts(m.paving);
  solid(f,m.paving,(l+r)/2,(lobby+low)/2,(a+b)/2,r-l,lobby-low,b-a);
  const A=f(l,lobby,b), B=f(r,lobby,b), C=f(r,end,c), D=f(l,end,c);
  const E=f(l,low,b), F=f(r,low,b), G=f(r,low,c), H=f(l,low,c);
  bin.quad(D,C,B,A);
  bin.quad(E,F,G,H);
  bin.quad(H,G,C,D);
  bin.quad(G,F,B,C);
  bin.quad(E,H,D,A);
  for (const h of [.429,.893])
    parts(m.steel).chain([f(s*7.39,lobby+h,a), f(s*7.39,lobby+h,b), f(s*7.39,end+h,c)],.058,6);
  for (const v of [a,b,b+2.095,b+4.19,b+6.285,c]) {
    const y=lobby+(end-lobby)*Math.max(0,(v-b)/(c-b));
    disc(f,m.steel,s*7.39,y+.443,v,.046,.899,.046,8);
  }
}

function cycad(k: Hotel,f: Face,x: number,y: number,z: number) {
  const {m,disc,parts}=k;
  disc(f,m.walnut,x,y+.237,z,.22,.467,.337,12);
  disc(f,m.copper,x,y+.461,z,.347,.064,.347,12);
  disc(f,m.dark,x,y+.494,z,.321,.026,.321,12);
  disc(f,m.walnut,x,y+.686,z,.096,.391,.075,8);
  for (let i=0;i<28;i++) {
    const a=2.4*i,t=i/28;
    const leaf=turn(f,x,z,a);
    const joint=leaf(0,y+.745,0),tip=leaf(0,y+.821+.974*t,.82-.55*t);
    const l=leaf(-.087,y+1.149+.391*t,.361-.12*t);
    const r=leaf(.087,y+1.149+.391*t,.361-.12*t);
    parts(m.leaf).triangle(joint,l,tip); parts(m.leaf).triangle(joint,tip,r);
  }
}

function court(k: Hotel) {
  const {m,g,solid,disc,oval}=k;
  const plan: Plan = [
    [-half,joint],[half,joint],planPoint(wing(1),span+stair),[27.5,19.4],[27.5,38.7],
    [12.4,52.3],[2.6,58.8],[-10.7,54.75],[-19.4,36.6],planPoint(wing(-1),-span-stair),
  ];
  g.extrude({points:plan},0,apron,m.paving);
  for (const s of hands) {
    const t=wing(s);
    solid(t,m.black,s*10.4,apron+.229,.97,8.89,.469,1.868);
    solid(t,m.leaf,s*10.4,apron+.686,1.035,8.581,.556,1.613);
    for (let i=0;i<15;i++) oval(t,m.leaf,s*(6.432+i*.565),apron+.926,1.012,.429,.297,.722);
    cycad(k,xy,s*3.293,lobby,joint+3.92);
    cycad(k,xy,s*3.718,lobby,joint+10.831);
    approach(k,s);
    for (const x of [5.69,9.2,13.03,16.77,20.5]) {
      if (s<0 && x>13.1) continue;
      solid(xy,m.trim,s*x,apron+.009,26.09,3.08,.016,.102);
      solid(xy,m.trim,s*x,apron+.009,31.63,3.08,.016,.102);
    }
  }
  // Low perimeter planters keep the swept path and front steps usable.
  for (const [x,z,yaw] of [[-12.7,39.8,-.479],[16.7,44.1,.84]] as const) {
    const f=localFace(x,z,yaw);
    solid(f,m.ivory,0,apron+.207,0,3.149,.42,11.23);
    solid(f,m.leaf,0,apron+.529,0,2.906,.439,11.031);
    for (const i of [-3.47,0,3.47]) {
      disc(f,m.walnut,0,apron+1.889,i,.126,3.15,.079,7);
      for (let j=0;j<8;j++) {
        const a=j*2.4;
        oval(f,m.leaf,Math.sin(a)*.62,apron+3.213+.266*Math.sin(i+j),i+.622*Math.cos(a),1.126,1.063,.961);
      }
      oval(f,m.leaf,0,apron+4.22,i,1.266,1.222,1.296,1);
    }
  }
}

export function arrival(k: Hotel) {
  base(k);
  court(k);
  portico(k);
}
