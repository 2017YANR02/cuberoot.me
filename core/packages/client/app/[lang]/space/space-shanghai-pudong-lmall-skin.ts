import { pi, type Frame, type Shop, type Batch } from './space-shanghai-pudong-lmall-kit';
import { levels } from './space-shanghai-pudong-lmall-levels';

export const gates: {side:number,u:number,width:number,reach:number,kind:'fashion'|'main'|'plaza'|'south'}[] = [
  {side:1,u:-47.65,width:12.45,reach:6.03,kind:'fashion'},
  {side:1,u:-5.85,width:13.8,reach:5.86,kind:'main'},
  {side:7,u:6.2,width:13.8,reach:7.08,kind:'plaza'},
  {side:4,u:0,width:5.84,reach:5.4,kind:'south'},
];

const belt = levels[4], parapet = levels[10]+1.43;

function screen(k: Shop,f: Frame,span: number,phase: number) {
  const {m}=k,{p}=f;
  const count=Math.max(2,Math.round(span/7.45)), n=20;
  const step=span/count, dy=(parapet-belt)/n;
  // Two pitches intersect visually. The horizontal seams stay level as
  // the shallow ridge of each pleat rises and falls along the frontage.
  for (let i=0;i<n;i++) {
    const h=belt+i*dy;
    const edge = (j: number) => {
      const u=j*step-span/2;
      const q=.42+.183*Math.sin(phase+j*.398-i*.236)+.082*Math.sin(j*.72+i*.46);
      const depth=j===0||j===count ? 0 : .677+.195*Math.sin(.427*j+.397*i+phase);
      return [p(u,h,0),p(u,h+dy*q,depth),p(u,h+dy*q+.059,depth),p(u,h+dy,0)];
    };
    for (let j=0;j<count;j++) {
      const a=edge(j), b=edge(j+1);
      m.return.quad(b[0],b[1],a[1],a[0],j,i,j+1,i+1);
      const stripe=(i+2)%3===0 ? m.ice:m.bright;
      stripe.quad(b[1],b[2],a[2],a[1]);
      m.folded.quad(b[2],b[3],a[3],a[2],j,i,j+1,i+1);
    }
  }
  f.box(m.bright,0,parapet-.054,-.037,span,.148,.382);
  f.sheet(m.ceiling,span/2,-span/2,belt-.07,parapet,-.047);
  f.box(m.gold,0,belt+.035,.031,span,.074,.128);
  f.box(m.frame,0,6.927,0,span,.351,.393);
}

function plinth(k: Shop, f: Frame, left: number,right: number,service: boolean) {
  const {m}=k;
  const span=right-left,u=(left+right)/2;
  if (span<.021) return;
  const bays=Math.max(1,Math.round(span/5.98));
  f.sheet(service?m.vent:m.showcase,left,right,.14,6.84,0);
  f.box(m.dark,u,.083,.046,span,.166,.142);
  f.box(m.brass,u,4.695,.048,span,.069,.154);
  for (let j=0;j<=bays;j++) {
    const x=left+j*span/bays;
    f.box(m.frame,x,3.469,.042,.143,6.773,.248);
    if (j===bays||service||span/bays<3.5) continue;
    f.box(m.bright,x+.5*span/bays,3.474,.028,.062,6.778,.11);
  }
}

function lightbox(k: Shop, f: Frame, span: number, design: number) {
  const {m}=k;
  const w=span-.84,h=13.38;
  f.box(m.brass,0,0,.31,span-.12,h+.74,.745);
  f.box(m.dark,0,0,.677,w+.38,h+.39,.144);
  const background=[m.blue,m.ink,m.rose,m.azure,m.coral,m.dark][design];
  f.sheet(background,-w/2,w/2,-h/2,h/2,.766);
  // Original inlaid campaign graphics. Separate deep-glass returns
  // keep exhibition boxes visible even from oblique market-street views.
  const ring=(b: Batch,x: number,y: number,a: number,d: number,t: number,start: number,end: number) => {
    const arc=(q: number,e: number) => f.p(x+(a+e)*Math.cos(q),y+(d+e)*Math.sin(q),t);
    for (let i=0;i<22;i++) {
      const q=start+(end-start)*i/22,r=start+(end-start)*(i+1)/22;
      b.quad(arc(q,0),arc(q,.136),arc(r,.136),arc(r,0));
    }
  };
  if (design===1) {
    f.text(m.lamp,'i.t',0,.34,.777,w*.5,4.93,.053);
  } else if (design===3) {
    const left=-w*.46, right=w*.46;
    for (let i=0;i<5;i++) {
      const x=left+(right-left)*i/5, v=.785+i*.003;
      const t=[-.7,1.44,.55,2.81,.81][i];
      m.ice.triangle(f.p(x,-2.65,v),f.p(x+.217*w,-2.65,v),f.p(x+.126*w,t,v));
    }
    f.text(m.lamp,'SNOW51',0,4.056,.785,w*.73,1.756,.056);
  } else if (design===2||design===5) {
    // Paired hoop and stone motif.
    const r=Math.min(3.339,w*.235);
    ring(m.gold,-r*.61,.98,r*.84,r*1.22,.774,0,2*pi);
    ring(m.lamp,r*.61,-.831,r*.84,r*1.22,.792,0,2*pi);
    const q=f.p(.12,-.21,.829),x=w*.09;
    m.brass.triangle(q,f.p(-x,-1.24,.803),f.p(x,-1.24,.803));
    m.sky.triangle(q,f.p(x,-1.24,.803),f.p(-x*.222,1.45,.803));
  } else {
    for (let i=0;i<4;i++) {
      ring(i%2?m.ice:m.gold,0,.16,w*(.216+i*.066),2.1+i*.826,.784+i*.005,i*.8,i*.8+4.93);
    }
  }
  for (const d of [-1,1]) {
    f.box(m.gold,d*(w/2+.066),0,.762,.05,h+.11,.064);
    f.box(m.gold,0,d*(h/2+.066),.761,w+.175,.053,.065);
  }
}

function pediment(k: Shop,f: Frame,side: number,span: number) {
  const {m}=k;
  const publicWall=[0,1,2,6,7,10].includes(side);
  f.sheet(publicWall?m.showcase:m.vent,-span/2,span/2,7.01,belt,-.013);
  if (!publicWall) return;
  const count=Math.max(1,Math.round(span/14.385)), pitch=span/count;
  for (let i=0;i<count;i++) {
    const u=(i+.5)*pitch-span/2;
    if (side===7&&[1,2,7,9].includes(i)) {
      lightbox(k,f.at(u,15.27,0),pitch-.77,[1,2,3,0][[1,2,7,9].indexOf(i)]);
    } else if ((side===1&&[0,3,6,8].includes(i))||side===10&&i===1||side===6&&i===1) {
      lightbox(k,f.at(u,15.19,0),pitch-1.03,(i+side)%6);
    } else if ((i+side)%2) {
      // The shallow onyx fins sit over the two-storey glass shop windows.
      for (let j=0;j<7;j++) {
        const w=pitch/7, offset=u+(j-3)*w;
        f.box(m.stone,offset,15.288,.137,w-.072,15.912,.325);
        f.sheet(j%2?m.gold:m.lamp,offset+w*.462,offset+w*.49,7.413,23.041,.311);
      }
    } else {
      for (let j=-2;j<=2;j++) f.box(m.bright,u+j*pitch/5,15.27,.129,.109,16.43,.32);
      for (const h of [12.5,18]) f.box(m.frame,u,h,.109,pitch-.04,.148,.29);
    }
  }
}

export function skin(k: Shop) {
  k.faces.forEach(({f,span},i) => {
    screen(k,f,span,i*.31);
    pediment(k,f,i,span);
    let start=-span/2;
    for (const e of gates.filter(g=>g.side===i)) {
      plinth(k,f,start,e.u-e.width/2,false);
      start=e.u+e.width/2;
    }
    plinth(k,f,start,span/2,[3,5,8,9,11].includes(i));
  });
}
