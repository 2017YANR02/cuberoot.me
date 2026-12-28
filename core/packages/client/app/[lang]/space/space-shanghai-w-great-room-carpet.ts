import { at } from './space-shanghai-w-hotel-kit';
import { tau, type Events } from './space-shanghai-w-great-room-kit';
import { east, great, mega, north, south, west } from './space-shanghai-w-great-room-plan';

// Broken outlines in several scales, as in the great-room runway and
// foyer photographs. Raised pile, measured in millimetres above the
// backing. A change of colour on one ring needs no overlapping decal.
function brocade(k: Events) {
  const {m,batch}=k;
  const positions=[
    [16.913,-41.481,6.18,4.722,.304],[30.025,-40.259,6.875,5.126,-.617],
    [43.281,-42.886,6.031,4.237,.263],[57.602,-39.597,7.506,5.546,.743],
    [21.743,-32.012,7.177,4.901,-.237],[38.721,-30.398,8.121,5.371,.047],
    [51.367,-32.326,5.336,4.286,-.47],[64.235,-30.612,5.143,4.753,.34],
    [16.783,-21.441,5.303,4.434,.52],[29.614,-21.326,6.029,4.427,-.163],
    [42.653,-20.136,6.659,4.205,-.126],[58.135,-21.428,7.416,4.656,-.241],
    [-11.142,-10.937,3.613,3.263,-.712],[1.116,-6.498,6.103,3.943,.39],
    [11.739,-4.117,4.861,2.855,.164],[22.103,-4.513,5.419,4.475,-.085],
    [31.83,-2.87,4.399,3.521,.293],[40.673,-3.215,5.682,4.753,-.166],
    [49.654,.331,4.357,3.31,.085],[58.169,-2.238,4.004,3.851,-.486],
    [66.771,-2.245,3.509,2.742,-.341],[-7.462,-27.64,6.671,4.975,.398],
  ];
  const tones=[m.garnet,m.sienna,m.lilac,m.cream,m.garnet,m.plum];
  for(const [index,[u,v,w,d,t]] of positions.entries()) {
    const f=at(great,u,v,t), count=42, petals=4+index%4, phase=index*2.145;
    const p=(i: number,scale: number)=>{
      const a=tau*i/count, bud=a*petals+phase+.42*Math.sin(3*a);
      const waver=.797+.179*Math.sin(bud)+.064*Math.sin(2*bud)+.048*Math.cos(a*11+phase);
      const r=scale*(waver+.068*(1-scale)*Math.sin(bud+.63));
      return f(w*r*Math.cos(a)+.174*scale,.003+.0023*(index%3),d*r*Math.sin(a));
    };
    for(let i=0;i<count;i++) {
      const j=(i+1)%count, off=(Math.floor(i/9)+index)%3;
      const ink=(n: number)=>batch(tones[(n+index%3)%tones.length]);
      ink(3-off).triangle(f(0,.003+.0023*(index%3)),p(j,.361),p(i,.361));
      ink(0).quad(p(i,.361),p(j,.361),p(j,.77),p(i,.77));
      ink(1+off).quad(p(i,.77),p(j,.77),p(j,.912),p(i,.912));
      if((i+index)%11<9) ink(index%2?4:2).quad(p(i,.912),p(j,.912),p(j,1.146),p(i,1.146));
    }
  }
  // Long broken swaths connect the large blossoms across the show floor.
  for(let j=0;j<7;j++) {
    const p=(i: number,side: number)=>{
      const t=i/37, x=11.24+53.118*t;
      const z=-44.787+j*4.529+2.295*Math.sin(t*10.927+j*.946)+.62*Math.sin(t*28+j*1.41);
      const r=.079+.183*(1+Math.sin(t*16.25+j*2.173));
      return great(x,.0113+(j%2)*.0019,z+r*side);
    };
    for(let i=0;i<37;i++) if((j*5+i)%11!==0) {
      batch(tones[(j+Math.floor(i/12))%6]).quad(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1));
    }
  }
}

function chevrons(k: Events) {
  const {m,batch}=k;
  const rows=16, cols=13, du=(east-west-.514)/cols,dv=(south-north-3.421)/rows;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
    const x=west+.257+i*du, v=north+1.711+j*dv;
    const p=(a: number,b: number)=>mega(x+a*du,.0043,v+b*dv);
    const ink=batch((i+3*j)%7===4?m.silk:m.ochre);
    if((i+j)%2) {
      ink.quad(p(0,.062),p(0,.68),p(.32,1),p(.938,1));
      ink.triangle(p(.311,0),p(1,.689),p(1,0));
    } else {
      ink.quad(p(.062,1),p(.68,1),p(1,.68),p(1,.062));
      ink.triangle(p(0,0),p(0,.689),p(.689,0));
    }
  }
  for(const s of [-1,1]) {
    k.box(mega,[21.23,.006,.085],[(west+east)/2,.003,(north+south)/2+s*12.597],m.plum);
    k.box(mega,[21.06,.006,.659],[(west+east)/2,.003,(north+south)/2+s*13.281],m.ochre);
  }
}

export function carpets(k: Events) {
  brocade(k);
  chevrons(k);
}
