import type { Vec3 } from './space-state';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';
import { polar3 } from './space-xuhui-survey';
import { tau } from './space-xuhui-kit';

// Loosely cupped outer tepals around a narrower, more deeply coloured
// base. The buds point upward from leafless spring branches.
function blossom(p:Maritime,root:Vec3,t:number,size:number) {
  const [x,y,z]=root;
  const tilt=.39*p.random();
  const bud=p.random()<.23;
  for(let i=0;i<6;i++) {
    const a=t+i*2.4;
    const reach=(bud ? .22 : .625)*(1-i*.098)*size;
    const high=(.65+i*.047+p.random()*.184)*size;
    const point=(h:number,r:number,w:number):Vec3=>[
      x+Math.sin(a)*r*reach+Math.sin(t)*h*size*tilt+Math.cos(a)*w*size,
      y+h*high,
      z+Math.cos(a)*r*reach+Math.cos(t)*h*size*tilt-Math.sin(a)*w*size,
    ];
    const left=point(.537,.67,-.148),right=point(.608,.65,.147);
    p.tri('blush',root,left,right);
    p.quad(i>2?'blush':'petal',left,point(.918,1.04,-.11),point(1,.98,.039),right);
  }
}

export function magnolia(p:Maritime,x:number,z:number,y:number,t:number,scale:number) {
  const node=([a,b,c]:Vec3,r:number,u:number,h:number)=>polar3(a,c,r*scale,u,b+scale*h);
  const base:Vec3=[x,y-.04,z];
  const lower=node(base,.14,t,.864),upper=node(lower,.283,t-.584,.973);
  p.taper('bark-ridge',base,lower,.271*scale,.182*scale,7);
  p.taper('bark-ridge',lower,upper,.182*scale,.137*scale,6);
  for(let j=0;j<8;j++) {
    const a=t+2.39996*j;
    const from=j%3===1?lower:upper;
    const bend=node(from,.675+p.random()*.47,a,.484+p.random()*.59);
    const crown=node(bend,.561+p.random()*.31,a+.264,1.06+p.random()*.373);
    p.taper('bark-ridge',from,bend,.112*scale,.073*scale,5);
    p.taper('bark-ridge',bend,crown,.079*scale,.035*scale,4);
    for(let i=0;i<4;i++) {
      const az=a+1.84*i;
      const foot=i===3?bend:crown;
      const elbow=node(foot,(i===3 ? .932 : .53)*(.69+.41*p.random()),az,.23+.47*p.random());
      p.taper('bark-ridge',foot,elbow,.042*scale,.019*scale,4);
      for(const sign of [-1,1]) {
        const tip=node(elbow,.294+p.random()*.224,az+sign*.811,.418+p.random()*.452);
        p.taper('bark-ridge',elbow,tip,.018*scale,.008*scale,4);
        blossom(p,tip,az+sign*tau/6,scale*(.113+p.random()*.099));
      }
    }
  }
  p.glow.shade([x,y,z],scale*2.391,scale*1.91,t,.76);
}
