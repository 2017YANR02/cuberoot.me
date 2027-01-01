import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import {
  gutterY, matY, plazaBeds, plazaLights, quayMat, square, squareGutters, squareKey,
  squareMarkers, squareTurf, squareY,
} from './space-shanghai-banks31-nanmatou-puming-square-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

type Plaza=ReturnType<typeof parkEdge>;

// Two runs of narrow drains. Keep every grate on the apron side of the
// surveyed kerb, including the return around the end of the service road.
function gratings({box,line}:Plaza) {
  for (const v of [22.563,36.057,49.273,62.824,75.76,87.829]) {
    const u=-64.17+(v-15.55)*.0281+.412;
    box('ink',u,v,gutterY-.059,.219,1.371,.142);
    for(let j=0;j<11;j++)
      box('zinc',u,v-.59+j*.118,gutterY+.016,.19,.066,.021);
  }
  line('lip',[[-104.348,17.457],[-64.353,15.679]],squareY-.026,.209,.076);
  for(const u of [-99.793,-92.291,-84.727,-77.471,-70.122]) {
    const v=17.498-(u+104.348)*.04454;
    box('ink',u,v,squareY-.045,1.042,.193,.121);
    for(let j=0;j<8;j++) box('zinc',u-.446+.128*j,v,squareY+.024,.074,.162,.027);
  }
}

function paving(f:Plaza) {
  const {box,slab,line}=f;
  slab('granite-pavers',square,squareY);
  for(const apron of squareGutters) slab('slate',apron,gutterY);
  gratings(f);
  // The central walk widens into the light stone square in front of the
  // cycleway. Do not carry the darker lines through the grass beds.
  slab('sand-pavers',quayMat,matY);
  for(let i=1;i<=9;i++) {
    const u=-89.176+2.172*i;
    const v=105.185-.0187*(u+89.176);
    line('lip',[[u,82.746],[u+.139,v-.278]],matY-.026,.043,.069);
  }
  for(let j=0;j<10;j++) {
    const v=83.227+j*2.278;
    box('lip',-78.211,v,matY-.021,21.386,.039,.054);
  }
  for(const u of [-86.367,-72.061]) {
    const end=u< -80?72.828:80.64;
    box('lip',u,(end+16.75)/2,squareY-.031,.178,end-16.75,.084);
    box('slate',u+.143,(end+16.75)/2,squareY-.028,.057,end-16.75,.068);
  }
  for(let i=0;i<25;i++) {
    const v=18.467+i*2.291;
    box('lip',-79.233,v,squareY-.022,13.773,.044,.065);
  }
  for (let i=0;i<30;i++) {
    const v=18.921+i*2.308;
    const u=-64.041+.02808*(v-15.485)-.654;
    box('lip',u,v,squareY-.017,1.226,.031,.056);
  }
  line('lip',[[-56.964,104.846],[-91.825,105.562],[-100.046,105.684]],squareY-.022,.154,.068);
  line('lip',[[-103.715,23.082],[-102.026,69.105]],squareY-.019,.065,.057);
  for(const bed of plazaBeds) {
    slab('verge',bed,squareTurf);
    line('curb',bed,squareTurf-.047,.162,.162,true);
  }
}

export const pujiangSquare:ShanghaiSite={
  key:squareKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-80.547,60.911),'Puming link to the upper quay');
    const f=parkEdge(p,nanzhanAxis),{point,box}=f;
    paving(f);
    for (const [u,v] of plazaLights) {
      const [x,z]=point(u,v);
      const dir=u< -79?1:-1;
      p.taper('ink',[x,squareY-.019,z],[x,4.224,z],.161,.078,7);
      p.taper('ink',[x,squareY,z],[x,.182,z],.214,.15,7);
      p.taper('zinc',[x,.042,z],[x,.153,z],.19,.188,7);
      box('ink',u+.24*dir,v,4.144,.651,.21,.137);
      box('zinc',u+.64*dir,v,4.242,.564,.366,.104);
      box('light',u+.64*dir,v,4.131,.502,.309,.128);
      box('light',u-.107*dir,v,.134,.032,.066,.061);
    }
    for (const [u,v] of squareMarkers) {
      const sign=u< -79?1:-1;
      box('ink',u,v,squareTurf+.387,.143,.139,.793);
      box('zinc',u,v,squareTurf+.789,.19,.189,.084);
      box('light',u,v,squareTurf+.899,.173,.171,.163);
      box('ink',u,v,squareTurf+1.016,.204,.202,.085);
      box('ink',u-sign*.081,v,squareTurf+.912,.026,.181,.241);
    }
    return p.finish();
  },
};
