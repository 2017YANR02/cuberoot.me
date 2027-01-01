import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  nwApron, nwEndWall, nwKey, nwOrigin, nwRadius, nwReturn,
  nwShell, nwStart, nwSteps, nwSweep, nwTurn, nwWall,
} from './space-shanghai-huabin-longchuan-luocheng-corner-plan';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { luochengForecourt } from './space-shanghai-huabin-longchuan-plan';
import { condenser, surfaces } from './space-shanghai-huabin-longchuan-rows';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const local=([x,z]:Point):Point=>[x-nwOrigin[0],z-nwOrigin[1]];
const curve:Face=(u,y,d=0)=>{
  const a=nwStart-u/nwRadius;
  return [(nwRadius+d)*Math.cos(a),y,(nwRadius+d)*Math.sin(a)];
};
function finishes(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const stone=new Members(m.g,exteriorFinish(m.finish('Limestone piers',0xbba38e,.042,.813,.031),'dash'));
  const green=new Members(m.g,m.finish('Dark green enamel',0x165747,.138,.488,.096));
  const blue=new Members(m.g,m.finish('Cobalt enamel',0x254683,.132,.534,.121));
  const yellow=new Members(m.g,m.finish('Painted gold',0xd7b669,.219,.535,.238));
  const glow=new Members(m.g,m.finish('Lettering',0xf3efdf,.11,.694,.608));
  const lamp=new Members(m.g,m.finish('Window lighting',0xd4c191,.144,.344,.286));
  m.batches.push(stone,green,blue,yellow,glow,lamp);
  return {...m,stone,green,blue,yellow,glow,lamp};
}
type Trim=ReturnType<typeof finishes>;

function band(surface:Members,start:number,end:number,y:number,h:number,d:number,n:number){
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
    sheet(surface,curve,y,y+h,a,b,d);
    surface.quad(curve(a,y+h,d),curve(b,y+h,d),curve(b,y+h,-.019),curve(a,y+h,-.019));
    surface.quad(curve(a,y,-.019),curve(b,y,-.019),curve(b,y,d),curve(a,y,d));
  }
}
function shopfront(m:Trim,font:Font){
  const ink=(s:string,x:number,y:number,h:number,b:Members)=>
    paintedLetters(m.g,font,curve,s,x,y,.373,h,b);
  const half=nwSweep*.5;
  for(const [i,label]of ['汇丰大药房','洋河蓝色经典'].entries()){
    const lo=i*half,hi=lo+half,x=lo+half*.5;
    const sign=i?m.blue:m.green;
    band(sign,lo+.023,hi-.023,3.094,i?1.496:1.116,.336,12);
    ink(label,x-.462,i?4.046:3.644,.548,i?m.yellow:m.glow);
    if(i)ink('八达副食品经营有限公司',x,3.361,.346,m.glow);
    else ink('二店',hi-.963,3.518,.304,m.glow);
    band(m.windows[i],lo+1.243,hi-1.243,5.124,2.248,.052,9);
    for(const y of [5.063,6.767,7.361])band(m.chalk,lo+1.183,hi-1.183,y,.072,.123,9);
    for(const u of [lo+1.183,x-.038,hi-1.259])box(curve,m.chalk,u,6.229,.138,.081,2.371,.122);
    if(i)for(let j=-11;j<=11;j++){
      const u=x+j*.232;
      sheet(m.grey,curve,5.041,7.393,u-.019,u+.019,.246);
    }
    for(let k=0;k<4;k++){
      const left=lo+.264+k*1.899;
      if(k===0&&!i){
        sheet(m.green,curve,.168,3.086,left,left+1.838,.076);
        for(let j=0;j<18;j++)sheet(m.coal,curve,.253+j*.152,.277+j*.152,left,left+1.838,.092);
      }else{
        sheet(k%3===0?m.lamp:m.windows[(i+k)%3],curve,.224,3.057,left,left+1.835,.066);
        sheet(m.coal,curve,.228,3.06,left+.896,left+.949,.109);
        sheet(m.chalk,curve,1.394,1.496,left,left+1.835,.128);
        sheet(m.coal,curve,2.571,2.642,left,left+1.835,.118);
      }
      box(curve,m.stone,left-.034,1.577,.061,.093,2.969,.235);
    }
    for(let j=0;j<33;j++){
      const a=lo+.216+j*.231,b=a+.232;
      const canvas=j%2?m.green:m.grey;
      canvas.quad(curve(a,2.784,.773),curve(b,2.784,.773),curve(b,3.071,.07),curve(a,3.071,.07));
      sheet(canvas,curve,2.637,2.79,a,b,.771);
    }
  }
  for(const x of [0,half,nwSweep])box(curve,m.enamel,x,4.659,.069,.346,9.538,.217);
  condenser(m,curve,half+.087,4.887,.176);
  band(m.dark,0,nwSweep,4.511,.146,.181,20);
  band(m.grey,0,nwSweep,7.736,.161,.214,20);
  band(m.dark,0,nwSweep,9.222,.103,.095,20);
}

function branches(m:Trim,font:Font){
  const end=local(nwEndWall),start=local(nwTurn(0)),w=length(end,start),f=front(start,end);
  const step=w/5;
  box(f,m.stone,0,2.101,.041,w,4.535,.138);
  box(f,m.stone,0,8.894,.042,w,.263,.236);
  box(f,m.stone,0,7.989,.063,w,.281,.284);
  for(let j=0;j<35;j++){
    const x=w*((j+.5)/35-.5);
    box(f,m.enamel,x,8.462,.083,.191,.667,.419);
  }
  for(let j=0;j<6;j++){
    const x=(j-2.5)*step;
    box(f,m.stone,x,4.521,.183,.576,9.464,.419);
    for(const s of [-1,1])box(f,m.stone,x+s*.188,4.587,.398,.131,9.256,.125);
    box(f,m.grey,x,6.453,.463,.101,5.588,.094);
    box(f,m.dark,x,.481,.417,.567,.831,.159);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*step,r=step*.5-.619;
    const door=i===1;
    sheet(m.windows[i%2],f,4.731,7.814,x-r,x+r,.125);
    for(const h of [4.726,7.216,7.846])box(f,m.coal,x,h,.199,2*r+.192,.079,.179);
    for(const s of [-1,1]){
      box(f,m.stone,x+s*(r+.139),6.253,.17,.291,3.291,.317);
      box(f,m.coal,x+s*r*.71,6.238,.196,.062,3.086,.083);
    }
    box(f,m.stone,x,7.859,.231,2*r+.423,.228,.364);
    if(i===4)sheet(m.dark,f,4.813,7.742,x-r+.093,x+r-.093,.173);
    else for(let j=0;j<6;j++){
      const l=x-r+(j+.5)*r/3;
      for(let k=0;k<10;k++){
        const h=5.076+k*.193;
        const a=f(l-r*.161,h,.174),b=f(l,h+.176,.174),c=f(l+r*.161,h,.174);
        m.grey.quad(a,b,f(l,h+.203,.174),f(l-r*.161,h+.027,.174));
        m.grey.quad(b,c,f(l+r*.161,h+.027,.174),f(l,h+.203,.174));
      }
    }
    sheet(i%3===0?m.windows[2]:m.windows[0],f,.533,3.592,x-r,x+r,.137);
    for(let j=-1;j<=1;j++){
      const u=x+j*r*.671;
      box(f,m.coal,u,2.052,.172,.057,3.036,.096);
    }
    box(f,m.coal,x,3.068,.183,2*r,.071,.173);
    box(f,m.lamp,x,3.514,.163,2*r-.131,.056,.097);
    if(door){
      for(const s of [-1,1]){
        const u=x+s*.824;
        box(f,m.chalk,u,1.812,.323,.059,1.482,.069);
        for(const h of [1.187,2.464])box(f,m.grey,u,h,.226,.049,.042,.168);
      }
    }else sheet(m.grey,f,1.441,1.501,x-r,x+r,.199);
  }
  box(f,m.blue,0,4.101,.351,w-.026,1.087,.419);
  box(f,m.enamel,-2*step,4.104,.492,step-.064,1.061,.174);
  box(f,m.glow,-step*.41,4.136,.493,step*2.479,1.032,.196);
  box(f,m.chalk,step*2.01,4.127,.491,step*.966,1.014,.197);
  paintedLetters(m.g,font,f,'上海银行',-.263,4.14,.614,.624,m.blue);
  paintedLetters(m.g,font,f,'自助银行服务',step*2.01,4.278,.622,.379,m.blue);
  printSign(m.g,f,font,'SELF SERVICE',[step*2.01,3.902,.624],2.616,.159,m.blue.material);
  printSign(m.g,f,font,'Bank of',[-5.75,4.326,.619],1.616,.209,m.blue.material);
  printSign(m.g,f,font,'Shanghai',[-5.748,4.016,.619],1.674,.213,m.blue.material);
  const logo=-3.796;
  box(f,m.blue,logo,4.129,.61,.839,.826,.067);
  m.chalk.triangle(f(logo-.318,4.19,.653),f(logo+.317,4.19,.653),f(logo,4.479,.653));
  m.chalk.triangle(f(logo-.31,4.095,.653),f(logo,3.786,.653),f(logo+.31,4.095,.653));
}

// Only the wall and planting visible from the public sidewalk. The
// low limestone bay and dark open metal section alternate along it.
function screen(m:Trim,plot:Plot){
  const plants=new Plants(plot);
  const a=local(nwWall[0]),b=local(nwWall[1]),f=front(a,b),w=length(a,b),step=w/17;
  box(f,m.ochre,0,.621,0,w,1.713,.331);
  box(f,m.stone,0,1.462,0,w,.137,.371);
  for(let j=0;j<=17;j++){
    const x=step*(j-8.5);
    box(f,m.enamel,x,1.153,0,.439,2.604,.463);
    box(f,m.dark,x,2.47,0,.491,.115,.498);
    if(j===17)continue;
    const r=x+step;
    for(const y of [1.605,2.361])box(f,m.coal,x+step/2,y,0,step-.36,.051,.058);
    for(let i=0;i<16;i++){
      const u=x+.314+i*(r-x-.628)/15;
      box(f,m.coal,u,1.969,0,.029,.914,.046);
    }
  }
  botanySlab(m.g,nwReturn.map(local),1.943,m.ochre.material);
  for(let u=48.122;u<109.12;u+=1.241){
    const [x,z]=local(luochengPoint(u,-8.591));
    plants.tuft(leaf.privet,x,-.082,z,1.717,1.522+.129*Math.cos(u),4,.132);
  }
  plants.flush();
  m.g.group.add(...plot.finish().children);
}

export const luochengCorner:ShanghaiSite={
  key:nwKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Luocheng round corner',nwOrigin,lots,material),m=finishes(site);
    nwApron.build(m.dark,nwOrigin);
    botanySlab(m.g,luochengForecourt.map(local),.13,m.dark.material);
    for(const {points,top}of nwSteps)botanySlab(m.g,points.map(local),top,m.stone.material);
    botanySlab(m.g,nwShell.map(local),9.223,m.stone.material);
    shopfront(m,font);
    branches(m,font);
    screen(m,new Plot(material,font,0,0,nwKey+' hedges'));
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
