import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { type block,onFace,panel,planPoint,wall,type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { displaySurface } from './space-shanghai-advert';
import { masonry } from './space-shanghai-masonry';
import { retailFinishes } from './space-shanghai-ifc-mall';

export function superPalette(finish:ReturnType<typeof block>['finish']) {
  return {
    ...retailFinishes(finish),
    bronze:finish('bronze joints',0x78503c,.318,.369,.119),
    cream:masonry(finish('beige sandstone',0xd9bf9f,.102,.615,.1)),
    redStone:masonry(finish('red sandstone',0xab644c,.083,.616,.099)),
    gold:masonry(finish('satin gold',0xd4b17a,.371,.416,.202)),
    display:displaySurface(finish('illuminated panels',0xaa8670,.247,.381,.001)),
    bay:curtain(finish('restaurant glazing',0x485d66,.45,.161,.001),'gallery'),
    blue:curtain(finish('west glass screen',0x44738d,.525,.131,.001),'fucheng'),
    logo:logoLight(finish('bronze signs',0x9f3f23,.359,.322,.002)),
    tuft:finish('roof planter',0x43603d,.025,.778,.118),
  };
}
export type BrandKit=ReturnType<typeof superPalette>;
export const eave=49.939;

export function stripes(g:CityGeometry,f:Face,a:number,b:number,lo:number,hi:number,
  kit:BrandKit,depth=-.042) {
  // A module contains three narrow buff strips. Keep the horizontal joints
  // continuous round all five elevations even where the piers change width.
  for(let i=0;i<26;i++){
    const t=i*1.721+1.914,u=Math.max(t,lo),v=Math.min(t+1.128,hi);
    if(v-u<.045)continue;
    panel(g,f,[Math.abs(b-a),v-u,.117],[(a+b)/2,(u+v)/2,depth-.04],kit.redStone);
  }
}
export function crownCourse(g:CityGeometry,f:Face,a:number,b:number,lo:number,kit:BrandKit) {
  const {gold,brass,cream}=kit;
  const w=Math.abs(a-b),mid=(a+b)/2;
  panel(g,f,[w,eave-lo,1.377],[mid,(eave+lo)/2,-.582],gold);
  for(let i=0;i<5;i++){
    const y=eave-.164-i*1.481;
    if(y<lo)continue;
    const d=.409-.053*i;
    panel(g,f,[w,.373,.278],[mid,y-.116,d-.128],cream);
    panel(g,f,[w,.121,.192],[mid,y+.037,d-.051],brass);
  }
}

export function showrooms(g:CityGeometry,f:Face,a:number,b:number,lo:number,hi:number,
  kit:BrandKit,n:number,opaque=false,d=.061) {
  const {metal,dark,warm,glass,grey}=kit;
  wall(g,[planPoint(f,b,d),planPoint(f,a,d)],lo,hi,opaque?grey:glass,undefined,false);
  const h=hi-lo,w=b-a,x=(a+b)/2;
  for(let i=0;i<=n;i++){
    const u=a+w*(i/n);
    panel(g,f,[.126,h,.188],[u,(hi+lo)/2,d+.083],dark);
  }
  panel(g,f,[w,.166,.306],[x,hi-.085,d+.12],metal);
  panel(g,f,[w,.086,.104],[x,hi-.194,d+.17],opaque?metal:warm);
  panel(g,f,[w,.127,.261],[x,lo+.063,d+.103],dark);
}

// Sign faces made of dark bronze in the day and backlit opal at night.
export function logoLight(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey='pudong-opal-sign-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=cityNight*vec3(1.545,1.348,1.055);
    `);
  };
  m.customProgramCacheKey=()=>m.userData.spaceShaderKey;
  return m;
}

export function superBadge(g:CityGeometry,f:Face,u:number,y:number,depth:number,h:number,m:THREE.Material) {
  for(const side of [-1,1]){
    panel(g,f,[h,.087*h,.219],[u,y+side*h*.452,depth],m);
    panel(g,f,[.087*h,h-.084*h,.218],[u+side*h*.452,y,depth],m);
  }
  const coin=new THREE.Shape();
  coin.absarc(0,0,.422*h,0,Math.PI*2,false);
  const hole=new THREE.Path();
  hole.absarc(0,0,.319*h,0,Math.PI*2,true);
  coin.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(coin,{depth:.224,bevelEnabled:false,curveSegments:32});
  onFace(g,f,geo.translate(u,y,depth-.102),m);
}
