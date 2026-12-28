import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import {
  between, block, front, length, localFace, panel, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { balcony, cubic, floorY, move, offset, palette, plan, slab, type Paint } from './space-bund-regent-kit';
import { occupancy, suiteGlass } from './space-bund-regent-bays';
import { streetSign } from './space-bund-regent-letters';
import { podium } from './space-bund-regent-podium';
import { court } from './space-bund-regent-court';
import { regentDatum as datum } from './space-bund-regent-ground';
import { towerRoof } from './space-bund-regent-roof';
import { terraces } from './space-bund-regent-terrace';
import { bakeRegentExterior } from './space-bund-regent-light';

export { regentStone } from './space-bund-regent-stone';

// Street datum and calibration shared with the guest rooms. The penthouse plan
// shows a bow on the river and two raked end elevations.
// Survey references and the limits of this reconstruction are in
// design/space/references/bund-regent.md.
const nw = cubic(plan(86,129),plan(96,85),plan(116,60),plan(165,60));
const ne = cubic(plan(915,60),plan(963,60),plan(987,85),plan(994,129));
const se = cubic(plan(1046,330),plan(1066,399),plan(1053,438),plan(1008,450));
const sw = cubic(plan(100,458),plan(27,448),plan(2,416),plan(34,330));
const riverEdge = cubic(plan(1008,450),plan(740,537),plan(440,531),plan(100,458),36);
const tower = [...nw, ...ne, ...se, ...riverEdge.slice(1,-1), ...sw];

function pier(g: CityGeometry, face: Face, width: number, y: number, h: number, depth: number, m: Paint) {
  panel(g,face,[width,h,depth],[0,y+h/2,-depth/2],m.stone);
  panel(g,face,[width*.118,h,.039],[0,y+h/2,.018],m.frame);
  for(const side of [-1,1]) {
    panel(g,face,[.03,h,.054],[side*width*.434,y+h/2,.016],m.gold);
  }
  panel(g,face,[width*.384,.058,.092],[0,y+.038,.044],m.warm);
}

function streetElevation(g: CityGeometry, i: number, y: number, h: number, m: Paint) {
  const axes = [165,288,373,453,535,610,685,760,840,915];
  const face=localFace(0,-11.896,Math.PI);
  for(let k=i===9?1:0;k<axes.length-1;k++) {
    const a=plan(axes[k],60),b=plan(axes[k+1],60);
    const core=k===1 || k===3;
    const lit=!core&&(i===9?k>5:(k>4 || k===0)&&occupancy(i,k)<.378);
    suiteGlass(g,[a,b],y,h,i,10+k,m,core?'shaft':lit?'depth':'room');
    if(k>0 || i!==9) pier(g,move(face,-a[0],.11),k===0?.44:.782,y,h,.364,m);
  }
  pier(g,move(face,-plan(915,60)[0],.11),.44,y,h,.364,m);
}

// The short sides have triangular terraces, with the outer rail at an
// angle to both sliding doors. The equipment level has a flush louvre.
function endElevation(g: CityGeometry, i: number, y: number, h: number, east: boolean, m: Paint) {
  const at=(px: number,py: number) => plan(east?1080-px:px,py);
  const pair=(a: Point, b: Point): Plan=>east?[b,a]:[a,b];
  const a=at(34,330),b=at(86,129);
  const edge=pair(a,b),end=front(edge[0],edge[1]),w=length(a,b);
  const along=(t: number) => move(end,(east?-1:1)*w*(.5-t),.067);
  const baseId=east?31:35;
  if(i===0) {
    const p=between(a,b,.176),q=between(a,b,.807);
    suiteGlass(g,pair(a,p),y,h,i,baseId,m);
    suiteGlass(g,pair(p,q),y,h,i,baseId+1,m,'screen');
    suiteGlass(g,pair(q,b),y,h,i,baseId+2,m);
    for(const t of [0,.176,.384,.596,.807,1]) {
      panel(g,along(t),[.108,h,.144],[0,y+h/2,-.048],m.brass);
    }
    return;
  }
  balcony(g,edge,y,m);
  const split=109/201;
  for(const t of [0,split,1]) pier(g,along(t),.218,y,h,.211,m);
  if(i===9&&!east) return;
  const inner=at(67,330),mid=at(66,221),next=at(91,221);
  suiteGlass(g,pair(inner,mid),y,h,i,baseId,m);
  suiteGlass(g,pair(next,b),y,h,i,baseId+1,m);
  for(const [p,q] of [[a,inner],[between(a,b,split),next]]) {
    panel(g,front(p,q),[length(p,q),h,.14],[0,y+h/2,0],m.rear);
  }
}

function edgeAt(px: number): Point {
  const x=plan(px,461)[0];
  const i=riverEdge.findIndex(v=>v[0]<=x);
  if(i<=0) return riverEdge[i===0?0:riverEdge.length-1];
  const a=riverEdge[i-1],b=riverEdge[i];
  return between(a,b,(x-a[0])/(b[0]-a[0]));
}

function riverElevation(g: CityGeometry, i: number, y: number, h: number, m: Paint) {
  const axes=[198,290,390,490,590,690,788];
  balcony(g,riverEdge,y,m);
  if(i!==9) {
    suiteGlass(g,[plan(196,446),plan(100,458)],y,h,i,20,m);
    for(let k=0;k<axes.length-1;k++) {
      if((i===0&&k===2)||(i===8&&(k===3||k===4))) continue;
      suiteGlass(g,[plan(axes[k+1],461),plan(axes[k],461)],y,h,i,21+k,m,i>0?'depth':'room');
    }
  }
  suiteGlass(g,[plan(885,419),plan(788,461)],y,h,i,27,m);
  suiteGlass(g,[plan(984,423),plan(901,459)],y,h,i,28,m);
  // The private dining suite opens onto one continuous terrace. The
  // central guest rooms immediately beneath it share a two-bay opening.
  const joints: [Point,Point][]=[
    [plan(885,419),edgeAt(907)], [plan(984,423),edgeAt(1008)],
  ];
  for(const px of axes) {
    if((i===9&&px<788)||(i===8&&px===590)) continue;
    const tip=edgeAt(px+(px===788?15:px===290?5:0));
    const start=px===198?plan(196,446):plan(px,461);
    joints.push([start,tip]);
  }
  for(const [a,b] of joints) {
    const w=length(a,b),face=front(a,b);
    panel(g,face,[w,h,.167],[0,y+h/2,0],m.rear);
    panel(g,face,[.221,h,.26],[-w/2+.047,y+h/2,0],m.stone);
    panel(g,face,[.041,h,.18],[-w/2-.078,y+h/2,0],m.gold);
  }
  for(const p of [plan(100,458),plan(1008,450)]) {
    panel(g,localFace(...p,0),[.148,h,.155],[0,y+h/2,0],m.brass);
  }
}

function bedroomTower(g: CityGeometry, m: Paint) {
  const lip=offset(tower,.19),skin=offset(tower,.102);
  for(let i=0;i<=9;i++) {
    const y=floorY(i),top=i===9?47.75:floorY(i+1),depth=i===9?.4:.48;
    const h=top-depth-y;
    slab(g,i===9?offset(tower,.332):lip,top,depth,m);
    g.extrude({points:skin},y-.038,.024,m.deck);
    streetElevation(g,i,y,h,m);
    endElevation(g,i,y,h,false,m);
    endElevation(g,i,y,h,true,m);
    riverElevation(g,i,y,h,m);
    suiteGlass(g,ne,y,h,i,40,m);
    suiteGlass(g,se,y,h,i,41,m);
    if(i!==9) {
      suiteGlass(g,sw,y,h,i,42,m);
      suiteGlass(g,nw,y,h,i,43,m);
    }
  }
}

export function regent(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group}=block('Regent Shanghai',datum,lots,material);
  const m=palette(finish);
  bedroomTower(g,m);
  towerRoof(g,m,tower);
  streetSign(g,m);
  podium(g,m);
  court(g,m,font);
  terraces(g,m);
  const hotel=group();
  bakeRegentExterior(hotel,m);
  return hotel;
}
