import { between, localFace, type Plan, type Point } from './space-shanghai-block';
import { grades, kerb, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  shoreBand, shoreCuts, shoreGrade, shoreKey, shoreLip, shoreOrigin, shorePoint, shoreWidth,
} from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

function quayside(p:Plot) {
  p.surface('facing','concrete',0xb2a591,.042,.846,.012);
  p.surface('cap','concrete',0xc1b8a6,.025,.818,.017);
  p.surface('paving','pavers',0xe3cdb8,.027,.861,.029);
  p.surface('run','asphalt',0xc38473,.019,.906,.027);
  p.slab('facing',shoreBand(.013,shoreLip),-1.232,-.321);
  p.slab('cap',shoreBand(.008,shoreLip),-.321,-.207);
  // At the cropped edge a short, continuous ramp returns the running
  // and walking surfaces to land level. The parapet stays over water.
  const bands=[['paving',shoreLip,3.866],['cap',3.866,3.947],['run',3.947,7.145],
    ['cap',7.145,7.226],['paving',7.226,shoreWidth]] as const;
  const fascia:StreetGrade[]=[];
  for(let i=1;i<shoreCuts.length;i++) {
    const z=shoreCuts[i-1],w=shoreCuts[i];
    const corner=(t:number,d:number):GradeCorner=>[shorePoint(t,d),shoreGrade(t)];
    for(const [k,a,b] of bands){
      const faces=grades(corner(z,a),corner(w,a),corner(w,b),corner(z,b));
      for(const face of faces)p.tri(k,...face);
    }
    kerb(fascia,-.931,corner(z,shoreWidth),corner(w,shoreWidth));
  }
  for(const face of fascia)p.tri('facing',...face);
}
export function shoreRailing(p:Plot,line:Plan,last=true) {
  p.paint('rail',0x4b5359,.432,.519,.019);
  p.paint('wire',0x82888c,.57,.485,.011);
  p.paint('hand',0x624c43,.125,.74,.022);
  const post=([x,z]:Point,angle:number)=>{
    p.box('rail',x,.333,z,.113,1.108,.076,angle);
    p.box('rail',x,-.168,z,.221,.083,.189,angle);
    p.box('wire',x,.873,z,.159,.066,.124,angle);
  };
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,w]=line[i];
    const n=Math.max(1,Math.round(Math.hypot(u-x,w-z)/2.284));
    const angle=-Math.atan2(u-x,w-z);
    for(let j=0;j<n;j++)post(between(line[i-1],line[i],j/n),angle);
    if(last&&i+1===line.length)post(line[i],angle);
  }
  for(const h of [-.056,.155,.366,.577,.788])p.line('wire',line,h,.023);
  p.line('hand',line,.931,.112,.079);
}

function rail(p:Plot) {
  shoreRailing(p,shoreCuts.map(z=>shorePoint(z,.271)));
  // A single red lifebuoy is visible east of the southern plane trees.
  p.paint('orange',0xd7432a,.008,.699,.133);
  p.paint('white',0xf4f2e8,.014,.781,.246);
  const z=12508.24,a=Math.atan2(1,shorePoint(z+1)[0]-shorePoint(z)[0]);
  const f=localFace(...shorePoint(z,.41),a);
  const circle=(t:number)=>f(.316*Math.cos(t),.379+.316*Math.sin(t),.04);
  p.box('rail',...f(0,.637,-.071),.124,.316,.152,a);
  for(let i=0;i<20;i++){
    const step=Math.PI/10;
    p.beam(i%5?'orange':'white',circle(i*step),circle((i+1)*step),.101,7);
  }
}

export const huabinLongtengPromenade:ShanghaiSite={
  key:shoreKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Longteng Avenue Huangpu promenade');
    quayside(p);
    rail(p);
    return p.finish();
  },
};
