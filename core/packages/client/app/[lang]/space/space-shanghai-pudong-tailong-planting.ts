import { pi, sides, type Tailong } from './space-shanghai-pudong-tailong-kit';
import type { Vec3 } from './space-state';

// Broad, folded leaves with the stems meeting the soil surface.
export function foliage(k: Tailong, x: number, y: number, z: number, size: number, count = 18) {
  const { m } = k;
  for (let i=0;i<count;i++) {
    const a = x+2.39996*i, c=Math.cos(a), s=Math.sin(a);
    const t=i/count, radius = (.576-.352*t)*size;
    const height = size*(.526+.846*t);
    const at = (r:number, w:number, h:number):Vec3 =>
      [x+radius*r*c-size*w*s,y+height*h,z+radius*r*s+size*w*c];
    const root=at(.086,0,-.031), foot=at(.391,0,.588);
    const rib=at(.735,0,.983), tip=at(1.11,0,.815+.218*t);
    const leaf=(i%3===1)?m.lime:m.green;
    for(const side of sides) {
      const lo=at(.59,.058*side,.846), hi=at(.893,.073*side,.926);
      leaf.triangle(root,at(.256,.019*side,.319),foot);
      leaf.triangle(foot,lo,rib);
      leaf.triangle(rib,lo,hi);
      leaf.triangle(rib,hi,tip);
    }
  }
}

export function plant(k: Tailong, x:number, y:number, z:number, size = 1) {
  const { m, drum } = k;
  drum(m.basalt,x,y+size*.042,z,.213*size,.087*size,.196*size,12);
  drum(m.marble,x,y+size*.318,z,.289*size,.493*size,.214*size,16);
  drum(m.bronze,x,y+size*.552,z,.293*size,.041*size,.29*size,16);
  drum(m.ink,x,y+size*.575,z,.264*size,.021*size,.265*size,14);
  foliage(k,x,y+size*.582,z,size,21);
}

export function orchids(k: Tailong, x:number, y:number, z:number) {
  const { m, drum } = k;
  drum(m.plaster,x,y+.127,z,.183,.254,.125,16);
  drum(m.bronze,x,y+.247,z,.186,.021,.188,16);
  foliage(k,x,y+.253,z,.341,12);
  for (let i=0;i<4;i++) {
    const a=i*pi*.511+.492, c=Math.cos(a), s=Math.sin(a);
    const stem = (v:number):Vec3 => [x+.366*c*v*v,y+.291+.661*v-.266*v**4+i*.032,z+.366*s*v*v];
    m.green.chain(Array.from({length:7},(_,j) => stem(j/6)),.011);
    for (let j=0;j<5;j++) {
      const [px,py,pz]=stem(.52+j*.115);
      const petal = (q:number, t:number, depth:number):Vec3 =>
        [px+depth*c-q*s,py+t,pz+depth*s+q*c];
      const center = petal(0,0,.019);
      for (let n=0;n<5;n++) {
        const spin = n*pi*.4 + j;
        const edge = (theta:number,r:number,d:number) => petal(Math.cos(theta)*r,Math.sin(theta)*r,d);
        const head = edge(spin,.068, .022);
        m.bloom.triangle(center,edge(spin-.579,.044,.024),head);
        m.bloom.triangle(head,edge(spin+.579,.044,.024),center);
      }
      m.yellow.triangle(petal(-.014,-.01,.028),petal(.014,-.01,.028),petal(0,.015,.029));
    }
  }
}
