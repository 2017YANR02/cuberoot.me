import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { broadwayHeading } from './space-bund-broadway-cladding';
import { podium, plinth } from './space-bund-broadway-entrance';
import { crown, drums } from './space-bund-broadway-crown';
import { podiumRoof } from './space-bund-broadway-roof';
import { landing, projector, shoulderRail } from './space-bund-broadway-ledges';
import { terrace } from './space-bund-broadway-terrace';
import { house, cladding, opening, mirrored, storey, storeys, sides, elbow, backset, turretX,
  type Bay, type House } from './space-bund-broadway-wall';

export { broadwayCladding, broadwayRole } from './space-bund-broadway-cladding';

// Registered against way/488961017 (base) and way/744512992 (upper X).
// The centre and all four diagonals stay fixed through the setbacks. Each
// two-storey cut moves only the terminal face, not the whole floor plate.
const cuts = [
  {from:4,to:10,run:6.93},
  {from:11,to:12,run:5.15},
  {from:13,to:14,run:3.37},
  {from:15,to:16,run:1.59},
];
const corners = [[1,-1],[1,1],[-1,1],[-1,-1]];
function wing(east: number, south: number, run: number): Plan {
  return [
    [east*elbow,south*backset], [east*(elbow+run),south*(backset+run)],
    [east*(turretX+run),south*(.39+run)], [east*turretX,south*.39],
  ];
}

function roof(h: House, to: number, plan: Plan) {
  const top = new THREE.ShapeGeometry(shanghaiShape({points:plan})).rotateX(-Math.PI/2);
  h.g.add(top,h.copper,[0,storey(to),0]);
}

function parapet(h: House, f: Face, w: number, y: number, height: number) {
  const {g,brick,ledge,bronze} = h;
  panel(g,f,[w,height,.238],[0,y+height/2,-.117],brick);
  panel(g,f,[w+.066,.068,.297],[0,y+height+.03,-.115],ledge);
  panel(g,f,[w,.04,.065],[0,y+height-.095,.021],bronze);
}

function tip(h: House, f: Face, w: number, from: number, to: number, isTerrace: boolean) {
  const {g,brick,ledge} = h;
  if (from===4) plinth(h,f,w);
  const bays: Bay[] = [[-3.83,2.03,3],[0,1.04,2],[3.83,2.03,3]];
  const start=from===4 ? 2 : from;
  const bottom=storey(start-1), top=storey(to), height=top-bottom;
  storeys(h,f,w,start,to,bays,'pier');
  for (const s of sides) {
    panel(g,f,[1.53,height+.395,.287],[s*1.44,(top+bottom)/2+.197,.118],brick);
    panel(g,f,[.175,height+.444,.13],[s*.684,(top+bottom)/2+.222,.272],brick);
    panel(g,f,[.096,height,.235],[s*2.24,(top+bottom)/2,.07],ledge);
    panel(g,f,[1.71,.093,.385],[s*1.399,top+.405,.149],ledge);
    if (to===16 && !isTerrace) projector(h,f,s*3.26,top,-.67);
  }
  parapet(h,f,w,top,isTerrace ? .16 : .625);
}

function wingWindows(run: number, dir: number): Bay[] {
  const w=run*Math.SQRT2;
  const stations: Bay[] = run>6 ? [[1.14,1.27,2],[4.12,2.62,4],[8.06,2.53,4]]
    : run>5 ? [[1.14,1.27,2],[4.73,2.58,4]]
    : run>3 ? [[.975,1.13,2],[3.375,2.10,3]]
    : [[w/2,1.14,2]];
  return stations.map(([u,v,n]): Bay => [dir*(u-w/2),v,n]).sort((a,b) => a[0]-b[0]);
}

function wings(h: House) {
  const podiumPlan: Plan=[];
  for (const [i,{from,to,run}] of cuts.entries()) {
    const upper: Plan=[];
    for (const [e,s] of corners) {
      const dir=e*s, points=wing(e,s,run);
      const [a,b,c,d]=points;
      const order=dir>0 ? points.slice().reverse() : points;
      const face=(p: Point,q: Point) => dir>0 ? front(q,p) : front(p,q);
      upper.push(...order);
      if (from===4) podiumPlan.push(...order.slice(1,3));
      const river=face(a,b), end=face(b,c), street=face(c,d);
      const width=length(a,b), span=length(b,c);
      const open=to===16 && e===1 && s===1;
      tip(h,end,span,from,to,open);
      const next=cuts[i+1];
      if (next) landing(h,end,span,storey(to),(run-next.run)*Math.SQRT2);
      storeys(h,river,width,from,to,wingWindows(run,dir));
      storeys(h,street,width,from,to,wingWindows(run,-dir));
      if (to===16) {
        for (const side of [river,street]) parapet(h,side,width,storey(to),open ? .16 : .65);
        if (open) terrace(h,end,span,river,street,width);
      }
      for (const side of [river,street]) {
        const u=(side===river?dir:-dir)*(width/2-.115);
        panel(h.g,side,[.23,storey(to)-storey(from-1),.116],
          [u,(storey(to)+storey(from-1))/2,.04],h.brick);
      }
    }
    roof(h,to,upper);
  }
  roof(h,3,podiumPlan);
  for (const sign of sides) {
    const f=localFace(sign*turretX,0,-sign*Math.PI/2);
    cladding(h,f,h.brick,-.39,.39,storey(3),storey(16));
    panel(h.g,f,[.16,storey(16)-storey(3),.158],[0,(storey(16)+storey(3))/2,.08],h.copper);
  }
}

function shaft(h: House) {
  const {g,brick,ledge,bronze}=h;
  const base=storey(3), high=storey(19);
  for (const s of sides) {
    const f=localFace(0,s*backset,s===1?0:Math.PI);
    const bays=mirrored([[.686,1.071,2],[4.785,1.071,2],[6.157,1.071,2]]);
    storeys(h,f,16.2,4,19,bays,'shaft');
    for (const dir of sides) {
      for (const [u,w,d] of [[2.742,2.542,.294],[7.612,.976,.224],[5.472,.16,.131],[.076,.129,.128]]) {
        panel(g,f,[w,high-base,d+.033],[u*dir,(base+high)/2,(d-.033)/2],brick);
      }
      for (const u of [1.47,4.02,7.092]) {
        panel(g,f,[.089,high-base,.343],[u*dir,(base+high)/2,.154],ledge);
        panel(g,f,[.046,high-base,.12],[(u-.07)*dir,(base+high)/2,.084],bronze);
      }
      const flank=localFace(s*dir*14.2,s*backset,s===1?0:Math.PI);
      const rooms: Bay[]=[[2.15,2.59,4],[6.81,2.62,4],[10.71,1.189,2]];
      const sequence=rooms.map(([x,w,n]): Bay => [dir*(x-6.1),w,n]).sort((a,b)=>a[0]-b[0]);
      storeys(h,flank,12.2,4,17,sequence);
      const shoulder=localFace(s*dir*10.525,s*backset,s===1?0:Math.PI);
      storeys(h,shoulder,4.85,18,18,[[-dir*.275,2.59,4]]);
      parapet(h,shoulder,4.85,storey(18),.575);
      const deck=localFace(s*dir*16.625,s*backset,s===1?0:Math.PI);
      parapet(h,deck,7.35,storey(17),.634);
      shoulderRail(h,deck,7.35,storey(17));
      for (const u of [-2.56,1.68]) projector(h,deck,u,storey(17),-.722);
    }
    const side = (x: number) => localFace(x*s,0,-s*Math.PI/2);
    const returnWall=side(elbow);
    for (const dir of sides) {
      const wall=localFace(s*elbow,s*dir*5.87,-s*Math.PI/2);
      const y=storey(16), top=storey(17);
      cladding(h,wall,brick,-2.87,-1.21,y,top);
      cladding(h,wall,brick,1.21,2.87,y,top);
      cladding(h,wall,brick,-1.21,1.21,y+2.63,top);
      opening(h,wall,[0,2.42,2],y,y+2.63,17,'hall');
      panel(g,wall,[2.778,.106,.229],[0,y+2.678,.014],ledge);
      panel(g,wall,[2.557,.064,.394],[0,y+.019,-.123],h.copper);
      for (const turn of sides) {
        panel(g,wall,[.068,2.55,.151],[turn*1.128,y+1.286,-.228],bronze);
        panel(g,wall,[.204,.528,.113],[turn*1.539,y+1.945,.035],bronze);
        panel(g,wall,[.131,.423,.1],[turn*1.539,y+1.945,.094],h.lamp);
        panel(g,wall,[.042,.594,.105],[turn*.132,y+1.19,.079],h.steel);
        for (const grip of [.916,1.464]) {
          panel(g,wall,[.045,.046,.427],[turn*.132,y+grip,-.105],h.steel);
        }
      }
    }
    cladding(h,returnWall,brick,-3,3,storey(16),storey(17));
    storeys(h,side(12.95),2*backset,18,18,mirrored([[1.875,2.29,3],[6.1,2.36,3]]));
    storeys(h,side(8.1),2*backset,19,19,mirrored([[1.896,2.16,3],[6.16,2.24,3]]));
    parapet(h,side(12.95),2*backset,storey(18),.575);
  }
  for (const [n,w] of [[17,elbow],[18,12.95],[19,8.1]]) {
    roof(h,n,[[-w,-backset],[w,-backset],[w,backset],[-w,backset]]);
  }
}

export function broadway(lots: Lot, material: MaterialFactory, font: Font) {
  const h=house(lots,material);
  podium(h,font);
  shaft(h);
  wings(h);
  podiumRoof(h);
  drums(h);
  crown(h);
  h.quads.flush(h);
  const group=h.group();
  for (const mesh of group.children as THREE.Mesh[]) {
    mesh.geometry.rotateY(-broadwayHeading);
    if (mesh.material===h.glass) mesh.castShadow=false;
  }
  return group;
}
