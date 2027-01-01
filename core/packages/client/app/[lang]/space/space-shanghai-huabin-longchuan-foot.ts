import { block, front, length, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import {
  bankNorthEnd, bankSouthEnd, footBeam, footCentre, footDepth, footLine, footPiers, footRail, footRun,
  footSections, footTop, footWidth, footYaw, longchuanFootKey,
} from './space-shanghai-huabin-longchuan-foot-plan';
import { surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards } from './space-shanghai-huabin-longchuan-shells-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

type Trim=ReturnType<typeof surfaces>;
const half=footWidth*.5;
function deck(m:Trim,f:Face){
  const paving=new Members(m.g,civicFinishes(m.finish)('pale-pavers'));
  m.batches.push(paving);
  for(let i=1;i<footSections.length;i++){
    const {v:a,y}=footSections[i-1],{v:b,y:h}=footSections[i];
    const top=(u:number,d=0)=>f(u,y+d,a),end=(u:number,d=0)=>f(u,h+d,b);
    const d=-footDepth;
    paving.quad(top(half),top(-half),end(-half),end(half),a,0,b,footWidth);
    m.dark.quad(top(-half,d),top(half,d),end(half,d),end(-half,d));
    for(const side of [-1,1]){
      const x=side*half;
      if(side===1)m.enamel.quad(top(x,d),top(x),end(x),end(x,d));
      else m.enamel.quad(top(x),top(x,d),end(x,d),end(x));
      const u=side*footRail;
      m.grey.strut(top(u,.061),end(u,.061),.191,4,.129);
      m.chalk.strut(top(u,1.094),end(u,1.094),.094,6);
      for(const h of [.219,.934])m.grey.strut(top(u,h),end(u,h),.061);
      m.dark.strut(top(side*1.431,.003),end(side*1.431,.003),.018,4,.008);
    }
  }
  const n=12;
  for(let j=0;j<=n;j++){
    const v=footRun*j/n,y=footTop(v);
    m.grey.strut(f(-half,y+.002,v),f(half,y+.002,v),.013,4,.009);
    for(const sign of [-1,1]){
      const u=footRail*sign;
      box(f,m.chalk,u,y+.54,v,.151,1.117,.146);
      box(f,m.grey,u,y+.127,v,.198,.254,.228);
      box(f,m.chalk,u,y+1.142,v,.176,.084,.176);
      if(j===n)continue;
      for(let k=1;k<=10;k++){
        const t=footRun*(j+k/11)/n,h=footTop(t);
        m.chalk.strut(f(u,h+.219,t),f(u,h+.934,t),.037);
      }
    }
  }
  for(const v of footPiers){
    const y=footTop(v)-footDepth;
    box(f,m.dark,0,y-footBeam/2,v,3.582,footBeam,.636);
    for(const u of [-1.327,1.327])m.dark.strut(f(u,-1.184,v),f(u,y-footBeam,v),.494,8);
  }
  for(const sign of [-1,1]){
    const v=sign===1?footRun-2.519:2.519,y=footTop(v);
    box(f,m.grey,0,(y-.175-1.066)/2,v,footWidth+.188,y-.175+1.066,.419);
  }
}
function bank(m:Trim,a:Point,b:Point,relative:(p:Point)=>Point){
  const f=front(relative(a),relative(b)),w=length(a,b);
  box(f,m.dark,0,-.039,0,w+.086,.563,.213);
  box(f,m.grey,0,.238,0,w+.103,.099,.321);
}

export const longchuanFoot:ShanghaiSite={
  key:longchuanFootKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan creek footbridge',footCentre,lots,material),m=surfaces(site);
    const relative=([x,z]:Point):Point=>[x-footCentre[0],z-footCentre[1]];
    const face=localFace(0,0,footYaw);
    const axis:Face=(x,y,v=0)=>face(x,y+.65,v-footRun/2);
    deck(m,axis);
    bank(m,bankNorthEnd,footLine(-half-.052,2.541),relative);
    bank(m,footLine(-half-.052,footRun-2.59),bankSouthEnd,relative);
    const i=longchuanYards.findIndex(y=>y.key===longchuanFootKey);
    yard(m,new Plot(material,font,0,0,longchuanFootKey+' verge'),i,relative);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
