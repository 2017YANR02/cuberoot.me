import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { hotelSign } from './space-shanghai-west-intercity-facade';
import { pi, signs, type IC } from './space-shanghai-west-intercity-kit';

// Short, black legs and a woven shell around a light outdoor cushion.
// The same stackable chairs stand outside the ground-floor cafe and upstairs.
export function outdoorChair(k:IC,x:number,y:number,z:number,a:number) {
  const {box,m}=k;
  const c=Math.cos(a),s=Math.sin(a);
  const at=(u:number,h:number,d:number):Vec3=>[x+u*c-d*s,y+h,z+u*s+d*c];
  for (const i of signs) for (const j of signs)
    m.black.strut(at(i*.245,.006,j*.241),at(i*.208,.424,j*.208),.029,5);
  box(m.black,...at(0,.403,0),.529,.051,.492,a);
  box(m.ash,...at(0,.463,0),.516,.079,.487,a);
  const shell=(t:number,h:number) => at(.307*Math.sin(t),.459+h*(.274+.132*Math.cos(t)),
    -.272*Math.cos(t)*(.985+h*.17));
  for (const h of [0,.54,1]) {
    const line=Array.from({length:13},(_,i)=>shell((i-6)*.335,h));
    m.black.chain(line,.023);
  }
  for(let i=-6;i<=6;i++) {
    const t=i*.335;
    m.charcoal.strut(shell(t,0),shell(t+.132,1),.018);
    if(i<6)m.ash.strut(shell(t+.228,.135),shell(t+.029,.852),.028);
  }
}
export function outdoorTable(k:IC,x:number,y:number,z:number) {
  const {drum,m}=k;
  drum(m.black,x,y+.038,z,.229,.059,.211,12);
  drum(m.black,x,y+.371,z,.046,.652,.036,9);
  drum(m.black,x,y+.71,z,.39,.049,.39,18);
  drum(m.glass,x,y+.739,z,.379,.013,.379,18);
}

export function forecourt(k:IC,material:MaterialFactory) {
  const {m,font,box,drum,slab}=k;
  const garden=new Plot(material,font,0,0,'IntercityHotel Longtai Road');
  garden.surface('bark-ridge','bark',0x604a3a,.013,.89,.03);
  const plants=new Plants(garden);
  // The kerb follows the measured course of Longtai Road, not the skewed
  // south wall. The existing asphalt and the existing west street stay put.
  const edge=(x:number)=>37.51+.037*x;
  slab(m.terrace,[[-41.45,16],[38.19,16],[38.19,edge(38.19)],[-41.45,edge(-41.45)]],-.32,0);
  const stripes=[-38.2,-26.17,-5.98,-5.76,5.76,5.98,26.17,36.4];
  for(const x of stripes) box(m.charcoal,x,.006,(16+edge(x))/2,.076,.012,edge(x)-16);
  for(const d of [28.53,33.618]) box(m.steel,-1.66,.006,d,79.58,.012,.072,.0369);
  box(m.ash,-1.67,.026,37.36,79.61,.053,.172,.0369);
  // Paired clipped hedges, young trees, a topiary cluster at the cafe
  // and a low freestanding hotel name behind the east planting.
  for(const s of signs) {
    for(const x0 of [5.74,13.95,22.44,30.86]) {
      const x=x0*s,z=x0===5.74?22.48:24.63;
      const w=x0===5.74?2.87:5.69;
      box(m.charcoal,x,.096,z,w,.192,1.806);
      box(m.leaf,x,.287,z,w-.135,.21,1.645);
      for(let j=0;j<Math.floor(w*1.7);j++){
        const u=x-w/2+.42+(w-.84)*j/(Math.floor(w*1.7)-1);
        for(const k of signs) plants.bush(u,.28,z+k*.369,.48,.427+.092*garden.random());
      }
      const h=4.15+.58*garden.random();
      plants.tree('camphor',x,.31,z,h,1.44+garden.random()*.32);
      for(let i=0;i<3;i++){
        const theta=i*2*pi/3+.15;
        const dx=Math.cos(theta),dz=Math.sin(theta);
        m.charcoal.strut([x+.78*dx,.325,z+.78*dz],[x+.072*dx,1.785,z+.072*dz],.053,6);
      }
    }
    for(const u of [4.15,18.51,32.92]) {
      const x=u*s,z=33.43+.037*x;
      box(m.charcoal,x,.076,z,2.24,.152,2.05);
      box(m.leaf,x,.16,z,2.126,.049,1.951);
      plants.tree('plane',x,.168,z,4.82+garden.random()*.67,1.47+.37*garden.random());
      for(let i=0;i<7;i++)plants.bush(x+.691*Math.cos(i*.898),.161,z+.648*Math.sin(i*.898),.418,.35,true);
    }
    const x=s*10.23,z=31.64+.037*x;
    drum(m.black,x,2.775,z,.082,5.55,.063,8);
    box(m.black,x,5.558,z+.429,.264,.145,1.15);
    box(m.lamp,x,5.485,z+.596,.208,.024,.72);
    box(m.black,x,.21,z,.31,.42,.33);
    for(let j=0;j<5;j++){
      const u=(j+1)*s*1.28;
      drum(m.steel,u,.344,35.33+.037*u,.064,.676,.064,8);
      drum(m.black,u,.597,35.33+.037*u,.07,.057,.07,8);
    }
  }
  box(m.charcoal,8.27,.824,24.35,3.808,1.648,.252);
  hotelSign(k,8.27,1.128,24.489,3.191);
  for (const x of [-24.38,-20.93,-17.48,-14.03,-10.58,-7.13]) {
    outdoorTable(k,x,0,17.648);
    for(const s of signs) outdoorChair(k,x+.925*s,0,17.585,s*1.301);
  }
  for (let i=0;i<8;i++) {
    const hx=-7.56-.418*i,h=1.07+.246*Math.cos(i*1.72);
    drum(m.charcoal,hx,h*.51,21.37,.041,h,.028,6);
    plants.bush(hx,h-.184,21.37,.49,.85,i%2===0);
  }
  plants.flush();
  return garden.finish();
}
