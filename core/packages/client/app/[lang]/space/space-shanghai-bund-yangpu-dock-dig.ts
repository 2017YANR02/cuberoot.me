import type { Vec3 } from './space-state';
import { first,flank,rail,rod,section,signs,type Yard } from './space-shanghai-bund-yangpu-dock-kit';
import { ridge,riverFront,spacing,surveyNorth,wallHalf } from './space-shanghai-bund-yangpu-dock-station';

const a=first.at;
const caisson=-1.45, north=caisson-24, south=caisson+24;
const halfWindow=7.64;
function platform({m}:Yard) {
  // The deck runs around (never through) the protected area. Between
  // the rails and the caisson a pair of recessed service galleries remains.
  section(m.slab,a,-9.77,9.77,-.283,0,surveyNorth,north-.278);
  section(m.slab,a,-9.77,9.77,-.282,0,south+.278,riverFront);
  for(const e of signs) {
    const f=flank(a,e,0);
    const n=e>0?-riverFront:surveyNorth,s=e>0?-surveyNorth:riverFront;
    section(m.slab,f,n,s,-.278,0,9.77,wallHalf-.026,'z');
    const l=e===1?-south-.278:north-.278,r=e===1?-north+.278:south+.278;
    section(m.white,f,l,r,-1.499,.088,9.706,9.84);
    section(m.iron,f,l,r,-1.658,-1.46,halfWindow+.074,9.709);
    rail(m.black,f,l,r,0,9.803,true,1.058);
    section(m.steel,f,l+.048,r-.048,-1.456,-1.307,halfWindow-.046,halfWindow+.36);
    section(m.slab,f,l+.084,r-.084,-1.359,-.244,halfWindow-.076,halfWindow+.118);
    section(m.iron,f,l+.07,r-.07,-.324,-.097,halfWindow-.142,halfWindow+.254);
    for(const y of [-.681,-.574])rod(m.iron,f,[l,y,9.62],[r,y,9.62],.041);
    for(let j=0;j<5;j++) {
      const u=l+3.05+j*10.46;
      rod(m.steel,f,[u,-1.407,9.659],[u,-.418,9.659],.045);
      section(m.enamelRed,f,u-.259,u+.259,-1.458,-.878,9.231,9.637);
    }
    // Concrete pedestals below the working platform.
    for(let j=0;j<8;j++) {
      const u=-e*(surveyNorth+.412+j*spacing);
      section(m.edge,f,u-.331,u+.331,-10.402,-.275,11.669,12.261);
    }
  }
  for(const z of [north-.278,south+.278]) {
    rail(m.black,a,-9.751,9.751,0,z,true,1.064);
    section(m.white,a,-9.712,9.712,-1.508,.046,z-.065,z+.065);
  }
}

function curvedCradle({m}:Yard) {
  // 22 transverse steel sections, 48 x 19 x 9 m overall. A dark top
  // collar masks the seam to the stainless tracks of the protective cover.
  const ring=(j:number,z:number):Vec3=>{
    const t=Math.PI*j/16;
    return a(9.5*Math.cos(t),-.416-9*Math.sin(t),z);
  };
  for(let j=0;j<16;j++) {
    m.gate.quad(ring(j,north),ring(j+1,north),ring(j+1,south),ring(j,south));
    m.gate.triangle(a(0,-.416,north),ring(j,north),ring(j+1,north));
    m.gate.triangle(a(0,-.416,south),ring(j+1,south),ring(j,south));
  }
  for(let i=0;i<=22;i++) {
    const z=north+i*(south-north)/22;
    const points=Array.from({length:17},(_,j)=>ring(j,z));
    m.iron.chain(points,.091);
    if(i%2===1) {
      section(m.edge,a,-4.829,4.829,-10.41,-9.424,z-.352,z+.352);
      for(const e of signs) rod(m.edge,a,[0,-9.549,z],[e*5.162,-8.011,z],.671,.349);
    }
  }
  for(const e of signs) {
    const x=e*9.405;
    rod(m.gate,a,[x,-.509,north],[x,-.509,south],.351,.312);
  }
}

// Only silt and coarse pale patches are evident below the cover in the
// public launch photographs. Do not invent an excavated deck or artefacts.
function sediment({m}:Yard) {
  const surface=(x:number,z:number)=>-1.103+.147*Math.sin(.832*x+.639*z)
    +.085*Math.cos(.984*x-.69*z)+.108*Math.sin(1.012*z);
  const material=(x:number,z:number)=>(Math.abs(x+1.85*Math.cos(.398*z))>5.42
    ||Math.cos(z*.583)+Math.sin(x*.692+.343*z)>.935)?m.umber:m.silt;
  const bed=(i:number,j:number):Vec3=>{
    const x=(i-8)*.96+(i>0&&i<16?.211*Math.sin(3.12*i+4.56*j):0);
    const z=north+1.5*j+(j>0&&j<32?.221*Math.sin(2.398*i+7.309*j):0);
    return a(x,surface(x,z),z);
  };
  for(let i=0;i<16;i++) for(let j=0;j<32;j++){
    const x=(i-7.5)*.96,z=north+1.5*j+.75;
    const q=bed(i,j),r=bed(i+1,j),s=bed(i+1,j+1),p=bed(i,j+1);
    material(x,z).triangle(q,p,s);
    material(x+.33,z-.37).triangle(q,s,r);
  }
  // Low clumps sit partly buried in the bed. No loose points or decals.
  for(let i=0;i<138;i++) {
    const x=5.16*Math.sin(i*1.982)+1.17*Math.cos(.612*i);
    const z=caisson+21.52*Math.sin(i*9.183);
    const y=surface(x,z),w=.068+.106*(1+Math.cos(i*12.114));
    const A=a(x,y+.146,z),B=a(x-w,y-.314,z-.088),C=a(x+.142,y-.313,z-w);
    const D=a(x+w,y-.32,z+.128),E=a(x-.154,y-.321,z+.26);
    const coat=i%9===1?m.edge:i%3===0?m.floor:m.umber;
    coat.triangle(A,C,B);coat.triangle(A,D,C);coat.triangle(A,E,D);coat.triangle(A,B,E);
  }
}

function cover({m}:Yard) {
  // Telescopic lids in their closed position. Adjacent pairs nest at
  // slightly different levels; there is no glass surface outside the tracks.
  const size=48/8;
  for(let i=0;i<8;i++){
    const h=i%2===0?.045:-.111;
    const n=north+i*size,s=n+size;
    const height=(x:number)=>h+1.037-.01628*x*x;
    for(let j=0;j<8;j++){
      const l=(j/4-1)*halfWindow,r=((j+1)/4-1)*halfWindow;
      m.clear.quad(a(l,height(l),n),a(l,height(l),s),a(r,height(r),s),a(r,height(r),n),l,n,r,s);
      for(let t=0;t<=4;t++) {
        const z=n+(size-.087)*t/4+.043;
        const trim=t===0||t===4;
        rod(trim?m.iron:m.gate,a,[l,height(l)+.009,z],[r,height(r)+.009,z],trim?.124:.051,trim?.137:.051);
      }
    }
    for(let j=-4;j<=4;j++) {
      const x=j*halfWindow/4;
      rod(m.gate,a,[x,height(x),n+.029],[x,height(x),s-.026],.063,.077);
    }
    for(const e of signs) {
      const x=e*halfWindow;
      section(m.gate,a,x-.109,x+.109,-.164,height(x)+.039,n+.008,s-.008);
      for(const z of [n+.17,s-.17])section(m.steel,a,x-.145,x+.145,-.246,-.017,z-.091,z+.091);
    }
  }
  for(const z of [north,south]) {
    const c=z===north?.045:-.111;
    for(let j=0;j<8;j++) {
      const l=(j/4-1)*halfWindow,r=((j+1)/4-1)*halfWindow;
      const y=(x:number)=>c+1.02-.01628*x*x;
      const A=a(l,-1.462,z),B=a(r,-1.462,z),C=a(r,y(r),z),D=a(l,y(l),z);
      if(z===south)m.blue.quad(A,B,C,D);
      else m.blue.quad(B,A,D,C);
    }
  }
}

function gantry({m}:Yard) {
  // The ivory service gantry straddles the glass. Its four feet run on
  // the recessed rails below the black perimeter guard.
  const z=-20.88;
  for(const e of signs) {
    const x=e*8.883;
    for (const side of signs) {
      const v=z+side*.788;
      rod(m.enamel,a,[x,-1.389,v],[x,2.646,v],.193,.249);
      rod(m.enamel,a,[x,-.956,v],[x-e*.774,2.604,v],.146,.182);
      section(m.iron,a,x-.194,x+.194,-1.46,-1.24,v-.418,v+.418);
    }
    section(m.enamel,a,x-.211,x+.211,2.361,2.617,z-1.321,z+1.321);
    rod(m.gate,a,[x,-1.431,north+.057],[x,-1.431,south-.068],.076,.096);
  }
  section(m.enamel,a,-9.261,9.261,2.538,2.822,z-.919,z+.919);
  for(const side of signs) {
    const h=z+side*.847;
    rail(m.enamel,a,-9.149,9.149,2.817,h,false,.965);
    section(m.iron,a,-9.168,9.168,2.813,2.958,h-.076,h+.076);
  }
  section(m.enamel,a,-7.408,-5.829,2.924,3.451,z-.851,z+.851);
  section(m.steel,a,-7.066,-6.133,3.419,3.749,z-.392,z+.392);
  m.gate.strut(a(-6.601,3.741,z-.572),a(-6.601,3.741,z+.574),.417,9);
  m.black.chain([a(-6.156,3.218,z),a(-4.593,2.883,z),a(3.866,2.883,z),
    a(4.198,3.068,z),a(3.85,3.278,z),a(-.213,3.278,z),a(-.352,3.628,z)],.101,6);
}

function fittings(k:Yard) {
  const {m}=k;
  for(const e of signs) {
    const f=flank(a,e,0);
    const start=e===1?-27.48:surveyNorth+.36,end=e===1?-surveyNorth-.36:27.48;
    section(m.iron,f,start,end,5.379,5.951,11.721,12.351);
    rod(m.yellow,f,[start,5.484,11.672],[end,5.484,11.672],.039,.055);
    section(m.steel,f,start,end,8.152,8.613,9.823,10.583);
    rod(m.enamelRed,f,[start,7.252,12.376],[end,7.252,12.376],.087);
    for(let j=0;j<7;j++) {
      const u=-e*(surveyNorth+(j+.5)*spacing);
      section(m.white,f,u-3.527,u+3.527,2.978,4.497,11.827,12.457);
      for(let v=0;v<4;v++) {
        const x=u+(v-1.5)*1.722;
        m.steel.strut(f(x,3.753,11.891),f(x,3.753,11.575),.441,8);
        section(m.gate,f,x-.186,x+.186,3.622,3.896,11.593,11.656);
      }
      rod(m.steel,f,[u,8.566,10.239],[u,ridge(10.239)-.219,10.239],.059);
      section(m.enamelRed,f,u-3.891,u-3.484,.309,1.682,12.303,12.42);
      section(m.white,f,u-3.83,u-3.56,1.193,1.426,12.29,12.302);
      section(m.white,f,u-3.818,u-3.562,.449,.798,12.288,12.304);
    }
  }
  for(let i=0;i<7;i++) {
    const z=surveyNorth+spacing*(i+.5);
    for (const x of [-5.178,0,5.178]) {
      const h=x===0?9.087:8.592;
      rod(m.iron,a,[x,ridge(x)-.208,z],[x,h,z],.038);
      m.steel.strut(a(x,h-.127,z),a(x,h+.017,z),.426,9);
      section(m.light,a,x-.144,x+.144,h-.157,h-.124,z-.151,z+.151);
    }
    for(const e of signs) rod(m.enamelRed,a,[0,11.984,z],[e*12.817,ridge(12.817)-.821,z],.052);
  }

  // Separate overhead travelling crane above the service gantry.
  const z=-15.745;
  for(const dz of signs) {
    const u=z+dz*.501;
    section(m.iron,a,-12.35,12.35,5.96,6.436,u-.094,u+.094);
    section(m.iron,a,-12.35,12.35,5.946,6.046,u-.176,u+.176);
    section(m.yellow,a,-1.341,1.219,5.926,6.148,u-.195,u+.195);
  }
  section(m.yellow,a,-1.267,1.166,6.068,6.448,z-.738,z+.738);
  section(m.iron,a,-.408,.342,5.528,6.158,z-.391,z+.391);
  for(const e of signs)rod(m.black,a,[.22*e,5.611,z],[.16*e,3.833,z],.028);
  section(m.yellow,a,-.237,.237,3.667,3.946,z-.123,z+.123);
  m.black.chain([a(0,3.697,z),a(-.132,3.512,z),a(-.127,3.352,z),a(.083,3.28,z),a(.189,3.409,z)],.063,6);
}

export function archaeology(k:Yard) {
  platform(k);
  curvedCradle(k);
  sediment(k);
  cover(k);
  gantry(k);
  fittings(k);
}
