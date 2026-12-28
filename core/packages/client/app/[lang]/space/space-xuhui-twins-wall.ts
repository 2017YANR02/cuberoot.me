import { between, length } from './space-shanghai-block';
import { westMgmOpening } from './space-shanghai-west-mgm-frame';
import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { heading, mix } from './space-xuhui-survey';
import { at, normal, shifted, type Node, type Twin } from './space-xuhui-twins-layout';

// Each material is batched over the entire facade, including the canopy.
// The differences in tint follow bays and office partitions rather than
// assigning a new random colour to each window.
export function glassPalette(p:Plot) {
  p.surface('bay','glazing',0x286290,.36,.212,.014);
  p.surface('cool','glazing',0x163f71,.47,.213,.008);
  p.surface('high','glazing',0x407eaf,.32,.192,.051);
  p.surface('reading','glazing',0x627f96,.31,.26,.491);
  p.surface('showroom','glazing',0x8a857e,.294,.249,.971);
  p.surface('clerestory','glazing',0x94a4b7,.344,.211,.876);
  p.paint('waist',0x294e69,.367,.241,.044);
  p.paint('blade',0xc6d5db,.39,.264,.377);
  p.paint('silk',0xe2e3dc,.381,.272,1.179);
  p.paint('halo',0xffedd2,.295,.257,4.962);
  p.paint('porcelain',0xfff7de,.286,.266,5.014);
  p.paint('obstruction',0xff4737,.051,.26,3.261);
}

const entrance=8.07;
const rim=(t:Twin)=>t.height-(t.west?8.374:8.149);
const vertex=(n:Node,h:number,d=0)=>at(shifted(n.base,n.n,d),h);
const upright=(p:Plot,n:Node,k:string,y0:number,y1:number,w:number,d:number)=>{
  const point=(y:number,a:number,b:number):Vec3=>[
    n.base[0]+b*n.n[0]-a*n.n[1],y,n.base[1]+b*n.n[1]+a*n.n[0],
  ];
  const lo=-w/2,hi=w/2;
  p.quad(k,point(y0,lo,d),point(y1,lo,d),point(y1,hi,d),point(y0,hi,d));
  for(const s of [-1,1]){
    const u=s*hi,a=s===1?d:-.019,b=s===1?-.019:d;
    p.quad('steel',point(y0,u,a),point(y1,u,a),point(y1,u,b),point(y0,u,b));
  }
};

function floorPanels(p:Plot,t:Twin,ring:Node[]) {
  const upper=rim(t),rise=(upper-entrance)/t.courses;
  const corner=ring.filter((n,i)=>!n.tangent||!ring[(i+ring.length-1)%ring.length].tangent);
  for(let j=0;j<t.courses;j++){
    const low=entrance+j*rise,high=low+rise;
    const belt=t.belts.includes(j);
    const hotel=t.west&&j>34;
    let room=false,run=0;
    for(const [i,a] of ring.entries()) {
      const b=ring[(i+1)%ring.length];
      if(!run||a.side!==ring[i-1]?.side) {
        room=p.random()<(hotel?.42:.277);
        run=hotel?1:1+Math.floor(p.random()*4);
      }
      run--;
      const cool=a.side===2||a.side===5;
      const k=room?(hotel&&i%2===1?'showroom':'reading')
        :cool||i%5===0?'cool':j>t.courses*.59?'high':'bay';
      const open=t.west&&westMgmOpening(j,i);
      if(!open)p.quad(k,vertex(a,low),vertex(a,high),vertex(b,high),vertex(b,low));
      // Warm recessed lines and occasional roller blinds behind the fins.
      if(room&&a.tangent&&!belt&&p.random()<.67) {
        const h=high-.786,w=p.random()<.27?.313:.118;
        // Draw the same random numbers even in the newly transparent bays.
        if(!open)p.quad('light',vertex(a,h-w,.047),vertex(a,h,.047),vertex(b,h,.047),vertex(b,h-w,.047));
      }
    }
    // The continuous shelf is coarser than the panes, preserving a clean
    // silhouette when the remote package collapses the narrow mullions.
    for(const [i,a] of corner.entries()){
      const b=corner[(i+1)%corner.length],n=normal(a.base,b.base);
      const panel=(k:string,y:number,h:number,d:number)=>{
        const v=shifted(a.base,n,d),u=shifted(b.base,n,d);
        p.quad(k,at(v,y),at(v,y+h),at(u,y+h),at(u,y));
      };
      panel('waist',low,belt?1.658:.736,.051);
      panel('steel',low+.012,.127,.071);
      if(j>=t.courses-7)panel(j<t.courses-4?'silk':'halo',low+.465,.154,.106);
      panel('silver',low+(belt?1.612:.705),.064,.101);
      if(belt)for(let s=0;s<5;s++)panel('liner',low+.214+s*.275,.105,.111);
    }
  }

  for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    const end=a.top-.132;
    // A pair of glazed lights behind the wider silver primary fin.
    const q=between(a.base,b.base,.5),n=normal(a.base,b.base);
    const u=shifted(q,n,.027);
    if(a.tangent)p.pole('waist',...u,entrance,upper,.071,4);
    const w=a.tangent?.247:.185,d=a.tangent?.43:.294;
    const level=t.height*.642;
    upright(p,a,'blade',entrance,level,w,d);
    upright(p,a,'silk',level,upper-18.724,w,d);
    upright(p,a,'halo',upper-18.724,upper,w+.053,d);
    upright(p,a,'halo',upper,a.top,w+.139,d+.037);
    // Recessed metal ring and ventilated, slightly folded crown.
    p.quad('clerestory',vertex(a,upper),vertex(a,end),vertex(b,b.top-.132),vertex(b,upper));
    p.quad('silk',vertex(a,end,.09),vertex(a,a.top,.09),vertex(b,b.top,.09),vertex(b,b.top-.132,.09));
    p.quad('blade',vertex(a,a.top,.09),vertex(a,a.top,-.762),vertex(b,b.top,-.762),vertex(b,b.top,.09));
    p.quad('steel',vertex(b,upper,-.761),vertex(b,b.top,-.761),vertex(a,a.top,-.761),vertex(a,upper,-.761));
    for(let row=0;row<4;row++){
      const h=upper+.515+row*.635;
      p.quad(row%2?'steel':'liner',vertex(a,h,.087),vertex(a,h+.151,.087),vertex(b,h+.151,.087),vertex(b,h,.087));
    }
    if(a.tangent){
      const c={...a,base:q,n};
      upright(p,c,'silk',upper,mix(a.top,b.top,.5),.099,.198);
    }
  }
}

// The West Bund lettering sits proud of the silver fins. The folded
// strokes at the left are drawn in the plane of the same facet.
function sign(p:Plot,t:Twin,ring:Node[],side:number) {
  const edge=ring.filter(n=>n.side===side),a=edge[0].base;
  const b=edge[edge.length-2].base,w=length(a,b);
  const [x,z]=between(a,b,side===1?.568:.5);
  const y=t.height-(t.west?9.31:9.47);
  const f=facade(p,x,z,heading(b,a));
  const s=Math.min(1,w/25);
  for(const dy of [-1.41,1.41])f.box('waist',0,y+dy*s,.568,s*15.45,.141,.207);
  f.label('porcelain','西岸',2.623*s,y,.708,s*9.34,s*3.95,.231);
  const slash=(l:number,r:number,bottom:number,top:number)=>{
    const v=(u:number,h:number)=>f.at(u*s,y+h*s,.873);
    p.quad('porcelain',v(l-.34,bottom),v(l+.34,bottom),v(r+.34,top),v(r-.34,top));
  };
  for(let j=0;j<3;j++)slash(-7.636+j*.974,-5.72+j*.974,-1.921,1.921);
  slash(-2.344,-3.814,-1.921,1.921);
  slash(-3.481,-4.309,-1.921,.048);
}

function roof(p:Plot,t:Twin,ring:Node[]) {
  const deck=rim(t)+.207;
  const edge=ring.filter(n=>!n.tangent||n===ring[0]);
  p.slab('steel',edge.map(n=>shifted(n.base,n.n,-.494)),deck-.46,deck);
  for(const [i,a] of edge.entries()){
    const b=edge[(i+1)%edge.length];
    const v=shifted(a.base,a.n,-2.27),u=shifted(b.base,b.n,-2.27);
    p.stick('liner',v,u,deck+.167,.159,.222);
    p.stick('blade',v,u,deck+.289,.099,.127);
    if(i%3===1){
      const at=shifted(a.base,a.n,-1.051);
      p.pole('steel',...at,deck,a.top+.177,.1,6);
      p.pole('obstruction',...at,a.top+.142,a.top+.386,.215,7);
    }
  }
  const f=facade(p,...t.center,.47);
  f.box('panel',-.419,deck+1.863,-.419,23.81,3.742,14.869);
  f.box('blade',-.419,deck+3.794,-.419,24.083,.131,15.041);
  f.box('liner',-.419,deck+3.897,-.419,23.412,.102,14.493);
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=-8.675+5.475*i,z=d*3.411;
      f.box('steel',x,deck+4.185,z,4.374,.55,4.565);
      const [u,,v]=f.at(x,0,z);
      p.pole('liner',u,v,deck+4.445,deck+4.733,3.381,16);
      const tip=(n:number):Vec3=>[u+Math.sin(n*Math.PI/8)*1.681,deck+4.711,v+Math.cos(n*Math.PI/8)*1.681];
      for(let j=0;j<16;j++)p.tri('waist',[u,deck+4.711,v],tip(j),tip(j+1));
      p.band('blade',u,v,1.745,deck+4.754,.145,.132,16);
      p.pole('steel',u,v,deck+4.697,deck+4.848,.413,7);
      for(let j=0;j<5;j++){
        const angle=j*Math.PI/5,c=Math.cos(angle)*1.612,s=Math.sin(angle)*1.612;
        f.beam('steel',[x-c,deck+4.747,z-s],[x+c,deck+4.747,z+s],.057);
      }
    }
    const cx=d*15.612;
    f.box('panel',cx,deck+1.211,0,3.076,2.423,6.043);
    f.box('silver',cx,deck+2.476,0,3.344,.135,6.192);
    f.box('liner',cx,deck+1.091,3.079,1.458,2.171,.136);
  }
}

export function towerWall(p:Plot,t:Twin,ring:Node[]){
  floorPanels(p,t,ring);
  roof(p,t,ring);
  for(const i of [1,2,3,4])sign(p,t,ring,i);
}
