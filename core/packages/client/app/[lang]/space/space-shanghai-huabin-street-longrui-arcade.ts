import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { front, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import { ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import {
  arcadeBays, arcadeEast, arcadeFloor, arcadeFront, arcadeKey, arcadeLedge, arcadeLevel,
  arcadePier, arcadePiers, arcadeRing, arcadeRoof, arcadeSteps, arcadeTop, arcadeWay, arcadeWest,
} from './space-shanghai-huabin-street-longrui-north-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Ten shop bays in the February 2020 panorama. Leave the two empty
// panels and unreadable names blank. No telephone numbers or posters.
function stores(k:AvenueKit,f:Face,font:Font) {
  const {g,finish,batch,stone,frame,clay,coping,dark,shop,enamel}=k;
  const amber=batch(finish('Golden sign',0xe7b731,.039,.53,.327));
  const jade=batch(finish('Jade sign',0x116a58,.047,.553,.28));
  const red=batch(finish('Red sign',0xb52f36,.045,.563,.358));
  const deep=batch(finish('Blue lettering',0x2b68b8,.05,.491,.532));
  const ochre=batch(finish('Ochre sign',0xbe6c3b,.042,.586,.28));
  const tone=[amber,jade,coping,coping,amber,red,jade,jade,ochre,red];
  const width=arcadeEast-arcadeWest,mid=(arcadeEast+arcadeWest)/2;
  box(clay,f,mid,arcadeLedge-.147,1.037,width,.294,2.174);
  for(const [index,u] of arcadePiers.entries()){
    const {w,d,out}=arcadePier;
    box(stone,f,u,1.725,out,w,2.29,d);
    box(clay,f,u,3.749,out,w-.063,1.758,d-.058);
    for(const y of [1.158,1.733,2.308,2.865])sheet(dark,f,y-.015,y+.015,u-w/2,u+w/2,out+d/2+.012);
    if(index===0||index===arcadePiers.length-1) {
      box(coping,f,u,4.479,out,w+.113,.187,d+.133);
      box(stone,f,u,.782,out,w+.065,.379,d+.069);
    }
  }
  for(let i=0;i<tone.length;i++) {
    const l=arcadeBays[i],r=arcadeBays[i+1],u=(l+r)/2,w=r-l;
    const a=l+.394,b=r-.394;
    const raised=i===7;
    const hi=raised ? 5.137 : 4.799,lo=raised ? 3.619 : 3.688;
    box(frame,f,u,(hi+lo)/2,2.124,w-.035,hi-lo+.091,.147);
    sheet(tone[i],f,lo,hi,l+.049,r-.049,2.214);
    const sign=(text:string,size:number,x=u,ink=enamel)=>
      paintedLetters(g,font,f,text,x,(lo+hi)/2,2.237,size,ink);
    if(i===1)sign('爱上汤汁牛肉面',.372);
    if(i===4)sign('擦鞋修鞋洗包',.431,u,red);
    if(i===5){
      sign('易居房友',.346,u-.981);
      printSign(g,f,font,'Fangyou.com',[u+.963,4.234,2.237],1.817,.294,enamel.material);
    }
    if(i===6)sign('泰洁洗衣',.462);
    if(i===7)printSign(g,f,font,'CLEAN',[u-.307,4.375,2.237],2.501,.489,deep.material);
    if(i===9)sign('扬州足浴',.498);

    const offset=i%3===0 ? -.491 : .498;
    const door=u+offset;
    k.entrance(f,door,arcadeLevel+.043,3.617,1.939,.071,i*3,i===7 ? deep : frame);
    const left=offset<0 ? door+1.031 : a,right=offset<0 ? b : door-1.031;
    sheet(dark,f,.879,3.622,left,right,.063);
    sheet(shop,f,.952,3.547,left+.065,right-.065,.091,i*2,0,i*2+1,1);
    sheet(frame,f,2.999,3.082,left,right,.115);
    box(coping,f,(left+right)/2,.855,.101,right-left+.092,.165,.23);
    if(i===1||i===6) {
      const x=offset<0 ? l+.641 : r-.641;
      box(coping,f,x,3.985,.347,.863,.586,.483);
      for(let row=0;row<5;row++)sheet(dark,f,3.817+.081*row,3.855+.081*row,x-.327,x+.327,.603);
      frame.strut(f(x+.435,3.963,.291),f(x+.803,3.963,.291),.059);
      frame.strut(f(x+.803,3.963,.291),f(x+.803,4.641,.291),.059);
    }
    // Thin balusters and two continuous rails above the projecting arcade.
    const h=raised?5.155:arcadeLedge;
    const count=Math.ceil(w/.178);
    for(let j=0;j<count;j++) {
      const x=l+w*j/count;
      sheet(frame,f,h,5.797,x-.024,x+.024,1.933);
    }
    for(const y of [h+.11,5.772])box(frame,f,u,y,1.941,w-.016,.068,.078);
  }
}

function balcony(k:AvenueKit,f:Face,u:number,y:number,w:number,extent:number,open:boolean,index:number) {
  const {coping,frame,dark,glass,clay}=k,half=w/2;
  const d=open?.173:extent-.115;
  box(coping,f,u,y+.098,extent/2-.022,w,.196,extent+.137);
  if(!open)box(clay,f,u,y+1.493,d/2-.03,w-.191,2.96,d+.026);
  const lo=open?y+.28:y+.784, hi=y+2.689;
  k.window(f,u,lo,hi,w-.392,d+.026,3,index);
  if(open){
    sheet(dark,f,y+.269,y+.972,u-half+.162,u+half-.162,extent-.074);
    sheet(glass,f,y+.329,y+.944,u-half+.22,u+half-.22,extent-.054,index,0,index+3,.493);
    for(const side of [-1,1]) {
      const x=u+side*(half-.16);
      box(frame,f,x,y+.681,extent-.047,.068,.94,.086);
      frame.strut(f(x,y+1.158,.152),f(x,y+1.158,extent-.044),.047);
    }
    frame.strut(f(u-half+.151,y+1.158,extent-.044),f(u+half-.151,y+1.158,extent-.044),.059);
  } else {
    for(const side of [-1,1]) {
      const x=u+side*(half-.23);
      box(frame,f,x,y+1.086,extent+.043,.046,.567,.068);
    }
    box(frame,f,u,y+1.341,extent+.059,w-.397,.052,.055);
  }
}

function apartments(k:AvenueKit,f:Face) {
  const {coping,frame,stone,dark,clay}=k;
  for(let i=0;i<arcadeBays.length-1;i++) {
    const l=arcadeBays[i],r=arcadeBays[i+1],u=(l+r)/2,w=r-l;
    const end=i===0||i===9,light=i===1||i===8,centre=i===4||i===5;
    const reach=end?1.528:centre?.611:1.248;
    if(end)for(const side of [-1,1]) {
      const x=u+side*(w/2-.339);
      const top=i===0?arcadeLedge+2*arcadeFloor:arcadeLedge+3*arcadeFloor;
      box(stone,f,x,(top+arcadeLedge)/2,.883,.617,top-arcadeLedge,1.293);
    }
    for(let j=0;j<5;j++) {
      const y=arcadeLedge+j*arcadeFloor;
      if(centre||light) {
        const a=centre?.113:.197;
        const b=centre?.649:.948;
        const width=w-(centre?.911:.692);
        box(coping,f,u,y+.082,b/2,width+.174,.164,b+.105);
        k.window(f,u,y+.382,y+2.769,width-.165,a,3,i*6+j,light?dark:frame);
        for(const side of [-1,1])frame.strut(f(u+side*width/2,y+.162,b),f(u+side*width/2,y+.961,b),.053);
        for(const h of (centre?[.381,.571,.763,.961]:[.961]))
          frame.strut(f(u-width/2,y+h,b),f(u+width/2,y+h,b),.042);
        if(centre && (j+i)%3!==0) {
          const x=u+(i===4?.913:-.879);
          box(coping,f,x,y+.496,.389,.919,.583,.45);
          for(let j=0;j<4;j++)sheet(dark,f,y+.298+.102*j,y+.353+.102*j,x-.406,x+.406,.626);
        }
      } else {
        const open=j===4 || (i===6&&j===3) || (end&&(j===1 || i===9&&j===2));
        balcony(k,f,u,y,w-(end&&j<3?1.187:.113),reach,open,i*5+j);
      }
    }
    if(!centre&&!light) {
      box(coping,f,u,arcadeRoof+.088,reach/2,w+.031,.176,reach+.611);
      box(clay,f,u,arcadeRoof+.039,.051,w+.016,.756,.378);
    }
  }
  // The middle two open balconies have projecting striped sun shades.
  for(const i of [3,4,5]) {
    const l=arcadeBays[i]+.315,r=arcadeBays[i+1]-.344;
    const count=Math.ceil((r-l)/.157);
    for(let a=0;a<count;a++) {
      const x=l+(r-l)*a/count,next=l+(r-l)*(a+1)/count;
      const trim=a%2===0?coping:dark;
      trim.quad(f(x,7.672,.61),f(x,7.34,1.962),f(next,7.34,1.962),f(next,7.672,.61));
      sheet(trim,f,7.213,7.342,x,next,1.961);
    }
  }
}

export const huabinLongruiArcade:ShanghaiSite={
  key:arcadeKey,ways:[arcadeWay],
  build(lots,material,font){
    const k=avenueKit('Longrui Road ten-bay arcade',ruiPoint(151,arcadeFront),lots,material);
    const f=localFace(0,0,longruiBearing);
    const street:Face=(x,y,d)=>f(x-151,y,d);
    const footprint=k.local(arcadeRing);
    k.slab(k.clay,footprint,-.239,arcadeRoof);
    k.slab(k.coping,footprint,arcadeRoof,arcadeTop);
    for(const {points,top} of arcadeSteps)k.slab(k.coping,k.local(points),-.21,top);
    stores(k,street,font);
    apartments(k,street);
    sides(footprint,(a,b,i,w)=>{
      if(i===2)return;
      const side=front(a,b),n=i===0?11:4;
      const h=arcadeLedge;
      box(k.stone,side,0,h*.5,.036,w-.018,h,.107);
      for(let j=0;j<n;j++){
        const u=w*((j+.5)/n-.5);
        if(i===0 && (j===2||j===8))k.entrance(side,u,.081,3.039,2.112,.113,j*3);
        else if(j%3!==0 || i===0)k.window(side,u,1.188,3.311,2.189,.126,2,j*3,k.dark);
        for(let level=0;level<5;level++){
          const y=h+level*arcadeFloor;
          if(i!==0&&j===2)continue;
          const skinny=j%3===1;
          k.window(side,u,y+.805,y+2.541,skinny?1.417:2.176,.054,skinny?2:3,i*9+j);
        }
      }
      box(k.coping,side,0,arcadeRoof-.201,.031,w+.192,.174,.257);
    });
    return k.flush();
  },
};
