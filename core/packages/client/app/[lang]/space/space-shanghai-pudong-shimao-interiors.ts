import type { Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { pi, polar, range, sides, type Frame, type Tower } from './space-shanghai-pudong-shimao-kit';

export function rounded(x:number,z:number,w:number,d:number,r:number,n=4): Plan {
  const q: Plan=[];
  for(let j=0;j<4;j++) {
    const a=x+(j<2?1:-1)*(w/2-r), b=z+(j===1||j===2?1:-1)*(d/2-r);
    for(let i=0;i<=n;i++) q.push(polar(a,b,r,(j-1+i/n)*pi/2));
  }
  return q;
}

// Flat recessed channels with metal returns and diffusers below the soffit.
export function loop(f: Frame,mat: Members,x:number,y:number,z:number,w:number,d:number,r:number,width:number) {
  const inner=rounded(x,z,w-width,d-width,r-width/2,7), outer=rounded(x,z,w+width,d+width,r+width/2,7);
  for(let i=0;i<inner.length;i++) {
    const j=(i+1)%inner.length;
    const p=(row: Plan,n: number)=>f.f(row[n][0],y,row[n][1]);
    mat.quad(p(inner,i),p(outer,i),p(outer,j),p(inner,j));
  }
}

export function planter(k: Tower,f: Frame,x:number,y:number,z:number,h=1.47) {
  const {m}=k, r=.151*h;
  f.round(m.white,x,y+.181*h,z,.68*r,.368*h,r,13);
  f.round(m.bark,x,y+.365*h,z,r*.92,.024*h,r*.92,12);
  for(let i=0;i<11;i++) {
    const t=f.sub(x,z,i*2.4), top=y+h*(.75+.056*(i%5));
    const d=(.233-.032*(i%5))*h, a=t.f(0,y+.353*h,0);
    const p=t.f(.38*d,top-.222*h,0);
    const b=t.f(d,top-.023*h,0),l=t.f(.728*d,top-.071*h,-.052*h);
    const m1=t.f(.757*d,top-.056*h,.001), v=t.f(.728*d,top-.071*h,.052*h);
    m.green.strut(a,p,.013*h,4);
    const mat=i%3?m.green:m.lime;
    mat.quad(l,b,m1,p);
    mat.quad(v,p,m1,b);
  }
}

// Four doors on each side of the passenger bank. Bronze and pale wood on
// the ground floor give way to reflective white wall panels on the upper one.
export function liftBank(k: Tower, f: Frame, y: number, height: number, pitch: number, upstairs=false) {
  const {m}=k;
  const wall=upstairs?m.white:m.oak, door=upstairs?m.frame:m.bronze;
  const trim=upstairs?m.bevel:m.gold;
  const h=upstairs?2.31:2.47;
  for(let i=0;i<4;i++) {
    const t=f.sub((i-1.5)*pitch,0);
    for(const s of sides) {
      t.box(door,s*.355,y+h*.5,.036,.694,h,.089);
      t.box(trim,s*.733,y+h*.5,.093,.067,h+.03,.241);
      const width=pitch/2-.77;
      t.box(wall,s*(.769+width/2),y+h/2,.103,width-.012,h,.202);
      t.box(m.steel,s*.352,y+.01,.145,.699,.026,.239);
    }
    t.box(m.dark,0,y+h*.5,.023,.023,h,.073);
    t.box(m.bevel,0,y+h+.046,.07,1.526,.093,.213);
    t.box(m.steel,.948,y+1.18,.214,.082,.253,.023);
    t.round(m.light,.947,y+1.121,.236,.018,.021,.017,6);
    t.box(m.dark,.952,y+2.132,.22,.119,.237,.031);
    const s=i%3===0?1:-1;
    for (const d of sides)
      t.rod(m.light,[.95+d*.04,y+2.122-.04*s,.244],[.95,y+2.122+.007*s,.244],.017,4);
  }
  f.box(m.white,0,y+h+(height-h)/2+.043,.075,pitch*4,height-h-.083,.206);
  f.box(m.light,0,y+h+.103,.213,pitch*4-.074,.062,.045);
  f.box(m.steel,0,y+.029,.222,pitch*4,.048,.029);
}

export function downlights(k: Tower,f: Frame,x:number,y:number,z:number,count:number,pitch:number) {
  for(const i of range(count)) {
    const u=x+i*pitch;
    const p=(j:number,r:number,h:number)=>f.f(u+r*Math.cos(j*pi/4),h,z+r*Math.sin(j*pi/4));
    for(let j=0;j<8;j++) {
      k.m.bevel.quad(p(j,.059,y),p(j,.084,y+.025),p(j+1,.084,y+.025),p(j+1,.059,y));
      k.m.light.triangle(f.f(u,y,z),p(j,.059,y),p(j+1,.059,y));
    }
  }
}
