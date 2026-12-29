import * as THREE from 'three';
import { front, localFace, sides, type Point } from './space-shanghai-block';
import { box, marinaKit, pontoon } from './space-shanghai-bund-marina-kit';
import { bench } from './space-shanghai-bund-marina-quays';
import { vessel } from './space-shanghai-bund-marina-boats';
import { tree } from './space-shanghai-planting';
import { member, railing, spanDeck } from './space-shanghai-walkway';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The Huangpu side of the International Shipping Service Center. Retain the
// three bank tangents and the 5.31 m clear deck from huishanEast. These
// furnishings and shade trees follow the park designer's description of the
// planted deck. The number, type and position of berthed vessels are illustrative.
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
// https://whlyj.sh.gov.cn/gqfc/20260616/4bdfd61033674502a239ef876f2b681c.html
const origin:Point=[906,205];
const local=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
const at=(x:number,y:number,z:number):Vec3=>[x-origin[0],y,z-origin[1]];
const requires=[1322937147];
const random=(n:number)=>Math.abs(Math.sin(n*344.017+36.89)*9887)%1;
const promenade=.705;

export const huishanEsplanade:ShanghaiSite={
  key:'huishanEsplanade',ways:[],requires,
  build(lots,material,font){
    const site=marinaKit(lots,material,font,'Huishan esplanade',origin);
    const {m,g}=site;
    // Step the sea wall out at each mooring bollard. The textured stone
    // courses end below the existing coping, above the waterline at .15.
    for(const [x0,z0,x1,z1] of [[704,237.47,798.2,234.2],[798.2,234.2,877.4,236.5],
      [918.2,238.1,949,238.6],[949,238.6,1153,244.57]]){
      const f=localFace(x0-origin[0],z0-origin[1],Math.atan2(z1-z0,x1-x0));
      const len=Math.hypot(x1-x0,z1-z0);
      const spans=Math.round(len/13.2);
      for(let j=0;j<spans;j++){
        const u=(j+.5)*len/spans,base=promenade;
        const s=f(u,base,-4.93);
        // Keep a clear straight accessible corridor along the waterfront.
        box(m.kerb,[.66,.197,.62],f(u,base+.097,-4.93));
        m.frame.strut(s,f(u,base+4.72,-4.93),.129,8);
        m.steel.strut(f(u,base+.146,-4.93),f(u,base+.85,-4.93),.196,8);
        m.steel.strut(f(u,base+4.65,-4.93),f(u,base+4.98,-3.21),.093,4,.168);
        box(m.frame,[.308,.14,.851],f(u,base+4.91,-3.47));
        for(const side of [-1,1]){
          const p=f(u+side*.085,base+4.819,-3.47);
          box(m.light,[.086,.053,.762],p);
        }
        box(m.light,[.187,.929,.109],f(u,base+3.689,-4.861));
        if((j+spans)%3!==0)bench(site,f,u+2.11,-4.744,base);
        if(j%3===1)bench(site,f,u-2.11,-4.744,base);
        // Irregular planted bays sit behind the seats on the sloping side.
        // Their retaining kerbs start below the slope and carry the light.
        const w=len/spans*.59;
        box(m.kerb,[w,.844,1.63],[u,.589,-6.721],f);
        box(m.hedge,[w-.248,.374,1.392],[u,1.149,-6.721],f);
        box(m.light,[w-.398,.043,.072],[u,.907,-5.892],f);
        for(let k=0;k<13;k++){
          const t=random(x0+j*37+k*3.82);
          const p=f(u+(k-6)*(w-.72)/13,1.364,-6.562-.341*t);
          g.add(new THREE.IcosahedronGeometry(.34+t*.164,0).scale(1,.6,1),
            (k+j)%8<2?m.bloom.material:m.hedge.material,p);
        }
        if(j%4===1||j%4===3){
          const u0=u-len/spans*.38;
          box(m.frame,[.392,.202,.671],[u0,base+.098,-.691],f);
          m.frame.strut(f(u0,base+.134,-.691),f(u0,base+.548,-.691),.216,10);
          m.steel.strut(f(u0-.24,base+.52,-.691),f(u0+.24,base+.52,-.691),.112,8);
        }
        // Form the raised returns and separately mounted amber wash.
        box(m.stone,[len/spans-.055,.235,.102],[u,.324,.477],f);
        box(m.light,[len/spans*.75,.062,.056],[u,.544,.491],f);
      }
    }
    // The original stone coping spans 918.2 to 1153 in a straight line.
    // The promenade follows the bend at x=949. Bridge that tapered seam
    // with a single drain, inset into the deck and stopping at the coping.
    const drain=(inland:boolean)=>[918.2,949,1153].map(x=>{
      const edge=238.1+6.47*(x-918.2)/(1153-918.2);
      const path=x===949?238.6:edge;
      return at(x,inland?.704:.715,inland?path-.49:edge-.452);
    });
    spanDeck(g,m.kerb.material,drain(true),drain(false),.107);
    // Complete the second row of street trees inside green areas
    // 870436406 and 870436407. No trunk or bed intrudes on cycleway 1122156603.
    for(const [x0,x1,z] of [[745,844,199.3],[981,1012,201.6],[1075,1151,191.6]]){
      for(let x=x0,i=0;x<x1;x+=6.93+random(x)*3.07,i++){
        const w=2.07+random(x)*1.28,h=7.18+random(x*13)*4.76;
        const p=at(x,.085,z+1.74*Math.cos(i));
        const [a,,b]=p;
        g.add(new THREE.CylinderGeometry(1.47,1.59,.22,14),m.kerb.material,[a,.015,b]);
        tree(g,p,h,w,m.bark.material,m.leaves.material);
        for(let k=0;k<9;k++){
          const t=2*Math.PI*k/9;
          g.add(new THREE.DodecahedronGeometry(.38+random(x+k)*.15).scale(1,.84,1),
            (k%4?m.hedge:m.bloom).material,[a+Math.cos(t),.24,b+Math.sin(t)]);
        }
      }
    }
    // Thin bronze fins and a recessed luminous soffit along the pavilion.
    // Keep the door-height clear opening on the central river-facing bay.
    const ring=lots.get('way/1322937147')!.points.slice(0,-1).map(local);
    sides(ring,(a,b,i,w)=>{
      const f=front(a,b),bays=Math.max(1,Math.round(w/2.58));
      const band=(u:number,y:number,z:number,l:number,h:number,t:number,lit=false)=>{
        box(lit?m.light:m.steel,[l,h,t],[u,y,z],f);
      };
      band(0,12.228,-.138,w,.492,.264);
      band(0,12.463,-.138,w,.049,.422);
      band(0,12.136,.009,w-.086,.074,.069,true);
      for(let j=0;j<bays;j++){
        const u=w*((j+.5)/bays-.5);
        if((i+j)%3!==0){
          for(let k=0;k<4;k++) {
            const end=u+(k-1.5)*.151;
            box(m.teak,[.069,4.581,.322],[end,8.702,.299],f);
          }
        }
        if(w>6){
          box(m.frame,[w/bays-.061,.227,.124],[u,5.677,1.719],f);
          band(u,5.681,1.792,w/bays-.246,.078,.064,true);
          for(const side of [-1,1]){
            const jx=u+side*w/bays*.349;
            m.frame.strut(f(jx,6.002,.401),f(jx,5.77,1.572),.057,6);
          }
        }
      }
    });
    // A planted roof with a perimeter inspection strip. Every planter
    // has its own base. Vary the upper profile so it reads against the sky.
    for(const [x,z,s] of [[920,207,3.5],[925,208,4.22],[931,208,4.64],[937,208,4.65],
      [943,207,4.57],[949,206,4.54],[955,205,4.12],[959,204,2.69]]){
      box(m.stone,[s,.405,2.641],at(x,12.199,z));
      box(m.hedge,[s-.229,.489,2.38],at(x,12.611,z));
      for(let k=0;k<7;k++)g.add(new THREE.DodecahedronGeometry(.515+.43*random(x+k)).scale(.745,1,.92),
        m.hedge.material,at(x+s*.12*(k-3),12.897,z+Math.sin(k)*.284));
    }
    return site.complete();
  },
};

// The same moulds, windows, fenders and braided cables as the west basin.
// Three gangways and eight fixed berths leave both fairways open.
export const huishanBerths:ShanghaiSite={
  key:'huishanBerths',ways:[],requires,
  build(lots,material,font){
    const site=marinaKit(lots,material,font,'Huishan berths',origin);
    const {g,m}=site;
    for(const [x,z] of [[930.2,169.2],[958.3,169.2],[992.4,169.6]]){
      const edge=(side:number)=>[at(x+side*.967,.589,z+1.15),at(x+side*.967,.79,176.95),at(x+side*.967,.04,183.15)];
      spanDeck(g,m.paving.material,edge(1),edge(-1),.154);
      for(const side of [-1,1]){
        const rim=edge(side);
        railing(g,m.steel.material,rim,1.069,1.76);
        for(let j=1;j<rim.length;j++)member(g,m.frame.material,rim[j-1],rim[j],.166,.143);
      }
    }
    for(const [x,z,len] of [[945,169.2,38],[988.7,169.6,41]]) {
      const spacing=(len-2)/5;
      for(let j=0;j<5;j++){
        const left=x+(j-2.5)*spacing;
        const px=left+spacing/2;
        if(j===0&&x===945||j===3&&x===988.7)continue;
        const beam=2.89+.62*random(px),reach=Math.min(8.24+j*.85,10.8);
        const stern:Point=local([px,z-1.875]);
        const length=x===945?7.3+j*.41:8.4+.644*j;
        vessel(site,{stern,heading:-Math.PI/2,length,beam,model:j%2?'express':'hardtop',
          navy:j%3===1,cleat:-spacing/2+.54,reach});
        // The west mooring cleat base is at .72. Bed each one on a
        // raised rectangular wood pad fixed to the existing .586 deck.
        for(const u of [-.381,Math.min(reach,length*.699+.813)])
          box(m.teak,[.347,pontoon-.578,.575],at(left+.373,(pontoon+.578)/2,z-1.875-u));
      }
    }
    return site.complete();
  },
};
