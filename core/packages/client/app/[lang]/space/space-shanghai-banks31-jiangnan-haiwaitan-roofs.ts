import { front,length,localFace,planPoint,type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { jiangbinWay,riHuiSouth,binfenTerrace,binfenWest,binfenEast,bundAngle,bundOrigin,podiumHeight as floor }
  from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Jiangbin Road sees the darker band below the projecting terrace eaves.
// The west-facing wing uses a short open pergola; the equipment rooms
// are screened from the long south parapet by a planted roof garden.
// https://mt1.google.com/vt/lyrs=s&z=19&x=439046&y=214288
function garden(k:Landscape) {
  const {light,steel,granite,paving,box,lawn,bark,tree,hedge,crown}=k;
  const pale=k.paint('Top floor stone',0xc7b79b,.178,.63,.11,'cladding');
  const blue=k.paint('Sky lobby glass',0x425568,.386,.162,.012,'glass');
  const rooms=[
    {x:124.71,z:-32.719,w:24.672,d:9.638,h:3.776,a:-.182},
    {x:99.872,z:-9.684,w:19.42,d:9.881,h:3.513,a:-.251},
    {x:136.242,z:-10.811,w:8.665,d:9.534,h:3.496,a:-.148},
  ];
  for(const {x,z,w,d,h,a} of rooms) {
    const f=localFace(x,z,a),top=floor+h;
    box(pale,0,floor+h/2,0,w,h+.031,d,f);
    box(granite,0,top,0,w+.627,.334,d+.628,f);
    box(paving,0,top+.173,0,w-.613,.109,d-.646,f);
    for(const s of signs) {
      const ff=localFace(...planPoint(f,0,s*d/2),a+(s<0?Math.PI:0));
      sheet(blue,ff,floor+.282,top-.396,-w/2+.477,w/2-.477,.112);
      const n=Math.floor((w-.711)/1.559);
      for(let j=0;j<=n;j++)box(steel,(w-.881)*(j/n-.5),floor+h/2,.125,.118,h-.312,.188,ff);
      if(s===1)box(light,0,top-.297,.198,w-.784,.053,.092,ff);
    }
    for(let j=0;j<8;j++)box(steel,0,top+.279,(j-3.5)*d*.091,w-.928,.118,.084,f);
  }
  const shade=localFace(119.503,-11.36,-.109);
  for(const s of signs) {
    for(let i=-1;i<=1;i++)box(steel,i*3.733,floor+1.438,s*6.449,.178,2.931,.178,shade);
    box(steel,0,floor+2.843,s*6.449,8.291,.229,.241,shade);
  }
  for(let i=-8;i<=8;i++)box(bark,0,floor+3.026,i*.842,8.622,.197,.468,shade);
  for(const s of signs)box(steel,s*3.748,floor+2.829,0,.212,.217,13.834,shade);
  const boxwood=[
    {x:93.881,z:3.036,w:21.741,d:7.538,a:.053,trees:4},
    {x:131.53,z:1.604,w:17.313,d:6.372,a:-.049,trees:3},
    {x:142.816,z:-19.632,w:15.11,d:4.112,a:1.3,trees:3},
    {x:86.14,z:-21.883,w:14.741,d:6.03,a:1.352,trees:2},
    {x:97.422,z:-33.759,w:20.746,d:4.983,a:-.199,trees:3},
  ];
  for(const {x,z,w,d,a,trees} of boxwood) {
    const f=localFace(x,z,a);
    box(granite,0,floor+.224,0,w,.483,d,f);
    box(lawn,0,floor+.467,0,w-.665,.081,d-.532,f);
    for(let j=0;j<trees;j++) {
      const p=planPoint(f,w*((j+.5)/trees-.5),0);
      tree(p,j%3===1?3.682:4.21,floor+.488);
    }
    for(let i=0;i<w/1.731;i++) {
      const [u,v]=planPoint(f,1.711*i-w/2+.907,-d/2+.778);
      crown(hedge,u,floor+.868,v,1.112,.617);
    }
  }
}

function eaves(k:Landscape) {
  const {box,steel,granite,light}=k;
  for(const i of [3,4,5,6,7]) {
    const a=binfenTerrace[i],b=binfenTerrace[i+1],w=length(a,b),f=front(a,b);
    for(const [j,h] of [5.043,9.816,14.827].entries()) {
      const n=Math.ceil(w/3.744);
      const l=-w/2;
      for(let q=0;q<n;q++) {
        const u=l+w*(q+.5)/n;
        const d=(1.57+.447*j)+.497*Math.sin(Math.PI*(q+.477)/n);
        box(granite,u,h,d*.5,w/n+.057,.176,d,f);
        box(steel,u,h+.063,d,w/n+.071,.266,.162,f);
        if(j===0)box(light,u,h-.104,d-.148,w/n-.193,.052,.086,f);
      }
    }
  }
}

function plant(k:Landscape) {
  const {steel,box,granite}=k;
  // A pair of tall service runs and compact banks of dry coolers.
  for(const [x,z,a,w,n] of [
    [-69.353,-22.433,1.197,21.829,12],[-43.587,-36.424,-.117,16.407,8],
    [16.421,-100.727,1.373,18.515,9],[26.188,-43.915,-.287,13.516,7],
  ]) {
    const f=localFace(x,z,a);
    box(granite,0,floor+.192,0,w,.411,3.719,f);
    for(let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5);
      box(steel,u,floor+1.133,0,w/n-.142,1.517,3.247,f);
      for(let j=0;j<6;j++)box(granite,u,floor+1.923,(j-2.5)*.439,w/n-.317,.086,.237,f);
    }
    for(const s of signs)box(steel,0,floor+.593,2.037*s,w+.126,.194,.218,f);
  }
  const parapet=(p:Plan,side:number)=>{
    for(let i=0;i<p.length;i++) {
      const a=p[i],b=p[(i+1)%p.length],w=length(a,b),f=side>0?front(a,b):front(b,a);
      const n=Math.ceil(w/3.236);
      box(steel,0,floor+.741,-.186,w+.073,.09,.136,f);
      for(let j=0;j<n;j++)
        box(steel,w*(j/n-.5),floor+.388,-.191,.078,.838,.11,f);
    }
  };
  parapet(binfenWest,1);
  parapet(binfenTerrace,1);
  parapet(binfenEast,-1);
}

export const binfenRoofs:ShanghaiSite={
  key:'jiangnanBinfenRoofGarden',ways:[],requires:[riHuiSouth,jiangbinWay],
  build(lots,material,_font,roads) {
    const k=landscape('Binfen terrace garden',bundOrigin,bundAngle,lots,material,roads,true);
    garden(k);
    eaves(k);
    plant(k);
    return k.build();
  },
};
