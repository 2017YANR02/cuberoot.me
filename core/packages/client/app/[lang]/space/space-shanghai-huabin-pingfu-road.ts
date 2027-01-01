import { pingfuPoint, walkRise } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { parkedFleet } from './space-shanghai-banks31-parked';
import { huabinAsphalt } from './space-shanghai-huabin-garden-paths';
import { faces, flags, lane, pingfuBays, pingfuCars, pingfuLane, pingfuNorthKey, pingfuParkingKey } from './space-shanghai-huabin-pingfu-road-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const requires=[1303420415,1303420418,1303420420];
const yaw=Math.atan2(-8.46,27.23);
const center:[number,number]=[-5361,12518];
const at=(u:number,v:number,y:number):Vec3=>{
  const [x,z]=pingfuPoint(u,v);
  return [x,pingfuLane+y,z];
};

function dressing(p:Plot) {
  p.surface('asphalt','asphalt',...huabinAsphalt);
  p.surface('flags','pavers',0xbab8b3,.06,.79,.053);
  p.surface('stucco','concrete',0xd5c598,.034,.842,.043);
  p.paint('coping',0x837d70,.082,.67);
  p.paint('lane',0xdea442,.02,.72,.092);
  p.paint('mark',0xdedbd0,.01,.74,.051);
  p.paint('grate',0x4a4948,.41,.67);
  p.paint('pole',0xa7aaaa,.58,.42);
  p.paint('bulb',0xffebbc,.02,.31,3.74);
  for(const t of lane)p.tri('asphalt',...t);
  for(const t of flags)p.tri('flags',...t);
  for(const t of faces)p.tri('coping',...t);
  p.box('lane',...at(0,-123,.008),.142,.012,178,yaw);
  p.box('stucco',...at(-10.06,-124.5,1.24),.26,2.92,176,yaw);
  p.box('coping',...at(-10.06,-124.5,2.734),.336,.068,176.03,yaw);
  p.box('coping',...at(-9.921,-124.5,.31),.036,.33,176,yaw);
  for(let i=0;i<=44;i++){
    const v=-212.5+4*i;
    p.box('stucco',...at(-10.036,v,1.46),.349,2.704,.286,yaw);
    p.box('coping',...at(-10.036,v,2.844),.383,.066,.385,yaw);
  }
  for(const {x,z} of pingfuBays) {
    p.box('mark',...at(-z,x-2.96,.009),2.344,.01,.086,yaw);
    p.box('mark',...at(-z+Math.sign(z)*1.16,x,.009),.095,.01,5.82,yaw);
  }
  for(const side of [-1,1]) {
    for(let v=-210;v<-35;v+=12) {
      p.box('grate',...at(side*6.353,v,.005),.467,.013,.783,yaw);
      for(let i=-3;i<=3;i++)p.box('pole',...at(side*6.353,v+.096*i,.016),.401,.012,.026,yaw);
    }
    for(const v of [-191,-129,-69]){
      const t=v+(side>0?17:0),u=side*7.24;
      p.beam('pole',at(u,t,.137),at(u,t,8.75),.129,8);
      p.beam('pole',at(u,t,.137),at(u,t,.748),.203,8);
      p.beam('pole',at(u,t,8.71),at(side*6.13,t,9.414),.094,6);
      p.beam('pole',at(side*6.163,t,9.4),at(side*4.91,t,9.5),.078,6);
      p.box('grate',...at(side*4.728,t,9.489),.92,.157,.414,yaw);
      p.box('bulb',...at(side*4.728,t,9.382),.789,.066,.32,yaw);
    }
  }
}
function planting(side:number):ShanghaiSite {
  return {
    key:side<0?'huabinPingfuWest':'huabinPingfuEast',ways:[],requires,
    build(_lots,material,font) {
      const p=new Plot(material,font,...center,'Pingfu trees '+side);
      p.surface('bark-ridge','bark',0x5b4938,.02,.92,.005);
      p.paint('soil',0x554639,.015,.93);
      p.paint('stone',0x888478,.065,.72);
      const plants=new Plants(p);
      for(let i=0;i<20;i++){
        const v=-209+i*8.76,u=side*7.57;
        if(side>0&&((v>-166&&v<-152)||(v>-105&&v<-92)||Math.abs(v+174)<1.3))continue;
        if(side<0&&Math.min(...[-191,-129,-69].map(t=>Math.abs(v-t)))<1.3)continue;
        p.box('soil',...at(u,v,walkRise+.009),1.181,.015,1.192,yaw);
        for(const d of [-1,1]){
          p.box('stone',...at(u+d*.624,v,walkRise+.033),.079,.067,1.321,yaw);
          p.box('stone',...at(u,v+d*.631,walkRise+.033),1.16,.067,.073,yaw);
        }
        const [x,y,z]=at(u,v,walkRise+.018);
        plants.tree('plane',x,y,z,5.87+1.42*p.random(),1.61+.77*p.random());
      }
      plants.flush();
      return p.finish();
    },
  };
}
export const pingfuSites:ShanghaiSite[]=[{
  key:pingfuNorthKey,ways:[],requires,
  build(_lots,material,font){
    const p=new Plot(material,font,...center,'Pingfu north');
    dressing(p);
    return p.finish();
  },
},{
  key:pingfuParkingKey,ways:[],requires,
  build(_lots,material,font) {
    const plot=new Plot(material,font,...center,'Pingfu bays');
    parkedFleet(plot,pingfuCars,({x,z,face})=>(u,y,v=0)=>at(-z+face*u,x+face*v,y));
    return plot.finish();
  },
},planting(-1),planting(1)];
