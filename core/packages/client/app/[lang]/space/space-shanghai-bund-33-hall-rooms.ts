import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import {type Atelier, type Mat, both, pi, soffit, topCeiling} from './space-shanghai-bund-33-hall-kit';
import {bayFloor,openings,rise,station} from './space-shanghai-bund-33-hall-layout';

type Cut = { at:number; half:number; low:number; high:number; portal?:boolean };
const passage=(at:number,width:number,high=3.052):Cut=>({at,half:width*.5,low:0,high,portal:true});
const sideCut=(edge:number,upper=false)=>openings.filter(o=>o.edge===edge&&o.upper===upper).map(o=>{
  const {x,z,r,sill,head,door}=station(o);
  return {at:edge===9||edge===3?x:z,half:r-.007,low:door?0:sill-(upper?rise:0),high:head-(upper?rise:0)};
});

function partitions(k:Atelier,upper:boolean) {
  const {m,bar,place,add}=k;
  const height=upper?topCeiling:soffit;
  function wall(vertical:boolean,at:number,left:number,right:number,cuts:Cut[],material:Mat,interior:boolean) {
    place(vertical?at:0,0,vertical?0:at,vertical?pi/2:0,()=>{
      const depth=interior?.191:.124;
      function solid(a:number,b:number,lo:number,hi:number) {
        if(b-a<.007||hi-lo<.007)return;
        const width=b-a,h=hi-lo;
        add(material,new THREE.BoxGeometry(width,h,depth,Math.ceil(width/1.3),Math.ceil(h/1.4),1),(a+b)/2,(lo+hi)/2,0);
        if(lo!==0||h<.86)return;
        for (const [y,t,d,mat] of [[.103,.204,.067,m.walnut],[.238,.042,.044,m.maple],
          [.858,.084,.076,m.walnut],[.91,.019,.091,m.gold]] as const)
          bar(mat,(a+b)/2,y,0,width+.002,t,depth+d);
      }
      let start=left;
      for (const {at:x,half,low,high,portal} of cuts.sort((a,b)=>a.at-b.at)) {
        solid(start,x-half,0,height);
        solid(x-half,x+half,0,low);
        solid(x-half,x+half,high,height);
        if(portal) {
          // Through jambs with a boxed head, gilded astragals on both faces.
          for(const s of both){
            for(const [off,w,d,mat] of [[-.017,.101,.278,m.walnut],[.082,.101,.233,m.maple],
                [.139,.027,.252,m.gold]] as const)
              bar(mat,x+s*(half+off),high*.5,0,w,high+.073,d);
            bar(m.wenge,x+s*(half+.036),.16,0,.237,.317,.318);
            bar(m.maple,x+s*(half+.038),high-.079,0,.273,.127,.335);
          }
          for(const [off,h,d,mat,w] of [[.026,.167,.283,m.walnut,.32],[.153,.093,.307,m.maple,.38],
              [.209,.028,.339,m.gold,.43],[.268,.098,.369,m.wenge,.49]] as const)
            bar(mat,x,high+off,0,2*half+w,h,d);
        }
        start=x+half;
      }
      solid(start,right,0,height);
      bar(m.plaster,(left+right)/2,height-.132,0,right-left,.265,depth+.082);
      bar(m.gold,(left+right)/2,height-.283,0,right-left+.018,.038,depth+.104);
    });
  }
  return {
    alongX:(z:number,a:number,b:number,cuts:Cut[]=[],mat=m.linen,interior=true)=>wall(false,z,a,b,cuts,mat,interior),
    alongZ:(x:number,a:number,b:number,cuts:Cut[]=[],mat=m.linen,interior=true)=>wall(true,x,a,b,cuts,mat,interior),
  };
}

// The display hall ventilators have a repeated lozenge screen in brass
// above dark backing. Short segments at eye level show the open profile.
function grille(k:Atelier,x:number,z:number,y:number,w:number,heading=0) {
  const {bar,place,m,trim,add}=k;
  place(x,y,z,heading,()=>{
    bar(m.wenge,0,0,-.008,w,.212,.065);
    trim(m.gold,0,0,.029,w+.028,.228,.017,.03);
    const count=Math.floor(w/.146);
    for(let i=0;i<count;i++){
      const u=(i-(count-1)*.5)*.146;
      for(const s of both)add(m.gold,new THREE.PlaneGeometry(.222,.011).rotateZ(s*.901),u,0,.032+s*.0008);
    }
  });
}

export function structure(k:Atelier) {
  const {m,bar,slab,place,matting,crown}=k;
  const stair:Plan=[[-4.222,-6.067],[.06,-6.067],[.06,.091],[-4.222,.091]];
  // The original ground plinth is intact at world +.482 m, 56 mm below
  // the new parquet. The storey slab surrounds an actual clear stairwell.
  const first:Plan=[[-11.305,10.792],[-11.305,2.483],[-5.278,2.483],[-5.278,-6.81],
    [.298,-6.81],[.298,-14.201],[10.612,-14.201],[10.612,-7.4],[11.275,-7.4],
    [11.275,3.544],[8.595,3.544],[8.595,10.792]];
  const second:Plan=[[-11.31,10.729],[-11.31,2.726],[-4.643,2.726],[-4.643,-7.362],
    [-7.782,-7.362],[-7.782,-14.18],[10.667,-14.18],[10.667,-7.854],
    [14.164,-5.907],[14.488,1.443],[11.594,3.161],[11.594,10.724]];
  slab(m.oak,first,-.057,.053);
  // A separate apron fills the overlap of the two floor outlines so the
  // west reception wing below meets the ceiling right up to its panelling.
  slab(m.plaster,second,soffit,rise-soffit-.071,[stair]);
  bar(m.plaster,-4.973,soffit+.175,-2.005,.708,.35,9.646);
  slab(m.oak,second,rise-.074,.07,[stair]);
  slab(m.plaster,second,rise+topCeiling,.136);
  function deck(x0:number,x1:number,z0:number,z1:number,y=0) {
    matting(m.oak,(x0+x1)*.5,y,(z0+z1)*.5,x1-x0,z1-z0,1.04);
  }
  deck(-11.22,-5.20,2.579,10.707);
  deck(-5.2,8.521,-6.757,10.707);
  deck(8.521,11.249,-6.757,3.455);
  deck(.389,10.543,-14.094,-6.757);
  deck(-11.234,-4.56,2.78,10.649,rise);
  deck(-4.56,11.498,.091,10.649,rise);
  deck(-4.56,-4.222,-6.067,.091,rise);
  deck(.06,10.61,-6.067,.091,rise);
  deck(-4.56,10.61,-7.393,-6.067,rise);
  deck(-7.698,10.61,-14.12,-7.393,rise);

  // Ground floor. The 46 m² left salon opens into the central hall.
  // Two sales rooms flank the main exhibition room at the right.
  const lower=partitions(k,false);
  lower.alongX(10.46,-11.192,8.39,sideCut(9),m.silk,false);
  lower.alongZ(-11.166,2.632,10.515,[],m.lacquer);
  lower.alongX(2.647,-11.232,-5.114,[],m.lacquer);
  lower.alongZ(-5.112,-6.702,10.476,[passage(6.255,2.342)],m.silk);
  lower.alongZ(2.908,-6.726,10.479,[passage(1.653,2.318)],m.silk);
  lower.alongX(-6.671,-5.106,11.184,[passage(6.896,2.379)],m.silk);
  lower.alongX(3.361,2.929,11.19,[passage(5.621,2.372)],m.linen);
  lower.alongZ(8.367,3.344,10.495,sideCut(8).filter(o=>o.at<10),m.silk,false);
  lower.alongZ(11.137,-6.769,3.405,[],m.lacquer);
  lower.alongZ(.452,-14.017,-6.674,[],m.lacquer);
  lower.alongZ(10.426,-14.012,-6.664,sideCut(4),m.silk,false);
  lower.alongX(-13.919,.411,10.487,sideCut(3),m.silk,false);
  crown(-1.11,5.813,7.843,9.234,soffit);
  crown(-8.144,6.553,5.869,7.598,soffit);
  crown(7.022,-1.65,8.043,9.816,soffit);
  crown(5.431,-10.29,9.738,7.019,soffit);
  crown(5.637,6.911,5.302,6.865,soffit);
  grille(k,-1.086,-6.553,3.798,2.632);
  grille(k,7.013,3.248,3.804,2.178,pi);
  grille(k,-8.155,2.771,3.81,1.619);

  place(0,rise,0,0,()=>{
    const upper=partitions(k,true);
    slab(m.oak,[[10.525,-7.502],[10.665,-7.832],[14.151,-5.893],[14.47,1.428],
      [11.59,3.145],[10.525,3.145]],-.009,bayFloor+.009);
    bar(m.gold,10.523,bayFloor-.01,-2.197,.041,.024,10.605);
    upper.alongX(10.46,-11.182,11.412,sideCut(9,true),m.silk,false);
    upper.alongZ(-11.172,2.869,10.443,[],m.lacquer);
    upper.alongX(2.887,-11.216,-4.492,[],m.silk);
    upper.alongZ(-4.489,-7.401,10.485,[passage(6.532,2.303)],m.silk);
    upper.alongX(.848,-4.476,6.443,[passage(2.335,2.689,3.206)],m.linen);
    upper.alongZ(6.429,.841,10.452,[passage(6.427,2.413)],m.linen);
    upper.alongX(-7.449,-7.67,10.567,[passage(2.114,2.274),passage(8.239,2.02)],m.silk);
    upper.alongZ(-7.521,-13.967,-7.371,[],m.linen);
    upper.alongZ(5.373,-13.961,-7.456,[],m.silk);
    upper.alongX(-13.901,-7.578,10.524,sideCut(3,true),m.linen,false);
    upper.alongZ(10.421,-13.936,-7.452,sideCut(4,true),m.silk,false);
    upper.alongZ(11.343,3.314,10.515,sideCut(8,true).filter(o=>o.at<10),m.silk,false);
    // The east bay splays out at both corners. Follow each retained
    // facade facet and its actual sash spacing instead of squaring it off.
    for(const o of openings.filter(v=>v.upper && v.edge>=5 && v.edge<=7)) {
      const {x,z,yaw,r,width,sill,head}=station(o);
      place(x,0,z,yaw,()=>{
        const off=.624,lo=sill-rise,hi=head-rise;
        bar(m.silk,0,lo/2,-off,width,lo,.127);
        bar(m.silk,0,(hi+topCeiling)/2,-off,width,topCeiling-hi,.125);
        for(const s of both)bar(m.silk,s*(width/2+r)*.5,(hi+lo)/2,-off,width/2-r,hi-lo,.126);
      });
    }
    bar(m.linen,10.373,topCeiling/2,-7.548,.231,topCeiling,.546);
    crown(.972,5.643,10.722,9.381,topCeiling);
    crown(-7.831,6.672,6.489,7.364,topCeiling);
    crown(7.9,-10.69,4.828,6.253,topCeiling);
    crown(-1.065,-10.695,12.665,6.254,topCeiling);
    crown(8.885,6.697,4.706,7.245,topCeiling);
    grille(k,.971,.97,3.913,2.171);
  });
}
