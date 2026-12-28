import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pair, type Frame, type Paint, type Plaza } from './space-shanghai-world-plaza-kit';

export function pad(k: Plaza, f: Frame, mat: Paint, x: number, y: number, z: number,
  w: number, h: number, d: number, radius: number, tilt=0, roll=0) {
  const a=f.point(0,0), b=f.point(1,0);
  const geo = new RoundedBoxGeometry(w,h,d,1,radius);
  geo.rotateX(tilt).rotateZ(roll).rotateY(-Math.atan2(b[1]-a[1],b[0]-a[0]));
  k.g.add(geo,mat,f.f(x,y,z));
}

// Fronds use actual folded ribbons, not a camera-facing card. The larger
// ones have an arching spine and individual leaflets on either side.
export function plant(k: Plaza, f: Frame, x: number, y: number, z: number, scale: number, palm=false) {
  const {m}=k;
  const p=f.sub(x,z,x*1.283+z*.571);
  const s=scale, h=y+.394*s;
  p.drum(m.cream,0,y+.204*s,0,.149*s,.408*s,.213*s,8);
  p.drum(m.ink,0,h+.017*s,0,.187*s,.009*s,.19*s,8);
  for(let i=0;i<(palm?9:6);i++) {
    const frond=p.sub(0,0,2.4*i);
    const a=h+s*(.498+.081*(i%4)), b=s*(.355+.131*(i%3));
    const c=a-s*(.24-.081*(i%4));
    if(palm) {
      frond.bar(m.leaf,[0,h,0],[0,a,b*.494],s*.018);
      frond.bar(m.leaf,[0,a,b*.494],[0,c,b],s*.014);
      for(let j=0;j<6;j++) {
        const t=.12+.129*j, l=b*(.49+.501*t), e=a+(c-a)*t;
        for(const u of pair) frond.quad(m.leaf,[0,e,l],[u*s*(.107-.061*t),e-.094*s,l+.12*s],
          [u*s*(.083-.053*t),e-.136*s,l+.134*s],[0,e-.024*s,l+.039*s]);
      }
    } else {
      for (const t of pair) frond.quad(m.leaf,[t*.098*s,a-.19*s,b*.39],
        [0,c,b*.64],[0,a-.168*s,b*.295],[0,h,0]);
    }
  }
}

export function chair(k: Plaza, f: Frame, y: number, fabric = k.m.carpet) {
  const {m}=k;
  const { box, bar }=f;
  bar(m.ink,[0,y+.081,0],[0,y+.415,0],.081,6);
  for(let i=0;i<5;i++) {
    const foot=f.sub(0,0,i*Math.PI*.4);
    foot.bar(m.metal,[0,y+.151,0],[0,y+.078,.297],.046);
    foot.box(m.ink,0,y+.046,.296,.066,.091,.079);
  }
  box(fabric,0,y+.447,0,.494,.095,.487);
  box(m.ink,0,y+.381,0,.341,.067,.29);
  box(fabric,0,y+.746,-.249,.456,.47,.074);
  box(m.ink,0,y+.745,-.293,.385,.379,.037);
  for(const t of pair) {
    box(m.metal,t*.247,y+.544,.011,.036,.237,.066);
    box(m.ink,t*.243,y+.663,-.037,.071,.043,.313);
  }
}

export function seat(k: Plaza, f: Frame, y: number, width: number, cloth=k.m.linen) {
  const {m}=k;
  f.box(m.walnut,0,y+.111,0,width-.17,.222,.66);
  pad(k,f,cloth,0,y+.297,0,width,.237,.799,.085);
  pad(k,f,cloth,0,y+.594,-.33,width,.592,.191,.077,-.072);
  for(const t of pair) {
    pad(k,f,cloth,t*(width-.144)*.5,y+.487,.017,.162,.43,.772,.061);
    pad(k,f,m.jade,t*(width-.84)*.5,y+.604,-.118,.415,.414,.155,.052,-.207,t*.17);
  }
}

export function elevator(k: Plaza, p: Frame, y: number, upstairs=false) {
  const { m }=k;
  const { box,pane }=p;
  const width=upstairs?1.733:1.906;
  box(upstairs?m.walnut:m.marble,0,y+1.306,0,width,2.613,.165);
  box(m.ink,0,y+1.104,.089,1.47,2.209,.06);
  for(const s of pair) {
    box(m.metal,s*.351,y+1.07,.143,.688,2.139,.081);
    if (!upstairs) pane(m.dark,s*.35-.265,s*.35+.265,y+.145,y+1.91,.185);
    box(m.brass,s*.696,y+1.072,.176,.042,2.141,.087);
  }
  box(m.ink,0,y+2.36,.086,.851,.182,.061);
  box(m.red,0,y+2.36,.125,.216,.042,.022);
  box(m.brass,width/2+.176,y+1.227,.012,.153,.254,.101);
  box(m.trim,width/2+.176,y+1.249,.071,.068,.068,.029);
  box(m.metal,0,y+.018,.133,1.46,.036,.244);
  if (!upstairs) p.slab(m.marble,[[-.931,.092],[.931,.092],[0,1.056]],y+.001,y+.022);
}
