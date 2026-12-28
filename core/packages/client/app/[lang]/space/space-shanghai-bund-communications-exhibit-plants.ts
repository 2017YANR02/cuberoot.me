import type { Face } from './space-shanghai-block';
import { at } from './space-shanghai-bund-communications-hall-kit';
import type { Museum } from './space-shanghai-bund-communications-exhibit-kit';

export function flower(k:Museum,f:Face,x:number,d:number,scale:number,seed:number,dark=false) {
  const {m,round,tri,quad}=k;
  const colour=dark?m.steel:m.white;
  round(f,x,.003,d,.086*scale,.187*scale,colour,.114*scale,9);
  round(f,x,.173*scale,d,.119*scale,.021*scale,dark?m.bronze:m.grey,.118*scale,9);
  round(f,x,.182*scale,d,.103*scale,.014*scale,m.shadow,.108*scale,8);
  function leaf(angle:number,t:number,span:number,drop:number,tip:boolean) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const p=(r:number,y:number,u:number)=>at(f,x+scale*(r*c-u*s),scale*y,d+scale*(r*s+u*c));
    const a=p(.014,.187,0),b=p(.34*span,.188+.76*t,-.028);
    const e=p(.34*span,.188+.76*t,.028),mid=p(.379*span,.193+.83*t,0);
    const v=p(span,.188+t-drop,0);
    if(tip) {
      tri(a,b,v,m.ruby);
      tri(a,v,e,m.ruby);
    } else {
      const c1=span<.28?m.sage:m.leaf;
      tri(a,b,mid,c1);
      tri(a,mid,e,m.leaf);
      tri(mid,b,e,m.sage);
      const left=p(.754*span,.187+t,-.021),right=p(.754*span,.187+t,.021);
      quad(b,left,right,e,c1);
      tri(left,v,right,m.leaf);
    }
  }
  for(let j=0;j<13;j++) {
    const a=j*2.39996+seed*1.761;
    const v=.5+.5*Math.sin(1.47*j+.153*seed);
    leaf(a,.135+.164*v,.323-.127*v,.146-.126*v,false);
  }
  for(let j=0;j<7;j++) leaf(j*2.4+seed,.385+.042*Math.sin(j),.069-.007*j,.008,true);
}
