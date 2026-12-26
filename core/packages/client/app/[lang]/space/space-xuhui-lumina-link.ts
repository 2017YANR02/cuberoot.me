import type { Vec3 } from './space-state';
import { segment, channel, panel } from './space-xuhui-dome-mall-common';
import { luminaPrint, slidingDoors } from './space-xuhui-lumina-gateway';
import { facade } from './space-xuhui-elements';
import { officeCentre, officeYaw } from './space-xuhui-lumina-tower';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { cubic, ease, heading, mix, plaza, right } from './space-xuhui-survey';

export const landing=9.614;

export function bridge(p:Plot){
  // The ends share the receiving façades' sill and plan tangent. A shallow
  // S curve keeps the centre of Long'ai Road free of columns.
  const n=32;
  const line=cubic([-168,379.404],[-167.972,392.504],[-178.196,396.981],[-178,410.976],n);
  const yaw=line.map((pt,i)=>i===n?-.014:i===0?-.00212:heading(line[i-1]??pt,line[i+1]??pt)-right);
  const at=(i:number,u:number,h=0):Vec3=>{
    const [x,z]=offset(...line[i],yaw[i],u,0);
    return [x,mix(landing,8.5,ease(0,n,i))+h,z];
  };
  for(let i=0;i<n;i++){
    const across=(k:string,a:number,h:number,b:number,l:number)=>{
      p.quad(k,at(i,a,h),at(i+1,a,h),at(i+1,b,l),at(i,b,l));
    };
    across('ochre',-2.4,0,.788,0);
    across('asphalt',.788,0,2.4,0);
    across('silver',.762,.009,.816,.009);
    across('panel',1.84,-.673,-1.84,-.673);
    for(const s of [-1,1]){
      const edge=(k:string,a:number,h:number,b:number,l:number)=>{
        if(s===1)across(k,a,h,b,l);else across(k,-b,l,-a,h);
      };
      edge('panel',2.4,.153,2.417,-.144);
      edge('silver',2.417,-.144,1.84,-.673);
      edge('steel',2.28,0,2.28,.153);
      edge('silver',2.28,.153,2.4,.153);
      edge('rail',2.348,.144,2.348,1.238);
      edge('light',2.261,.061,2.261,.124);
      p.beam('steel',at(i,s*2.34,1.234),at(i+1,s*2.34,1.234),.092,6);
      p.beam('silver',at(i,s*2.353,.146),at(i,s*2.353,1.242),.053);
      if(i%3===0){
        const x=at(i,s*2.337,.866),z=at(i,s*2.19,.967);
        p.beam('steel',x,z,.041);
        p.beam('silver',z,at(Math.min(i+3,n),s*2.19,.967),.066,6);
      }
    }
    if(i%2===0)p.beam('steel',at(i,-1.88,-.681),at(i,1.88,-.681),.06);
  }
  const f=segment(p,[-170.821,379.439],[-165.179,379.427]);
  panel(p,f,'display',-2.67,2.67,landing-.026,landing+3.924,.213);
  slidingDoors(p,f,0,landing,.52,2.141);
  for(const s of [-1,1])channel(p,f,'panel',s*2.41,landing+1.961,.329,.419,3.969,.913);
  f.box('silver',0,landing+3.965,.71,5.638,.264,2.133);
  f.box('graphite',0,landing+4.047,1.811,5.826,.529,.139);
  luminaPrint(p,f,0,landing+4.052,1.918,2.134,.367);
  f.box('light',0,landing+3.811,1.577,5.16,.054,.125);
  f.box('steel',0,landing-.317,.154,5.16,.607,1.087);
  for(const u of [-1.879,1.879])f.beam('panel',[u,landing-2.12,.088],[u,landing-.614,1.668],.348);
}

// OSM separates the pavilion and the tower; the narrow space between
// them is occupied by a glazed passage and a recessed upper terrace.
export function passage(p:Plot,y:number){
  const f=facade(p,...officeCentre,officeYaw);
  const h=y-plaza;
  f.box('pane',30.214,plaza+h/2,3.177,8.065,h,28.394);
  f.box('panel',30.214,y-.122,3.177,8.061,.411,28.709);
  f.box('mulberry',30.214,y+.066,3.177,8.054,.082,28.632);
  for(const sign of [-1,1]){
    const d=3.177+sign*14.227;
    for(let j=-2;j<=2;j++)
      f.box('steel',30.214+j*1.411,plaza+h/2,d,.089,h,.146);
    for(const a of [4.226,9.594,13.918,y-.428]){
      f.box('panel',30.214,a,d,8.126,.313,.243);
      f.box('light',30.214,a-.131,d+sign*.126,8.105,.065,.073);
    }
    f.box('rail',30.214,y+.598,d,8.049,1.066,.034);
    f.box('silver',30.214,y+1.146,d,8.053,.071,.089);
  }
  const pt=offset(...officeCentre,officeYaw,29.787,17.476);
  const entry=facade(p,...pt,officeYaw);
  slidingDoors(p,entry,0,plaza,.587,1.863);
  entry.box('panel',0,3.744,1.007,5.344,.279,2.366);
  entry.box('light',0,3.611,2.186,5.169,.082,.034);
}
