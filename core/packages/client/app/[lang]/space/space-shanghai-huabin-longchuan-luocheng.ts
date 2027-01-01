import { block, front, length, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import {
  luochengBalustrades, luochengCrossing, luochengEnd, luochengPanels, luochengPlanting, luochengPoint,
} from './space-shanghai-huabin-longchuan-luocheng-plan';
import { luochengWestKey } from './space-shanghai-huabin-longchuan-luocheng-road';
import { longchuanRoadY } from './space-shanghai-huabin-longchuan-plan';
import type { line, palette, plant, streetPavement } from './space-shanghai-huabin-longchuan-street';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

type Street={
  line:typeof line; palette:typeof palette; plant:typeof plant; streetPavement:typeof streetPavement;
};

const origin=luochengPoint(luochengEnd/2,0);
const local=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
const base=longchuanRoadY-.011;

// The red brick border follows the public pavement down the dropped
// kerb. Match the actual panel endpoints, including both ramp toes.
function pavingDetail({g,finish}:ReturnType<typeof block>,m:ReturnType<Street['palette']>){
  const brick=new Members(g,exteriorFinish(finish('Faded brick pavers',0x94756a,.034,.924,.022),'tile'));
  const soil=new Members(g,finish('Plane tree pits',0x695c49,.017,.962,.015));
  const at=(u:number,d:number,h:number)=>m.at(luochengPoint(u,d),h);
  for(const {a,b}of luochengPanels){
    if(b.u>562)break;
    const n=Math.round((b.u-a.u)/1.691);
    if(!n)continue;
    const pitch=(b.u-a.u)/n;
    for(const sign of [-1,1]){
      const start=sign<0?a.north:a.south,end=sign<0?b.north:b.south;
      const from=sign<0?-6.723:5.049,to=sign<0?-5.049:6.833;
      const pt=(u:number,d:number)=>at(u,d,start.y+(end.y-start.y)*(u-a.u)/(b.u-a.u)+.007);
      for(let i=0;i<n;i++){
        const u=a.u+pitch*i,v=u+pitch-.017;
        const tile=(l:number,r:number,s:number,t:number)=>brick.quad(pt(l,s),pt(r,s),pt(r,t),pt(l,t),s,l,t,r);
        tile(u,u+.173,from,to);
        tile(u+.173,v,from,from+.178);
        tile(u+.173,v,to-.178,to);
      }
    }
  }
  for(const {u,d,y}of luochengPlanting.trees){
    if(u>=562)continue;
    const v=d*5.318;
    const pit=(batch:Members,r:number,level:number)=>{
      const p=(x:number,z:number)=>at(u+x,v+z,y+level);
      batch.quad(p(-r,-r),p(r,-r),p(r,r),p(-r,r));
    };
    pit(m.stone,.511,.013);
    pit(soil,.434,.019);
  }
  // Slots sit on the cycle-lane side of the kerb, below the paving.
  for(let u=27.91;u<562;u+=24.67)for(const sign of [-1,1]){
    const point=(x:number,d:number,h=0)=>at(u+x,4.502*sign+d,longchuanRoadY+.009+h);
    m.iron.quad(point(-.354,-.168),point(.354,-.168),point(.354,.168),point(-.354,.168));
    for(let j=-4;j<=4;j++){
      const x=j*.077;
      m.stone.quad(point(x,-.159,.005),point(x+.026,-.159,.005),
        point(x+.026,.159,.005),point(x,.159,.005));
    }
  }
  brick.flush();
  soil.flush();
}

function fencing({palette}:Street,{rails,key}:typeof luochengBalustrades[number]):ShanghaiSite{
  return {key,ways:[],requires:[163798693],
    build(lots,material){
      const s=block('Luocheng pedestrian railing',origin,lots,material);
      const m=palette(s,origin);
      // The long diagonal strips fold down at each short black post.
      // Posts and rails have depth. The five diagonal rods are two-sided.
      for(const [i,{a,b}] of rails.entries()){
        const w=length(a,b),f=front(local(b),local(a)),n=Math.max(1,Math.round(w/2.624));
        const p=w/n;
        const post=(x:number,h:number)=>{
          box(f,m.iron,x,.13+h/2,0,.071,h,.071);
          box(f,m.silver,x,.134+h,0,.089,.035,.089);
        };
        for(let j=0;j<n;j++){
          const x=-w/2+j*p;
          post(x,.951);
          post(x+p/2,.779);
          for(let k=0;k<5;k++){
            const h=.493+.131*k;
            const q=x+p/2;
            m.silver.quad(f(x,h),f(q,h-.284),f(q,h-.259),f(x,h+.025));
            m.silver.quad(f(q,h-.284),f(x+p,h),f(x+p,h+.025),f(q,h-.259));
          }
        }
        box(f,m.silver,0,1.021,0,w,.039,.041);
        if(i===rails.length-1||length(b,rails[i+1].a)>.08)post(w/2,.951);
      }
      m.iron.flush();
      m.silver.flush();
      return s.group();
    },
  };
}

export function luochengWestSites(kit:Street):ShanghaiSite[]{
  const {palette,line,streetPavement,plant}=kit;
  const street:ShanghaiSite={key:luochengWestKey,ways:[],requires:[163798693],
    build(lots,material,font){
      const s=block('Luocheng Road west',origin,lots,material),m=palette(s,origin);
      for(const {a,b}of luochengPanels) {
        m.asphalt.quad(m.at(a.north.curb,base),m.at(b.north.curb,base),
          m.at(b.south.curb,base),m.at(a.south.curb,base));
        streetPavement(m,-1,a.north,b.north);
        streetPavement(m,1,a.south,b.south);
        for(const d of [-1,1]){
          if(a.u>luochengCrossing+1.9&&b.u<=562)
            line(m,m.white,luochengPoint(a.u,d*3),luochengPoint(b.u,d*3),.014,.114);
        }
      }
      for(let u=luochengCrossing+3.01;u<luochengEnd-3.17;u+=5.56)
        line(m,m.yellow,luochengPoint(u,0),luochengPoint(u+2.72,0),.016,.116);
      for(let i=-5;i<=5;i++){
        const v=i*.841;
        line(m,m.white,luochengPoint(luochengCrossing-1.91,v),
          luochengPoint(luochengCrossing+1.91,v),.019,.442);
      }
      const plot=new Plot(material,font,0,0,luochengWestKey+' trees');
      pavingDetail(s,m);
      plant(m,plot,luochengPlanting.trees);
      s.g.group.add(...plot.finish().children);
      for(const batch of m.batches)batch.flush();
      return s.group();
    },
  };
  return [street,...luochengBalustrades.map(group=>fencing(kit,group))];
}
