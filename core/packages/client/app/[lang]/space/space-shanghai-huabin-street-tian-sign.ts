import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face } from './space-shanghai-block';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { tianAngle, tianAxes } from './space-shanghai-huabin-street-tian-axis';
import { tianGuide } from './space-shanghai-huabin-street-tian-crossing-plan';
import { Members } from './space-shanghai-tower-members';
import type { Plot } from './space-xuhui-plot';

// The southbound roadside panel hangs from the footway side of the cycle
// track. Its right-hand arrow points into Tianyaoqiao South Road.
export function tianSouthbound(p:Plot,font:Font) {
  const angle=tianAngle+Math.PI-Math.atan(tianAxes[0].bike.at(-67.251).slope);
  const pole=localFace(...tianGuide,angle);
  const f:Face=(u,y,d=0)=>pole(u-3.294,y,d);
  const text:Face=(u,y,d=0)=>p.point(...f(u,y,d));
  const white=p.finishMaterial('porcelain'),ink=new Members(p.g,white);
  const rect=(colour:string,x:number,y:number,d:number,w:number,h:number)=>{
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    p.quad(colour,f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d));
  };
  const print=(s:string,x:number,y:number,w:number,h:number)=>
    printSign(p.g,text,font,s,[x,y,.245],w,h,white);
  p.beam('rail',pole(0,-.686),pole(0,7.682),.248,8);
  p.beam('rail',pole(0,-.647),pole(0,-.109),.337,8);
  for(const y of [6.173,6.975,7.622]){
    p.beam('rail',pole(0,y),f(-1.932,y),.103,7);
    p.beam('rail',pole(0,y-.097),pole(0,y+.097),.318,8);
  }
  p.box('rail',...f(0,6.923,.117),4.236,2.252,.118,angle);
  rect('porcelain',0,6.923,.189,4.188,2.196);
  rect('blue',0,6.923,.206,4.128,2.132);
  rect('porcelain',-1.844,7.781,.219,.423,.403);
  p.tri('blue',f(-2.035,7.654,.232),f(-1.878,7.654,.232),f(-1.956,7.86,.232));
  printSign(p.g,text,font,'南',[-1.741,7.774,.24],.152,.191,p.finishMaterial('blue'));
  paintedLetters(p.g,font,text,'喜泰支路',-.143,7.696,.246,.284,ink);
  print('Xitaizhi Rd.',-.144,7.395,1.528,.169);
  print('龙水南路',1.173,6.954,1.466,.302);
  print('Longshui Rd(S)',1.172,6.644,1.604,.162);
  rect('porcelain',-.125,6.676,.228,.136,.558);
  p.tri('porcelain',f(-.359,6.93,.229),f(.11,6.93,.229),f(-.125,7.269,.229));
  rect('porcelain',.046,6.252,.215,2.334,.489);
  rect('blue',.046,6.252,.227,2.255,.413);
  paintedLetters(p.g,font,text,'天钥桥南路',.048,6.252,.248,.258,ink);
  rect('porcelain',1.371,6.251,.226,.347,.131);
  p.tri('porcelain',f(1.527,6.038,.229),f(1.958,6.251,.229),f(1.527,6.464,.229));
  ink.flush();
}
