import { type Face } from './space-shanghai-block';
import { pair, pi, type Kit, type Mat } from './space-shanghai-bund03-kit';

// Original cut-paper reliefs for a temporary exhibition. Coordinates on
// each sheet are fractions of its width and height. Each layer is offset
// from the one below it, including the fine strokes in the foreground.
type Style = 'estuary' | 'arc' | 'tide' | 'reed';

export function print(k: Kit, f: Face, x: number, y: number, w: number, h: number,
  style: Style, seed: number, label = true) {
  const { m, panel, sheet, quad } = k;
  const frame = seed % 3 === 0 ? m.dark : m.black;
  const edge = Math.min(.043, w*.037);
  const paper = style === 'reed' ? m.flax : style === 'tide' ? m.ocean : m.white;
  panel(m.iron, f, x, y, .014, w-.093, h-.093, .031);
  panel(frame,f,x,y,.034,w,h,.033);
  sheet(m.chalk,f,x,y,.053,w-edge,h-edge);
  for (const s of pair) {
    panel(frame,f,x+s*(w-edge)/2,y,.059,edge,h,.036);
    panel(frame,f,x,y+s*(h-edge)/2,.058,w-2*edge,edge,.034);
  }
  const border = Math.min(.151, w*.084);
  const width = w-2*border, height = h-2*border;
  sheet(paper,f,x,y,.055,width,height);
  if (label) {
    const u = x+w/2+.172;
    panel(m.bone,f,u,1.278,.007,.145,.089,.016);
    sheet(m.white,f,u,1.278,.016,.139,.083);
    for (let j=0;j<4;j++) {
      const l = [.068,.102,.112,.081][j];
      sheet(j?m.deck:m.iron, f, u-.058+l/2, 1.301-.015*j, .018,l,j?.003:.006);
    }
  }
  const p = (u: number, v: number, layer: number) =>
    f(x+width*(u-.5), y+height*(v-.5), .057+layer*.0023);
  const bar=(pigment: Mat,u: number,v: number,du: number,dv: number,layer: number) =>
    quad(pigment,p(u,v,layer),p(u+du,v,layer),p(u+du,v+dv,layer),p(u,v+dv,layer));
  const disk=(pigment: Mat, u: number, v: number, r: number, layer: number) => {
    const ring=(j:number) => p(u+r/width*Math.cos(pi*j/15),v+r/height*Math.sin(pi*j/15),layer);
    for (let j=0;j<30;j+=2) quad(pigment,p(u,v,layer),ring(j),ring(j+1),ring(j+2));
  };
  const a = seed*1.83;
  if (style === 'estuary') {
    const warm = seed%2 !== 0;
    const pigments = warm ? [m.flax,m.celadon,m.ocean,m.black] : [m.bone,m.green,m.ocean,m.black];
    disk(warm?m.vermilion:m.brass,.497+.232*Math.sin(a),.682,
      Math.min(width*.211,height*.216),0);
    for (let i=0;i<4;i++) {
      const edgeAt=(u:number) => {
        const t = u * 5 + a + 1.72*i;
        return .524-.101*i + Math.sin(t)*.089 + .041*Math.cos(2.2*t+i)
          + .028*Math.sin(6.19*t+i) + .009*Math.cos(16*t);
      };
      for(let j=0;j<34;j++) {
        const u=j/34, v=(j+1)/34;
        quad(pigments[i],p(u,0,1+i),p(v,0,1+i),p(v,edgeAt(v),1+i),p(u,edgeAt(u),1+i));
      }
    }
    for (let i=0;i<11;i++) {
      const u=.41+.29*Math.sin(a+.457*i);
      const w=.076+.16*(.5+.5*Math.cos(i*2+a));
      bar(i%4===1?m.white:m.flax,u,.052+.016*i,w,.004+i%3*.002,5);
    }
    return;
  }
  if (style === 'arc') {
    const tint = seed%2 ? m.ocean : m.green;
    const r = Math.min(width,height)*.376;
    bar(m.flax,.067,.063,.434,.871,0);
    disk(tint,.48,.536,r,1);
    bar(m.vermilion,.5,.061,.433,.422,2);
    disk(m.white,.5,.501,r*.448,3);
    disk(m.black,.58,.476,r*.254,4);
    for(let j=0;j<7;j++) {
      const b = .14+j*.022;
      bar(m.black,b,.119,.009,.273+(j%3)*.016,3);
    }
    bar(m.brass,.22,.511,.752,.013,5);
    bar(m.black,.501,.562,.017,.401,5);
    return;
  }
  if (style === 'tide') {
    const moon = Math.min(width,height)*.146;
    disk(m.flax,.527+.215*Math.cos(a),.713,moon,0);
    for(let i=0;i<7;i++) {
      const ribbon = (t:number, sign:number) => {
        const ridge = Math.sin(5.71*t+a)*.128+.029*Math.sin(14.2*t+i*.11);
        const thickness=.009+.006*Math.sin(a+7.43*t+i);
        return p(t,.237+i*.058+ridge+sign*thickness,i+1);
      };
      for(let j=0;j<24;j++) {
        const u=j/24,v=(j+1)/24;
        quad(i%3===0?m.flax:i%3===1?m.celadon:m.white,ribbon(u,-1),ribbon(v,-1),ribbon(v,1),ribbon(u,1));
      }
    }
    return;
  }
  const n=14;
  for(let j=0;j<n;j++) {
    const u=.048+j*.061, l=.026+.018*Math.sin(3*j+a);
    const h=.31+.534*(.5+.5*Math.cos(j*.26+a));
    const shift=.045*Math.sin(8*u+.54);
    quad(j%4 ? m.black : m.green, p(u,.094,0), p(u+l,.094,0), p(u+l*.4+shift,h,0),p(u+shift,h,0));
  }
  disk(m.vermilion,.51+.191*Math.sin(a),.58,Math.min(width,height)*.135,1);
  bar(m.white,.143,.427,.784,.012,2);
}
