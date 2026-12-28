import { beds, railing, random, signs, type Terrace } from './space-shanghai-bund-service-terrace-kit';
import type { Vec3 } from './space-state';
import type { Material } from 'three';

const pi = Math.PI;

// The fluting runs continuously down the short exposed ends of the
// aggregate planters. On the long side the host already has 14 arrises,
// so set the finer relief into the spaces between those.
function fluting({box,m,tri,quad}: Terrace, centre:number) {
  function rib(x:number,z:number,nx:number,nz:number,span:number) {
    const p=(u:number,h:number,d:number):Vec3=>[x+u*nz+d*nx,h,z-u*nx+d*nz];
    const a=p(-span,.032,-.001), b=p(0,.032,.009), c=p(span,.032,-.001);
    const e=p(-span,.582,-.001), f=p(0,.582,.009), g=p(span,.582,-.001);
    quad(m.groove,a,b,f,e);
    quad(m.groove,b,c,g,f);
    tri(m.groove,a,c,b);
    tri(m.groove,e,f,g);
  }
  const z=railing-.445;
  for(let i=-6;i<=6;i++) for(let j=-1;j<=1;j++)
    rib(centre+i*.109+j*.029,railing-.66,0,-1,.009);
  for(const s of signs) {
    for(let i=0;i<16;i++) rib(centre+s*.762,z+(i-7.5)*.025,s,0,.0084);
    box(m.groove,centre+s*.777,.597,z,.015,.054,.493);
    box(m.washer,centre+s*.747,.026,z,.041,.031,.414);
  }
  box(m.groove,centre,.601,railing-.687,1.549,.052,.013);
  box(m.groove,centre,.628,railing-.671,1.555,.014,.043);
  box(m.groove,centre,.618,railing-.232,1.539,.021,.034);
  box(m.groove,centre,.021,railing-.66,1.528,.022,.038);
}

// Each blade has two inclined halves meeting at a raised vein. The
// drooping tips at the planter rim expose their undersides at eye level.
const bladeFaces = [0,1,4,0,4,3,1,2,5,1,5,4,3,4,7,3,7,6,4,5,8,4,8,7,6,7,10,6,10,9,7,8,11,7,11,10];
const bladeUV = [0,0,.5,0,1,0,0,1/3,.5,1/3,1,1/3,0,2/3,.5,2/3,1,2/3,0,1,.5,1,1,1];
function leaf({patch}: Terrace, mat: Material, p: Vec3, angle: number, reach: number,
  lift: number, arch: number, radius: number, twist: number) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const point=(i:number,side:number):Vec3=>{
    const t=i/3, wave=Math.sin(pi*t), w=radius*(.068+wave*(.891+.165*t));
    const u=reach*t, v=side*w+.026*twist*wave;
    const height=lift*t+wave*arch+w*(.47*twist*t*side-.315*Math.abs(side));
    return [p[0]+u*c-v*s,p[1]+height,p[2]+u*s+v*c];
  };
  const vertices:Vec3[]=[];
  for(let i=0;i<4;i++) for(let r=-1;r<=1;r++) vertices.push(point(i,r));
  patch(mat,vertices,bladeFaces,bladeUV);
}

// Five cupped petals around a low, star-like centre. Orient each flower
// in three dimensions, varying the face angle and the curl of its lip.
function flower(k: Terrace, p: Vec3, seed: number, light: boolean, angle: number) {
  const {m,patch}=k;
  const vertical=.335+random(723+seed)*.65, h=Math.sqrt(1-vertical**2);
  const c=Math.cos(angle),s=Math.sin(angle), r=.041+.023*random(seed+4281);
  const first=2*pi*random(seed+57);
  const point=(a:number,radius:number,rise:number):Vec3=>{
    const x=Math.cos(a)*radius*r,y=Math.sin(a)*radius*r;
    return [p[0]+s*x-vertical*c*y+c*h*r*rise,p[1]+h*y+vertical*r*rise,p[2]-c*x-vertical*s*y+s*h*r*rise];
  };
  const core:Vec3=[p[0]+h*c*r*.168,p[1]+vertical*r*.168,p[2]+h*s*r*.168];
  const base:Vec3=[p[0]-h*c*r*.107,p[1]-vertical*r*.107,p[2]-h*s*r*.107];
  const rim:Vec3[]=[], uv=[.5,.5];
  for (let i=0;i<5;i++) {
    const a=first+i*2*pi/5, face=random(seed*11+i);
    const mat = light ? m.pearl : face>.85 ? m.pink : face>.48 ? m.peach : m.vermilion;
    const root=point(a,.067,-.052), l=point(a-.596,.605,.126), b=point(a-.328,.923,.35);
    const mid=point(a,1-.107*face,.27),d=point(a+.352,.929,.313),e=point(a+.623,.618,.117);
    patch(mat,[root,l,b,mid,d,e],[0,1,2,0,2,3,0,3,4,0,4,5],
      [.5,0,0,.42,.25,.84,.5,1,.75,.84,1,.42]);
    rim.push(point(a,.226,.079));
    uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
  }
  patch(m.amber,[core,...rim],[0,1,2,0,2,3,0,3,4,0,4,5,0,5,1],uv);
  patch(m.stems,[base,...rim],[0,2,1,0,3,2,0,4,3,0,5,4,0,1,5],uv);
}

function spray(k:Terrace,p:Vec3,angle:number,index:number,light:boolean) {
  const {m,quad}=k;
  const reach=.137+.046*random(index+112), height=.151+.041*random(index+118);
  const a=Math.cos(angle), b=Math.sin(angle);
  const head:Vec3=[p[0]+reach*a,p[1]+height,p[2]+reach*b];
  for (const s of signs) {
    const side=(v:Vec3,t:number):Vec3=>[v[0]+.004*t,v[1],v[2]+.004*s*t];
    quad(m.stems,side(p,-1),side(p,1),side(head,1),side(head,-1));
  }
  flower(k,head,index,light,angle);
  const q:Vec3=[p[0]+reach*.64*a,p[1]+height*.64,p[2]+reach*.64*b];
  leaf(k,index%3?m.broad:m.moss,q,angle-1.173,.128,.027,.039,.044,b);
}

export function garden(k:Terrace) {
  const {m}=k;
  for(const [index,x] of beds.entries()) {
    fluting(k,x);
    // These points coincide with the original coarse flower mounds, so
    // the leaf fans grow from them and there is no second row of pots.
    for(let i=0;i<17;i++) {
      const seed=index*17+i;
      const p:Vec3=[x+(i-8)*.078+.038*Math.sin(i*2.703+index),
        .676+.061*Math.sin(i*1.718+index),railing-.461+.116*Math.cos(i*7.646+index*.8)];
      const phase=i*2.533+index*3.218;
      for(let j=0;j<7;j++) {
        const n=seed*7+j;
        const mat=j<2 ? m.shadow : random(n+29)>.74 ? m.moss : m.broad;
        const dir=phase+j*2*pi/7;
        leaf(k,mat,p,dir,.177+.082*random(3128+n),-.116+.213*random(671+n),
          .038+.059*random(1247+n),.039+.026*random(708+n),Math.cos(n*6.982));
      }
      const light=index%4===2;
      spray(k,p,phase+.026,seed,light);
      if (i%2===1) spray(k,p,phase+3.139,seed+249,light);
    }
  }
}
