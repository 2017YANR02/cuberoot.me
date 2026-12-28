import { tree } from './space-shanghai-planting';
import { both, grade, hall, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';
import type { Vec3 } from './space-state';

// Leaves are folded around the midrib. Stems stay connected to the pot,
// even at the side of the staircase where the crown is pulled sideways.
export function pottedTree(s: TomsonCentre, x: number, y: number, z: number, k: number) {
  const {m,disc} = s;
  disc(m.ink,x,y+.171*k,z,.231*k,.342*k,12,.154*k);
  disc(m.walnut,x,y+.345*k,z,.219*k,.012*k,10);
  const h=.893, base=.329;
  const centre: Vec3 = [x+.059*k,y+h*k,z+.013*k];
  m.walnut.strut([x,y+base*k,z],centre,.051*k,6);
  const branches=7;
  for(let i=0;i<branches;i++){
    const a=i*2.39996 + z, sa=Math.sin(a), ca=Math.cos(a);
    const p=(r:number,t:number,u=0):Vec3=>[x+(r*ca-u*sa)*k,y+(h+t)*k,z+(r*sa+u*ca)*k];
    const b=.478;
    const end=p(b*(.566+i*.013),b*(.702-.041*i));
    m.walnut.strut(centre,end,.021*k,4);
    for(let q=0;q<5;q++){
      const skew=(q-2)*.22;
      const r=b*(.771-.039*q+.023*i),up=b*(.871-i*.052-.017*q);
      const middle=p(r,up,b*skew),tip=p(r+b*.248,up-b*.192,1.5*b*skew);
      const mat=m.leaf;
      for(const side of both) {
        const outer=p(r+b*.012,up-b*.067,b*(skew+side*.133));
        mat.triangle(end,middle,outer); mat.triangle(middle,tip,outer);
      }
    }
  }
}

function bicycle(s: TomsonCentre,x: number,z: number,side: number) {
  const {m,box} = s;
  const p=(u:number,y:number,t=0):Vec3=>[x+u*.994*side,grade+y,z+u*.104+t];
  for(const j of both){
    const hub=p(j*.558,.329);
    const rim=(a:number)=>p(j*.558+Math.cos(a)*.327,.329+Math.sin(a)*.327);
    for(let i=0;i<16;i++){
      const a=i*pi/8, b=(i+1)*pi/8;
      m.ink.strut(rim(a),rim(b),.038);
      if(i%2===0)m.steel.strut(hub,rim(a),.012);
    }
  }
  const colour=side<0?m.blue:m.scarlet;
  const seat=p(-.246,.919),bar=p(.39,1.041),head=p(.423,.763);
  colour.chain([seat,p(-.049,.314),head,p(.558,.329)],.047);
  colour.chain([p(-.049,.314),p(-.558,.329),p(-.216,.818),head,bar],.044);
  m.ink.strut(p(-.347,.937),p(-.164,.937),.083);
  m.ink.strut(p(.39,1.041,-.233),p(.39,1.041,.233),.035);
  m.sill.strut(p(-.182,.322),p(-.233,.007,-.14),.021);
  const [u,y,v]=p(.572,.828);
  box(m.sill,u,y,v,.272,.18,.245);
}

// All work stops short of the cycle track, Puming Road and the rear
// one-way drive. The opposing sloping paving strips land at the side glass.
export function tomsonCourt(s: TomsonCentre) {
  const {m,box,disc,slab} = s;
  slab(m.paving,[[-54.8,-32.73],[54.9,-32.73],[54.9,27.17],[-54.8,27.17]],grade,.152);
  // Tall plinth from the photograph, reached by four red granite treads.
  box(m.paving,0,(grade+hall)/2,-26.24,22.4,hall-grade,8.52);
  for(let i=0;i<4;i++){
    const y=grade+(hall-grade)*(i+1)/4;
    const z=-31.69+.34*i;
    box(m.red,0,(y+grade)/2,z,9.53,y-grade,.339);
    box(m.steel,0,y-.024,z-.169,9.512,.023,.008);
  }
  for(const side of both){
    box(m.ink,side*7.977,(grade+hall)/2,-31.18,6.442,hall-grade,1.36);
    {
      const x=side*14.42;
      m.sill.quad([x,grade,-30.5],[x,hall,-21.98],[x,grade,-21.98],[x,grade-.071,-30.5]);
    }
    const x=side*12.81, L=x-1.61,R=x+1.61;
    m.paving.quad([L,grade+.007,-30.5],[L,hall,-21.98],[R,hall,-21.98],[R,grade+.007,-30.5]);
    const a=side*14.35;
    m.steel.strut([a,grade+.916,-30.5],[a,hall+.916,-21.98],.046,6);
    for(let i=0;i<=4;i++){
      const y=grade+(hall-grade)*i/4,z=-30.5+8.52*i/4;
      m.steel.strut([a,y,z],[a,y+.916,z],.046);
    }
    for(const v of [1,3.7,7.42]) {
      const x=side*v,z=-29.301;
      box(m.shadow,x,hall+.024,z,.286,.048,.286);
      disc(m.scarlet,x,hall+.251,z,.032,.424,8,.123);
      disc(m.wall,x,hall+.321,z,.061,.068,8,.076,false);
    }
    pottedTree(s,side*8.25,hall,-22.71,1.27);
    for(const i of [0,1])bicycle(s,side*(6.748+i*2.032),-32.312,side);
    for (const x of [side*21.9,side*36.13,side*49.68]) {
      box(m.red,x,grade+.165,-29.58,4.36,.33,2.25);
      box(m.ink,x,grade+.328,-29.58,4.013,.057,1.958);
      tree(s.g,[x,grade+.355,-29.58],6.92+.435*Math.sin(x),2.115,m.walnut.material,m.canopy.material);
      for(let j=0;j<4;j++) box(m.oak,x,grade+.445,-28.91+j*.142,4.05,.078,.127);
      for(const dx of [-1.54,1.54])box(m.sill,x+dx,grade+.289,-28.751,.105,.31,.648);
    }
    // The green pedestrian rail leaves a broad gap at the front steps.
    for(let i=0;i<3;i++) {
      const x=side*(12.3+3.39*i), z=-32.611;
      for(const dx of [-1.671,1.671]) m.leaf.strut([x+dx,grade,z],[x+dx,grade+.861,z],.059);
      for(const h of [.127,.829])m.leaf.strut([x-1.672,grade+h,z],[x+1.672,grade+h,z],.052);
      for(let j=0;j<10;j++)m.leaf.strut([x-1.59+j*.316,grade+.13,z],[x-1.29+j*.316,grade+.827,z],.031);
    }
  }
}
