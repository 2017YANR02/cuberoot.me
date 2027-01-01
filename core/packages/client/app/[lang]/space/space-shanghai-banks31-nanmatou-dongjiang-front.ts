import { clubFloor, clubPiers, clubTop } from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import type { stations } from './space-shanghai-banks31-nanmatou-gardens';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

type Box=ReturnType<typeof stations>['box'];
type Marker=(a:number,b:number,c:number,d:number,y:number,h:number)=>void;

// Near the club's northern end the street photograph shows a deep
// stone frieze above the ground-floor shopfronts. Keep the taller
// dining-room windows to the south, either side of the marquee.
function stonePiers(box:Box,mark:Marker) {
  const h=clubTop-clubFloor;
  for(const [i,{u,width:w,depth:d}] of clubPiers.entries()) {
    const v=d-.308;
    box('precast',u,v-d/2,clubFloor+h/2,w,d,h);
    box('river-frame',u,v-.051,clubFloor+.108,w+.044,.146,.217);
    box('shell',u,v-.038,clubFloor+.272,w+.053,.105,.093);
    for(const y of [.426,1.074,1.728,2.357,2.86,3.534,4.205,4.882,5.543,6.18,6.839,
      7.522,8.019,8.542,9.201,9.881,10.601,11.301]) {
      const a=u-w/2,b=u+w/2;
      mark(a,v+.009,b,v+.009,y,.018);
      mark(a-.009,-.091,a-.009,v,y,.018);
      mark(b+.009,v,b+.009,-.091,y,.018);
    }
    if(i%3===1) {
      box('river-frame',u,v+.039,2.136,.236,.092,.523);
      box('sconce',u,v+.113,2.137,.147,.064,.406);
      for(const y of [1.944,2.325]) box('door-metal',u,v+.116,y,.213,.074,.047);
    }
  }
}

function course(box:Box,mark:Marker,u:number,w:number,y:number,h:number,rows:number) {
  box('precast',u,-.174,y+h/2,w,.292,h);
  for(let j=1;j<rows;j++) mark(u-w/2,-.019,u+w/2,-.019,y+j*h/rows,.022);
  for(let j=1;j<5;j++) {
    const x=u+(j/5-.5)*w;
    mark(x-.009,-.017,x+.009,-.017,y+h/2,h-.024);
  }
  box('river-frame',u,-.091,y-.035,w,.083,.082);
}

function storefront(box:Box,i:number,u:number,w:number) {
  const sill=clubFloor+.095,head=2.814,h=head-sill;
  const isDoor=i===1||i===4||i===8;
  const n=isDoor?4:5,pitch=w/n;
  box('river-frame',u,-.267,sill+h/2,w+.028,.14,h+.185);
  box('lip',u,-.103,sill-.032,w+.023,.412,.117);
  for(let j=0;j<n;j++) {
    const x=u+(j+.5-n/2)*pitch;
    box((i+2*j)%5===0?'screen':'glazed',x,-.172,sill+h/2,pitch-.07,.077,h-.03);
    box('river-frame',x,-.107,1.937,pitch+.012,.081,.064);
    if(j) box('river-frame',x-pitch/2,-.138,sill+h/2,.06,.162,h);
    if(isDoor&&(j===1||j===2)) {
      const handle=u+(j===1?-.139:.139);
      box('door-metal',handle,-.031,.714,.047,.053,1.203);
      for(const y of [.229,1.219]) box('door-metal',handle,-.083,y,.046,.113,.044);
    } else box('river-frame',x,-.106,sill+.136,pitch-.011,.097,.182);
    box('shell',x,-.121,.676,pitch-.074,.021,.035);
    if((i+j)%5===0)
      box('honey',x,-.121,2.545,pitch-.132,.022,.187);
  }
}

function upperRoom(box:Box,i:number,u:number,w:number,sill:number,h:number) {
  box('river-frame',u,-.242,sill+h/2,w,.182,h+.087);
  box('shell',u,-.063,sill-.054,w+.039,.285,.144);
  const pitch=w/4;
  for(let j=0;j<4;j++) {
    const x=u+(j-1.5)*pitch;
    box((2*i+j)%5?'glazed':'screen',x,-.121,sill+h/2,pitch-.086,.068,h-.066);
    box('river-frame',x,-.05,sill+h-.647,pitch+.014,.071,.068);
    if(j) box('river-frame',x-pitch/2,-.087,sill+h/2,.078,.162,h);
    if((j+3*i+Math.round(sill))%7===1) {
      box('honey',x,-.078,sill+h-.327,pitch-.172,.025,.453);
      box('precast',x,-.066,sill+h-.137,pitch-.135,.058,.138);
    }
  }
}

export function northFront(p:Plot,{box,point}:ReturnType<typeof stations>) {
  // A joint is visible on one face of the stone only. Draw one plane,
  // including the short returns on the jambs nearest the camera.
  const mark:Marker=(a,b,c,d,y,h)=>{
    const [x,z]=point(a,b),[u,v]=point(c,d);
    const foot:Vec3=[x,y-h/2,z];
    p.quad('lip',foot,[u,y-h/2,v],[u,y+h/2,v],[x,y+h/2,z]);
  };
  stonePiers(box,mark);
  for(let i=0;i<clubPiers.length-1;i++) {
    const a=clubPiers[i],b=clubPiers[i+1];
    const left=a.u+a.width/2,right=b.u-b.width/2;
    const u=(left+right)/2,w=right-left;
    storefront(box,i,u,w);
    course(box,mark,u,w,2.864,2.011,3);
    upperRoom(box,i,u,w,4.89,2.603);
    course(box,mark,u,w,7.535,.967,2);
    upperRoom(box,i,u,w,8.54,2.756);
    course(box,mark,u,w,11.34,.661,1);
  }
}
