import * as THREE from 'three';
import {type Atelier,both,pi} from './space-shanghai-bund-33-hall-kit';
import {rise} from './space-shanghai-bund-33-hall-layout';

function post(k:Atelier,x:number,y:number,z:number,large:boolean) {
  const {bar,m,turn,mark}=k;
  const b=large?.136:.087;
  bar(m.walnut,x,y+.466,z,b,.986,b);
  bar(m.wenge,x,y+.103,z,b+.048,.213,b+.048);
  bar(m.maple,x,y+.91,z,b+.047,.117,b+.047);
  bar(m.wenge,x,y+1.011,z,b+.062,.097,b+.062);
  if(large) {
    turn(m.walnut,x,y,z,[[.067,1.049],[.058,1.106],[.105,1.171],[.093,1.23],[.028,1.282]],1,9);
    mark(m.gold,x,y+1.289,z,.036,.039,.036);
  }
}

// The original teak stair survives. The landing, riser count and quadrant
// of the room are fitted to the old raised veranda and upper gallery heights.
export function stair(k:Atelier) {
  const {m,bar,place,thread,turn}=k;
  const tread=.305, pitch=rise/28, first=.091, last=first-14*tread;
  const mid=(last-6.067)/2, depth=last+6.067;
  bar(m.walnut,-2.081,rise*.5-.128,mid,4.274,.253,depth+.007);
  bar(m.oak,-2.081,rise*.5-.012,mid,4.277,.024,depth+.009);
  // Cross beam under the intermediate landing with turned-back supports.
  // Leave the clear width of both flights unchanged.
  bar(m.wenge,-2.081,2.139,last-.119,4.276,.181,.238);
  for(const x of [-4.086,-2.081,-.076]) {
    bar(m.walnut,x,1.028,last-.121,.147,2.063,.167);
    bar(m.wenge,x,.119,last-.121,.204,.241,.214);
    bar(m.maple,x,1.99,last-.121,.213,.135,.215);
  }
  for(const s of both) {
    const upper=s===1,x=upper?-1.01:-3.151;
    place(x,upper?rise/2:0,upper?last:first,upper?pi:0,()=>{
      const width=2.055;
      const incline=Math.atan2(pitch,tread);
      const underside=new THREE.BoxGeometry(width-.071,.155,14*Math.hypot(tread,pitch));
      k.add(m.walnut,underside.rotateX(incline),0,7*pitch-.176,-7*tread);
      for(let i=0;i<14;i++) {
        const y=(i+1)*pitch,z=-(i+.5)*tread;
        bar(m.walnut,0,y-.5*pitch-.043,z,width,pitch+.096,tread+.004);
        bar(m.maple,0,y-.037,z+.014,width+.045,.068,tread+.032);
        bar(m.wenge,0,y-.015,z+tread*.5+.022,width+.058,.03,.042);
        bar(m.walnut,0,y-.021,z-.011,width+.024,.042,tread-.009);
        for(const t of both) {
          const pos=t*.945;
          if(i%7===0)post(k,pos,y,z, i===0);
          else turn(m.walnut,pos,y,z,[[.048,-.013],[.044,.123],[.029,.177],[.046,.316],
            [.028,.489],[.026,.69],[.053,.767],[.033,.829],[.036,.939]],1,5);
        }
      }
      for(const t of both){
        const pos=t*.945;
        thread(m.walnut,[pos,pitch+.898,-tread*.5],[pos,14*pitch+.898,-tread*13.5],.101);
        thread(m.wenge,[pos,pitch+.941,-tread*.5],[pos,14*pitch+.941,-tread*13.5],.067);
        thread(m.walnut,[pos+.058*t,-.039,.011],[pos+.058*t,14*pitch-.039,-14*tread],.169);
        thread(m.wenge,[pos,-.181,.01],[pos,14*pitch-.181,-14*tread],.18);
      }
    });
  }
  // Upper guard returns around the well. The landing is deliberately
  // unobstructed across both runs and the last flight opens onto the hall.
  function fence(x0:number,z0:number,x1:number,z1:number,y:number,n:number) {
    for(const d of [.096,.759,.898])thread(m.walnut,[x0,y+d,z0],[x1,y+d,z1],d===.898?.09:.053);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n;
      bar(m.walnut,x0+(x1-x0)*t,y+.453,z0+(z1-z0)*t,.041,.842,.043);
    }
    post(k,x0,y,z0,false);
  }
  fence(-4.257,.136,-2.054,.136,rise,11);
  fence(-4.257,-6.122,-4.257,.136,rise,28);
  fence(.118,-6.122,-4.257,-6.122,rise,21);
  fence(.118,.136,.118,-6.122,rise,28);
  post(k,-2.054,rise,.136,true);
  fence(-4.117,-5.969,.016,-5.969,rise/2,20);
  post(k,.016,rise*.5,-5.969,false);
  for(const x of [-4.117,.016]) {
    thread(m.walnut,[x,rise/2+.894,-5.969],[x,rise/2+.894,last],.078);
    for(let j=0;j<8;j++)bar(m.walnut,x,rise/2+.425,-5.87+j*.209,.042,.87,.042);
  }
}
