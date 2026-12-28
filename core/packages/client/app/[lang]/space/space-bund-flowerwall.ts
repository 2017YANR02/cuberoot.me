import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { bundPlazaY } from './space-bund-promenade-grade';
import { terraceY } from './space-bund-river-stairs-grade';
import { makePlanterKit } from './space-bund-streetware-planter';
import { flowerwallFinish } from './space-bund-flowerwall-finish';
import { plantedSkin, promenadeGarden, shrub, sprays, westEdge, type Sprays } from './space-bund-flowerwall-planting';
import { magnolias, projectors } from './space-bund-flowerwall-sculpture';

type Mat = THREE.Material;
type Planters = ReturnType<typeof makePlanterKit>;
type Palette = ReturnType<typeof palette>;
const sectorNames=['Chen Yi wall','Finance wall'];
const anchors: Point[]=[[-1248,1468],[-1176,1795]];
const plantingBase=terraceY+.09;
const baseY=[bundPlazaY,terraceY];

function palette(finish: ReturnType<typeof block>['finish'], kit: Planters) {
  const planted=(name:string,color:number,bloom=false) =>
    flowerwallFinish(finish(name,color,.006,.912,.012),bloom?'bloom':'wall');
  const twoSides=(m:Mat)=>{ m.side=THREE.DoubleSide; return m; };
  return {
    roots: kit.shadow, frame:kit.metal, twig: kit.brown,
    bark:finish('myrtle bark',0x94795e,.024,.886,.034),
    pearl: twoSides(kit.enamel), blush:twoSides(finish('porcelain pink',0xf0c8c3,.018,.577,.149)),
    gold: twoSides(finish('gilt ridges',0xeab966,.318,.427,.394)),
    steel:finish('brushed steel',0xb4b3ad,.53,.443,.137),
    ribs:finish('lacquer ribs',0x764049,.39,.452,.129),
    lens:architecturalGlass(finish('rotor cover',0xa7bcc2,.17,.239,.001)),
    washer:finish('recessed lens',0xffe2ad,.165,.305,2.37),
    crown:flowerwallFinish(finish('myrtle crowns',0x4c6535,.012,.911,.017),'crown'),
    boxwood:flowerwallFinish(finish('clipped privet',0x587238,.023,.941,.015),'boxwood'),
    leaf:twoSides(finish('olive blades',0x415c28,.021,.882,.077)),
    shoot:twoSides(finish('spring tips',0x80913f,.024,.835,.078)),
    rose:kit.lilac,
    green:planted('creeping fig',0x396139), lime:planted('bright privet',0x7e8c3a),
    plum:planted('purple coral bells',0x723943), sage:planted('dusty miller',0x929786),
    red:planted('red impatiens',0xef203f,true), pink:planted('pink impatiens',0xf089ae,true),
  };
}

// A wash of overlapping hills, following the planted outlines of the
// Qianli Jiangshan installation. Interpolate the two inner ridges within
// the low and high bands so they stay ordered through each change in hue.
function contours(u:number,phase:number) {
  const a=u*.634+phase, b=u*1.469-phase;
  const low=.575+.174*Math.sin(a)+.112*Math.cos(.68*b);
  const high=2.274+.224*Math.sin(.803*a-.529)+.119*Math.sin(b+.773);
  const mid=1.461+.177*Math.sin(a+.82)+.112*Math.cos(b);
  return [0,low,THREE.MathUtils.lerp(low,mid,.644+.152*Math.cos(.753*a)),
    THREE.MathUtils.lerp(mid,high,.348+.167*Math.sin(.87*a-.29)),high,3];
}

function crossPanel(f: Face, width: number, h: number, depth: number) {
  const count=Math.ceil(width);
  return Array.from({length:count+1},(_,i)=>f(i*width/count,h,depth));
}

function plantedPanel(g: CityGeometry, f: Face, width: number, i: number, m: Palette,
  parts: Sprays, random: () => number) {
  const phase=i*2.411;
  const {green,lime,plum,sage,red,pink}=m;
  const bands=[
    [green,plum,sage,lime,green], [lime,green,plum,pink,red],
    [green,lime,red,plum,green], [green,pink,plum,lime,green],
    [lime,plum,sage,green,red], [green,lime,plum,lime,green],
  ][i%6];
  const n=Math.ceil(width/.312);
  const washers=Math.round(width/1.975);
  const row=(h:number,d:number)=>crossPanel(f,width,h,d);
  // Follow the bend in the flood wall. A straight chord spanning an entire
  // bay can cut into the boardwalk on the opposite side at a change of bearing.
  ribbon(g,row(3.007,.213),row(-.014,.213),m.roots);
  ribbon(g,row(3.074,.001),row(3.074,.319),m.frame);
  ribbon(g,row(3.074,.319),row(2.98,.319),m.frame);
  for (let j=0;j<bands.length;j++) {
    const color=bands[j], bloom=color===red||color===pink;
    plantedSkin(g,color,n,2,(u,k)=>{
      const s=u*width, y=contours(s,phase);
      const h=THREE.MathUtils.lerp(y[j],y[j+1],k/2);
      const d=k===1?.296+.048*random():.278;
      return [f(s,h,d),u*washers*2,h];
    });
    if (j>0) {
      // Fold the narrow edge in two planes. The glint survives views
      // along the wall where a single flat strip would disappear.
      const line=(dy:number,d:number)=>Array.from({length:n+1},(_,k)=>{
        const s=k*width/n;
        return f(s,contours(s,phase)[j]+dy,d);
      });
      const ridge=line(.004,.359);
      ribbon(g,line(.021,.27),ridge,m.gold);
      ribbon(g,ridge,line(-.012,.321),m.gold);
    }
    if (color===plum || color===sage) continue;
    for (let k=0;k<width*(bloom?5.61:1.91);k++) {
      const s=.089+random()*(width-.178);
      const y=contours(s,phase), h=THREE.MathUtils.lerp(y[j],y[j+1],.134+.729*random());
      const r=.027+.029*random(), a=random()*6.28;
      const point=(theta:number,len:number,d:number)=>
        f(s+Math.cos(theta)*len,h+Math.sin(theta)*len,d);
      const leaf=color===lime?m.shoot:m.leaf;
      const peak=point(a,r,.358), base=point(a,-r*.496,.243);
      const mid=point(a,.31*r,.342);
      for (const side of [-1,1]) {
        parts.triangle(leaf,base,point(a+side*.774,r*.648,.332),peak);
      }
      if (bloom) {
        const petal=random()>.264?m.rose:m.blush;
        for (let t=0;t<5;t++) {
          const angle=a+1.257*t;
          parts.triangle(petal,mid,point(angle,r*.591,.369),point(angle+.871,r*.672,.364));
        }
      }
    }
  }
  magnolias(g,f,width,m,parts,random);
  projectors(g,f,width,m,phase);
  return washers;
}

// A deeper ground bed rises from the lower square in front of the northern
// screen. Carry it across all four panels, including the three column feet.
function chenBorder(g: CityGeometry, f: Face, width: number, low: number, m: Palette,
  parts: Sprays, random: () => number) {
  const rise=low+.219;
  const line=(h:number,d:number)=>Array.from({length:31},(_,i)=>f(i*width/30,h,d));
  ribbon(g,line(rise,1.084),line(low-.013,1.084),m.ribs);
  ribbon(g,line(rise,.082),line(rise,1.084),m.roots);
  ribbon(g,line(.03,.254),line(rise,.254),m.roots);
  ribbon(g,line(rise+.016,1.041),line(rise+.016,1.091),m.frame);
  ribbon(g,line(rise+.016,1.091),line(rise-.016,1.091),m.frame);
  for (const s of [0,width]) panel(g,f,[.023,.231,1.082],[s,low+.092,.541],m.ribs);
  const bank=(t:number,k:number)=>{
    const swale=.126*Math.sin(t*2.04)+.076*Math.sin(t*4.21);
    const d=[1.027,.924,.537,.259][k];
    const h=[rise-.027,-.843+swale*.49,-.522+swale*.83,-.012][k];
    return f(t,h,d);
  };
  plantedSkin(g,m.boxwood,Math.ceil(width/.263),3,(u,k)=>{
    const t=u*width, p=bank(t,k);
    return [p,t,p[1]-bundPlazaY];
  });
  for (const end of [0,width]) {
    const base=f(end,rise,.247);
    for (let k=0;k<3;k++) parts.triangle(m.leaf,base,bank(end,k),bank(end,k+1));
  }
  for (let t=.38;t<width-.379;t+=.214+random()*.313) {
    const size=.237+random()*.132;
    const y=-.492+.126*Math.sin(t*2.04)+.076*Math.sin(t*4.21)+.082*random();
    const d=.519+.142*random();
    shrub(g,m.crown,f(t,y,d),[size,.167+.132*random(),size*.847],random()*3.14);
  }
  // Two interleaved rows of arching, strap-shaped leaves soften the
  // transition from the retaining strip to the evergreen bank above.
  for (let row=0;row<2;row++) for (let s=.29;s<width-.29;s+=.113+random()*.172) {
    const d=(row?.926:.72)+.068*(random()-.5);
    const h=(row?-.943:-.741)+.064*Math.sin(s*2.04)+.042*Math.sin(s*4.21);
    const long=(row?.255:.412)+.123*random()+.046*Math.cos(s*3.77);
    const turn=random()*6.28;
    for (let k=0;k<8;k++) {
      const a=turn+k*2.39996, ca=Math.cos(a), sa=Math.sin(a);
      const r=.113+random()*.145, w=.013+.019*random(), lift=long*(.794+.275*random());
      const v=(u:number,side:number,y:number)=>f(s+r*ca*u-w*sa*side,h+lift*y,d+r*sa*u+w*ca*side);
      const foot=v(0,0,0), tip=v(1,0,.796+.273*random());
      const mid=v(.329,0,.838), left=v(.293,-1,.721), right=v(.353,1,.746);
      const blade=random()>.56?m.shoot:m.leaf;
      parts.triangle(blade,foot,left,mid);
      parts.triangle(blade,foot,mid,right);
      parts.triangle(blade,mid,left,tip);
      parts.triangle(blade,mid,tip,right);
    }
  }
}

function screen(g:CityGeometry, anchor: Point, sector:0|1, m: Palette, parts:Sprays, random:()=>number) {
  // Public dimensions: 190 and 548 square metres at 3 m height. The
  // station lengths below include narrow vertical breaks in the display.
  const north=sector===0;
  const [from,to]=north?[1372.58,1435.85]:[1637.57,1810.93];
  const {face,span}=westEdge(anchor,from,to,plantingBase);
  const bays=north?4:12, post=.742, pitch=(span-post)/bays, width=pitch-post;
  const low=baseY[sector]-plantingBase;
  if (north) chenBorder(g,face,span,low,m,parts,random);
  for (let i=0;i<=bays;i++) {
    const s=i*pitch+post*.5;
    const onPost: Face=(x,h,d=0)=>face(s+x,h,d);
    panel(g,onPost,[post+.012,3.068-low,.324],[0,(3.055+low)/2,.156],m.frame);
    for (let k=-3;k<=3;k++) {
      panel(g,onPost,[.064,3.027-low,.102],[k*.099,(3.07+low)/2,.349],m.ribs);
    }
    if (i===bays) break;
    const f: Face=(x,h,d=0)=>face(s+post*.5+x,h,d);
    const count=plantedPanel(g,f,width,i+(north?0:3),m,parts,random);
    if (!north) ribbon(g,crossPanel(f,width,.038,.296),crossPanel(f,width,low-.019,.433),m.steel);
    // Recess the plaza fixtures in the paving. At the deeper northern
    // planting bed, hide their mounting ledges low in the back row.
    for (let j=0;j<count;j++) {
      const x=(j+.5)*width/count;
      if (north) panel(g,f,[.182,.044,.322],[x,-.149,.391],m.frame);
      else panel(g,f,[.182,.019,.131],[x,low-.003,.894],m.frame);
      panel(g,f,[.132,.017,.087],[x,north?-.124:low+.003,north?.462:.894],m.washer);
    }
  }
}

// Triples at the edges of the crossings. Values are the x/z midpoint and
// dx/dz of the surveyed east curb, shifted 1 m onto the low pavement.
function baskets(kit:Planters, anchor:Point, sector:0|1) {
  const clusters=sector===0?[
    [-1280.92,1381,-.0349],[-1280.837,1402,.0275],
  ]:[
    [-1243.67,1729,.1983],[-1238.742,1750,.2847],
  ];
  for (const [i,[x,z,slope]] of clusters.entries()) {
    const frame=localFace(x-anchor[0],z-anchor[1],Math.atan2(1,slope));
    // Seat the shoe into the sloping last 60 cm of pavement by the curb.
    const at=(u:number):Face=>(t,h,d=0)=>frame(t+u,h+bundPlazaY-.021,d-.094);
    for (let j=-1;j<=1;j++) kit.white(at(j*2.95),i*3+j+1);
    for (const j of [-1,1]) kit.chain(at(j*1.475),2.95);
  }
}

function randomSource(seed:number) {
  return ()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
}

export function bundFlowerwall(lots:Lot,material:MaterialFactory,font:Font,sector:0|1) {
  const anchor=anchors[sector];
  const {g,finish,group}=block(sectorNames[sector],anchor,lots,material);
  g.group.position.y=0;
  const kit=makePlanterKit(g,finish,font), m=palette(finish,kit);
  const seed=20329+sector*96931;
  const parts=sprays(g);
  screen(g,anchor,sector,m,parts,randomSource(seed));
  promenadeGarden(g,anchor,sector,m,parts,randomSource(seed+1));
  parts.flush();
  baskets(kit,anchor,sector);
  return group();
}
