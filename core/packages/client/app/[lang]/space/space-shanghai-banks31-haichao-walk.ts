import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, counterclockwise, front, length, lettering, type Face, type Plan } from './space-shanghai-block';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { haichaoCourt, haichaoSouth, zhongfuArc, zhongfuCorner, zhongfuOutline } from './space-shanghai-banks31-haichao-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, post } from './space-shanghai-raffles-one-kit';
import signs from './space-shanghai-inscriptions.json';

// Sidewalks follow the eastern kerbs, with breaks at each lane and at the
// nursery. All planting and street furniture are offset from those kerbs.
const west: Plan=[[-500.5,4452.1],[-510.1,4511.7],[-524.1,4596],[-527.5,4616.5],
  [-536.1,4655.6],[-537.8,4663.5],[-559.4,4761.9],[-564.5,4784.4]];
const north: Plan=[[-500.5,4452.1],[-478.3,4459.6],[-407.4,4470.2],[-400.1,4471.1],[-342.8,4481.9]];

function promenade(k:Landscape, lots:Plan[], road:Plan, side:number, edge:number) {
  const path=road.map(k.project);
  k.strip(k.paving,path,5.733,-.055+.004*side,side*(edge+3.113));
  k.strip(k.granite,path,.329,-.019+.004*side,side*(edge+.341));
  const strip=k.parallel(path,side*(edge+4.95));
  const lines=k.parallel(path,side*(edge+1.078));
  for(let i=1;i<strip.length;i++){
    const a=strip[i-1],b=strip[i],count=Math.max(1,Math.round(length(a,b)/11.8));
    for(let j=0;j<count;j++){
      const t=(j+.5)/count, p=between(a,b,t);
      if(!k.clear(p,4.15)||!lots.every(w=>clears(p,w,5.02)))continue;
      // The main drive and pedestrian approach face the gap between blocks.
      if(side>0 && ((p[1]>-65&&p[1]<-51)||(p[1]>-104&&p[1]<-91)))continue;
      const f=front(a,b), x=(.5-t)*length(a,b);
      box(k.granite,x,.029,0,2.51,.281,1.762,f);
      box(k.lawn,x,.149,0,2.337,.096,1.617,f);
      k.tree(p,7.689+.69*Math.sin(i*3+j*7),.163);
      if(j%2!==0)continue;
      const q=between(lines[i-1],lines[i],t);
      if(k.clear(q,.546))k.lamp(q,5.997);
    }
  }
}

function gate(k:Landscape, font:Font) {
  const p=counterclockwise(k.outline(zhongfuCorner));
  const f=front(p[0],p[1]), red=k.paint('Enamel',0xaa2e26,.316,.426,.393);
  const [a,b]=[p[1],p[2]], arc=zhongfuArc(a,b);
  const door=front(arc.point(.2),arc.point(-.2));
  const band: Face=(u,y,out=0)=>{
    const [x,z]=arc.point(2*u/arc.width,out);
    return [x,y,z];
  };
  const bronze=k.paint('Bronze lettering',0xc2966b,.42,.391,.217);
  lettering(k.g,band,font,signs.haichaoSale,[1.62,13.135,.577],14.223,.814,bronze.material,.109);
  const glow=k.paint('Lightbox type',0xf7f7ea,.142,.423,1.426);
  lettering(k.g,door,font,signs.zhongfuEstate,[0,4.036,2.112],3.306,.513,glow.material,.053);

  // Chinese characters on a gently rising stone crest. Keep the canopy
  // flush with the two shop fascias immediately left and right.
  const x=3.146, span=4.26;
  box(k.paving,x,4.372,.659,span*2,1.346,.611,f);
  const edge=(u:number)=>5.031+.687*Math.pow(Math.cos(u/span*Math.PI/2),2);
  for(let i=0;i<14;i++){
    const u=span*(2*i/14-1),v=span*(2*(i+1)/14-1);
    k.paving.quad(f(x+u,4.984,.975),f(x+v,4.984,.975),f(x+v,edge(v),.975),f(x+u,edge(u),.975));
    k.granite.quad(f(x+u,edge(u),.984),f(x+v,edge(v),.984),f(x+v,edge(v),.421),f(x+u,edge(u),.421));
  }
  lettering(k.g,f,font,signs.zhongfuMain,[x,4.394,1.011],6.837,.713,red.material,.074);
  box(k.steel,x,3.612,1.655,8.73,.151,3.427,f);
  for(const s of [-1,1]){
    box(k.granite,x+s*3.866,1.619,2.752,.451,3.709,.511,f);
    box(glow,x+s*3.866,3.357,2.752,.465,.101,.524,f);
    for(let j=0;j<4;j++) {
      const [u,,v]=f(x+s*(3.771+1.73*j),0,4.853);
      post(k.steel,u,.31,v,.181,.828,8);
      post(k.light,u,.61,v,.19,.077,8);
    }
  }
  for(let i=0;i<12;i++)box(k.granite,x-3.96+i*.72,3.494,1.55,.08,.079,3.32,f);
}

export const haichaoWalk:ShanghaiSite={
  key:'dongjiaduHaichaoPromenade',ways:[],requires:[...haichaoCourt,...haichaoSouth].map(h=>h.way),
  build(lots,material,font,roads){
    const k=landscape('Haichao shopfronts',[-473,4620],0,lots,material,roads);
    const walls=[...haichaoCourt,...haichaoSouth].map(h=>{
      const p=counterclockwise(k.outline(h.way));
      return h.way===zhongfuCorner?zhongfuOutline(p):p;
    });
    promenade(k,walls,west,1,3);
    promenade(k,walls,north,-1,7);
    gate(k,font);
    return k.build();
  },
};
