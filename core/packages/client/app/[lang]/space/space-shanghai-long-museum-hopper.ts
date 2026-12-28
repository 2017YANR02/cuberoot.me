import { upper, type Museum } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

// The two banks of bunkers in the 2019 overhead photograph are separated
// by the entrance court. Keep the grid of the original 32 pairs so that
// both rows line up with the four surviving rails outside the museum.
const start=-7.4, end=95.7, pitch=(end-start)/32;
const center=(i:number)=>start+i*pitch;

function track(k:Museum) {
  const { box,m }=k;
  for(const v of [57.48,62.12]) {
    for(const side of [-1,1]) {
      const z=v+.7175*side;
      for (const [a,b] of [[-8.6,center(7)],[center(15),end]]) {
        box(m.stain,a,b,z-.092,z+.092,-.012,.005);
        box(m.rust,a,b,z-.058,z+.058,-.006,.014);
        box(m.dark,a,b,z-.036,z+.036,.011,.022);
      }
    }
  }
}

function chute(k:Museum,i:number,j:number) {
  const {m,box}=k;
  const x=center(i+.5),v=j?62.12:57.48;
  const opening=(y:number,a:number,b:number):Vec3[]=>[
    [x-a,y,v-b],[x+a,y,v-b],[x+a,y,v+b],[x-a,y,v+b],
  ];
  const A=opening(3.982,.586,.587),B=opening(5.487,1.488,2.154);
  const C=opening(4.034,.423,.455),D=opening(5.492,1.338,1.959);
  const E=opening(7.45,1.338,1.959);
  const mat=(i+3*j)%5===0?m.hopper:m.aged;
  for(let n=0;n<4;n++) {
    const r=(n+1)%4;
    mat.quad(A[n],B[n],B[r],A[r]);
    m.stain.quad(C[n],C[r],D[r],D[n]);
    m.aged.quad(D[n],D[r],E[r],E[n]);
    m.rust.quad(A[n],A[r],C[r],C[n]);
  }
  // Reinforcing flanges and the rectangular discharge gate.
  box(m.black,x-.424,x+.424,v-.455,v+.455,4.037,4.121);
  for(const s of [-1,1]) {
    box(m.rust,x-.735,x+.735,v+s*.552-.067,v+s*.552+.067,3.936,4.053);
    const a:Vec3=[x+s*.488,4.006,v-.49],b:Vec3=[x+s*1.386,5.4,v-2.067];
    m.rust.strut(a,b,.074);
    m.rust.strut([a[0],a[1],v+.49],[b[0],b[1],v+2.067],.074);
  }
  box(mat,x-1.339,x+1.339,v-2.195,v-1.961,5.435,7.45);
  box(mat,x-1.339,x+1.339,v+1.961,v+2.195,5.435,7.45);
  // Mineral run-off leaves a broken band below the lip of each bay.
  const side=j?1:-1,w=v+side*2.498;
  const low=(t:number)=>7.098+.142*Math.sin(1.76*t+.577*i)+.093*Math.cos(1.156*i+7.97*t);
  for(let n=0;n<9;n++) {
    const a=x-pitch*.5+pitch*n/9,b=a+pitch/9;
    const p:Vec3=[a,7.503,w],q:Vec3=[a,low(n),w],r:Vec3=[b,low(n+1),w],s:Vec3=[b,7.503,w];
    if(side===1)m.aged.quad(p,q,r,s);else m.aged.quad(s,r,q,p);
  }
  for(let n=1;n<4;n++) {
    const t=x-pitch*.5+pitch*n/4;
    const depth=Math.sin(5.233*i+3.97*n)**2;
    const a:Vec3=[t-.053,7.093,w+side*.004], b:Vec3=[t-.017,6.965-.55*depth,w+side*.004];
    const c:Vec3=[t+.02,6.873-.52*depth,w+side*.004], d:Vec3=[t+.043,7.106,w+side*.004];
    if(side===1)m.aged.quad(a,b,c,d);else m.aged.quad(d,c,b,a);
  }
}

function line(k:Museum,i0:number,i1:number) {
  const {box,m}=k;
  const left=center(i0),right=center(i1);
  for(let j=0;j<2;j++) {
    const v=j?62.12:57.48;
    for(let i=i0;i<i1;i++)chute(k,i,j);
    for(let i=i0;i<=i1;i++){
      const u=center(i);
      const d=i===i0?.235:i===i1?-.235:0;
      box(i%4===0?m.hopper:m.aged,u-.274+d,u+.274+d,v-2.18,v+2.18,5.36,7.466);
      if (i%3===1 || i===i0||i===i1)box(m.hopper,u-.127+d,u+.127+d,v-.073,v+.074,7.443,7.914);
    }
  }
  // Scabbed patches where the track beams have been cut off at each end.
  for(const [u,dir] of [[left,-1],[right,1]]) {
    for(const v of [57.48,62.12]) {
      const p=(t:number,h:number,d=.043):Vec3=>[u+dir*d,h,v+t];
      const bottom=(n:number)=>6.917+.089*Math.cos(n*1.74)+.134*Math.sin(2.94*n+u);
      for(let j=0;j<24;j++) {
        const a=-2.151+.179*j,b=a+.179;
        const q=[p(a,7.461),p(b,7.461),p(b,bottom(j+1)),p(a,bottom(j))];
        if(dir<0)q.reverse();
        m.stain.quad(q[0],q[1],q[2],q[3]);
      }
      for(const y of [5.732,6.217,6.712]){
        const q=[p(-2.15,y+.019,.047),p(2.15,y+.019,.047),p(2.15,y,.047),p(-2.15,y,.047)];
        if(dir<0)q.reverse();
        m.stain.quad(q[0],q[1],q[2],q[3]);
      }
      for(const side of [-1,1]) {
        const t=side*1.808;
        box(m.aged,u-.096,u+.096,v+t-.131,v+t+.131,5.309,7.53);
        for(const y of [5.98,7.19]){
          box(m.stain,u-.107,u+.107,v+t-.09,v+t+.09,y-.084,y+.084);
          box(m.rust,u-.147,u+.147,v+t-.034,v+t+.034,y-.033,y+.033);
        }
      }
    }
  }
  for(const v of [55.14,59.8,64.46]) {
    const outer=v!==59.8;
    box(m.hopper,left,right,v-.154,v+.154,5.357,7.52);
    box(m.stain,left-.022,right+.022,v-.181,v+.181,5.239,5.388);
    for(let i=i0;i<=i1;i++) {
      const u=center(i)+(i===i0?.283:i===i1?-.283:0);
      const weather=(i+Math.floor(v))%4;
      const b=weather===1?m.aged:m.hopper;
      box(b,u-.282,u+.282,v-.354,v+.354,-.003,5.286);
      box(m.aged,u-.338,u+.338,v-.398,v+.398,4.892,5.365);
      box(m.dark,u-.372,u+.372,v-.404,v+.404,5.119,5.307);
      const direction=v<58?1:-1;
      // Small castellated capitals taper into the transverse deck beams.
      m.aged.strut([u,4.225,v],[u,5.108,v+direction*.945],.496,4,.371);
      if(v===59.8&&i%3===0) {
        // A recessed guide light on the inner faces marks the two tracks.
        for(const t of [-1,1]) {
          const s=v+t*.357;
          box(m.stain,u-.16,u+.16,s-.021,s+.021,.453,.578);
          box(m.warm,u-.079,u+.079,s-.024,s+.024,.491,.529);
        }
      }
      if (outer) {
        const z=v-direction*.357;
        const a:Vec3=[u-.28,.012,z],c:Vec3=[u+.28,.012,z];
        const l:Vec3=[u-.28,.187+weather*.042,z],r:Vec3=[u+.28,.279+weather*.037,z];
        const lower=b===m.aged?m.stain:m.aged;
        if(direction>0)lower.quad(a,l,r,c);else lower.quad(a,c,r,l);
        for(const t of [-1,1]) {
          const x=u+.285*t;
          const p=(d:number,h:number):Vec3=>[x,h,v+d];
          const q=[p(-.348,.01),p(-.348,.179+weather*.053),p(.346,.256),p(.346,.01)];
          if(t<0)q.reverse();
          lower.quad(q[0],q[1],q[2],q[3]);
        }
        if (i%4!==2)box(m.aged,u-.245,u+.245,z-.008,z+.008,4.314-weather*.085,4.424-weather*.085);
      }
    }
  }
  for(let i=i0;i<=i1;i++) {
    const u=center(i)+(i===i0?.28:i===i1?-.28:0);
    box(m.dark,u-.248,u+.248,55.04,64.56,4.978,5.271);
    if(i===i1 || i%2!==0)continue;
    for(const z of [57.48,62.12]){
      box(m.black,u-.083,u+.083,z-.54,z+.54,4.848,4.99);
      box(m.warm,u-.053,u+.053,z-.449,z+.449,4.824,4.852);
    }
  }
  // A pair of rails inside the hopper void carries the metal deck. The
  // surviving edges are scarred and darker at the original bearing seats.
  for(const v of [55.48,64.04]){
    for(const i of [i0,i1]){
      const u=center(i)+(i===i0?.272:-.272);
      box(m.hopper,u-.279,u+.279,v-.223,v+.223,5.251,7.789);
    }
  }
}

function overlook(k:Museum) {
  const {m,box,rail}=k;
  // In the middle of the river-side run, a separate dark steel structure
  // bridges the old discharge bays. Keep the throat and piers visible below.
  const a=center(17),b=center(27);
  box(m.zinc,a,b,55.43,64.17,7.53,7.611);
  box(m.deck,a+.061,b-.061,57.37,62.32,7.604,7.687);
  for (const v of [55.5,62.42]){
    for (let i=17;i<27;i++) {
      const u=center(i);
      box(m.glass,u+.043,u+pitch-.045,v,v+1.681,7.625,7.655);
      box(m.steel,u-.046,u+.046,v-.07,v+1.766,7.61,7.677);
    }
  }
  // The red bridge rises onto the deck. Divide the stair and the landing
  // so no tread crosses the upper gate in the curtain wall.
  const x=60.97;
  box(m.red,x-.908,x+.908,49.30,55.526,upper-.218,upper-.032);
  box(m.step,x-.835,x+.835,49.4,55.52,upper-.035,upper);
  const rise=(7.687-upper)/8;
  for(let i=0;i<8;i++){
    const v=52.576+i*.368;
    box(m.step,x-.839,x+.839,v,v+.368,upper-.01,upper+(i+1)*rise);
    box(m.steel,x-.817,x+.817,v,v+.042,upper+(i+1)*rise-.023,upper+(i+1)*rise+.004);
  }
  for(const side of [-1,1]) {
    const u=x+.871*side;
    const p=(t:number,h:number):Vec3=>[u,upper+h+Math.max(0,(t-52.576)/2.944)*(7.687-upper),t];
    for(const [a,b] of [[49.42,52.576],[52.576,55.52]]) {
      m.steel.strut(p(a,1.151),p(b,1.151),.043,6);
      m.black.strut(p(a,.071),p(b,.071),.043);
      m.red.strut(p(a,-.118),p(b,-.118),.088,4,.174);
      for(let i=0;i<9;i++) {
        const t=a+i*(b-a)/9;
        m.steel.strut(p(t,0),p(t,1.143),.021);
        m.steel.strut(p(t,.083),p(t+(b-a)/9,1.116),.02);
      }
    }
  }
  box(m.step,x-.865,x+.865,55.519,57.37,7.613,7.687);
  for(const u of [x-.874,x+.874])rail('v',55.52,57.37,u,7.687);
  for(const [start,stop] of [[a+.06,x-.874],[x+.874,b-.06]])rail('u',start,stop,57.39,7.687);
  rail('u',a+.06,b-.06,62.29,7.687);
  for(const t of [a+.063,b-.063])rail('v',57.39,62.29,t,7.687);
  for(let i=18;i<27;i+=2)box(m.warm,center(i)-.046,center(i)+.046,62.132,62.251,7.686,7.784);
}

export function museumHoppers(k:Museum) {
  track(k);
  line(k,0,7);
  line(k,15,32);
  overlook(k);
}
