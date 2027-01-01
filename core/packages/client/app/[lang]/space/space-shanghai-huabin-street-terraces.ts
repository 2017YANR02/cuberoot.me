import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { front, sides, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import { lowArcades } from './space-shanghai-huabin-street-arcades';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import {
  bedBack, bedFront, terraceApron, terraceBeds, terraceKey, terraces, terraceStairs, terraceTop, terraceUpper, terraceWidth,
  terraceLawn, terraceTrees, terraceWalks,
} from './space-shanghai-huabin-street-terraces-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The walk between the stone shop fronts and the kerb remains at grade.
// Three steps lead up to the shops, with low planted walls beside them.
function podium(k:AvenueKit,f:Face,plants:Plants) {
  const {dark,frame,stone,shop,coping,clay}=k;
  const w=terraceWidth;
  for(const [i,{d,y}] of terraceStairs.entries()) {
    const back=i ? terraceStairs[i-1].d : -.037;
    box(stone,f,0,(y-.216)/2,(back+d)/2,w,y+.216,d-back);
  }
  box(clay,f,0,4.347,-2.024,w+.32,.265,5.371);
  box(coping,f,0,4.507,-2.058,w+.363,.057,5.501);
  for(const [l,r] of terraceBeds) {
    box(stone,f,(l+r)/2,.286,(bedBack+bedFront)/2,r-l,.635,bedFront-bedBack);
    box(coping,f,(l+r)/2,.634,(bedBack+bedFront)/2,r-l+.067,.071,bedFront-bedBack+.062);
    const n=Math.ceil((r-l)/.965);
    for(let j=0;j<n;j++){
      const [x,,z]=f(l+(j+.5)*(r-l)/n,0,(bedBack+bedFront)/2);
      plants.tuft(l<0 ? leaf.privet : leaf.silver,x,.65,z,1.375,.648+.053*j,4,.17);
    }
  }
  for(const x of [-6.33,0,6.33]) {
    k.entrance(f,x,terraceApron+.016,3.307,2.167,.022,Math.round(x+12));
    for(const sign of [-1,1]){
      const u=x+sign*1.848;
      sheet(shop,f,.644,3.292,u-.729,u+.729,.049,Math.round(x+12),0,Math.round(x+13),1);
      box(frame,f,u,2.726,.093,1.434,.069,.076);
    }
    box(dark,f,x,3.451,.098,5.542,.199,.262);
  }
  for(const s of [-1,1])for(const u of [3.164,9.489]) {
    box(stone,f,u*s,2.196,.112,.568,3.973,.278);
    box(dark,f,u*s,3.844,.196,.748,.131,.241);
    box(frame,f,u*s,2.942,.26,.137,.375,.119);
    box(k.enamel,f,u*s,2.976,.322,.091,.237,.022);
  }
}

// Alternating open, enclosed and glazed corner balconies. The setback
// makes space for a continuous roof terrace above the shop fascia.
function balconies(k:AvenueKit,f:Face,index:number) {
  const {dark,frame,clay,coping,glass}=k;
  const depth=-5.64;
  for(const [j,u] of [-6.362,0,6.362].entries()) {
    const out=depth+(j===1 ? 2.04 : 1.684);
    const cornice=j===1 ? 12.91 : 12.397;
    const sign=j===0 ? -1 : 1;
    const light=u+sign*2.344;
    box(clay,f,light,(cornice+5.08)/2,depth+.267,.413,cornice-5.08,.65);
    box(coping,f,light,(cornice+5.758)/2,depth+.186,.175,cornice-4.814,1.375);
    box(clay,f,u,cornice-.114,(depth+out)/2,5.343,.258,out-depth+.405);
    box(coping,f,u,cornice+.043,(depth+out)/2,5.474,.067,out-depth+.514);
    box(clay,f,u,12.008+(cornice-12.008)/2,depth-.078,5.296,cornice-12.008,.332);
    const cap=j===1 ? terraceTop : cornice+.39;
    box(coping,f,light,(cap+11.272)/2,depth+.395,.184,cap-11.272,1.169);
    for(let floor=0;floor<2;floor++) {
      const base=5.946+floor*3.11;
      box(clay,f,u,base-.242,(depth+out)/2,5.258,.492,out-depth+.298);
      box(coping,f,u,base+.033,(depth+out)/2,5.312,.117,out-depth+.424);
      const open=index===0&&(floor!==0||j!==1);
      const gate=open?depth+.112:out;
      const left=u-2.25,right=u+2.25;
      if(open){
        k.window(f,u,base+.202,base+2.512,3.329,gate,3,j*4,dark);
        for(const x of [left,u,right])box(frame,f,x,base+.564,out,.058,.985,.065);
        for(const y of [.274,1.049])box(frame,f,u,base+y,out,4.555,.064,.072);
        for(const s of [-1,1]){
          const x=u+s*2.25;
          box(frame,f,x,base+1.049,(out+depth)/2,.074,.061,out-depth);
          sheet(glass,f,base+.286,base+1.003,u+s*1.125-1.071,u+s*1.125+1.071,out-.01,j,0,j+1,1);
        }
      } else {
        box(dark,f,u,base+1.359,(out+depth)/2,4.729,2.563,out-depth);
        if(floor===1) {
          const bottom=base+2.608;
          box(clay,f,u,(bottom+cornice)/2,(out+depth)/2,4.835,cornice-bottom,out-depth+.085);
        }
        k.window(f,u,base+.186,base+2.564,4.56,gate+.034,j===1?4:3,j*5);
        for(const s of [-1,1]){
          const side:Face=(a,y,d=0)=>f(u+s*(2.374+d),y,(depth+out)/2-s*a);
          k.window(side,0,base+.215,base+2.532,out-depth-.14,.027,1,j*4+1);
        }
      }
    }
    // A vertical stack of narrow white-edged corner windows.
    for(let floor=0;floor<2;floor++){
      const y=6.413+3.08*floor,x=u-sign*2.701;
      box(clay,f,x,y+1.067,depth+.343,.658,2.679,.746);
      k.window(f,x,y,y+2.088,.522,depth+.745,1,j+floor);
    }
  }
}

function terrace(k:AvenueKit,f:Face,i:number,font:Font) {
  const {g,frame,clay,enamel,dark}=k;
  const r=terraceWidth/2;
  for(const u of [-8.641,-2.893,2.893,8.641]){
    box(dark,f,u,5.24,-.094,2.432,1.328,.363);
    for(let j=0;j<11;j++)box(frame,f,u,4.675+j*.112,.102,2.52,.061,.115);
  }
  for(const x of [-5.71,0,5.71]){
    sheet(k.glass,f,4.718,5.732,x-1.528,x+1.528,-.02,i,0,i+2,1);
    for(const y of [4.702,5.784])box(frame,f,x,y,.033,3.271,.059,.052);
    for(const u of [x-1.556,x+1.556])box(frame,f,u,5.209,.033,.06,1.104,.064);
  }
  for(const s of [-1,1]){
    const side:Face=(u,y,d=0)=>f(s*(r+d),y,-3.095-s*u);
    box(clay,side,0,4.596,.033,6.147,.265,.174);
    for(let j=0;j<5;j++)box(frame,side,-2.9+j*1.45,5.173,.046,.063,1.018,.063);
    for(const y of [4.858,5.705])box(frame,side,0,y,.03,5.926,.055,.058);
  }
  if(i===0) {
    const blue=k.batch(k.finish('Sky fascia',0x6194bc,.068,.582,.326));
    const green=k.batch(k.finish('Jade fascia',0x287267,.068,.603,.282));
    box(k.coping,f,0,5.254,.428,terraceWidth-.129,1.463,.369);
    sheet(blue,f,4.636,5.907,-11.121,1.44,.636);
    sheet(green,f,4.636,5.907,1.461,11.09,.636);
    paintedLetters(g,font,f,'博雅教育',-3.161,5.453,.671,.574,enamel);
    printSign(g,f,font,'Bo ya education',[-3.179,4.947,.671],3.27,.234,enamel.material);
    printSign(g,f,font,'NICE SHINE',[6.27,5.258,.671],5.43,.469,enamel.material);
    for(const y of [5.041,5.444])sheet(k.coping,f,y,y+.127,-10.996,-7.411,.669);
  } else if(i===1) {
    box(frame,f,6.312,5.205,.368,9.034,1.335,.247);
    sheet(dark,f,4.608,5.781,1.914,10.707,.508);
    paintedLetters(g,font,f,'龙塘酒庄',6.497,5.212,.531,.596,enamel);
  }
}
export const huabinLongtengTerraces:ShanghaiSite={
  key:terraceKey,ways:terraces.map(t=>t.way),
  build(lots,material,font){
    const anchor:Point=[-4667,12254];
    const k=avenueKit('Longteng Avenue terraced residences',anchor,lots,material);
    const p=new Plot(material,font,0,0,'Longteng shop planters'),{plants,tree}=streetTrees(p);
    p.surface('walk','pavers',0xcfcabe,.033,.819,.023);
    p.surface('lawn','turf',0x758c50,.02,.94,.012);
    const local=([x,y,z]:Vec3):Vec3=>[x-anchor[0],y+.65,z-anchor[1]];
    for(const [a,b,c] of terraceWalks)p.tri('walk',local(a),local(b),local(c));
    p.slab('lawn',k.local(terraceLawn),-.221,.05);
    for(const [x,z] of k.local(terraceTrees)) {
      tree([x,.029,z],6.139+p.random()*1.376,2.279+p.random()*.427,5);
      plants.tuft(leaf.privet,x,.043,z,1.929,.623+.283*p.random(),4,.219);
    }
    for(const [i,t] of terraces.entries()){
      const f=k.face(t);
      k.slab(k.stone,k.local(t.ring),-.229,4.211);
      k.slab(k.clay,k.local(t.ring),4.211,4.554);
      k.slab(k.clay,k.local(t.plot(terraceUpper)),4.541,12.049);
      k.slab(k.coping,k.local(t.plot(terraceUpper)),12.049,12.249);
      sides(k.local(t.ring),(a,b,j,w)=>{
        if(j===0||w<3.34)return;
        const side=front(a,b),n=Math.max(1,Math.round(w/3.831));
        for(let q=0;q<n;q++) {
          const x=w*((q+.5)/n-.5);
          if(j===8) {
            k.entrance(side,x,.125,2.874,1.928,.032,j*3);
            box(k.coping,side,x,3.029,.371,2.671,.161,.838);
          } else k.window(side,x,1.024,2.971,Math.min(2.211,w/n-.676),.038,2,j*3+q,k.dark);
        }
      });
      podium(k,f,plants);
      terrace(k,f,i,font);
      balconies(k,f,i);
      // Side and rear windows sit back from the projecting street bays.
      sides(k.local(t.plot(terraceUpper)),(a,b,j,w)=>{
        if(j===0 || w<2.64)return;
        const side=front(a,b),n=Math.max(1,Math.round(w/3.69));
        for(let q=0;q<n;q++)for(let floor=0;floor<2;floor++){
          const x=w*((q+.5)/n-.5),lo=6.509+floor*3.035;
          k.window(side,x,lo,lo+1.837,Math.min(1.74,w/n-.681),.035,2,j*3+q);
        }
      });
    }
    lowArcades(k,font);
    plants.flush();
    return k.flush().add(...p.finish().children);
  },
};
