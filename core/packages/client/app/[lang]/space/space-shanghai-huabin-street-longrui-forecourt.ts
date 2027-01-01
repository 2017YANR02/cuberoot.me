import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueHydrantBody } from './space-shanghai-huabin-street-avenue-board';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import { ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import {
  entryBox, entryWall, forecourtKey, gateLimit, gatePosts, northCanopy, northCourt,
  northLawn, northPanels, rearCourt, shopHydrant, shopPaving, shopTrees,
} from './space-shanghai-huabin-street-longrui-forecourt-plan';
import { arcadeWay } from './space-shanghai-huabin-street-longrui-north-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function gateSigns(p:Plot,font:Font) {
  const pole=localFace(...gateLimit,longruiBearing);
  p.beam('rail',pole(0,shopPaving-.035),pole(0,2.413),.074,7);
  const f:Face=(x,y,d)=>p.point(...pole(x,y,d));
  function circle(h:number,r:number,d:number,key:string) {
    const point=(i:number)=>pole(r*Math.cos(i*Math.PI/12),h+r*Math.sin(i*Math.PI/12),d);
    for(let i=0;i<24;i++)p.tri(key,pole(0,h,d),point(i),point(i+1));
  }
  for(const y of [1.553,2.122]){
    circle(y,.266,-.05,'rail');
    circle(y,.267,.061,'scarlet');
    circle(y,.211,.074,'line');
  }
  printSign(p.g,f,font,'5',[0,2.122,.093],.157,.274,p.finishMaterial('slot'));
  p.quad('slot',pole(-.151,1.508,.087),pole(-.025,1.508,.087),pole(-.025,1.586,.087),pole(-.151,1.586,.087));
  p.quad('slot',pole(-.043,1.503,.09),pole(.117,1.433,.09),pole(.117,1.663,.09),pole(-.043,1.591,.09));
  p.beam('scarlet',pole(-.173,1.723,.106),pole(.173,1.381,.106),.039);
}
function courtyardGate(p:Plot,font:Font) {
  const f=localFace(...ruiPoint(180,-12.48),longruiBearing);
  const block=(key:string,x:number,y:number,d:number,w:number,h:number,deep:number)=>
    p.box(key,...f(x,y,d),w,h,deep,longruiBearing);
  p.slab('chalk',entryBox,-.672,2.389);
  block('edge',-4.314,2.488,-1.828,2.359,.248,3.797);
  block('metal',-4.314,.228,-.117,1.654,1.393,.096);
  block('window',-4.311,.249,-.057,1.487,1.183,.037);
  block('rail',-4.312,.249,-.029,.047,1.182,.038);
  block('metal',-3.278,.962,-1.921,.117,1.447,2.379);
  block('window',-3.203,.962,-1.921,.048,1.298,2.216);
  block('rail',-3.166,.962,-1.921,.079,1.298,.053);
  p.slab('chalk',entryWall,shopPaving-.117,1.708);
  block('edge',4.868,1.754,3.661,2.152,.146,.89);
  block('metal',4.878,-.311,3.97,1.895,.351,.163);
  for(const [x,z] of gatePosts) {
    p.box('metal',x,.071,z,.345,1.146,.326,longruiBearing);
    p.box('yellow',x,.66,z,.356,.124,.347,longruiBearing);
  }
  // Collapsible black and yellow barrier, set behind the unobstructed
  // public footway. Only the roadside face of the entrance is modelled.
  const n=19;
  for(let i=0;i<n;i++) {
    const a=-3.292+i*6.609/n,b=a+6.609/n;
    p.beam('metal',f(a,-.324,.08),f(b,.462,.08),.051);
    p.beam('metal',f(a,.462,.13),f(b,-.324,.13),.051);
    block('yellow',(a+b)/2,.128,.176,.064,.793,.094);
    if(i%3===0)block('slot',(a+b)/2,-.413,.126,.178,.143,.236);
  }
  for(const y of [-.315,.449])block('metal',0,y,.073,6.759,.069,.19);
  const first=175.173,last=184.422,front=-4.984,back=-6.766;
  for(const v of [front,back])p.strip('line',[ruiPoint(first,v),ruiPoint(last,v)],shopPaving+.013,.097);
  for(let i=0;i<=21;i++){
    const u=first+.421+i*(last-first-.442)/21;
    p.strip('line',[ruiPoint(u,front-.055),ruiPoint(u-.41,back+.052)],shopPaving+.014,.094);
  }
  gateSigns(p,font);
}

function verge(p:Plot) {
  const {tree,plants}=streetTrees(p);
  for(const [x,z] of shopTrees){
    p.box('soil',x,shopPaving-.044,z,1.178,.112,1.141,longruiBearing);
    const f=localFace(x,z,longruiBearing);
    for(const d of [-.319,-.457,.319,.457])p.box('metal',...f(d,shopPaving+.021),.064,.029,1.048,longruiBearing);
    tree([x,shopPaving,z],6.623+p.random()*1.164,1.728+p.random()*.281,5);
  }
  for(const [i,[x,z]] of northCanopy.entries()){
    const nearWall=i>=6&&i<=10;
    const radius=nearWall?1.563:i>=11?2.916:2.387;
    tree([x,-.619,z],7.249+p.random()*2.356,radius,7);
    plants.tuft(leaf.privet,x,-.591,z,radius*.779,.611+p.random()*.387,4,.203);
  }
  for(const [i,{n,w,step,angle,along}] of northPanels.entries()) {
    const [a,b]=[step(0),step(n)];
    p.stick('edge',a,b,-.477,.399,.258);
    p.stick('chalk',a,b,-.241,.089,.321);
    for(const y of [-.083,.946,1.056])p.stick('metal',a,b,y,.043,.071);
    const bars=Math.ceil(n*w/.223);
    for(let j=0;j<bars;j++){
      const [x,z]=step((j+.5)*n/bars);
      p.box('metal',x,.449,z,.035,1.272,.059,angle);
    }
    for(let j=0;j<n;j++) {
      const [x,z]=step(j);
      if(w>1 || (i-1)%3===0) {
        p.box('chalk',x,.381,z,.321,1.854,.375,angle);
        p.box('edge',x,1.346,z,.374,.133,.437,angle);
        p.box('slot',...localFace(x,z,angle)(0,1.014,.202),.077,.384,.049,angle);
      }
      const count=Math.ceil(w/.842);
      for(let q=0;q<count;q++){
        const [x,z]=along(j+(q+.5)/count,.518);
        plants.tuft(leaf.privet,x,-.547,z,1.667,1.862+p.random()*.258,4,.284);
      }
    }
  }
  plants.flush();
}

export const huabinLongruiForecourt:ShanghaiSite={
  key:forecourtKey,ways:[],requires:[arcadeWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...ruiPoint(178,-22),'Longrui Road shops and corner hedges');
    avenuePalette(p);
    civicFinishes((_,...args)=>p.paint('arcade walk',...args))('pale-pavers');
    p.surface('turf','turf',0x758c50,.02,.94,.012);
    p.surface('apron','pavers',0xadaaa3,.046,.86,.014);
    p.paint('soil',0x69604b,.023,.922,.015);
    p.paint('window',0x52696f,.298,.326,.076);
    p.paint('chalk',0xe1ddd4,.06,.711,.039);
    p.paint('yellow',0xe4ac37,.03,.544,.163);
    p.paint('scarlet',0xc02c31,.042,.521,.173);
    for(const t of northCourt)p.tri('arcade walk',...t);
    for(const t of rearCourt)p.tri('apron',...t);
    p.slab('turf',northLawn,-.819,-.6);
    avenueHydrantBody(p,shopHydrant,shopPaving-.015,longruiBearing);
    verge(p);
    courtyardGate(p,font);
    return p.finish();
  },
};
