import { localFace, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { aisleRopes, courtKey, posts, roseArbor, southLamps, tubs, vases, westGate } from './space-shanghai-banks31-jiangnan-jumen-court-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { quayAngle, quayOrigin } from './space-shanghai-banks31-jiangnan-quay-plan';

// The private forecourts are paved in front of the buildings, with a
// strip of dark turf and paired flower tubs outside the curved portico.
// https://16102703.s21i.faiusr.com/2/ABUIABACGAAgn-K8kAYo7Ovn8gIwwB448BY.jpg
function forecourts(k:Landscape) {
  const {granite,paving,steel,bark,hedge,light,box,post,pad,strip,crown}=k;
  const carpet=k.paint('Garden carpet',0x366041,.013,.915,.118);
  bedding(carpet.material);
  const bed=k.paint('Floral sprays',0xbe6487,.019,.746,.163);
  pad(paving,[[-98.971,-133.418],[43.655,-133.314],[61.244,-126.677],[59.363,-52.691],
    [42.825,-45.42],[-78.688,-45.077],[-92.592,-54.241],[-98.21,-63.425]],-.072);
  pad(carpet,[[-93.181,-105.451],[-77.308,-105.427],[-77.491,-58.793],[-84.777,-54.82],
    [-91.081,-59.136],[-93.192,-68.949]],-.027);
  pad(granite,[[-362.718,-132.518],[-267.166,-133.759],[-253.442,-129.623],[-253.699,-94.601],
    [-363.845,-96.698]],-.069);
  for(const p of [...tubs,...vases]) {
    const {x,z,w,d}=p;
    const tree=x<-200;
    box(tree?paving:steel,x,.189,z,w,.473,d);
    box(tree?granite:steel,x,.438,z,w+.081,.118,d+.069);
    box(bark,x,.502,z,w-.121,.063,d-.132);
    if(tree) {
      k.tree([x,z],2.591,.488);
      crown(hedge,x,.516,z,.579,.424);
    } else {
      post(steel,x,z,.446,1.707,.048,.041,6);
      for(let i=0;i<5;i++)crown(hedge,x,.671+.236*i,z,.814-.097*i,.521);
      for(let j=0;j<13;j++) {
        const a=2.4*j,h=(j*7%13)/13,d=.612-.306*h;
        const u=x+d*Math.cos(a),v=z+d*Math.sin(a),y=.881+1.015*h;
        for(let i=0;i<5;i++) {
          const b=a+i*Math.PI*.4;
          bed.triangle([u,y,v],[u+.091*Math.cos(b+1.257),y+.061,v+.091*Math.sin(b+1.257)],
            [u+.091*Math.cos(b),y+.061,v+.091*Math.sin(b)]);
        }
      }
    }
  }
  // The photographs place a dark open rose trellis on the north
  // lawn and individual ropes on both sides of the walk to the gate.
  const [a,,b,c]=roseArbor;
  for(const {x,z,w,d,h} of roseArbor) {
    box(steel,x,(h-.093)/2,z,w,h+.093,d);
    box(steel,x,.141,z,.306,.316,.313);
    for(const s of [-1,1])steel.strut([x,2.546,z],[x+.461*s,3.092,z],.063);
    for(let i=0;i<4;i++)crown(hedge,x,.241+.652*i,z,.37,.766);
  }
  for(const {x} of [a,c]) {
    box(steel,x,3.186,(a.z+b.z)/2,.167,.213,b.z-a.z+.682);
    for(let i=0;i<13;i++)crown(hedge,x,3.205,a.z+.621*i,.675,.277);
  }
  for(let i=0;i<17;i++) {
    const z=a.z+(b.z-a.z)*i/16;
    box(steel,(a.x+c.x)/2,3.331,z,c.x-a.x+1.144,.147,.113);
    if(i%2===0)box(light,(a.x+c.x)/2,3.226,z,.773,.068,.115);
  }
  for(const {x,z,w} of aisleRopes) {
    for(let i=0;i<=2;i++) {
      const a=x+(i-1)*w*.5;
      const bottom=-.029;
      post(steel,a,z,bottom,bottom+.063,.134,.133,8);
      post(steel,a,z,bottom+.048,.936,.039,.046,6);
      post(light,a,z,.907,1.006,.059,.059,8);
      if(i<2) {
        const rope:Array<[number,number,number]>=[];
        for(let j=0;j<=8;j++) {
          const t=j/8;
          rope.push([a+t*w/2,.883-1.478*t*(1-t),z]);
        }
        steel.chain(rope,.038);
      }
    }
  }
  // The east entrance and its stone pavement have dark parallel inlays.
  for(let i=0;i<5;i++) {
    const x=34.716+5.371*i;
    strip(granite,[[x,-126.081],[x,-50.041]],.214,-.041);
  }
  for(let i=0;i<14;i++) {
    const z=-125.612+5.679*i;
    strip(granite,[[29.147,z],[59.434,z]],.219,-.033);
  }
  for(const p of westGate) {
    post(granite,p.x,p.z,-.212,.851,.594,.471,8);
    post(light,p.x,p.z,.84,1.173,.474,.46,8);
    post(steel,p.x,p.z,1.161,1.416,.498,.486,8);
  }
  for(const {x,z,w,d,h} of southLamps) {
    box(steel,x,(h-.121)/2,z,w,h+.202,d);
    box(light,x,h-.976,z,w+.023,1.874,d+.014);
    box(steel,x,h-.963,z,w+.041,1.912,.056);
  }
}

// Jumen Road has a low rendered wall with dark railings and stone
// gateposts. Leave the pedestrian route outside the southern fence.
// https://cdn.vanshidc.com/wm/pu-xi-shi-bo-guan-li-center/exterior-01-wm.jpg
function gates(k:Landscape) {
  const {steel,granite,paving,light,box}=k;
  for(const {x,z,w,h,angle} of posts) {
    const f=localFace(x,z,angle),n=Math.ceil(w/4.827);
    box(granite,0,.143,0,w,.561,.297,f);
    box(paving,0,.476,0,w,.136,.344,f);
    for(let i=0;i<=n;i++) {
      const u=w*(i/n-.5);
      box(paving,u,.939,0,.462,2.027,.443,f);
      box(granite,u,1.978,0,.56,.122,.532,f);
      if(!i||i===n)box(light,u,2.103,0,.334,.159,.306,f);
      if(i===n)continue;
      const a=u+.241,b=u+w/n-.241;
      for(const y of [.691,1.582,1.736])steel.strut(f(a,y),f(b,y),.068);
      for(let j=0;j<14;j++) {
        const t=a+(j+.5)*(b-a)/14;
        steel.strut(f(t,.522),f(t,h),.053);
      }
    }
  }
}

function planting(k:Landscape) {
  const {granite,lawn,strip,alley,shrubs}=k;
  const beds=[
    [-182.653,-133.638,-105.841,-133.881,10,6.69],
    [-78.568,-130.491,-18.313,-130.243,8,7.14],
    [-9.891,-130.583,36.403,-130.989,6,7.3],
    [58.617,-127.613,58.881,-75.544,7,6.714],
    [-169.62,-69.335,-151.947,-61.938,3,6.282],
    [-146.729,-61.361,-109.167,-59.227,5,4.699],
    [-71.593,-40.741,-39.117,-40.479,5,5.029],
    [-30.781,-40.669,-15.949,-40.947,2,4.821],
    [-9.448,-40.913,26.782,-40.819,5,5.146],
    [37.218,-43.073,59.683,-48.559,3,4.832],
    [-354.327,-97.521,-326.73,-97.234,4,5.611],
    [-300.484,-97.026,-271.571,-96.774,4,5.352],
    [-360.532,-124.781,-360.72,-99.673,4,6.57],
    [-262.361,-119.114,-262.616,-96.717,4,6.742],
  ];
  for(const [x,z,u,v,n,h] of beds) {
    const a:Point=[x,z],b:Point=[u,v];
    strip(lawn,[a,b],2.367,.009);
    strip(granite,[a,b],.153,.028,1.237);
    strip(granite,[a,b],.166,.027,-1.217);
    shrubs(a,b,1.371);
    alley(a,b,n,h,.187);
  }

}

export const jumenCourt:ShanghaiSite={
  key:courtKey,ways:[],requires:[441870728,985832361],
  build(lots,material,_font,roads) {
    const k=landscape('Jumen Wedding Courtyards',quayOrigin,quayAngle,lots,material,roads,true);
    forecourts(k);
    gates(k);
    planting(k);
    return k.build();
  },
};
