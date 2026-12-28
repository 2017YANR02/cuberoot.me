import { localFace, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, highEaves, lantern, lanternR, lowEaves, pi, plinth, towerW, wingN, type Kit } from './space-shanghai-bund-linjiang-kit';

export function linjiangCrown(k: Kit) {
  const { m, box, round, rect, pane }=k;
  const [cx,cz]=lantern, R=lanternR;
  const point=(t:number,y:number,r:number):Vec3=>[cx-r*Math.cos(t),y,cz-r*Math.sin(t)];
  const n=36, lip=84.12;
  function radialBand(a:number,b:number,count:number,lo:number,hi:number,r:number,skin= m.blue, rows=1) {
    for(let i=0;i<count;i++){
      const u=a+(b-a)*i/count,v=a+(b-a)*(i+1)/count;
      skin.quad(point(u,lo,r),point(u,hi,r),point(v,hi,r),point(v,lo,r),i,0,i+1,rows);
    }
  }
  const from = Math.asin((cz-wingN)/R), to = Math.acos((cx-towerW)/R);
  // Only the arc outside the two returns is exposed below the roof.
  const heel=plinth+.026, foot=20.47, shoulder=lowEaves+9.42, top=highEaves+11.43;
  const lowStart=Math.asin((cz-wingN)/(R+.5));
  const lowEnd=Math.acos((cx-towerW)/(R+.5));
  radialBand(lowStart,lowEnd,14,heel,foot,R+.5,m.steel);
  for(let i=1;i<=4;i++){
    const y=heel+i*(foot-heel)/5;
    radialBand(lowStart,lowEnd,14,y-.031,y+.031,R+.513,m.grey);
  }
  radialBand(from,to,9,foot,shoulder,R,m.blue,16);
  radialBand(-to,to,20,shoulder,top,R,m.blue,2);
  radialBand(0,2*pi,n,top,lip,R,m.blue,1);
  for(const [a,b,count,lo,hi] of [[from,to,9,foot,shoulder],[-to,to,20,shoulder,top],[0,2*pi,n,top,lip]]) {
    for(let i=0;i<count;i++){
      const u=a+(b-a)*i/count;
      m.steel.strut(point(u,lo,R+.028),point(u,hi,R+.028),.086);
    }
  }
  for(let i=1;i<=15;i++){
    const y=foot+(shoulder-foot)*i/16;
    radialBand(from,to,9,y-.051,y+.051,R+.052,m.steel);
  }
  for(const y of [foot,shoulder,top,lip]){
    const a=y===foot ? from : y===shoulder ? -to : 0, b=y<=shoulder?to:2*pi;
    radialBand(a,b,y===foot?9:y===shoulder?20:n,y-.067,y+.067,R+.073,m.grey);
  }
  radialBand(0,2*pi,n,lip-.043,lip+.08,R+.106,m.amber);
  // Shallow standing-seam cap with a metal lantern at the ridge. Keep
  // a nonzero last ring so the pole does not collapse at the apex.
  const courses:Point[]=[[R+.067,lip+.058],[8.92,lip+.98],[7.21,lip+2.33],[4.53,lip+3.88],[2.36,lip+4.86],[.68,lip+5.39]];
  for(let i=0;i<n;i++){
    const a=2*pi*i/n, b=2*pi*(i+1)/n;
    const seam:Vec3[]=[];
    courses.forEach(([r,y],j)=>{
      seam.push(point(a,y+.021,r+.034));
      if(j===0)return;
      const [rr,yy]=courses[j-1];
      m.steel.quad(point(a,yy,rr),point(a,y,r),point(b,y,r),point(b,yy,rr));
    });
    m.grey.chain(seam,.082);
    if(i%3===0)m.amber.chain(seam.slice(0,3),.022);
  }
  round(m.grey,[cx,lip+5.41,cz],.6,.27,.75,18);
  round(m.steel,[cx,lip+5.74,cz],.28,.41,.43,12);
  round(m.frame,[cx,lip+8.125,cz],.034,4.47,.087,8);
  for(const s of both){
    m.frame.strut([cx,lip+6,cz],[cx+s*.68,lip+6.3,cz],.045,6);
    round(m.rust,[cx+s*.68,lip+6.38,cz],.078,.166,.081,8);
  }
  // Fan trays and slatted plant screens sit below the open crown, as
  // visible in the oblique roof view. Keep a strip free next to the drum.
  function equipment(x:number,y:number,z:number,columns:number,rows:number) {
    const w=2.32*columns+.41,d=2.28*rows+.34;
    box(m.frame,x,y+.155,z,w-.264,.31,d-.272);
    box(m.steel,x,y+.76,z,w,.935,d);
    const f=localFace(x,z-d/2,pi);
    for(let i=0;i<7;i++)pane(m.grey,f,-w/2+.12,w/2-.12,y+.4+i*.109,y+.454+i*.109,.007);
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const a=x+(i-(columns-1)/2)*2.32,b=z+(j-(rows-1)/2)*2.28;
      round(m.grey,[a,y+1.283,b],.949,.15,.995,12);
      round(m.frame,[a,y+1.367,b],.828,.037,.828,12);
      round(m.steel,[a,y+1.45,b],.168,.159,.203,8);
      for(const s of both)box(m.steel,a+s*.323,y+1.417,b,.038,.061,1.53);
    }
    for(const s of both)rect(m.steel,f,w*.5*s*.965,y+.774,.038,.069,.94,.084);
  }
  equipment(-8.07,lowEaves+4.78,7.08,3,3);
  equipment(-26.86,lowEaves+4.78,8.54,2,2);
  equipment(23.96,highEaves+6.82,-7.37,2,2);
  const y=lowEaves+4.78;
  for(const dz of [4.43,9.71]){
    box(m.grey,-18.5,y+.32,dz,12.76,.64,.82);
    for(let j=0;j<9;j++)box(m.steel,-23.93+j*1.392,y+.375,dz,.064,.607,.871);
  }
}
