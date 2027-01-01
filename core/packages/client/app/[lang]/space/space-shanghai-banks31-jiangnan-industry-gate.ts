import { between, length, sides, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { gateCentre, gatePlan, gateRadius, industryGateKey } from './space-shanghai-banks31-jiangnan-industry-plan';
import { worksite, type Worksite } from './space-shanghai-banks31-jiangnan-industry-kit';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';

// The architect describes a 35 m diameter cylinder with longitudinal,
// circumferential and diagonal members and a cantilever to the north.
// https://m.thepaper.cn/newsDetail_forward_29540225
// https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20260525/0eda5f468caa42b3abca388005a3a35a.html
const axisY=24.673;
const n=22, m=18;
const end=-90.209, start=79.86;
const depth=(j:number)=>end+j*(start-end)/m;
const arch=(u:number,j:number,inset=0):Vec3=>{
  const a=u*Math.PI/n,r=gateRadius-inset;
  return [gateCentre-r*Math.cos(a),axisY+r*Math.sin(a),depth(j)];
};

function barrel(k:Worksite) {
  const {beam,flange,silver,red,box}=k;
  for(let i=0;i<=n;i++) {
    flange.strut(arch(i,0,.488),arch(i,m,.488),.328);
    if (i===n) continue;
    for(let j=0;j<=m;j++) {
      const brace=j===0||j===m||j%3===1;
      const a=arch(i,j,.281),b=arch(i+1,j,.281);
      flange.strut(a,b,brace?.438:.302);
      if(brace) {
        beam.strut(arch(i,j,1.262),arch(i+1,j,1.262),.215);
        flange.strut(arch(i,j,i%2===0?.237:1.294),arch(i+1,j,i%2===0?1.294:.237),.199);
      }
      if(j===m)continue;
      beam.strut(a,arch(i+1,j+1,.281),.211);
      if(j<3 || j>m-3 || i<2 || i>n-4) {
        beam.strut(b,arch(i,j+1,.281),.192);
      } else {
        silver.quad(arch(i,j),arch(i,j+1),arch(i+1,j+1),arch(i+1,j));
        beam.quad(arch(i,j,.112),arch(i+1,j,.112),arch(i+1,j+1,.112),arch(i,j+1,.112));
      }
    }
  }
  // The north return stops in mid-air. A partial inner truss carries
  // the lower arc back towards the podium behind the tunnel shaft.
  for(let i=-8;i<0;i++) {
    const from=6+Math.max(0,-i-4),to=m-2;
    flange.strut(arch(i,from,.488),arch(i,to,.488),.322);
    for(let j=from;j<=to;j++) {
      beam.strut(arch(i,j,.281),arch(i+1,j,.281),.271);
      if(j<to) {
        flange.strut(arch(i,j,.281),arch(i+1,j+1,.281),.222);
        flange.strut(arch(i+1,j,.281),arch(i,j+1,.281),.249);
      }
    }
  }
  // Paired temporary towers and caps under the cantilever. The mast
  // of the neighbouring vent sits outside the eastern post.
  for(const j of [2,5,9,13,17]) for(const i of [0,n]) {
    const [u,h,v]=arch(i,j,.49);
    k.foundation(beam,u,1.074,v,1.648,1.647);
    box(j<6?red:flange,u,h/2,v,.948,h,.972);
    box(red,u,h-.252,v,1.791,.392,1.619);
    for(const s of signs) beam.strut([u,axisY-4.818,v],[u,h,v+3.74*s],.261);
  }
}

function podium(k:Worksite) {
  const {g,box,beam,flange,shade,red,silver}=k;
  const plate:Plan=[[-206.718,-13.697],[-194.779,-31.614],[-151.524,-31.614],
    [-151.524,78.807],[-239.903,78.807],[-220.713,19.031]];
  g.extrude({points:gatePlan},footing,.217-footing,k.concrete.material);
  for(const [p,y] of [[gatePlan,7.443],[gatePlan,14.736],[plate,22.931]] as const) {
    g.extrude({points:p},y-.274,.274,k.concrete.material);
    sides(p,(a,b,i)=>{
      if(!(p===gatePlan&&i===1)) k.edge(a,b,y);
    });
  }
  for(const x of [-194.093,-159.671]) {
    for(const z of [-13.36,55.318]) {
      k.foundation(shade,x,22.774,z,10.161,16.483);
      for(const side of signs)box(beam,x+side*4.763,11.489,z,.769,22.771,17.005);
    }
  }
  sides(gatePlan,(a,b,i,w)=>{
    const n=Math.ceil(w/13.1);
    for(let j=0;j<n;j++) {
      const [x,z]=between(a,b,j/n);
      k.foundation(beam,x,22.901,z,.807,.851);
      for(const t of signs)box(flange,x+t*.441,11.523,z,.152,22.834,.968);
      if(i!==4&&i!==3)continue;
      const toe:Vec3=[x,3.143,z],heel:Vec3=[x-2.896,13.667,z];
      flange.strut(toe,heel,.589);
      flange.strut(heel,[x-7.99,22.467,z],.448);
    }
  });
  const a=plate[4],b=plate[5],width=length(a,b);
  const n=Math.ceil(width/6.627);
  for(let i=0;i<n;i++) {
    const [x,z]=between(a,b,i/n);
    const u=gateCentre-gateRadius+.638;
    beam.strut([x,21.727,z],[u,21.727,z],.385,4,.494);
    if(i%2===0) {
      k.foundation(red,x+1.824,21.77,z,.447,.571);
      flange.strut([x+1.824,20.94,z],[u,13.782,z],.263);
    }
  }

  // Diagonal roof glazing has not yet been installed. Carry the
  // lattice over the narrow slot between the two rolled roofs.
  const nx=10,nz=24;
  const p=(i:number,j:number):Vec3=>{
    const t=i/nx;
    return [-178.696+t*21.685,27.86+7.472*t+2.138*Math.sin(t*Math.PI),-38.713+118.529*j/nz];
  };
  for(let i=0;i<=nx;i++) {
    silver.strut(p(i,0),p(i,nz),.246);
    if(i===nx)continue;
    for(let j=0;j<=nz;j++) {
      if(j%2===0)flange.strut(p(i,j),p(i+1,j),.336);
      if(j===nz)continue;
      flange.strut(p(i,j),p(i+1,j+1),.219);
      flange.strut(p(i,j+1),p(i+1,j),.219);
    }
  }
  for(let j=0;j<=nz;j+=4) {
    const [x,y,z]=p(nx,j);
    k.foundation(beam,x,y,z,.851,.719);
    beam.strut([x-7,22.823,z],[x,y,z],.386);
    const [u,h]=p(0,j);
    beam.strut([u,h,z],[u,22.697,Math.max(-31.11,Math.min(78.221,z))],.424);
  }
}

export const industryGate:ShanghaiSite={
  key:industryGateKey,ways:[],requires:[307448821,307448822],
  build(lots,material) {
    const k=worksite('Industrial Museum Gate',lots,material);
    podium(k);
    barrel(k);
    return k.build();
  },
};
