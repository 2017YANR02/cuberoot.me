import { wordmark, type Plan } from './space-shanghai-block';
import { deck, grade, lobby, plaza, type PolyKit } from './space-shanghai-poly-pudong-towers-kit';

// Ground plan from gmp, north to the right on the published plate. Keep
// the public terrace at the shared northern seam, z=0. The two staircases
// rising from the riverside courts belong to the neighbouring low blocks.
const south=60.61;
const podium:Plan=[
  [0,0],[33.5,0],[40.8,24.6],[38.35,43.8],[37.6,south],[1.2,south],
  [-.93,43.18],[-11.1,42],[-12,21],[-10.1,10.1],[-.95,8.25],
];
const courts:Plan[]=[
  [[13.4,1.55],[25.0,1.55],[23.65,15.62],[14.86,15.62]],
  [[11.98,45.8],[23.75,45.8],[23.75,60.15],[11.98,60.15]],
];
const lights:Plan[]=[
  [[16.75,1.7],[24.14,1.7],[24.14,15.18],[16.75,15.18]],
  [[12.15,46.2],[23.6,46.2],[23.6,59.98],[12.15,59.98]],
];
const head=deck-.38;

export function polyPodium(k:PolyKit) {
  const {m,box,edge,slab}=k;
  slab(m.kerb,podium,.04,lobby-.12);
  slab(m.paving,podium,lobby-.105,lobby);
  slab(m.white,podium,plaza-.45,plaza-.085,courts);
  slab(m.paving,podium,plaza-.079,plaza,courts);
  slab(m.white,podium,head-.33,head,lights);
  // Toplit voids, with steel blade purlins, clear panels and drip edges.
  for(const [a,,b] of lights) {
    const [x,z]=a,[right,end]=b;
    const n=Math.ceil((end-z)/.88);
    for(let j=0;j<=n;j++) {
      const t=z+(end-z)*j/n;
      box(m.graphite,(x+right)/2,head-.23,t,right-x+.08,.56,.071);
      if(j%2===1) box(m.lamp,(x+right)/2,head-.514,t,right-x-.4,.013,.023);
    }
    for(let j=0;j<=4;j++) box(m.steel,x+j*(right-x)/4,head-.013,(z+end)/2,.037,.057,end-z);
    m.clear.quad([x,head,z],[x,head,end],[right,head,end],[right,head,z]);
  }
  for(const court of courts) {
    court.forEach((a,i)=>{
      const {pane,band,span,post}=edge(a,court[(i+1)%court.length]);
      pane(m.clear,0,span,plaza+.05,plaza+1.1);
      band(m.graphite,plaza-.42,plaza+.065,-.013,.061);
      band(m.steel,plaza+1.09,plaza+1.136,-.037,.045);
      const n=Math.round(span/1.7);
      for(let j=0;j<n;j++) post(m.graphite,j*span/n,.03,plaza+.06,plaza+1.09,-.019,.023);
    });
  }
  for(let i=0;i<podium.length;i++) {
    if(i===0 || i===4) continue;
    const {pane,band,post,span}=edge(podium[i],podium[(i+1)%podium.length]);
    const n=Math.max(1,Math.round(span/1.87));
    const shop=i>=6 && i<=9 || i===2 || i===3;
    const mat=shop?m.smoke:m.clear;
    pane(mat,0,span,lobby,plaza,0,5*i,0,n);
    pane(mat,0,span,plaza,head,0,5*i,1,n);
    for(let j=0;j<n;j++) post(m.bronze,j*span/n,.166,lobby,head,-.12,.076);
    band(m.graphite,lobby,lobby+.15,-.095,.095);
    band(m.bronze,plaza-.47,plaza+.05,-.065,.119);
    band(m.graphite,head-.45,head,-.12,.118);
  }
  const north=edge([0,0],[33.5,0]);
  // Two paths onto the river terrace flank the skylit void. Their exact
  // leaf positions above the published ground plan are estimates.
  north.pane(m.clear,0,33.5,lobby,plaza);
  north.band(m.bronze,plaza-.48,plaza,-.105,.075);
  north.band(m.bronze,head-.43,head,-.13,.09);
  for(const [a,b] of [[0,3.2],[6,29],[31.8,33.5]]) {
    const n=Math.round((b-a)/1.9);
    north.pane(m.clear,a,b,plaza,head);
    for(let j=0;j<n;j++) north.post(m.graphite,a+(b-a)*j/n,.094,lobby,head,-.18,.027);
  }
  for(const a of [3.2,29]) {
    north.pane(m.clear,a,a+2.8,plaza+2.92,head);
    north.post(m.graphite,a,.14,lobby,head,-.15,.04);
    north.band(m.graphite,plaza+2.85,plaza+2.97,-.19,.08,a,a+2.8);
    for(const x of [a+.115,a+2.685]) {
      box(m.steel,x,plaza+1.36,.84,.055,2.72,.049);
      const leaf=edge([x,.12],[x,1.4]);
      leaf.pane(m.clear,0,1.28,plaza+.07,plaza+2.78);
      leaf.band(m.graphite,plaza+.06,plaza+.125,-.04,.04);
      leaf.band(m.graphite,plaza+2.74,plaza+2.8,-.04,.04);
    }
  }
  // The irregular service wings are glazed on the court side and accessed
  // through the public passage. Keep the side passages open to both lift banks.
  for(const [x,z1,z2] of [[1.38,9.6,42.2],[35.15,22.8,43.8]]) {
    for(const y of [lobby,plaza]) {
      const cap=y===lobby?plaza-.45:head-.33;
      const e=edge([x,z1],[x,z2]),n=Math.ceil(e.span/2.15);
      e.pane(m.clear,0,e.span,y,cap);
      for(let j=0;j<=n;j++) e.post(m.graphite,j*e.span/n,.069,y,cap,-.058,.058);
      for(const h of [y+.09,cap-.21]) e.band(m.graphite,h-.06,h+.06,-.052,.052);
      const sign=x<5?-1:1;
      for(let j=1;j<n;j++) {
        const t=z1+j*e.span/n;
        box(m.ash,x+sign*2.4,y+.89,t,.46,1.77,1.85);
        box(m.lamp,x+sign*1.77,cap-.051,t,.074,.081,1.58);
      }
    }
  }
  entrance(k);
}

function entrance({m,g,edge,box,slab,cylinder,font}:PolyKit) {
  const glass=edge([37.6,south],[1.2,south]);
  const center=18, z=south, low=lobby;
  const panel=(x:number,to:number,y:number,top:number) =>
    glass.pane(m.clear,37.6-to,37.6-x,y,top);
  const span=[10.8,12.92,16.96,19.04,23.08,25.2];
  panel(1.2,span[0],low,head);
  panel(span[5],37.6,low,head);
  panel(span[0],span[5],low+2.97,head);
  panel(10.8,12.92,low,low+2.97);
  panel(16.96,19.04,low,low+2.97);
  glass.band(m.bronze,head-.4,head,-.12,.118);
  glass.band(m.bronze,plaza-.465,plaza,-.091,.119);
  glass.band(m.graphite,low+2.91,low+3.02,-.133,.08,37.6-25.2,37.6-10.8);
  for(let j=0;j<19;j++) {
    const x=1.2+1.92*j;
    if(x<10.6 || x>25.5) glass.post(m.bronze,37.6-x,.207,low,head,-.15,.079);
  }
  for(let j=0;j<=7;j++) {
    const x=10.8+j*14.4/7;
    glass.post(m.bronze,37.6-x,.215,low+3.88,head,-.12,.11);
  }
  for(const x of span) {
    box(m.graphite,x,low+1.995,z,.18,3.99,.26);
    box(m.bronze,x,low+2.005,z+.142,.132,3.99,.035);
  }
  // Open the east pair of swing doors. Keep the drum sectors fixed.
  for(const x of [23.23,25.05]) {
    const leaf=edge([x,z-.08],[x,z-.99]);
    leaf.pane(m.clear,0,.91,low+.024,low+2.87);
    for(const h of [.04,2.84]) leaf.band(m.steel,low+h-.024,low+h+.024,-.021,.021);
    leaf.post(m.steel,.89,.037,low+.042,low+2.84,-.022,.022);
    for(const off of [-.08,.08]) box(m.steel,x+off,low+1.39,z-.84,.032,2.45,.032);
  }
  for(const x of [11.79,11.96,17.89,18.11]) box(m.steel,x,low+1.43,z+.082,.038,2.66,.045);
  for(const x of [14.94,21.06]) {
    const radius=1.72;
    cylinder(m.graphite,x,low+2.98,z,1.765,.141,1.765,28);
    cylinder(m.steel,x,low+2.907,z,1.72,.044,1.72,28);
    cylinder(m.steel,x,low+1.43,z,.042,2.86,.042,10);
    const p=(t:number,h:number,r=radius):[number,number,number] =>
      [x+r*Math.cos(t),low+h,z+r*Math.sin(t)];
    for(const angle of [0,Math.PI]) {
      for(let i=0;i<8;i++) {
        const t=angle+(i-4)*.23,u=t+.23;
        m.clear.quad(p(t,.04),p(t,2.92),p(u,2.92),p(u,.04));
        for(const h of [.04,1.19,1.27,2.86]) m.steel.strut(p(t,h),p(u,h),.028);
      }
      for(const t of [-.92,.92]) m.steel.strut(p(t+angle,.06),p(t+angle,2.87),.044);
    }
    for(let j=0;j<3;j++) {
      const t=.58+2*Math.PI*j/3;
      m.clear.quad(p(t,.07,.03),p(t,2.86,.03),p(t,2.86,1.64),p(t,.07,1.64));
      m.steel.strut(p(t,.06,1.64),p(t,2.88,1.64),.039);
      for(const h of [.08,1.16,2.85]) m.steel.strut(p(t,h,.04),p(t,h,1.64),.036);
    }
    for(const a of [x-1.9,x+1.9]) panel(a-.12,a+.12,low,low+2.93);
  }
  const canopy=low+4.09;
  for(let i=0;i<=7;i++) {
    const x=10.6+i*14.8/7;
    box(m.graphite,x,canopy-.12,z+2.17,.154,.28,4.62);
    box(m.bronze,x,canopy-.268,z+2.17,.19,.028,4.74);
    if(i<7) m.clear.quad([x,canopy,z],[x,canopy,z+4.45],[x+14.8/7,canopy,z+4.45],[x+14.8/7,canopy,z]);
  }
  box(m.graphite,center,canopy-.055,z+4.5,15,.17,.139);
  box(m.brass,23.08,low+2.72,z+.21,.58,.42,.074);
  const plate=(u:number,y:number,d=0):[number,number,number]=>[23.08+u,y,z+.249+d];
  wordmark(g,plate,font,'18',[0,low+2.791,.001],.29,.142,m.deep.material,{depth:.011,weight:0,curveSegments:2});
  wordmark(g,plate,font,'东方路',[0,low+2.611,.001],.37,.091,m.deep.material,{depth:.01,weight:0,curveSegments:2});
  slab(m.kerb,[[1.2,z],[37.6,z],[37.6,63.07],[1.2,63.07]],.015,low);
  box(m.red,center,low+.008,61.82,14.91,.016,2.41);
  for(let j=0;j<6;j++) {
    const h=low-(low-grade)*j/6;
    box(m.kerb,19.4,(h+.02)/2,63.07+.395*(j+.5),36.4,h-.02,.395);
    box(m.graphite,19.4,h-.045,63.07+.395*(j+1),36.405,.047,.023);
  }
  box(m.kerb,19.4,grade-.095,66.0,36.4,.19,1.12);
}
