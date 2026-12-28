import { localFace, type Face, type Point } from './space-shanghai-block';
import { foyer, grade, north, pair, pi, south, spring, type Kit } from './space-shanghai-standard-chartered-kit';
import { branchPlaque, characters, ribbonMark } from './space-shanghai-standard-chartered-signs';

const head=foyer+2.94, radius=15.9, pivot=1.48;
const canopyY=9.19, post=6.16;
const arc=(s:number):Point=>[radius*Math.sin(s/radius),pivot+radius*Math.cos(s/radius)];
const tangent=(s:number):Face=>localFace(...arc(s),-s/radius);

function revolvingDoor(k: Kit) {
  const {m,arch,round,sweep,panel,sheet}=k;
  const z=radius+pivot-.035, r=1.823;
  round(m.alloy,0,z,foyer,foyer+.014,r+.081,r+.081,30);
  round(m.ink,0,z,foyer+.012,foyer+.022,r-.011,r-.011,30);
  round(m.alloy,0,z,head-.382,head+.036,r+.064,r+.064,32);
  arch(m.mullion,0,z,head-.346,r+.071,.21,.061,0,pi*2,32);
  arch(m.lamp,0,z,head-.391,r-.26,.094,.016,0,pi*2,32);
  round(m.alloy,0,z,foyer+.021,head-.364,.077);
  for (const s of pair) {
    const a=s*pi/2-.806,b=s*pi/2+.806;
    sweep(m.canopy,0,z,[[r,foyer+.083],[r,head-.332]],a,b,8);
    for(const h of [foyer+.086,head-.417]) arch(m.alloy,0,z,h,r+.043,.081,.111,a,b,8);
    for(const angle of [a,b]) round(m.mullion,r*Math.sin(angle),z+r*Math.cos(angle),foyer+.057,head-.356,.05);
  }
  for (let i=0;i<3;i++) {
    const f=localFace(0,z,i*2*pi/3+.297);
    sheet(m.clear,f,r/2,foyer+.134,0,r-.116,head-.462);
    for(const h of [foyer+.102,head-.444]) panel(m.alloy,f,r/2,h,0,r-.051,.091,.08);
    panel(m.alloy,f,r-.05,(foyer+head-.336)/2,0,.062,2.52,.078);
    panel(m.alloy,f,r/2,foyer+1.086,.086,r-.29,.042,.047);
    for(const t of [.267,1.43]) panel(m.alloy,f,t,foyer+1.086,.048,.036,.038,.11);
  }
}

// Curved lobby wall. Two open side passages flank the stationary drum.
// Each transom follows the chord, including the short band over the doors.
function glassDrum(k: Kit) {
  const {m,box,panel,sheet,sweep,arch}=k;
  const step=1.886;
  for(let j=-5;j<5;j++) {
    const s=step*(j+.5), f=tangent(s), w=2*radius*Math.sin(step/2/radius);
    const z=radius*(Math.cos(step/2/radius)-1);
    sheet(m.clear,f,0,head,z,w,spring-.36);
    if(Math.abs(s)>2*step) {
      sheet(m.clear,f,0,foyer,z,w,head);
      panel(m.mullion,f,0,foyer+.071,z,w,.133,.127);
      panel(m.alloy,f,0,foyer+.999,z,w,.039,.053);
    }
    for(const y of [head+.03,6.342,7.841,9.626,11.442,13.1])
      panel(m.mullion,f,0,y,z,w-.021,.069,.154);
    if (Math.abs(s)>step&&Math.abs(s)<step*2) {
      const e=Math.sign(s),x=.778*e, u=e*.631;
      sheet(m.clear,f,x,foyer+.033,z+.061,.331,head-.093);
      panel(m.alloy,f,u,foyer+1.412,z+.076,.066,2.771,.116);
      panel(m.alloy,f,x,foyer+.124,z+.065,.311,.143,.111);
      panel(m.alloy,f,x,foyer+.987,z+.158,.054,.671,.045);
      for(const h of [foyer+.727,foyer+1.272]) panel(m.alloy,f,x,h,z+.111,.044,.043,.114);
    }
  }
  for(let j=-5;j<=5;j++) {
    const lo=j===0?head:foyer;
    panel(m.alloy,tangent(j*step),0,(spring+lo-.35)/2,0,.087,spring-lo-.35,.162);
  }
  const half=5*step/radius;
  arch(m.sill,0,pivot,6.351,radius+.132,.238,.427,-half,half,20);
  for(const y of [6.109,6.588])
    arch(m.mullion,0,pivot,y,radius+.185,.106,.057,-half,half,20);
  const face: Face=(u,y,out=0)=>[(radius+.148+out)*Math.sin(u/radius),y,pivot+(radius+.148+out)*Math.cos(u/radius)];
  characters(k,m.alloy,face,[-.146,6.346,.017],.276,.457,true,.038);
  ribbonMark(k,face,[1.304,6.342,.026],.33,.038);
  // Short sidelights and stone returns close the two gaps along the cheeks.
  const [x,z]=arc(5*step);
  for(const s of pair) {
    sheet(m.clear,south,s*(10.274+x)/2,foyer,z,10.274-x,spring-.36);
    for(let j=1;j<7;j++) box(m.mullion,s*(10.264+x)/2,foyer+j*1.731,z,10.254-x,.074,.134);
    box(m.stone,s*10.321,(foyer+spring)/2,(z+16.935)/2,.241,spring-foyer,16.935-z);
  }
  sweep(m.mullion,0,pivot,[[radius+.069,13.642],[radius+.069,13.789]],-half,half,24);
  revolvingDoor(k);
}

function fanCanopy(k: Kit) {
  const {m,round,arch,box,print,sweep}=k;
  const r=17.61, z=7.88, angle=.824, n=18, outer=r+.031;
  const y=canopyY;
  // The back edge starts inside the forward arc of the glazed lobby.
  // Section sizes are estimated from the Century Avenue entrance photos.
  const cross=(t:number,v:number,h:number):[number,number,number]=>{
    const q=t*angle;
    const x0=t*10.219,z0=Math.max(14.627,pivot+Math.sqrt(radius**2-x0**2)-.186);
    return [x0+(r*Math.sin(q)-x0)*v,h,z0+(z+r*Math.cos(q)-z0)*v];
  };
  for(let i=0;i<=n;i++) {
    const u=i*2/n-1;
    // The shadow line between the flanges reads from below the fan.
    // Seat the web on the curved rear beam and take the cap up to the glass.
    m.mullion.strut(cross(u,.041,y-.194),cross(u,1,y-.194),.078,4,.35);
    m.sill.strut(cross(u,.041,y-.372),cross(u,1,y-.372),.208,4,.048);
    m.alloy.strut(cross(u,.041,y+.017),cross(u,1,y+.017),.152,4,.102);
    const [x,,v]=cross(u,.786,y);
    round(m.mullion,x,v,y-.561,y-.336,.083,.094,8);
    round(m.lamp,x,v,y-.582,y-.547,.078,.078,8);
    if(i===0) continue;
    const l=u-2/n;
    m.mullion.strut(cross(l,.041,y-.184),cross(u,.041,y-.184),.212,4,.472);
    m.canopy.quad(cross(l,0,y+.061),cross(l,1,y+.061),cross(u,1,y+.061),cross(u,0,y+.061));
    for(let j=1;j<=3;j++) {
      const t=j*.25;
      m.sill.strut(cross(l,t,y-.116),cross(u,t,y-.116),.078,4,.226);
      for(const q of [l+.011,u-.011]) {
        const [px,,pz]=cross(q,t,y);
        m.alloy.strut([px,y-.069,pz],[px,y+.071,pz],.083);
        m.alloy.quad([px-.048,y+.078,pz-.044],[px-.048,y+.078,pz+.044],
          [px+.048,y+.078,pz+.044],[px+.048,y+.078,pz-.044]);
      }
    }
  }
  // Fold the fascia back under the beam ends. The recessed dark joint
  // separates the sloped soffit from the curved face of the sign.
  const rim=outer+.09;
  const fold: Point[]=[[rim,y-.483],[rim,y+.203],[outer-.324,y+.203],
    [outer-.324,y-.417],[outer-.228,y-.417],[outer-.228,y-.513],
    [rim+.023,y-.588],[rim+.023,y-.544],[rim-.064,y-.544],[rim-.064,y-.483]];
  sweep(m.alloy,0,z,fold.slice(0,5),-angle,angle,36);
  sweep(m.sill,0,z,fold.slice(4,8),-angle,angle,36);
  sweep(m.mullion,0,z,[...fold.slice(7),fold[0]],-angle,angle,36);
  for(const s of pair) {
    const end=localFace(0,z,-s*angle);
    const p=fold.map(([r,h])=>end(0,h,r));
    for(const [a,b,c,d] of [[1,2,3,4],[1,4,9,0],[4,5,8,9],[5,6,7,8]]) {
      if(s<0) m.sill.quad(p[a],p[b],p[c],p[d]);
      else m.sill.quad(p[d],p[c],p[b],p[a]);
    }
  }
  arch(m.canopy,0,z,y+.276,outer-.068,.033,.164,-angle,angle,36);
  for(let i=-9;i<=9;i++) {
    const a=angle*i/9;
    round(m.sill,rim*Math.sin(a),z+rim*Math.cos(a),y-.482,y+.199,.015,.018,6);
  }
  for (const u of [-.389,0,.389]) {
    const start=cross(u,.814,y+.045), tip:[number,number,number]=[u*7.26,spring-.381,17.749];
    m.alloy.strut(start,tip,.102,8);
    m.mullion.strut(start,cross(u,.814,y+.292),.213,6);
    box(m.mullion,tip[0],tip[1]-.057,tip[2],.292,.237,.381);
  }
  const fascia:Face=(u,h,out=0)=>[(outer+out)*Math.sin(u/outer),h,z+(outer+out)*Math.cos(u/outer)];
  characters(k,m.paint,fascia,[-.613,y-.153,.079],.705,1.284,true,.111);
  ribbonMark(k,fascia,[3.891,y-.154,.078],.742,.114);
  for (const s of pair) {
    const x=s*post,v=17.846;
    round(m.stone,x,v,foyer,spring-.42,1.033,1.058,30);
    round(m.rose,x,v,foyer,foyer+.125,1.069,1.069,30);
    for(let i=1;i<=12;i++) {
      const d=1.059-i*.002;
      const h=foyer+i*.984;
      sweep(m.rose,x,v,[[d+.003,h],[d+.003,h+.013]],0,2*pi,30);
    }
    if(s<0) {
      print(m.alloy,south,'201',[x,foyer+3.477,v+1.073],.497,.196);
      print(m.alloy,south,'世纪大道',[x,foyer+3.167,v+1.073],.711,.136);
    } else {
      box(m.herb,x,foyer+2.918,v+1.064,.352,.209,.035);
      print(m.paint,south,'201',[x,foyer+2.916,v+1.089],.293,.109);
    }
  }
}

// Recess the five paired lights above the service drive in the same
// granite plane as the shaft. Return the sill over the glass canopy.
function driveWindows(k: Kit, base: number) {
  const {m,panel,sheet}=k;
  const face=18.53, glass=face-.248, back=glass-.162, half=1.044, step=3.712;
  const sill=6.666, lintel=13.683;
  // Keep the continuous lobby-side finish behind the recessed frames.
  panel(m.stone,north,0,(base+spring)/2,(back+16.664)/2,20.54,spring-base,back-16.664);
  const stone=(left:number,right:number,lo:number,hi:number)=>
    panel(m.stone,north,(left+right)/2,(lo+hi)/2,(face+back)/2,right-left,hi-lo,face-back);
  let last=-10.27;
  for(let i=-2;i<=2;i++) {
    const x=step*i, l=x-half, r=x+half;
    stone(last,l,base,spring);
    stone(l,r,base,sill);
    stone(l,r,lintel,spring);
    last=r;
    panel(m.mullion,north,x,(sill+lintel)/2,(glass+back)/2-.006,2*half,lintel-sill,glass-back-.012);
    sheet(m.pane,north,x,sill+.061,glass,1.935,lintel-.05,320+i*2,2,2,2);
    panel(m.alloy,north,x,10.162,glass+.045,.072,6.972,.069);
    for(const h of [8.9,10.491,11.573]) panel(m.mullion,north,x,h,glass+.067,1.981,.126,.071);
    for(const s of pair) panel(m.mullion,north,x+s*(half-.037),10.174,glass+.044,.074,7.015,.143);
    const lip=face+.042;
    m.rose.quad(north(l,sill+.06,glass),north(l,sill+.013,lip),
      north(r,sill+.013,lip),north(r,sill+.06,glass));
    sheet(m.rose,north,x,sill-.063,lip,2*half,sill+.013);
    m.rose.quad(north(l,sill-.063,lip),north(l,sill-.063,face),
      north(r,sill-.063,face),north(r,sill-.063,lip));
  }
  stone(last,10.27,base,spring);
}

// The service drive faces a straight, two-tie glass awning and parked
// sliding leaves. The tie shoes bear on the granite beside each window.
function driveEntry(k: Kit) {
  const {m,box,sheet}=k, z=17.512, top=6.336;
  driveWindows(k,top);
  for (const s of pair) {
    box(m.stone,s*8.378,(top+foyer)/2,-17.561,3.787,top-foyer,1.936);
    for(const x of [1.894,3.355,4.922,6.481])
      box(m.alloy,s*x,(head+foyer)/2,-z,.087,head-foyer,.14);
    sheet(m.clear,north,s*4.211,foyer,z,4.646,head);
    box(m.alloy,s*4.221,foyer+.074,-z,4.659,.141,.152);
    box(m.sill,s*4.222,foyer+1.04,-z,4.633,.137,.033);
    sheet(m.clear,north,s*2.309,foyer+.044,z+.134,1.087,head-.079);
    box(m.mullion,s*1.776,foyer+1.317,-z-.142,.075,2.594,.084);
    box(m.alloy,s*2.346,foyer+1.072,-z-.135,1.119,.134,.059);
  }
  box(m.alloy,0,head-.096,-z,13.049,.219,.3);
  sheet(m.clear,north,0,head,z,13.046,top);
  box(m.sill,0,head+.534,-z-.019,13.046,.803,.31);
  for(const s of pair) box(m.mullion,s*3.232,head+1.37,-z,.071,1.254,.126);
  ribbonMark(k,north,[-.794,head+.523,z+.186],.732);
  for(const [i,word] of ['standard','chartered'].entries())
    k.print(m.lamp,north,word,[.212,head+.732-i*.238,z+.18],1.287,.217);
  characters(k,m.lamp,north,[.022,head+.259,z+.181],.179,.228,false,.021);
  for(let i=-4;i<=4;i++) {
    const x=1.868*i;
    box(m.mullion,x,top-.189,-20.116,.122,.347,5.167);
    if(i!==4) m.canopy.quad([x,top, -22.652],[x,top,-17.51],[x+1.868,top,-17.51],[x+1.868,top,-22.652]);
  }
  for(let i=0;i<4;i++) box(m.sill,0,top-.118,-18.536-i*1.302,14.942,.203,.107);
  box(m.alloy,0,top-.212,-22.72,15.121,.589,.246);
  for(const s of pair) {
    const anchor=s*4.978;
    m.alloy.strut([s*5.918,top,-22.604],[anchor,10.003,-18.61],.089,8);
    box(m.alloy,anchor,10,-18.542,.18,.292,.271);
  }
}

function stairs(k: Kit) {
  const {m,box}=k;
  for(const s of pair) {
    const w=s>0?18.42:12.228, landing=s>0?31.27:21.271;
    for(let i=0;i<7;i++) {
      const z=s*(landing+i*.386+.193), hi=foyer-(i+1)*.15;
      box(m.rose,0,(hi+grade)/2,z,w+.243*i,hi-grade,.386);
      box(m.ink,0,hi-.027,z+s*.181,w+.245*i,.047,.043);
    }
    if (s===-1) for(const x of [-.627,.627]) {
      const p=(t:number,h:number):[number,number,number]=>[x,foyer-.15*t+h,-landing-.386*t];
      m.alloy.strut(p(-1,.879),p(8,.879),.056,8);
      for(const i of [0,3,6]) m.alloy.strut(p(i,-.073),p(i,.877),.051,8);
    }
  }
}

export function entrances(k: Kit) {
  glassDrum(k);
  fanCanopy(k);
  driveEntry(k);
  stairs(k);
  branchPlaque(k,south,-14.964,foyer+5.266,17.028,1.744);
  branchPlaque(k,north,14.997,foyer+4.291,17.042,1.687);
}
