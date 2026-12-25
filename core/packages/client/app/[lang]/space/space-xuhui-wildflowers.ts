import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import { DoubleSide } from 'three';
import { leaf } from './space-xuhui-botany';
import { mix, polar3 } from './space-xuhui-survey';
import { tau } from './space-xuhui-kit';

export function bloomPalette(p:Plot) {
  for(const [k,c] of [
    ['stem',0x4f772a],['vervain',0x9560cc],['mauve',0xc58bd7],
    ['coral',0xfa5945],['apricot',0xffaa28],['sky-petal',0x668dee],['pollen',0xf4dd97],
  ] as const)p.paint(k,c,0,.86,.026).side=DoubleSide;
}
function poppy(p:Plot,o:Vec3,s:number){
  const [x,y,z]=o,k=p.random()<.632?'coral':'apricot';
  const start=p.random()*tau;
  const bias=p.random()*.41-.205;
  for(let i=0;i<4;i++){
    const axis=start+i*tau/4;
    const petal=(u:number,v:number)=>{
      const d=(u-.5)*1.83;
      const length=s*v*(1.114-.34*d*d+.044*Math.sin(8.22*d+axis));
      const h=y+s*(bias*Math.cos(axis+d)*v+.54*v*v+.146*Math.cos(3.8*d)*v+.12*(i%2)*v);
      return polar3(x,z,length,axis+d,h);
    };
    for(let j=0;j<5;j++){
      const a=petal(j/5,.524),b=petal((j+1)/5,.524);
      p.tri(k,o,a,b);p.quad(k,a,petal(j/5,1),petal((j+1)/5,1),b);
    }
  }
  p.oval('ink',x,y+.009,z,s*.319,s*.176,s*.319,6);
  p.oval('pollen',x,y+.016,z,s*.144,s*.191,s*.147,6);
  for(let j=0;j<7;j++)p.beam('pollen',o,polar3(x,z,s*.352,j*tau/7,y+s*.297),.0034,3);
}

function blue(p:Plot,o:Vec3,r:number) {
  const [x,y,z]=o,start=p.random()*tau;
  for(let j=0;j<5;j++){
    const a=start+j*tau/5;
    const pt=(rad:number,t:number)=>polar3(x,z,r*rad,t,y+r*.525*rad);
    const left=pt(.656,a-.64),tip=pt(1,a),right=pt(.656,a+.64);
    p.quad('sky-petal',o,left,tip,right);
    p.tri('pollen',[x,y+.002,z],pt(.246,a-.65),pt(.246,a+.65));
  }
}
function verbena(p:Plot,o:Vec3,r:number){
  const [x,y,z]=o;
  for(let i=0;i<4;i++){
    const pt=polar3(x,z,r*p.random()*.752,i*2.4,y+r*p.random()*.63);
    p.beam('stem',[x,y-r,z],pt,.0046,3);
    for(let j=0;j<7;j++){
      const hue=j%3?'vervain':'mauve';
      const [u,v,w]=polar3(pt[0],pt[2],r*.38*Math.sqrt(j/7),j*2.4,pt[1]+r*.197*(1-j/7));
      const q:Vec3=[u,v,w];
      for(let m=0;m<3;m++)p.tri(hue,q,polar3(u,w,r*.223,m*tau/3,v+.009),
        polar3(u,w,r*.202,(m+1)*tau/3,v+.009));
    }
  }
}
export function flowers(p:Plot,x:number,y:number,z:number,tile:number,h:number) {
  if(tile===leaf.spiraea||tile===leaf.privet)return;
  const purple=tile===leaf.purple;
  const small=tile===leaf.nemophila&&p.random()<.658;
  const high=small?h*1.19:purple?h*1.623:Math.max(h*1.113,.66);
  for(let j=0;j<(small?4:purple?2:1);j++){
    const angle=tau*p.random(),height=high*(.958+.236*p.random());
    const [a,,b]=polar3(x,z,.12*p.random(),angle,y);
    const mid=polar3(a,b,.028,angle,y+.589*height);
    const bud=polar3(a,b,.126,angle+.241,y+height);
    const width=small?.004:.0067;
    p.beam('stem',[a,y-.041,b],mid,width,3);
    p.beam('stem',mid,bud,width*.908,3);
    for(const side of [-1,1]){
      const u=mix(a,mid[0],.88),v=mid[1],w=mid[2];
      const t=angle+1.67*side;
      p.quad('stem',[u,v,w],polar3(u,w,.059,t-.284,v+.046),polar3(u,w,.132,t,v+.056),polar3(u,w,.061,t+.251,v+.046));
    }
    if(purple)verbena(p,bud,.068);
    else if(small)blue(p,bud,.021);
    else poppy(p,bud,.045+.021*p.random());
  }
}
