import { between, length, offsetPoint } from './space-shanghai-block';
import { frame, offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { flowerPools } from './space-shanghai-yu-bridge-lotus';

// SW to NE. The open survey line has fifteen bends, one extra station at
// the teahouse door, and a long final leg that continues beyond the pond.
const deck = 1.43, half = 1.2, railAxis = 1.09, landing = 3.9;
const sides = [-1,1] as const;
const angle = (a:P,b:P) => Math.atan2(b[1]-a[1],b[0]-a[0]);
const advance = (a:P,b:P,d:number) => between(a,b,d/length(a,b));

function stations(path:P[]) {
  const points:P[] = [], heights:number[] = [], index:number[] = [];
  function add(p:P,h:number) { points.push(p); heights.push(h); }
  path.forEach((p,i) => {
    index.push(points.length);
    add(p,i===0 || i===17 ? .04 : i===16 ? 1.24 : deck);
    const next = path[i+1];
    // Keep the slope breaks off the mitres. Both edges of every landing
    // are level, even on the two short spans where the rail lengths differ.
    if (i===0) {
      add(advance(p,next,2.4),1.16);
      add(advance(p,next,4.8),deck);
    } else if (i===8) add(advance(next,p,landing),deck);
    else if (i===9) add(advance(p,next,landing),deck);
    else if (i===15) {
      add(advance(p,next,1.28),deck);
      add(advance(p,next,2.8),1.24);
    } else if (i===16) {
      add(advance(p,next,1.3),1.24);
      add(advance(p,next,10.1),.04);
    }
  });
  const at = (i:number,z:number,y=0):V => {
    const [x,v] = offsetPoint(points,i,z);
    return [x,heights[i]+y,v];
  };
  return { points, heights, index, at };
}

// Square-section carved stone. Each successive ledge and chamfer shares
// the preceding ring, including on the graded approach.
function shaft(k:YuKit,f:YFrame,profile:P[],cap=false) {
  let ring:V[] = [];
  for (const [y,w] of profile) {
    const r=w/2, next=[f(-r,y,-r),f(r,y,-r),f(r,y,r),f(-r,y,r)];
    if (ring.length) for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      k.quad('marble',ring[i],next[i],next[j],ring[j]);
    }
    ring=next;
  }
  if (cap) k.quad('marble',ring[3],ring[2],ring[1],ring[0]);
}

function newel(k:YuKit,f:YFrame,lamp=false) {
  // The four recessed panels are cut into the stone. A bevel catches
  // both daylight and the reflected light below the handrail.
  for (let j=0;j<4;j++) {
    const side=offset(f,0,0,0,j*Math.PI/2);
    const rect=(r:number,b:number,t:number,z:number)=>
      [side(-r,b,z),side(r,b,z),side(r,t,z),side(-r,t,z)];
    const border=rect(.103,-.035,.947,.103),rim=rect(.056,.108,.849,.103);
    const inset=rect(.043,.126,.831,.085);
    for (let n=0;n<4;n++) {
      const next=(n+1)%4;
      k.quad('marble',border[n],border[next],rim[next],rim[n]);
      k.quad('stone',rim[n],rim[next],inset[next],inset[n]);
    }
    k.quad('paving',inset[0],inset[1],inset[2],inset[3]);
  }
  shaft(k,f,lamp ? [[.947,.206],[2.454,.17]] :
    [[.947,.206],[.966,.198],[.978,.177],[.992,.168],[1.028,.047]],!lamp);
  if (!lamp) return;
  // Brass collar and the cluster of small black-framed lamps on the
  // pool-facing corners. Their hoods sit above the line of sight.
  k.panel('gold',f,[0,2.429,0],[.183,.227,.183]);
  for (const y of [2.32,2.536]) k.panel('ebony',f,[0,y,0],[.198,.023,.198]);
  k.post('black',f(0,2.542,0),.106,.104,8,.059);
  k.post('black',f(0,2.637,0),.052,.252,8,.032);
  k.post('gold',f(0,2.692,0),.061,.034,8);
  for (const u of [-1,0,1]) {
    const x=.237*u,y=u===0 ? 2.982 : 2.812;
    if (u) k.line('black',[f(0,2.644,0),f(x*.51,2.626,0),f(x*.89,2.651,0),f(x,y-.116,0)],.032,6);
    k.post('black',f(x,y-.126,0),.048,.05,8,.084);
    k.post('light',f(x,y-.078,0),.067,.178,8,.091);
    for (const s of sides) for (const t of sides) {
      k.beam('black',f(x+s*.046,y-.08,t*.046),f(x+s*.067,y+.103,t*.067),.012);
    }
    k.post('black',f(x,y+.099,0),.112,.023,8,.109);
    k.post('black',f(x,y+.121,0),.109,.046,8,.029);
    k.post('gold',f(x,y+.166,0),.027,.048,6,.009);
  }
}

const spindle:P[]=[
  [.132,.131],[.199,.131],[.218,.099],[.615,.091],
  [.631,.119],[.709,.119],[.729,.088],[.796,.088],
];

function railing(k:YuKit,a:V,b:V) {
  const dx=b[0]-a[0],dz=b[2]-a[2],w=Math.hypot(dx,dz),grade=(b[1]-a[1])/w;
  const axis=frame(a[0],a[2],Math.atan2(dz,dx),a[1]);
  const f:YFrame=(x,y,z)=>axis(x,y+x*grade,z);
  const rail=(m:Finish,h:number,y:number,d:number,z=0)=>
    k.panel(m,f,[w/2,y,z],[w-.16,h,d]);
  rail('marble',.105,.088,.159);
  // The cap is gently crowned, with a rebated slot for the LED bar.
  const moulding:P[]=[[-.072,.782],[-.072,.808],[-.081,.811],[-.087,.825],
    [-.087,.859],[-.062,.897],[0,.906],[.062,.897],[.087,.859],[.087,.825],
    [.081,.811],[.072,.808],[.072,.782]];
  for (let i=0;i<moulding.length;i++) {
    const [z,h]=moulding[i],[v,y]=moulding[(i+1)%moulding.length];
    k.quad(i<2 || i>=10 ? 'stone':'marble',f(.08,h,z),f(.08,y,v),f(w-.08,y,v),f(w-.08,h,z));
  }
  for (const s of sides) {
    // Light is recessed under the cap and along the bottom shoe. The
    // centre of the openings is genuinely open to the water.
    rail('amber',.019,.776,.031,s*.06);
    rail('amber',.011,.044,.018,s*.075);
  }
  const count=Math.max(1,Math.round(w/2.32));
  for (let j=0;j<count;j++) {
    const start=w*j/count, clear=w/count-.205;
    if (j) newel(k,offset(f,start,0,0));
    const n=Math.round(clear/.234);
    for (let i=0;i<n;i++) shaft(k,offset(f,start+.1025+(i+.5)*clear/n,0,0),spindle);
  }
}

function railRuns(k:YuKit,{points,at,index}:ReturnType<typeof stations>) {
  for (const side of sides) {
    let start:V|undefined;
    for (const [i,p] of points.entries()) {
      if (i===index[17]) break; // leave the last level bay clear for the cross path
      if (i===index[9]) {
        // The teahouse and water stairs occupy opposite sides of this gap.
        start=undefined;
        continue;
      }
      const end=at(i,side*railAxis),corner=index.indexOf(i);
      // At the inner mitre a change of grade can lie inside the carved
      // corner post. Drop just the extra newel, never a surveyed corner.
      if (corner<0 && [i-1,i+1].some(j=>{
        const [x,,z]=at(j,side*railAxis);
        return index.includes(j) && Math.hypot(end[0]-x,end[2]-z)<.36;
      })) continue;
      if (start) railing(k,start,end);
      const yaw=i===points.length-1 ? angle(points[i-1],p) : angle(p,points[i+1]);
      const foot=frame(end[0],end[2],yaw,end[1]);
      newel(k,foot,side<0 && corner>=2 && corner<=14 && corner%2===0);
      if (i===0 || i===index[17]-1) {
        k.panel('stone',foot,[0,.062,0],[.274,.179,.243]);
        k.panel('marble',foot,[0,.162,0],[.239,.032,.224]);
      }
      start=end;
    }
  }
}

function structure(k:YuKit,s:ReturnType<typeof stations>) {
  const {points,heights,at,index}=s;
  railRuns(k,s);
  for (let i=0;i<points.length-1;i++) {
    const plaza=i===index[9]-1 || i===index[9];
    const face=(a:number,h:number,b:number,y:number,m:Finish) =>
      k.quad(m,at(i,a,h),at(i,b,y),at(i+1,b,y),at(i+1,a,h));
    const surface=i===0 ? -.167 : 0;
    face(-.754,surface,.754,surface,'stone');
    face(1.109,-.331,-1.109,-.331,'granite');
    for (const side of sides) {
      const strip=(a:number,h:number,b:number,y:number,m:Finish)=>{
        if (side>0) face(a,h,b,y,m);
        else face(-b,y,-a,h,m);
      };
      strip(.754,surface,.768,surface,plaza ? 'stone':'paving');
      strip(.768,surface,.947,surface,'stone');
      if (!i) strip(.947,surface,.947,0,'granite');
      strip(.947,0,1.18,0,plaza?'stone':'paving');
      strip(1.18,0,half,-.024,'stone');
      strip(half,-.024,half,-.174,'paving');
      strip(half,-.174,1.161,-.196,'stone');
      strip(1.161,-.196,1.161,-.222,plaza || i>=index[17]-1?'granite':'amber');
      strip(1.161,-.222,1.109,-.223,'tileEdge');
      strip(1.109,-.223,1.109,-.331,'granite');
      if (!plaza && i<index[16]) {
        // Short mounting shoes for the lamps under the fascia, mitred
        // independently of the walking surface at tight inside bends.
        const a=at(i,side*1.128,-.25),b=at(i+1,side*1.128,-.25);
        const dx=b[0]-a[0],dz=b[2]-a[2],n=Math.floor(Math.hypot(dx,dz)/.43);
        for (let j=0;j<n;j++) {
          const t=(j+.5)/n;
          k.box('stone',[a[0]+dx*t,a[1]+(b[1]-a[1])*t,a[2]+dz*t],[.096,.061,.075],Math.atan2(dz,dx));
        }
      }
    }
    const a=points[i],b=points[i+1],len=length(a,b),yaw=angle(a,b);
    const f=frame(...a,yaw,heights[i]);
    if (i===0) {
      // Set the tread bottoms inside the sloping stringer. Uniform-depth
      // blocks would project below the soffit at their leading edges.
      for (let j=0;j<=7;j++) {
        const w=j===7 ? .16 : .32,x=.32*j,top=.16*j;
        const bottom=x*(heights[i+1]-heights[i])/len+surface-.006;
        k.panel('stone',f,[x+w/2,(top+bottom)/2,0],[w,top-bottom,1.898]);
        if (j) {
          k.panel('paving',f,[x+.022,top-.003,0],[.054,.014,1.897]);
          k.panel('granite',f,[x+.077,top,0],[.009,.007,1.897]);
        }
      }
      // The stone lip of the west embankment crosses the foot of the
      // first stair. A single sill bridges it without interrupting access.
      k.panel('stone',f,[.088,-.002,0],[.466,.065,1.961]);
      k.panel('paving',f,[-.078,.028,0],[.037,.013,1.96]);
    } else if (i===index[17]-1) {
      k.panel('stone',f,[len-.078,-.013,0],[.19,.035,2.393]);
      k.panel('granite',f,[len-.128,.005,0],[.019,.006,2.392]);
    }
    // On the dry NE bank the approach is solid below the stringers.
    if (i>=index[16]) {
      for (const side of sides) {
        const z=side*1.073;
        k.quad('granite',at(i,z,-.329),at(i+1,z,-.329),
          at(i+1,z,-heights[i+1]-.34),at(i,z,-heights[i]-.34));
      }
    }
    if (i) {
      const bays=Math.round(len/.865);
      const clearance=(j:number)=>index.includes(j) ? 1.17 : .125;
      for (let j=1;j<bays;j++) {
        const u=len*j/bays,y=(heights[i+1]-heights[i])*j/bays;
        if (u<clearance(i) || len-u<clearance(i+1)) continue;
        k.beam('paving',f(u,y,-.95),f(u,y,.95),.012,4,.006);
      }
    }
  }
  const abutment=index[16],end=points.length-1;
  k.quad('granite',at(abutment,-1.073,-.329),at(abutment,1.073,-.329),
    at(abutment,1.073,-heights[abutment]-.34),at(abutment,-1.073,-heights[abutment]-.34));
  k.quad('granite',at(end,-1.18),at(end,1.18),at(end,1.18,-.33),at(end,-1.18,-.33));
  k.quad('granite',at(0,-1.18,-.04),at(0,1.18,-.04),at(0,1.18,-.33),at(0,-1.18,-.33));
  for (const [i,p] of points.entries()) {
    if (i===index[9]) continue;
    const yaw=i===points.length-1 ? angle(points[i-1],p) : angle(p,points[i+1]);
    const corner=index.indexOf(i);
    if (!(corner>0 && corner<16) && Math.abs(i-index[9])!==1) continue;
    // At each bend a diagonal headstock rests on two piers. The outside
    // pier remains under the projecting corner rather than the centreline.
    const [l,h,v]=at(i,-1.002,-.392),[r,,u]=at(i,1.002,-.392);
    k.box('tileEdge',[p[0],h,p[1]],[Math.hypot(r-l,u-v),.156,.27],Math.atan2(u-v,r-l));
    for (const side of sides) {
      const [x,y,z]=at(i,.878*side),f=frame(x,z,yaw);
      k.panel('granite',f,[0,(y-.74)/2,0],[.237,y-.12,.237]);
      k.panel('tileEdge',f,[0,y-.469,0],[.312,.179,.312]);
      k.panel('rockDark',f,[0,-.123,0],[.257,.214,.257]);
      k.beam('granite',f(0,y-.72,0),at(i,.482*side,-.412),.136);
    }
  }
}

// Granite paving is inset with a seasonal flower at each change of
// direction. Vary the petal profile, arrangement and stems for each month.
function relief(k:YuKit,f:YFrame,month:number) {
  k.panel('granite',f,[0,.001,0],[.954,.008,.954]);
  k.panel('paving',f,[0,.005,0],[.819,.006,.819]);
  for (const s of sides) {
    k.panel('stone',f,[s*.442,.005,0],[.011,.007,.896]);
    k.panel('stone',f,[0,.005,s*.442],[.873,.007,.011]);
  }
  const [n,layers,width]=[
    [8,2,.072],[6,1,.072],[5,1,.103],[5,1,.077],[5,2,.092],
    [9,3,.086],[6,2,.089],[8,2,.061],[4,1,.096],[16,2,.037],
    [5,2,.112],[7,3,.094],[5,1,.097],
  ][month];
  const bloom=(x:number,z:number,scale:number,rot:number)=>{
    for (let r=0;r<layers;r++) for (let j=0;j<n;j++) {
      const leaf=offset(f,x,.008+r*.004,z,rot+Math.PI*(j*2+r)/n);
      const p=(u:number,v:number,h=0)=>leaf(u*scale*(1-r*.28),h,v*scale*(1-r*.28));
      const root=p(.016,0),tip=p(.302,0,.005),spine=p(.187,0,.012);
      for (const s of sides) {
        const lip=p(.195,s*width,.004),round=p(.265,s*width*.68,.005);
        const cut=p(.202,s*(width+.014),.001),edge=p(.273,s*(width*.68+.013),.001);
        k.tri('granite',root,cut,lip);
        k.quad('granite',cut,edge,round,lip);
        k.tri('granite',edge,tip,round);
        k.tri('stone',root,lip,spine);
        k.quad('marble',spine,lip,round,tip);
      }
    }
    k.post('granite',f(x,.008,z),.051*scale,.013,9,.045*scale);
    for (let j=0;j<5;j++) k.post('marble',f(x+.028*scale*Math.cos(1.257*j),.019,
      z+.028*scale*Math.sin(1.257*j)),.011*scale,.006,5);
  };
  if ([2,3,8,12].includes(month)) {
    for (const s of sides) bloom(.134*s,-.088*s,.575,s*month);
    bloom(.13,.16,.428,-.23);
    k.line('granite',[f(-.295,.01,.301),f(-.12,.01,-.016),f(.117,.01,-.134)],.024);
  } else bloom(0,0,1,month*.38);
  if (month===0) for (const x of sides) for (const z of sides) {
    const cloud=[[.155,.298],[.191,.338],[.304,.334],[.334,.27],[.294,.219],[.249,.247],[.268,.282]];
    k.line('granite',cloud.map(([u,v])=>f(u*x,.009,v*z)),.018);
  }
}

function waterStairs(k:YuKit,f:YFrame) {
  // The central apron projects to the north. Its closed timber gates
  // face twin water stairs separated by a sloping fish relief.
  k.panel('paving',f,[0,-.154,-1.806],[8,.297,1.286]);
  k.panel('stone',f,[0,-.021,-1.818],[8,.05,1.262]);
  k.panel('stone',f,[0,.001,1.185],[7.6,.012,.138]);
  k.panel('amber',f,[0,-.194,-2.45],[7.99,.025,.021]);
  for (const s of sides) {
    const outer=f(s*landing,0,-2.34),inner=f(s*1.166,0,-2.34);
    railing(k,f(s*landing,0,-railAxis),outer);
    railing(k,outer,inner);
    newel(k,offset(f,s*landing,0,-2.34),true);
    newel(k,offset(f,s*1.166,0,-2.34));
    k.beam('amber',f(s*3.999,-.194,-1.207),f(s*3.999,-.194,-2.453),.025);
    k.panel('granite',f,[s*3.79,-1.036,-2.192],[.248,1.532,.25]);
    k.panel('tileEdge',f,[s*3.79,-.375,-1.714],[.29,.163,1.233]);
    k.panel('ebony',f,[s*.37,.51,-2.344],[.113,1.049,.118]);
    k.panel('wine',f,[s*.37,1.037,-2.344],[.129,.045,.133]);
    k.panel('wood',f,[s*.37,1.069,-2.344],[.097,.021,.104]);
    for (const y of [.12,.768,.87]) k.panel('wine',f,[s*.545,y,-2.34],[1.085,.073,.075]);
    const key=[[0,.22],[.425,.22],[.425,.54],[.23,.54],[.23,.4],[.31,.4]];
    for (const x of [0,.39,.724]) {
      k.line('ebony',key.map(([u,y])=>f((x+u*.773)*s,y,-2.34)),.041);
      k.panel('wine',f,[s*(x+.055),.486,-2.34],[.043,.547,.071]);
    }
    for (const y of [.126,.855]) k.panel('ebony',f,[s*1.043,y,-2.38],[.155,.056,.027]);
    for (let i=0;i<10;i++) {
      const top=-.14*(i+1);
      k.panel('paving',f,[s*.857,(top-1.795)/2,-2.59-i*.286],[.902,top+1.795,.286]);
      k.panel('stone',f,[s*.857,top-.019,-2.706-i*.286],[.901,.045,.062]);
    }
  }
  const ramp:YFrame=(x,y,v)=>f(x,y-.49*v,-2.444-v);
  k.panel('stone',ramp,[0,-.129,1.434],[.83,.263,2.868]);
  k.panel('granite',f,[0,-1.572,-3.88],[.829,.44,2.869]);
  k.panel('paving',ramp,[0,.006,1.41],[.653,.021,1.412]);
  const fish:P[]=[[-.193,.914],[-.146,.943],[-.052,1.057],[.039,1.153],[.13,1.315],
    [.148,1.423],[.128,1.523],[.025,1.627],[-.116,1.702],[-.166,1.811]];
  const radii=[.044,.081,.119,.117,.106,.09,.059,.041,.034,.018];
  for (let i=1;i<fish.length;i++) {
    for (const s of sides) {
      const a=fish[i-1],b=fish[i],m=ramp(a[0],.088,a[1]),n=ramp(b[0],.088,b[1]);
      k.quad('marble',m,n,ramp(b[0]+s*radii[i],.014,b[1]),ramp(a[0]+s*radii[i-1],.014,a[1]));
    }
  }
  k.ball('marble',ramp(-.132,.056,.988),[.081,.063,.078],10,6);
  k.ball('granite',ramp(-.156,.108,.973),[.017,.016,.017],6,4);
  for (const [x,z] of fish.slice(2,7)) {
    k.line('stone',[ramp(x-.051,.056,z-.017),ramp(x,.092,z+.029),ramp(x+.049,.057,z-.017)],.015,5);
  }
  for (const s of sides) {
    k.tri('marble',ramp(-.104,.045,1.707),ramp(-.164,.069,1.821),ramp(-.139+s*.131,.039,1.9));
    k.tri('marble',ramp(-.075,.084,1.087),ramp(.069,.057,1.243),ramp(.024+s*.232,.033,1.219));
    k.line('marble',[[.022,.942],[.138,.89],[.247,.913],[.261,1.043],[.194,1.069],[.173,1.011]]
      .map(([x,z])=>ramp(x*s,.037,z)),.05,6);
    k.line('marble',[[0,1.843],[.181,1.754],[.251,1.811],[.186,1.894],[.229,1.956],[.306,1.969]]
      .map(([x,z])=>ramp(x*s,.033,z)),.046,6);
  }
}

export function bridge(k:YuKit):void {
  const path=k.outline(62072384);
  const course=stations(path);
  structure(k,course);
  const f=frame(...path[9],-.192);
  waterStairs(k,offset(f,0,deck,0));
  const months=[0,0,1,2,3,4,5,6,0,0,7,8,9,10,11,12,0];
  for (let i=1;i<path.length-1;i++) {
    const y=course.heights[course.index[i]];
    relief(k,frame(...path[i],angle(path[i],path[i+1]),y),months[i]);
  }
  flowerPools(k,f);
}
