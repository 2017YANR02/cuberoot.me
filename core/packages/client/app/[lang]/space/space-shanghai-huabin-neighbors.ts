import { CylinderGeometry } from 'three';
import { juxinOffice, juxinSite, juxinSouthSite } from './space-shanghai-huabin-juxin';
import { juxinGateSite } from './space-shanghai-huabin-juxin-gate';
import { pingfu } from './space-shanghai-huabin-pingfu';
import { pingfuNorth, pingfuSouth } from './space-shanghai-huabin-pingfu-plan';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap as sill } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { villaSites } from './space-shanghai-huabin-baise-villas';
import { baiseNorthSites } from './space-shanghai-huabin-baise-north';
import { baiseSites } from './space-shanghai-huabin-tianran';
import { bocuiSites } from './space-shanghai-huabin-bocui';
import { yuannanTowerSites } from './space-shanghai-huabin-yuannan-towers';
import { yuannanWalkSites } from './space-shanghai-huabin-yuannan-walk';
import { yuannanParkSites } from './space-shanghai-huabin-yuannan-park';
import { yuannanLaneSites } from './space-shanghai-huabin-yuannan-lane';
import { yuannanPrimarySites } from './space-shanghai-huabin-yuannan-primary';
import { yuannanOneSites } from './space-shanghai-huabin-yuannan-one';
import { yuannanStop } from './space-shanghai-huabin-yuannan-stop';
import { changqiaoSites } from './space-shanghai-huabin-changqiao';
import { clinicRoad } from './space-shanghai-huabin-changqiao-road';
import { pairSites } from './space-shanghai-huabin-yuannan-pairs';
import { curveSites } from './space-shanghai-huabin-yuannan-curve';
import { curveRoad } from './space-shanghai-huabin-yuannan-curve-road';
import { curveShop } from './space-shanghai-huabin-yuannan-curve-shop';
import { firstLongchuanSites } from './space-shanghai-huabin-yuannan-longchuan';
import { baiseVergeSites } from './space-shanghai-huabin-yuannan-verge';
import { baiseStoreSite } from './space-shanghai-huabin-yuannan-shops';
import { firstStreet } from './space-shanghai-huabin-yuannan-one-street';
import { firstKindergarten } from './space-shanghai-huabin-yuannan-kindergarten';
import { schoolCore, schoolJunctions, schoolWindow } from './space-shanghai-huabin-school-window';
import { yingtaiApartment, yingtaiBay, yingtaiEnd, yingtaiSill, yingtaiWall } from './space-shanghai-huabin-homes-yt-ends';
import { buildHuabinHomes } from './space-shanghai-huabin-homes';
import {
  huabinNeighborFootprints, huabinNeighborHeights, huabinNeighborWays, huaqinTowers,
  lowBuildings, westNorthRows, westSouthRows,
  longruiBay, longruiBearing, longruiPier, longruiNorth, longruiOrigin, longruiPaving, longruiRails, longruiTrees,
  longruiApron, longruiCrescent, longruiHall, longruiWing, plazaCenter, rotundaCenter, schoolAngle, schoolCenter,
  schoolBeds, schoolTrees, schoolFence, schoolGallery, yingtaiFront, yingtaiMiddle, yingtaiEast, yingtaiNorth, type YingtaiTower,
} from './space-shanghai-huabin-neighbors-plan';
import { huabinNeighborGardens, neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site = ReturnType<typeof block>;

// The city shader expects absolute UV endpoints. A storey at any offset
// must still span one whole cell for its window lights and spandrels.
function glazing(m: Members, f: Face, lo: number, hi: number, left: number, right: number, out: number,
  column: number, row = 0, panes = 1, floors = 1) {
  sheet(m,f,lo,hi,left,right,out,column,row,column+panes,row+floors);
}

// The shopping street, bridges, canal and embankments have separate owners.
// Here only the buildings beyond them replace the original low blocks.
function neighborhood({ outline, g, finish, group }: Site, anchor: Point) {
  const batch = (name: string, color: number) => new Members(g, finish(name, color, .06, .74, .042));
  const m = {
    ivory: batch('Limestone render', 0xece2ce), sand: batch('Apricot walls', 0xd9bfa4),
    chalk: batch('Painted concrete', 0xe6e4dc),
    tile: new Members(g,exteriorFinish(finish('Burgundy pantiles',0x96473e,.035,.85,.03),'tile')),
    slate: batch('Roof paving', 0x817a79), steel: batch('Standing seams', 0x536776),
    brick: batch('Terracotta piers', 0xa05f51), rose: batch('Crimson corners', 0xad4358),
    turf: batch('Green play terrace', 0x507558),
    roof: batch('Roof ballast',0x86817c), gold: batch('Ochre render',0xc49b61), buff: batch('Pale edges',0xe6ccae),
    turquoise: batch('Sport surfacing',0x2c947f), clay: batch('Terracotta paving',0xb57666),
    green: batch('Hedging',0x536735), blue: batch('Blue paint',0x537f9e),
    // Flats above the shops have ordinary panels without a tower's facade uplights.
    sandstone: new Members(g,exteriorFinish(finish('Sandstone shop fronts',0xb38f7d,.04,.81,.034),'cladding')),
    shops: new Members(g,curtain(finish('Shop panes',0x6e8180,.31,.218,.001),'gallery')),
    doors: new Members(g,curtain(finish('Glass doors',0x708c92,.25,.231,.001),'entrance')),
    plum: batch('Painted fascia',0xc2809f),
    masonry: new Members(g,exteriorFinish(finish('Brick walls',0x9d5743,.04,.79,.04),'brick')),
    window: new Members(g, curtain(finish('Residential windows', 0x5a747b, .23, .25, .001), 'apartment')),
    glass: new Members(g, curtain(finish('Blue glazing', 0x486477, .31, .24, .001), 'laminate')),
  };
  const local = (plan: Plan): Plan => plan.map(([x,z]) => [x-anchor[0],z-anchor[1]]);
  const at = ([x,z]: Point, angle = 0) => localFace(x-anchor[0],z-anchor[1],angle);
  function footprint(id: number): Plan {
    const plan = huabinNeighborFootprints[id];
    return plan ? local(plan) : outline(id);
  }
  const flush = () => Object.values(m).forEach(member => member.flush());
  return { m, g, city: civicFinishes(finish), footprint, flush, local, at, finishGroup() { flush(); return group(); } };
}
export type NeighborDistrict = ReturnType<typeof neighborhood>;
type District = NeighborDistrict;

// Align a roof ridge or a row of stairheads to the long axis of its lot.
function frame(plan: Plan) {
  const [[x,z], [x1,z1], [x2,z2]] = plan;
  const a = Math.atan2(z1 - z, x1 - x);
  const f = localFace((x + x2) / 2, (z + z2) / 2, Math.cos(a) < 0 ? a + Math.PI : a);
  return { f, w: length(plan[0], plan[1]), d: length(plan[1], plan[2]) };
}

function pitchedRoof(f: Face, material: Members, w: number, d: number, y: number, rise: number) {
  const u = w / 2, v = d / 2, ridge = u - v * .68;
  for (const s of [-1,1]) {
    material.quad(f(-s*u,y,s*v), f(s*u,y,s*v), f(s*ridge,y+rise), f(-s*ridge,y+rise));
    material.triangle(f(s*u,y,s*v), f(s*u,y,-s*v), f(s*ridge,y+rise));
  }
}

// The 2018 panorama shows the stairwell caps on the southern buildings.
// In 2025 the full roof surfaces on both rows are terracotta red.
function flats({ m, g, footprint }: District, id: number, north: boolean) {
  const points = footprint(id);
  const { f, w, d } = frame(points);
  const eave = 18.1, count = Math.max(1, Math.round(w / 16));
  const wall = north ? m.sand : m.ivory;
  g.extrude({ points }, -.48, eave + .48, wall.material);
  box(f, m.tile, 0, eave, 0, w+.36, .54, d+.36);
  const rise=huabinNeighborHeights[id]-eave-.27;
  pitchedRoof(f, m.tile, w+.38, d+.38, eave+.27, rise);
  const ridge=w/2-d*.34;
  m.brick.strut(f(-ridge,eave+rise+.28),f(ridge,eave+rise+.28),.21,6);
  sides(points, (a, b, _, width) => {
    const side = front(a,b), dz = side(0,0,1)[2] - side(0,0)[2];
    if (Math.abs(dz) < .6) {
      for (let level = 0; level < 6; level++) {
        glazing(m.window, side, 1.34+level*2.94, 2.72+level*2.94, -.57, .57, .062, 0, level, 2, 1);
        box(side,m.chalk,0,1.29+level*2.94,.11,1.33,.095,.23);
      }
      for (const s of [-1,1])
        m.steel.strut(side(s*width*.39,.36,.063),side(s*width*.39,17.99,.063),.11,6);
      return;
    }
    const unit = width / count;
    for (let i = 0; i < count; i++) {
      const x = (i+.5)*unit-width/2;
      const south = dz > 0;
      const run = south ? unit * .36 : unit * .32;
      for (const sign of [-1,1]) {
        const mid = x + sign*unit*.254;
        const out = south ? .65 : .29;
        box(side, wall, mid, 9, out/2, run+.25, 17.8, out);
        for (let j = 0; j < 6; j++) {
          const y = .98 + j*2.94;
          if (south) {
            glazing(m.window, side, y, y+1.91, mid-run/2, mid+run/2, out+.036, i*15, j, 6, 1);
            sill(side,m.chalk,mid,y-.28,out+.073,run+.34,.47,.26);
            sheet(m.steel,side,y+.49,y+.56,mid-run/2,mid+run/2,out+.25);
            for (const dx of [-.42,0,.42])
              sheet(m.steel,side,y-.1,y+.53,mid+dx*run-.03,mid+dx*run+.03,out+.25);
          } else {
            for (const edge of [-1,1]) {
              const u = mid + edge*run*.256;
              glazing(m.window, side, y+.15, y+1.76, u-.86, u+.86, out+.04, i*5, j, 2, 1);
            }
          }
          if ((i*5+j*7+id+sign)%4===0) {
            const u = mid+sign*run*.24;
            box(side, m.chalk, u,y-.26,out+.29,.82,.53,.49);
            sheet(m.steel,side,y-.43,y-.09,u-.29,u+.29,out+.55);
          }
        }
      }
      box(side, m.ivory, x, 8.98, .39, 2.74, 17.85, .86);
      for (let j=south ? 0 : 1; j<6; j++)
        glazing(m.window, side, 1.14+j*2.94, 2.64+j*2.94, x-.61, x+.61, .854, i*3, j, 2, 1);
      if (!south) {
        glazing(m.glass,side,.08,2.52,x-.98,x+.98,.853,0,0,2,1);
        box(side, m.steel,x,2.63,1.38,2.98,.2,1.54);
        box(side, m.slate,x,.03,1.31,2.64,.21,1.07);
      }
      if (south || north) {
        box(side, m.chalk, x, 19.08, -2.7, 2.3, 1.3, 2.74);
        glazing(m.window, side, 18.97, 19.56, x-.58, x+.58, -1.295, 0, 0, 2);
        box(side, m.tile, x, 19.8, -2.6, 2.52, .16, 3.2);
      } else {
        box(side, m.ivory, x, 18.86, -2.05, 2.68, 1.82, 1.7);
        for (const s of [-1,1])
          box(side, m.ivory, x+s*1.22, 18.79, -.23, .24, 1.68, 2.06);
        m.tile.quad(side(x-1.16,17.9,.94),side(x+1.16,17.9,.94),
          side(x+1.16,20.04,-1.23),side(x-1.16,20.04,-1.23));
        box(side, m.slate, x, 19.87, -2.05, 2.92, .21, 1.84);
      }
    }
  });
}

function workshop({m,g,footprint}: District, id: number) {
  const points=footprint(id), h=huabinNeighborHeights[id], annex=id===1303420424;
  const levels=id===1303420443 ? 1 : 2;
  g.extrude({points},-.46,h+.46,annex?m.ivory.material:m.chalk.material);
  g.extrude({points},h,.22,annex?m.slate.material:m.blue.material);
  sides(points,(a,b,_,w)=>{
    const f=front(a,b), n=Math.max(1,Math.round(w/3.62));
    box(f,annex?m.ivory:m.steel,0,h+.23,0,w+.21,.38,.32);
    for (let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5), width=.31*w/n;
      if (n>3 && i===1) {
        sheet(m.steel,f,.03,2.99,u-1.36,u+1.36,.07);
        box(f,m.chalk,u,3.05,.52,3.19,.13,1.14);
      }
      for(let j=n>3 && i===1 ? 1 : 0;j<levels;j++) {
        const y=h/levels*j;
        glazing(m.glass,f,y+1.13,y+2.74,u-width,u+width,.07,i*3,j,3,1);
        box(f,m.chalk,u,y+1.06,.08,width*2+.14,.11,.22);
      }
    }
  });
}

// The blue wings enclose an open lawn. The red-brick building behind
// them has continuous narrow piers and slate-coloured roof slopes.
function office({ m, g, footprint }: District, id: number) {
  const points = footprint(id), red = id === 1303420437;
  const color = red ? m.brick : m.steel;
  const levels = red || id === 1303420439 ? 5 : 6;
  const top = huabinNeighborHeights[id] - (red ? 3.3 : .58);
  g.extrude({ points }, -.48, top+.48, color.material);
  g.extrude({ points }, top, .22, m.slate.material);
  sides(points, (a,b,_,width) => {
    const f = front(a,b), half = width/2 - .75;
    const n = Math.max(2, Math.round(2*half/(red ? 3.6 : 4.4)));
    glazing(m.glass, f, .48, top-.13, -half, half, .055, 0, 0, 3*n, levels);
    for (let k=0; k<=n; k++) {
      const x = half * (2*k/n - 1);
      box(f, red && k%2 ? m.chalk : color, x, top/2, .14, red ? .52 : .32, top, .37);
    }
    for (let j=1; j<levels; j++)
      box(f, color, 0, .48+(top-.61)*j/levels, .09, 2*half, red ? .56 : .32, .14);
    box(f, red ? m.ivory : m.steel, 0, top+.33, .02, width+.32, .49, .47);
  });
  const { f, w, d } = frame(points);
  if (red) pitchedRoof(f, m.slate, w+.25, d+.25, top+.57, 2.73);
  if (id === 1303420439) return;
  if (id === 1303420438) {
    const x = 22.35 - w/2;
    box(f,m.chalk, x,15.33,d/2+3.17,3.69,.45,6.69);
    box(f,m.steel, x,18.35,d/2+3.17,3.8,.38,6.69);
    for (const s of [-1,1]) {
      const [u,v] = planPoint(f, x+s*1.72, d/2+3.17);
      const angle = Math.atan2(points[1][1]-points[0][1],points[1][0]-points[0][0]);
      const edge = localFace(u,v, angle-s*Math.PI/2);
      glazing(m.glass,edge,15.48,18.28,-3.36,3.36,.01,0,0,6,1);
    }
  }
  box(f, color, w*.16, top+1.48, 0, 10.8, 2.82, 6.6);
  box(f, m.chalk, w*.16, top+2.97, 0, 11.2, .22, 7.02);
  for (let i=0; i<5; i++) {
    box(f, m.chalk, i*2.4-w*.34, top+.89, -d*.21, 1.85, 1.46, 2.24);
    box(f, m.steel, i*2.4-w*.34, top+1.65, -d*.21, 1.31, .1, 1.7);
  }
}

function tower({ m, g, local, at }: District, tower: YingtaiTower) {
  const { x,z,way,floors,form,angle } = tower;
  const points = local(huabinNeighborFootprints[way]);
  const top = huabinNeighborHeights[way], f = at([x,z],angle);
  const profiled = form==='street' || form==='middle';
  if (!profiled) g.extrude({points},-.48,top+.48,m.gold.material);
  g.extrude({points},top,.22,m.roof.material);
  sides(points,(a,b,index,w) => {
    const side=front(a,b), half=w/2;
    const end = Math.abs((a[0]-b[0])*Math.sin(angle)-(a[1]-b[1])*Math.cos(angle)) > w*.7;
    const cap = end && w>7;
    const entrance = !end && (w>17 || form==='north' && w>8 && w<9);
    box(side,m.buff,0,top+.35,.08,w+.18,.62,.38);
    if (profiled) {
      yingtaiWall(m,side,tower,index,w,top,end);
      if (yingtaiEnd(m,side,tower,index,w,top)) return;
    } else if (!end && w>=8) box(side,m.buff,0,top/2,.005,w-.015,top,.05);
    if (w<2.9 || end && !cap) return;
    const n=cap ? 1 : Math.max(1,Math.round(w/4.35));
    const step=w/n;
    for (let i=0;i<n;i++) {
      const u=(i+.5)*step-half;
      const projecting = !end && (i===0 || i===n-1);
      const width=cap ? 1.14 : step*(projecting ? .81 : .65);
      const glass=projecting ? .776 : profiled ? .422 : .17;
      const rail=profiled ? .738 : .34;
      const cut = form==='middle' && !end;
      const low=cap ? .87 : cut ? yingtaiSill : .37;
      const high=cap ? 2.25 : cut ? 3-yingtaiSill : 2.68;
      if (cut) yingtaiBay(m,side,tower,u,step,width,top,glass);
      if (projecting) {
        if (form==='street') sill(side,m.steel,u,top/2,.172,width,top-.74,.398);
        else if (!cut) {
          box(side,m.buff,u,top/2,.31,width+.28,top,.68);
          box(side,m.steel,u,top/2,.65,width,top-.74,.042);
        }
        if (w>8) {
          const endSign = i===0 ? -1 : 1;
          box(side,m.ivory,u+endSign*(width*.5+.19),top*.5+.43,.61,.38,top+1.05,.68);
        }
      }
      const bay = profiled ? yingtaiApartment(tower,index,i,cap?2:4) : (way%23)*130+index*9+i;
      for (let j=0;j<floors;j++) {
        const y=.8+3*j;
        if (profiled && entrance && j===0 && Math.abs(u)-width/2<2) {
          // The glazed entrance takes the place of two residential
          // panes. Close the cut-outs behind its sidelights.
          if (cut) sheet(m.buff,side,y+low,y+high,u-width/2,u+width/2,glass);
          continue;
        }
        if (projecting && j>=floors-2 && form!=='middle') {
          sheet(m.gold,side,y+.4,y+2.71,u-width/2,u+width/2,glass);
        } else {
          glazing(m.window,side,y+low,y+high,u-width/2,u+width/2,
            glass,bay,j,cap?2:4,1);
        }
        if (cap) continue;
        if (projecting) {
          if (j < 4) sill(side,m.buff,u,y+.14,.718,width+.59,.27,.42);
          else sheet(m.buff,side,y+.005,y+.275,u-width/2-.295,u+width/2+.295,.928);
        } else {
          glazing(m.glass,side,y+.36,y+.91,u-width/2,u+width/2,rail,0,0,3,1);
          sheet(m.steel,side,y+.91,y+.98,u-width/2,u+width/2,rail);
          if (j < 4) sill(side,m.buff,u,y+.15,profiled ? .372 : .21,width+.16,.29,profiled ? .798 : .49);
          else sheet(m.buff,side,y+.005,y+.295,u-width/2-.08,u+width/2+.08,profiled ? .775 : .455);
        }
      }
    }
    for (let j=floors-3;j>2;j-=4)
      box(side,m.buff,0,j*3+.82,.084,w+.19,.31,.4);
    if (entrance) {
      for (const sign of [-1,1]) box(side,m.ivory,sign*(half-.23),top/2,.29,.51,top+1.2,.71);
      box(side,m.buff,0,3.86,1.41,7.06,.42,3.24);
      glazing(m.glass,side,.16,3.62,-2,2,.78,0,0,5,1);
      for (const s of [-1,1]) box(side,m.steel,s*2.94,1.93,2.42,.38,3.9,.38);
    }
  });
  // Rooftop lift heads above the paired staircases or the single river core.
  for (const s of form==='river' || form==='north' ? [0] : [-1,1]) {
    const u = form==='river' ? -2.05 : s*16.45;
    box(f,m.buff,u,top+2.54,-1.95,6.37,5,5.19);
    box(f,m.ivory,u,top+5.16,-1.95,6.76,.31,5.61);
    box(f,m.roof,u,top+5.34,-1.95,6.19,.12,5.11);
    box(f,m.steel,u,top+1.32,.68,1.36,2.6,.18);
    box(f,m.ivory,u+s*1.84,top+1.65,3.87,.61,4.18,3.82);
    for (const side of [-1,1]) {
      const d=side*5.37;
      box(f,m.gold,u,top+1.72,d,4.37,3.14,2.12);
      for (let i=0;i<=3;i++) box(f,i===3?m.ivory:m.steel,u,top+.51+i*.98,d,4.63,.16,2.34);
    }
  }
}

function schoolBuilding({ m,g,local }: District, id: number) {
  const points=local(huabinNeighborFootprints[id]), h=huabinNeighborHeights[id];
  g.extrude({points:schoolCore(points)},-.48,h+.39,m.masonry.material);
  g.extrude({points},h-.09,.20,m.slate.material);
  sides(points,(a,b,_,w) => {
    const side=front(a,b);
    box(side,m.ivory,0,h+.24,0,w+.19,.58,.31);
    const wall=(l:number,r:number,b:number,t:number)=>
      sheet(m.masonry,side,b,t,l,r,0,l,b,r,t);
    if (w<2.9) return wall(-w/2,w/2,-.48,h);
    const n=Math.round(w/3.18), pitch=w/n;
    const half=Math.min(pitch*.355+.09,pitch/2-.354);
    let edge=-w/2;
    for (let i=0;i<n;i++) {
      const x=(i+.5)*pitch-w/2,l=x-half,r=x+half;
      wall(edge,l,-.48,h);
      let base=-.48;
      for (let j=0;j<3;j++) {
        const lo=.87+j*3.42,hi=lo+2.48;
        wall(l,r,base,lo);
        schoolWindow(side,m.ivory,m.glass,l,r,lo,hi,3,2,i*3);
        sill(side,m.ivory,x,lo-.079,.103,2*half+.12,.157,.214);
        m.ivory.quad(side(l-.06,lo,.21),side(r+.06,lo,.21),side(r+.06,lo),side(l-.06,lo));
        base=hi;
      }
      wall(l,r,base,h);
      edge=r;
      if (i && i%3===0) box(side,m.ivory,x-w/(2*n),h/2,.12,.45,h,.31);
    }
    wall(edge,w/2,-.48,h);
  });
}

function schoolCampus(district: District, canopy: ReturnType<typeof neighboringTrees>) {
  const { m,g,local,at }=district, f=at(schoolCenter,schoolAngle);
  for (const id of huabinNeighborWays.huabinLongrui) schoolBuilding(district,id);
  const fence=local(schoolFence);
  g.extrude({points:fence},-.42,.44,m.roof.material);
  for (let i=1;i<fence.length;i++) {
    const a=fence[i-1], b=fence[i], wall=front(a,b), w=length(a,b);
    box(wall,m.masonry,0,.27,0,w,.68,.28);
    box(wall,m.ivory,0,.63,0,w,.11,.34);
    box(wall,m.steel,0,1.77,0,w,.1,.1);
    const n=Math.ceil(w/3.12);
    for (let j=0;j<=n*8;j++) {
      const u=w*(j/(n*8)-.5);
      if (j%8) m.steel.strut(wall(u,.66),wall(u,1.77),.048,3);
      else {
        box(wall,m.masonry,u,.98,0,.36,1.96,.36);
        box(wall,m.ivory,u,2,0,.46,.13,.46);
      }
    }
  }
  for (const [u,v,w,d] of schoolBeds) {
    box(f,m.chalk,u,.14,v,w,.28,d);
    box(f,m.green,u,.26,v,w-.31,.24,d-.31);
  }
  local(schoolTrees).forEach(([x,z],i)=>{
    canopy.tree([x,.33,z],5.85+(i%3)*.73,2.72);
    canopy.plants.bush(x,.37,z,1.3,.92,i%3===2);
  });
  const gate=front(fence[0],fence[fence.length-1]);
  for (const s of [-1,1]) box(gate,m.masonry,s*4.5,1.44,0,.47,3.16,.47);
  box(gate,m.ivory,0,3.05,0,9.67,.24,2.24);
  // Only the central gallery spans all three classroom arms.
  const points=local(schoolGallery);
  const wings=huabinNeighborWays.huabinLongrui.map(id=>local(huabinNeighborFootprints[id]));
  g.extrude({points:schoolCore(points)},-.14,10.34,m.ivory.material);
  g.extrude({points},10.2,.17,m.slate.material);
  sides(points,(a,b,_,w)=>{
    const wall=front(a,b);
    if (w<6) return sheet(m.ivory,wall,-.14,10.2,-w/2,w/2,0);
    const bounds=schoolJunctions(wall,w,wings);
    bounds.push([w/2,w/2]);
    let edge=-w/2;
    for(const [end,next] of bounds){
      const l=edge+.45,r=end-.45;
      if(r-l>.7){
        let base=-.14;
        sheet(m.ivory,wall,base,10.2,edge,l,0);
        for (let i=0;i<3;i++) {
          const lo=.81+i*3.24,hi=3.16+i*3.24;
          sheet(m.ivory,wall,base,lo,l,r,0);
          glazing(m.glass,wall,lo,hi,l,r,0,0,i,Math.round((r-l)/1.53),1);
          base=hi;
        }
        sheet(m.ivory,wall,base,10.2,l,r,0);
        sheet(m.ivory,wall,-.14,10.2,r,next,0);
      } else sheet(m.ivory,wall,-.14,10.2,edge,next,0);
      edge=next;
    }
  });
  box(f,m.turquoise,10.93,.063,3.18,24.96,.07,38.44);
  for (const d of [-5,9.42]) {
    const ring=Array.from({length:32},(_,i)=>f(10.6+3.29*Math.cos(i*Math.PI/16),.118,d+3.29*Math.sin(i*Math.PI/16)));
    m.ivory.chain(ring,.07,4,true);
  }
  for (let i=0;i<3;i++) {
    const d=-9+10*i;
    box(f,m.clay,22.44,.43,d,2.21,.63,4.92);
    for (const s of [-1,1]) box(f,m.blue,22.44+s*.89,1.16,d,.14,1.68,.14);
    box(f,m.gold,22.44,2.02,d,2.62,.17,2.63);
  }
  for (const x of [-18,1.1,20.3]) box(f,m.green,x,.5,35.51,12.61,.91,1.38);
  // Small roof gardens on the gate-side block.
  for (const [u,d,w,depth] of [[-14.91,-27.55,18.9,18.91],[9.25,-31,26,4.81]]) {
    box(f,m.green,u,10.98,d,w,.12,depth);
    box(f,m.clay,u,11.07,d,w*.63,.09,depth*.47);
  }
}

// Circular pavilion and the low, curved street wing opposite the school.
// The drum has a recessed rooflight and a broad, stepped north parapet.
function pavilion({ m, g, at, local }: District) {
  const center=at(rotundaCenter), plaza=at(plazaCenter);
  const disc=(f: Face, mat: Members, r: number, y: number, h: number, u=0, d=0) =>
    g.add(new CylinderGeometry(r,r,h,r<3?16:r<7?32:48),mat.material,f(u,y,d));
  g.extrude({points:local(longruiApron)},-.42,.51,m.roof.material);
  const hall=local(longruiHall), wing=local(longruiWing);
  for (const [shape,height] of [[hall,12.64],[wing,10.44]] as const) {
    g.extrude({points:shape},-.48,height+.48,m.buff.material);
    g.extrude({points:shape},height,.28,m.slate.material);
    sides(shape,(a,b,i,w)=>{
      const face=front(a,b), edge=w/2, n=Math.max(1,Math.round(w/1.32));
      for (let j=0;j<3;j++) {
        const y=.14+j*height/3;
        glazing(m.glass,face,y+.13,y+height/3-.66,-edge+.034,edge-.034,.074,i*4,j,n,1);
        box(face,m.ivory,0,y+height/3-.43,.19,w+.19,.24,.51);
        box(face,m.steel,0,y+height/3-.17,.17,w+.12,.17,.34);
      }
      box(face,m.buff,edge-.11,height/2,.24,.26,height,.49);
      box(face,m.ivory,0,height+.53,.1,w+.11,.49,.34);
      if (shape===wing && w>8) box(face,m.slate,0,3.29,.85,w+.25,.21,1.87);
    });
  }
  const crescent=local(longruiCrescent);
  g.extrude({points:crescent},-.46,10.2,m.slate.material);
  sides(crescent,(a,b,_,w)=>{
    const f=front(a,b);
    glazing(m.glass,f,.3,9.18,-w/2+.06,w/2-.06,.06,0,0,2,3);
    box(f,m.ivory,0,9.79,0,w+.12,.43,.35);
  });
  disc(center,m.ivory,8.62,13.14,.55,-1.8,3.7);
  disc(center,m.steel,8.23,13.51,.42,-1.8,3.7);
  disc(center,m.blue,7.89,13.75,.14,-1.8,3.7);
  for (let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    m.steel.strut(center(-1.8,13.9,3.7),center(-1.8+8.03*Math.cos(a),13.9,3.7+8.03*Math.sin(a)),.101);
  }
  disc(center,m.slate,1.03,13.94,.19,-1.8,3.7);
  // Paved forecourt and low circular basin, between the two driveways.
  disc(plaza,m.clay,9.84,.13,.06);
  disc(plaza,m.green,7.63,.23,.18);
  disc(plaza,m.steel,6.4,.46,.68);
  disc(plaza,m.ivory,6.46,.8,.13);
  disc(plaza,m.blue,6.1,.89,.1);
  disc(plaza,m.slate,2.86,1,.32);
  disc(plaza,m.buff,1.19,1.18,.22);
  disc(plaza,m.ivory,.71,1.39,.36);
  for (let i=0;i<18;i++) {
    const a=i*Math.PI/9;
    m.ivory.strut(plaza(7.65*Math.cos(a),.17,7.65*Math.sin(a)),plaza(9.8*Math.cos(a),.17,9.8*Math.sin(a)),.095);
  }
}

// Six-storey perimeter blocks on Longrui Road. Shop fascias stop at
// each pier. The upper floors follow the bend above the deep arcade.
function longruiBlock({m,g,footprint,city}: District, id: number, font: Font) {
  const north = id === longruiNorth;
  const plan = footprint(id), height=huabinNeighborHeights[id], base=4.68;
  const faceColor=north?m.ivory:m.sandstone, edge=north?m.chalk:m.sand;
  g.extrude({points:plan},-.42,base+.42,m.slate.material);
  g.extrude({points:plan},base,height-base,faceColor.material);
  g.extrude({points:plan},height,.16,north?m.clay.material:m.roof.material);
  const bands=north?[m.green,m.gold,m.steel,m.blue,m.green]:[m.rose,m.ivory,m.steel,m.blue,m.brick];
  // Painted lettering visible in February 2020 street photographs.
  const signs:Record<string,[string,Members,number]> = north
    ? {'10/0':['Fangyou.com',m.rose,.34],'8/0':['益丰',m.green,.39],'7/0':['来伊份',m.brick,.39],
      '7/3':['Joymax',m.steel,.35]}
    : {'2/3':['中海物业',m.rose,.39],'2/6':['CHLITINA',m.plum,.33]};
  sides(plan,(a,b,index,width)=>{
    const f=front(a,b), half=width/2;
    const {roadside,bays,step}=longruiBay(id,index,width);
    box(f,edge,0,height+.28,0,width+.16,.49,.26);
    box(f,edge,0,height-.18,.1,width+.23,.24,.49);
    if (roadside) {
      box(f,m.slate,0,4.24,.73,width+.08,1.31,1.64);
      box(f,m.chalk,0,4.87,.86,width+.13,.13,1.65);
      for (let i=0;i<bays;i++) {
        const l=i*step-half, u=l+step/2, opening=step-.38;
        const sign=signs[index+'/'+i];
        const fascia=sign?.[1] ?? bands[(index+Math.floor(i/2))%bands.length];
        const {width,depth,out}=longruiPier;
        box(f,edge,l+.03,1.96,out,width,3.67,depth);
        box(f,m.slate,l+.03,.43,out,width+.078,.51,depth+.068);
        box(f,fascia,u,4.14,1.62,step-.05,.83,.25);
        if (sign) printSign(g,f,font,sign[0],[u,4.13,1.769],Math.min(opening-.4,sign[0].length*.55),
          sign[2],city('opal-white'));
        if ((i+index)%3===1) {
          const n=(index*9+i)*4;
          sheet(m.shops,f,.21,3.65,l+.16,l+step-.16,.086,n*1.49,10.299,(n+4)*1.49,15.435);
        } else {
          glazing(m.doors,f,.21,3.65,l+.16,l+step-.16,.086,index*7+i,0,4);
          for (const dir of [-1,1]) box(f,m.steel,u+dir*.106,1.46,.25,.04,.79,.059);
          box(f,edge,u,.202,.46,opening*.6,.079,1.06);
        }
        for (const dir of [-1,0,1]) box(f,m.steel,u+dir*opening/4,1.93,.141,.054,3.46,.118);
        for (const y of [.25,2.74,3.6]) box(f,m.steel,u,y,.157,step-.14,.07,.14);
      }
    } else glazing(m.glass,f,.83,3.36,-half+.41,half-.41,.12,index,0,bays*3);
    for (let i=0;i<bays;i++) {
      const u=(i+.5)*step-half;
      const balcony = north ? i%2===0 : (index+i)%3===1;
      const span=step*(balcony?.89:.64);
      const out=balcony?.81:.104;
      if (balcony) box(f,edge,u,(height+base)/2,.34,span+.16,height-base,.79);
      for (let j=0;j<5;j++) {
        const y=base+j*2.98;
        glazing(m.window,f,y+.61,y+2.71,u-span/2,u+span/2,out,index*13+i,j,balcony?4:3);
        if (balcony) {
          sill(f,edge,u,y+.36,.71,span+.29,.32,.78);
          sheet(m.steel,f,y+1.18,y+1.24,u-span/2,u+span/2,1.11);
          for (const dir of [-1,0,1])
            sheet(m.steel,f,y+.51,y+1.24,u+dir*span*.44-.018,u+dir*span*.44+.018,1.115);
          if ((i+j)%3) sheet(m.blue,f,y+.58,y+.82,u-span/2,u+span/2,1.08);
        } else if (!north) {
          sheet(m.slate,f,y+.53,y+2.57,u+span/2+.056,u+step/2-.041,.132);
        }
      }
    }
    if (roadside) {
      box(f,edge,0,height+1.29,-4.28,Math.min(6,width-.36),2.24,3.7);
      box(f,m.roof,0,height+2.47,-4.28,Math.min(6.2,width-.24),.22,3.81);
    }
  });
}

function shopWalks({m,g,local,at,city}: District, canopy: ReturnType<typeof neighboringTrees>) {
  const road = at(longruiOrigin,longruiBearing);
  for (const [i,points] of longruiPaving.entries())
    g.extrude({points:local(points)},-.43,.593,city(i?'warm-grey-paving':'pale-pavers'));
  for (const [i,[u,v]] of longruiTrees.entries()) {
    const radius=2.35+(i%3)*.27;
    const p=road(u,.18,v);
    canopy.tree(p,7.25+(i%5)*.34,radius);
    canopy.plants.bush(p[0],.28,p[2],1.16,.61,i%3===0);
    box(road,m.green,u,.34,v,i%3===1?1.42:2.83,.48,1.24);
  }
  for(const [a,b,v] of longruiRails) {
    const n=Math.ceil((b-a)/2.9);
    box(road,m.steel,(a+b)/2,1.21,v,b-a,.069,.076);
    box(road,m.steel,(a+b)/2,.3,v,b-a,.05,.06);
    for (let i=0;i<=n;i++) {
      const u=a+(b-a)*i/n;
      box(road,m.steel,u,.7,v,.085,1.12,.085);
      if (i!==n) {
        const end=u+(b-a)/n;
        m.steel.strut(road(u,.37,v),road(end,1.11,v),.039,3);
        m.steel.strut(road(u,1.11,v),road(end,.37,v),.039,3);
      }
    }
  }
}

const longruiRoad: Point = [-4862,12484];

function towers(key: 'huabinYingtai' | 'huabinYingtaiMiddle' | 'huabinYingtaiEast' | 'huabinYingtaiNorth', rows: YingtaiTower[]): ShanghaiSite {
  const centre=rows[Math.floor(rows.length/2)], anchor: Point = [centre.x,centre.z];
  return {
    key, ways: huabinNeighborWays[key],
    build(lots, material) {
      const district = neighborhood(block(key,anchor,lots,material),anchor);
      for (const row of rows) tower(district,row);
      return district.finishGroup();
    },
  };
}
const longruiSites: ShanghaiSite[] = [
  towers('huabinYingtai',yingtaiFront),
  towers('huabinYingtaiMiddle',yingtaiMiddle),
  towers('huabinYingtaiEast',yingtaiEast),
  towers('huabinYingtaiNorth',yingtaiNorth),
  {
    key:'huabinLongruiShops', ways:huabinNeighborWays.huabinLongruiShops,
    build(lots,material,font) {
      const district=neighborhood(block('Longrui shops',longruiOrigin,lots,material),longruiOrigin);
      const canopy=neighboringTrees(material,font,'Longrui frontage trees');
      for (const id of huabinNeighborWays.huabinLongruiShops) longruiBlock(district,id,font);
      shopWalks(district,canopy);
      return district.finishGroup().add(...canopy.finish());
    },
  }, {
    key:'huabinLongrui', ways:huabinNeighborWays.huabinLongrui,
    build(lots,material,font) {
      const district=neighborhood(block('Longrui crossing',longruiRoad,lots,material),longruiRoad);
      const canopy=neighboringTrees(material,font,'Longrui school trees');
      schoolCampus(district,canopy);
      pavilion(district);
      return district.finishGroup().add(...canopy.finish());
    },
  },
];

const south: Point = [-5100,12609], west: Point = [-5271,12408];
export const huabinNeighborSites: ShanghaiSite[] = [...villaSites, ...baiseNorthSites, ...baiseSites, ...bocuiSites, ...longruiSites, {
  key: 'huabinHuaqinFront', ways: huabinNeighborWays.huabinHuaqinFront,
  build(lots, material) {
    const site = block('Huaqin north frontage', south, lots, material);
    juxinOffice(site,south,'east');
    return buildHuabinHomes(site, south, huaqinTowers, false);
  },
}, westBuildings('huabinWestBank'), westBuildings('huabinWestNorth'), westBuildings('huabinWestSouth'),
 juxinSite,juxinSouthSite,juxinGateSite,
 ...huabinNeighborGardens,
 ...yuannanTowerSites,
 ...yuannanWalkSites,
 ...yuannanParkSites,
 ...yuannanLaneSites,
 ...yuannanPrimarySites,
 ...yuannanOneSites,
 ...curveSites,curveRoad,curveShop,...pairSites,yuannanStop,...changqiaoSites,clinicRoad,
 ...firstLongchuanSites,
 ...baiseVergeSites,baiseStoreSite,
 firstStreet,
 firstKindergarten,
];

function westBuildings(key: 'huabinWestBank' | 'huabinWestNorth' | 'huabinWestSouth'): ShanghaiSite {
  const ways = huabinNeighborWays[key];
  return {
    key, ways,
    build(lots, material) {
      const group = neighborhood(block(key, west, lots, material), west);
      for (const way of ways) {
        if (westSouthRows.includes(way)) flats(group,way,false);
        else if (westNorthRows.includes(way)) flats(group,way,true);
        else if (lowBuildings.includes(way)) workshop(group,way);
        else if (way===pingfuSouth || way===pingfuNorth) pingfu(group,way);
        else office(group,way);
      }
      return group.finishGroup();
    },
  };
}
