import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { letters, surface, trim } from './space-shanghai-swfc-deck-kit';
import { gate, mid } from './space-shanghai-swfc-transfer-plan';
import { liftBank } from './space-shanghai-swfc-transfer-halls';
import { ringSign } from './space-shanghai-swfc-transfer-sign';
import type { Point } from './space-shanghai-block';

// Chamfered light wall: three rows of translucent panels, each held by
// exposed circular fittings. The return leaves a corridor behind it to 94F.
function lightWall(k:Studio,font:Font) {
  const {m}=k;
  const profile:Point[]=[[gate,-1.632],[gate,-3.911],[25.861,-4.101],
    [26.681,-4.739],[26.843,-5.197],[29.963,-5.197]];
  for(let i=1;i<profile.length;i++) {
    const last=profile[i-1],next=profile[i];
    k.span(last,next,w=>{
      const n=Math.ceil(w/.867);
      trim(k,m.smoke,0,1.546,-.064,w+.024,3.092,.124);
      trim(k,m.silver,0,.106,.02,w,.211,.046);
      trim(k,m.silver,0,3.019,.016,w,.141,.048);
      trim(k,m.glow,0,2.934,.074,w-.003,.024,.044);
      trim(k,m.olive,0,.217,.041,w-.003,.036,.046);
      for(let j=0;j<n;j++) {
        const x=(j+.5)*w/n-w/2;
        for(let r=0;r<3;r++) {
          const y=.675+.892*r;
          trim(k,m.olive,x,y,.024,w/n-.013,.879,.05);
        }
        for (const h of [1.122,2.014])
          k.add(m.silver,new THREE.CylinderGeometry(.045,.045,.048,10).rotateX(pi/2),
            x-w/n/2,h,.063);
      }
      if(i===3) {
        letters(k,font,'97-100F',m.glow,0,2.374,.058,.164,.927);
        for(const x of [.008,.14])for(const s of both)
          trim(k,m.glow,x,1.563+s*.075,.064,.19,.039,.015,0,s*.885);
      }
    });
  }
  trim(k,m.silver,29.964,1.549,-5.195,.061,3.091,.171);
}

function queue(k:Studio) {
  const {m}=k;
  for (const s of both) {
    const posts:Point[]=[[26.27,s*1.244],[27.37,s*1.688],[27.37,s*3.09]];
    for (let j=0;j<posts.length;j++) {
      const [x,z]=posts[j];
      k.disc(m.smoke,x,.034,z,.171,.034,.171,.886,14);
      k.disc(m.silver,x,.478,z,.03,.864,.03,1,10);
      k.disc(m.ink,x,.898,z,.049,.137,.049,1,10);
      k.disc(m.silver,x,.972,z,.051,.014,.051,1,10);
      if(j)k.span(posts[j-1],posts[j],w=>{
        for(const v of both) k.strip(m.grey,6,(t,top)=>[
          w*(t-.5)*v,.857+(top ? .052 : 0)-.026*Math.sin(pi*t),v*.004,
        ]);
      });
    }
  }
  // Ticket reader in the centre of the two lines, leaving both lane centres open.
  trim(k,m.smoke,27.195,.084,0,.456,.109,.431);
  trim(k,m.silver,27.202,.537,0,.401,.873,.381);
  trim(k,m.ink,27.211,.981,0,.427,.078,.418,0,-.25);
  trim(k,m.aqua,27.242,1.016,0,.189,.014,.259,0,-.25);
  trim(k,m.piano,27.417,.783,0,.031,.16,.247);
  trim(k,m.jade,27.438,.798,0,.017,.022,.184);
}

export function transferLobby(k:Studio,font:Font) {
  k.place(0,mid,0,0,()=>{
    const {m}=k;
    k.slab(m.shale,[[gate,-5.2],[33.74,-5.2],[33.74,5.2],[gate,5.2]],-.195,.195);
    liftBank(k,font,'95',10.4);
    surface(k,m.shale,gate,33.74,-5.2,5.2,3.113,false,.731);
    trim(k,m.smoke,32.86,1.553,-5.244,1.761,3.106,.089);
    trim(k,m.smoke,29.758,1.553,5.244,7.973,3.106,.089);
    trim(k,m.smoke,gate-.068,1.571,3.408,.136,3.142,3.586);
    for(let i=0;i<7;i++){
      trim(k,m.shale,26.362+i*1.129,1.527,5.169,1.113,2.989,.058);
    }
    trim(k,m.silver,29.74,.061,5.124,7.908,.122,.069);
    // Dark return and staff door beside the 97-100F sign.
    trim(k,m.ink,gate+.04,1.21,3.741,.079,2.418,1.301);
    trim(k,m.shale,gate+.087,1.19,3.74,.012,2.349,1.242);
    for(const s of both) trim(k,m.silver,gate+.112,1.202,3.742+s*.63,.066,2.404,.02);
    k.rod(m.silver,[gate+.17,.917,3.257],[gate+.17,1.271,3.257],.032);
    trim(k,m.piano,gate+.012,2.616,3.737,.047,.191,.514);
    trim(k,m.jade,gate+.038,2.62,3.737,.018,.119,.351);
    trim(k,m.piano,gate+.013,2.211,2.246,.036,.191,.497);
    trim(k,m.jade,gate+.037,2.211,2.246,.011,.034,.303);
    lightWall(k,font);
    // Five columns of cyan luminous tiles with exposed charcoal joints.
    for(let i=0;i<13;i++) for(let j=-2;j<=2;j++) {
      const x=26.095+i*.581;
      trim(k,m.aqua,x,.008,j*.553,.569,.012,.542);
    }
    for(const s of both)for(let i=0;i<12;i++){
      const x=26.153+i*.649;
      trim(k,m.smoke,x,.002,s*3.282,.012,.004,3.726);
    }
    for(const s of both)for(let i=0;i<5;i++)
      trim(k,m.smoke,29.73,.003,s*(1.51+i*.755),7.875,.006,.01);
    ringSign(k,font);
    queue(k);
    for(const x of [26.415,29.71,32.917])for (const z of [-3.403,3.413]) {
      trim(k,m.ink,x,3.102,z,.184,.032,.334);
      for(const s of both)k.disc(m.glow,x,3.079,z+s*.077,.051,.019,.051,1,10);
    }
    for(const z of [-1.183,0,1.183])
      k.add(m.silver,new THREE.RingGeometry(.067,.089,12).rotateX(pi/2),29.63,3.105,z);
  });
}
