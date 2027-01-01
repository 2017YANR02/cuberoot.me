import { cycleSeparators } from './space-shanghai-huabin-street-longwu';
import { longwuCentre, longwuMedianWidth, longwuPoint, longwuToe, type LongwuSide } from './space-shanghai-huabin-street-longwu-plan';
import { tailDecks, tailHedge, tailKerbs, tailKey, tailSeparator, tailSlopes } from './space-shanghai-huabin-street-longwu-tail-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function roadPaint(p:Plot) {
  const {level}=tailSlopes;
  function mark(side:LongwuSide,finish:string,d:number,a:number,b:number,w:number) {
    p.strip(finish,[longwuPoint(side,a,d),longwuPoint(side,b,d)],-.6,w);
  }
  const bar=(d:number)=>{
    const [,z]=longwuToe(1,d);
    return longwuPoint(1,z-.561,d);
  };
  p.strip('white',[bar(-.17),bar(-13.472)],-.6,.333);
  for(const s of [-1,1] as const) {
    const start=(d:number)=>longwuToe(s,d)[1]+.06;
    mark(s,'white',-13.55,start(-13.55),level,.132);
    mark(s,'white',-.147,start(-.147),level,.146);
    for(const d of [-3.53,-8.98]){
      if(s<0) {
        for(let z=start(d)+.366;z<level-3.5;z+=8.74)
          mark(s,'white',d,z,z+3.5,.128);
      }else {
        const a=start(d);
        mark(s,d===-3.53?'yellow':'white',d,a,a+10.89,.142);
        mark(s,d===-3.53?'yellow':'white',d,a+14.84,a+18.34,.138);
      }
    }
  }
  // Straight-ahead arrows repeat to the south of the stop bar.
  const slope=16.8/39,k=1/Math.hypot(slope,1);
  for(const d of [-1.856,-6.25,-11.22]) {
    const [x,z]=bar(d);
    const at=(u:number,v:number):Vec3=>[x+(u+slope*v)*k,-.609,z+(v-slope*u)*k];
    p.tri('white',at(-.533,3.567),at(.533,3.567),at(0,1.925));
    p.quad('white',at(-.139,3.567),at(-.139,6.811),at(.139,6.811),at(.139,3.567));
  }
  for(let z=tailSeparator.start+.31;z<tailSeparator.end-1.18;z+=2.236)
    mark(1,'white',-.642,z,z+1.133,.312);
}

export const huabinLongwuTail:ShanghaiSite={
  key:tailKey,ways:[],requires:[544164098],
  build(_lots,material,font) {
    const p=new Plot(material,font,-4906,12607,'Longwu Road at the school crossing');
    p.surface('cycle','asphalt',0x555759,.025,.93,.026);
    p.surface('flags','pavers',0xc3bdac,.042,.809,.026);
    p.surface('median','concrete',0xa2a19a,.03,.82,.023);
    p.surface('curb','concrete',0xc3c2b8,.033,.81,.032);
    p.paint('road',0x414746,.025,.93,.001);
    p.paint('soil',0x42452c,.01,.96,.015);
    p.paint('white',0xd4d4c8,.032,.79,.073);
    p.paint('yellow',0xd9aa52,.03,.82,.062);
    p.paint('stripe',0xaf4f39,.036,.78,.039);
    for(const {kind,face} of tailDecks)p.tri(kind,...face);
    for(const tri of tailKerbs)p.tri('flags',...tri);
    p.slab('median',tailHedge,-.802,-.397);
    const plants=new Plants(p);
    const a=tailHedge[0][1]+.157,b=tailHedge[1][1]-.156;
    const edge=(d:number,z:number):Vec3=>[longwuCentre(z)[0]+d*(longwuMedianWidth(z)/2-.162),-.378,z];
    p.quad('soil',edge(-1,a),edge(-1,b),edge(1,b),edge(1,a));
    for(let z=a+.456;z<b;z+=1.021)for(const d of [-.289,0,.289]){
      const [x]=longwuCentre(z);
      plants.tuft(leaf.privet,x+d*longwuMedianWidth(z),-.391,z,1.56,.886+.16*p.random(),4,.156);
    }
    plants.flush();
    cycleSeparators(p,tailSeparator);
    roadPaint(p);
    return p.finish();
  },
};
