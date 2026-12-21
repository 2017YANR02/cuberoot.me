import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { length, lettering, localFace, onFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { bank, type Bank } from './space-shanghai-bank';
import { outside } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import layout from './space-shanghai-taiping.json';
import inscriptions from './space-shanghai-inscriptions.json';

function emblem(k:Bank,f:Face,u:number,y:number,r:number,blue:THREE.Material,green:THREE.Material,white:THREE.Material){
  for(const [i,ink] of [blue,green].entries()){
    const geo=new THREE.CircleGeometry(r,32,i*Math.PI,Math.PI);
    onFace(k.g,f,geo.translate(u,y,.85),ink);
  }
  const shape=new THREE.Shape();
  shape.moveTo(-.196,-.983);
  shape.lineTo(.196,-.983);
  shape.lineTo(.129,-.28);
  shape.quadraticCurveTo(.99,-.596,.766,-.308);
  shape.quadraticCurveTo(.28,-.19,.147,-.049);
  shape.lineTo(.142,.104);
  shape.quadraticCurveTo(.874,-.103,.65,.066);
  shape.quadraticCurveTo(.289,.19,.073,.359);
  shape.lineTo(-.073,.359);
  shape.quadraticCurveTo(-.289,.19,-.65,.066);
  shape.quadraticCurveTo(-.874,-.103,-.142,.104);
  shape.lineTo(-.147,-.049);
  shape.quadraticCurveTo(-.28,-.19,-.766,-.308);
  shape.quadraticCurveTo(-.99,-.596,-.129,-.28);
  shape.closePath();
  onFace(k.g,f,new THREE.ShapeGeometry(shape,10).scale(r,r,1).translate(u,y,.862),white);
  for(const side of [-1,1]){
    for(const [start,peak,w,t] of [[.89,.63,.425,.154],[.691,.367,.532,.119],[.017,-.138,.564,.076]]){
      const branch=new THREE.Shape();
      const a=side>0?0:.01;
      const inner=start<.1?.279:a;
      branch.moveTo(inner*side,start);
      branch.quadraticCurveTo(w*.52*side,peak+.14,w*side,peak+.076);
      branch.quadraticCurveTo((w+.18)*side,peak-.06,w*.89*side,peak-.031);
      branch.quadraticCurveTo(w*.47*side,peak+.011,inner*side,start-t);
      branch.closePath();
      onFace(k.g,f,new THREE.ShapeGeometry(branch,9).scale(r,r,1).translate(u,y,.864+side*.001),white);
    }
  }
  panel(k.g,f,[r*.126,r*.406,.038],[u,y+.793*r,.88],white);
  onFace(k.g,f,new THREE.CircleGeometry(.095*r,16).scale(1.49,.531,1).translate(u,y+.445*r,.882),white);
}

export function taiping(lots:Lot,material:MaterialFactory,font:Font) {
  const k=bank('Taiping Financial Tower',[-17.25,1926.05],lots,material,0x7790a5,'crease');
  const {g,slab,post,trim,satin}=k;
  const {grid,plates,tilt}=layout;
  const blue=k.finish('Taiping blue',0x164789,.162,.261,.95);
  const green=k.finish('Taiping green',0x418b5b,.142,.323,.96);
  const ivory=k.finish('lit letters',0xf1f7f7,.372,.258,1.26);
  const navy=k.finish('shadow letters',0x1b324e,.307,.36,.084);
  k.lobby(plates[0],grid,2.488);
  for(const p of layout.posts)k.satin.strut(up(p,0),up(p,13),.825,8);
  slab(layout.lid,k.alloy);
  k.lamp.chain(layout.lid.xz.map(p=>up(p,5.965)),.067,4,true);
  slab({xz:plates[1].xz,y:[12.64,13]},k.alloy);
  slab({xz:plates[1].xz,y:[191.15,191.4]},k.dark);
  slab(layout.core,k.shade);

  // One module of four flat, individually tilted panes. Keep a 41 mm
  // ventilation joint and a darker backing plane behind the joint.
  for(const [side,q] of layout.walls.entries()){
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2,n=q.bays;
    const pitch=2*r/n;
    k.spandrel.quad(f(r,13,-.061),f(r,191.4,-.061),f(-r,191.4,-.061),f(-r,13,-.061));
    for(let i=0;i<n;i++){
      const u=r-i*pitch,l=u-pitch+.0205,v=u-.0205;
      for(let j=2;j+1<grid.length;j++){
        const y=grid[j]+.025,h=grid[j+1]-.025;
        const [d0,d1,d2,d3]=tilt[(i%2)*2+(j+1)%2];
        const panes=j>=40?k.glass:j>=38?k.cap:k.windows;
        panes.quad(f(v,y,d0),f(v,h,d3),f(l,h,d2),f(l,y,d1),n-i,j,n-i-1,j+1);
        if(j%2===0)post.strut(f(l,h,.142),f(v,h,.142),.086,4,.092);
      }
      const d=i%2===0?.395:.312;
      trim.strut(f(u,13,.172),f(u,208,.172),.34,4,.055);
      satin.strut(f(u,13,d),f(u,208,d),.157,4,.067);
      if(i%4===0){
        k.lamp.strut(f(u,191.5,.486),f(u,207.94,.486),.038);
        post.strut(f(u,12.433,.037),f(u,13,d),.126);
      }
    }
    for(const h of grid.slice(2))post.strut(f(-r,h,.047),f(r,h,.047),.126,4,.062);
    // The 2025 corner photograph shows the high marks on adjacent sides.
    if(side===0||side===3){
      const left=-r+6.27,y=198.31;
      emblem(k,f,left,y,3.785,blue,green,ivory);
      for(const [material,out] of [[navy,.56],[ivory,.878]] as const){
        lettering(g,f,font,inscriptions.tai,[left+15.16,y+1.064,out],19.056,3.512,material,.27);
        wordmark(g,f,font,inscriptions.taiEn,[left+15.16,y-2.11,out],18.512,1.463,material,{weight:.014,depth:.27});
      }
    }
  }
  const podium=layout.pod;
  k.lobby(podium,layout.podGrid,2.16,.381);
  slab({xz:podium.xz,y:[17.67,18.2]},k.alloy);
  const screen=layout.screen,[x,y,z]=screen.p;
  const f=localFace(x,z,Math.atan2(-screen.n[0],screen.n[1]));
  panel(g,f,[screen.w+.49,screen.h+.49,.58],[0,y,.109],navy);
  panel(g,f,[screen.w,screen.h,.223],[0,y,.504],k.finish('display backing',0xadcada,.187,.35,.465));
  emblem(k,f,-6.672,y,1.92,blue,green,ivory);
  lettering(g,f,font,inscriptions.tai,[1.817,y+.644,.74],10.136,1.87,blue,.112);
  wordmark(g,f,font,inscriptions.taiEn,[1.817,y-1.094,.74],9.961,.844,blue,{depth:.109});
  return k.assemble();
}
