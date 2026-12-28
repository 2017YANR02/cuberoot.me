import { localFace, panel, type Face } from './space-shanghai-block';
import { crossing, gate, hall, quay, sides, south, yard, type Pier } from './space-shanghai-bund-qin-pier-kit';

const half=2.065;
const bridge = localFace(gate,south,Math.atan2(.765,28.43));

// Across, elevation and run are measured from the lower entrance to each flight.
// Both borders close over the stringer. There is no continuous ramp across the treads.
function flight(k:Pier,f:Face,from:number,to:number,low:number,high:number,n:number,split=false) {
  const {m,g,rod} = k;
  const pitch=(to-from)/n, rise=(high-low)/n;
  for (let j=0;j<n;j++) {
    const y=low+rise*(j+(rise>0?1:0));
    const v=from+j*pitch;
    panel(g,f,[2*half,.215,pitch+.003],[0,y-.1075,v+pitch/2],m.floor);
    rod(j%4===0?m.amber:m.silver,f(-half+.047,y+.003,v+.042),f(half-.047,y+.003,v+.042),.041,.01);
  }
  for (const s of split?[-1,0,1]:sides) {
    const u=s*(half-.052);
    if (s) rod(m.frame,f(s*half,low-.128,from),f(s*half,high-.128,to),.16,.396);
    rod(m.silver,f(u,low+1.03,from),f(u,high+1.03,to),.067,.067,7);
    rod(m.warm,f(u,low+.856,from),f(u,high+.856,to),.023);
    for (let i=0;i<n;i+=3) {
      const v=from+(i+.5)*pitch, y=low+rise*(i+.5);
      rod(m.frame,f(u,y-.059,v),f(u,y+1.036,v),.062);
    }
    if (s) k.parts(m.clear).quad(f(u,low+.133,from),f(u,high+.133,to),
      f(u,high+.956,to),f(u,low+.956,from));
  }
}

function approach(k:Pier) {
  const {m,box,rod,pane,rail,print} = k;
  const f=localFace(gate,0,0), landing=(hall+crossing)/2;
  flight(k,f,-1.94,2.22,hall,landing,13,true);
  box(m.floor,gate,landing-.129,2.942,2*half,.258,1.448);
  flight(k,f,3.664,7.824,landing,crossing,13,true);
  for (const s of [-1,0,1]) {
    const x=gate+s*(half-.052);
    rod(m.silver,[x,landing+1.03,2.22],[x,landing+1.03,3.664],.067,.067,7);
    rod(m.warm,[x,landing+.856,2.22],[x,landing+.856,3.664],.023);
    if (s) pane(m.clear,[x,2.22],[x,3.664],landing+.123,landing+.956);
  }
  box(m.floor,gate,crossing-.158,10.563,2*half,.316,5.481);
  // Back the stair soffit with a pair of staff-room partitions. The
  // public doors to ground level are set to either side in the curtain.
  for (const s of sides) {
    const x=gate+s*(half-.08);
    box(m.plaster,x,1.324,7.651,.155,2.068,10.816);
    box(m.ash,x,3.352,10.52,.155,2.014,5.202);
    box(m.frame,x,2.374,7.77,.279,4.198,.351);
    rail([x,crossing,7.845],[x,crossing,13.068],m.silver,1.065,1.86,true);
    const u=gate+s*4.866, a=gate+s*half;
    pane(m.clear,[u,south],[a,south],hall,6.928);
    box(m.frame,(u+a)/2,4.468,south,4.867-half,.193,.287);
    for (const dx of [half,half+1.409,4.868]) {
      box(m.frame,gate+s*dx,3.633,south,.142,6.732,.226);
    }
    box(m.frame,gate+s*1.596,1.221,2.863,.212,2.137,.222);
    for (let j=0;j<4;j++) {
      const v=8.19+j*1.348;
      rod(m.frame,[gate+s*1.487,hall,v],[gate+s*1.487,crossing-.106,v],.099);
    }
  }
  box(m.plaster,gate,1.338,2.391,4.027,2.096,.163);
  box(m.walnut,gate,2.331,south,4.086,4.082,.197);
  box(m.frame,gate,4.454,south,4.597,.347,.351);
  box(m.frame,gate,6.967,south,9.739,.205,.27);
  const sign=localFace(gate,-2.733,Math.PI);
  box(m.spandrel,gate,3.554,-2.653,4.476,.817,.142);
  for (const side of sides) rod(m.frame,[gate+side*1.612,3.918,-2.656],[gate+side*1.612,7.307,-2.656],.045);
  print(sign,m.opal,'上船',[-.861,3.549,.013],.84,.389);
  print(sign,m.paper,'Boarding',[.437,3.549,.013],1.213,.211);
  for (const s of sides) rod(m.amber,sign(1.61+.19*s,3.493,.013),sign(1.61,3.674,.013),.068);
  rod(m.amber,sign(1.61,3.348,.016),sign(1.61,3.665,.016),.063);
}

function span(k:Pier) {
  const {m,g,parts,rod} = k;
  const f=bridge, run=17.721, foot=run+5.312;
  const deck=(a:number,b:number,h:number)=>{
    panel(g,f,[half*2,.335,b-a],[0,h-.168,(a+b)/2],m.stone);
  };
  deck(.046,run,crossing);
  flight(k,f,run,foot,crossing,quay,16);
  deck(foot,25.834,quay);
  // The span follows way/991965604, crossing the road and the curving
  // ground-level riverside path before descending inside the last bay.
  for (const [start,end,lo,hi,n] of [[0,run,crossing,crossing,8],[run,foot,crossing,quay,3],[foot,25.832,quay,quay,2]]) {
    const slope=(hi-lo)/(end-start);
    for (const s of sides) {
      const edge=s*(half+.058);
      const p=(v:number,h:number,d=0)=>f(edge+s*d,h+lo+(v-start)*slope,v);
      parts(m.glass).quad(p(start,.246),p(end,.246),p(end,2.568),p(start,2.568),0,0,end-start,2.322);
      for (const [height,w,depth] of [[-.31,.244,.385],[.138,.126,.284],[2.623,.194,.184]]) {
        rod(m.frame,p(start,height),p(end,height),w,depth);
      }
      if (lo===hi) rod(m.silver,p(start,1.085,-.195),p(end,1.085,-.195),.058,.058,7);
      rod(m.warm,p(start,-.34,.13),p(end,-.34,.13),.045,.053);
      for (let i=0;i<n;i++) {
        const a=start+(end-start)*i/n, b=a+(end-start)/n;
        rod(m.frame,p(b,.031),p(b,2.664),.108);
        rod(m.silver,p(b,.168,.064),p(b,2.638,.064),.065,.06);
        if (i%2===0 && lo===hi) rod(m.silver,p(b,1.025),p(b,1.085,-.199),.045);
        if (i%4===1 || i%4===2) rod(m.silver,p(a,i%2 ? .258 : 2.519,.078),p(b,i%2 ? 2.519 : .258,.078),.086);
        if (s===1) {
          rod(m.frame,p(b,2.666,-4.378),p(b,2.666),.095,.171);
          if (i%2===1) rod(m.opal,p(b,2.563,-3.646),p(b,2.563,-.611),.074,.057);
        }
      }
    }
    const roof=(v:number,u:number)=>f(u,lo+slope*(v-start)+2.813,v);
    parts(m.roof).quad(roof(start,-2.342),roof(end,-2.342),roof(end,2.342),roof(start,2.342));
    parts(m.plaster).quad(roof(start,2.34),roof(end,2.34),roof(end,-2.34),roof(start,-2.34));
    for (const s of sides) rod(m.roof,roof(start,s*2.263),roof(end,s*2.263),.183,.137);
  }
  for (const [v,h] of [[2.141,crossing],[10.996,crossing],[17.721,crossing],[23.032,quay]]) {
    panel(g,f,[4.596,.294,.573],[0,h-.496,v],m.frame);
    for (const s of sides) {
      const u=s*1.673;
      panel(g,f,[.316,h-.585,.302],[u,(h-.585)/2,v],m.silver);
      panel(g,f,[.741,.294,.708],[u,.193,v],m.stone);
      rod(m.frame,f(u,h-1.319,v),f(u*.483,h-.63,v),.134);
    }
  }
}

function turn(k:Pier) {
  const {m,g,rail,rod,parts} = k;
  const f=bridge;
  // At the elbow the stair turns west to the service road. The other
  // opening stays on the raised apron and leads to the three pontoons.
  panel(g,f,[8.762,.341,4.134],[-2.316,quay-.17,27.895],m.stone);
  panel(g,f,[9.051,.183,4.351],[-2.316,quay+2.734,27.894],m.roof);
  for (const u of [-6.497,-2.178,2.039]) for (const v of [25.921,29.831]) {
    rod(m.frame,f(u,0,v),f(u,quay+2.735,v),.159);
  }
  for (const [a,b,v] of [[-6.55,-2.09,25.917],[-2.086,2.064,29.841]]) {
    parts(m.glass).quad(f(a,quay,v),f(b,quay,v),f(b,quay+2.714,v),f(a,quay+2.714,v));
    rail(f(a,quay,v),f(b,quay,v),m.silver,1.08,2.44,false);
  }
  rail(f(2.046,quay,25.827),f(2.046,quay,29.826));
  for (const u of [-4.438,-.036]) rod(m.warm,f(u,quay+2.624,26.529),f(u,quay+2.624,29.314),.098,.051);

  const stairs:Face=(u,y,v=0)=>f(-6.681-v,y,27.896+u);
  flight(k,stairs,0,3.672,quay,yard,11);
  panel(g,stairs,[4.208,.225,1.183],[0,yard-.112,4.26],m.stone);
  const link:Face=(u,y,v=0)=>f(-4.388+u,y,29.959+v);
  panel(g,link,[4.288,.33,4.72],[0,quay-.166,2.36],m.stone);
  for (const s of sides) rail(link(s*2.063,quay),link(s*2.063,quay,4.52));
}

export function pierBridge(k:Pier) {
  approach(k);
  span(k);
  turn(k);
}
