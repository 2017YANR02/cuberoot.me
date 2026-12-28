import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ampireKit, east, ends, opening, sequence, type Ampire } from './space-bund-ampire-kit';
import { ampireFront } from './space-bund-ampire-front';
import { ampireTerrace } from './space-bund-ampire-terraces';
import { ampireCourtyard } from './space-bund-ampire-courtyard';

// 97 Yuanmingyuan Road. David Chipperfield Architects, ROCKBUND, east
// elevation (25 m scale) and site plan. Both levels of the gables and the
// fourth storey are missing from the three-storey OSM massing estimate.
// https://davidchipperfield.com/projects/rockbund-project
// The survey plan in the 2026 structural conservation account shows the
// splayed south wall, pair of polygonal bays and the stair facing the square.
// https://www.shobserver.com/sgh/detail?id=1718411
const ridge = -7.76;
const rise = 21.469;
const span = 11.996;
const depth = 18.45;

function ampireRoof(k: Ampire) {
  const { g, box, relief, wall, sash, m } = k;
  const roof = (z1: number, y1: number, z2:number, y2:number) => {
    const length = Math.hypot(z1-z2,y1-y2), angle = Math.atan2(y1-y2,z2-z1);
    const front = z1 === ridge;
    // Bed the tile ends inside the projecting firewalls. Taking them all
    // the way to the outer plane would expose a strip through the plaster.
    const run = span-(front?.065:.078);
    const eaves = front ? [[-run,-8.631],[-4.731,-2.317],[2.317,4.731],[8.631,run]] : [[-run,run]];
    if (front) {
      // Cut the three dormers into the roof in slope coordinates so the
      // eaves can never cross the attic fanlight or the gable soffits.
      const points: Point[] = [];
      eaves.forEach(([a,b], i) => {
        points.push([a,0],[b,0]);
        if (i+1 < eaves.length) {
          const cut = i===1 ? 2.476 : .539;
          points.push([b,cut],[eaves[i+1][0],cut]);
        }
      });
      points.push([run,length],[-run,length]);
      const outline = new THREE.Shape(points.map(([x,u])=>new THREE.Vector2(x,u)));
      const pitch = new THREE.ExtrudeGeometry(outline,{depth:.156,bevelEnabled:false})
        .translate(0,0,-.078).rotateX(angle-Math.PI/2);
      g.add(pitch,m.slate,[0,y2,z2]);
    } else {
      const pitch = new THREE.BoxGeometry(2*run,.156,length).rotateX(angle);
      g.add(pitch,m.slate,[0,(y1+y2)/2,(z1+z2)/2]);
    }
    // Two rows of tile caps at the gutter. The remaining courses are
    // resolved by the shared roof finish at the slope's true inclination.
    for (const [a,b] of eaves) for (const i of [0,1]) {
      const p=(.136+.189*i)/length, t=front?1-p:p;
      g.add(new THREE.BoxGeometry(b-a-.027,.052,.119).rotateX(angle),m.shade,
        [(a+b)/2,y1+(y2-y1)*t+.097,z1+(z2-z1)*t]);
    }
  };
  roof(ridge,rise,.338,16.289);
  roof(-18.814,16.231,ridge,rise);
  g.add(new THREE.CylinderGeometry(.142,.142,23.952,12).rotateZ(Math.PI/2),m.shade,[0,rise+.022,ridge]);
  for (const i of sequence(33))
    g.add(new THREE.CylinderGeometry(.153,.156,.054,10).rotateZ(Math.PI/2),m.slate,
      [(i-16)*.71,rise+.021,ridge]);

  for (const side of ends) {
    const f = localFace(side*span,0,-side*Math.PI/2);
    const entry = opening(side*3.79,13.524,1.212,3.116,.084,.298);
    const landing = opening(side*12.892,14.132,1.293,1.692,.098,.276);
    const top: Point[]=[[0,17.445],[-side*ridge,22.445],[side*depth,16.749]];
    const triangle:Point[]=[[0,13.198],[side*depth,13.198],...top.slice().reverse()];
    wall(f,triangle,[entry,landing],side>0?m.brick:m.stone);
    // Retain the party walls. Only the doorways from the eastern
    // suites into the two circular end rooms pierce their thickness.
    const rect = (a: number,b: number,y: number,top: number) =>
      [[a,y],[b,y],[b,top],[a,top]].map(([u,v]) => new THREE.Vector2(side*u,v));
    const partition = new THREE.Shape(rect(.084,depth-.084,-.048,13.21));
    for (const base of side>0 ? [.36,4.875] : [.36])
      partition.holes.push(new THREE.Path(rect(2.396,3.964,base,base+3.313)));
    const reveal = new THREE.ExtrudeGeometry(partition,{depth:.304,bevelEnabled:false});
    onFace(g,f,reveal.translate(0,0,-.304),m.brick);
    sash(f,entry,side===1?m.amber:m.blue,2,0);
    sash(f,landing,m.blue);
    box(f,side*3.79,13.465,.046,1.428,.109,.628,m.step);
    box(f,side*3.79,16.697,.066,1.486,.147,.329,m.clay);
    box(f,side*12.892,14.091,-.014,1.482,.066,.489,m.grey);
    // The paired firewalls stand proud of both slopes. The longer west
    // return slopes down to the gutter over the rear facade.
    relief(f,[[0,16.154],[-side*ridge,rise-.13],[side*depth,16.092],...top.slice().reverse()],
      -.317,.301,side===1?m.russet:m.stone);
    for (const [y,w,h,over,mat] of [[-.113,.407,.2,.029,m.grey],[0,.451,.113,.064,m.cream]] as const) {
      const edge=(offset:number) => top.map(([u,v],i):Point=>[u+side*(i-1)*over,v+y+offset]);
      relief(f,[...edge(h/2),...edge(-h/2).reverse()],-.129-w/2,w,mat);
    }
    box(f,-side*ridge,22.425,-.129,.29,.154,.458,m.cream);
    for (const i of sequence(3)) {
      for (const s of ends) {
        const u=-side*ridge+s*(1.008+i*.931);
        const y=20.683-i*.614;
        box(f,u,y,.013,.317,.261,.062,m.stone);
        box(f,u,y,.049,.148,.105,.043,m.shade);
      }
    }
    const vent = -side*ridge;
    g.add(new THREE.CylinderGeometry(.324,.318,.102,16).rotateZ(Math.PI/2),m.grey,f(vent,19.163,.046));
    for (const i of sequence(5))
      box(f,vent,19.163+(i-2)*.102,.108,.48-.032*(i-2)**2,.041,.067,m.dark);
    // Rear flue with a slatted bronze cowl, visible from the museum.
    const x=side*10.302;
    box(east,x,18.638,-14.461,1.077,3.267,.92,m.russet);
    box(east,x,20.221,-14.461,1.189,.171,1.064,m.grey);
    for (const i of sequence(8))
      box(east,x,20.362+i*.087,-14.461,1.02,.046,.91,m.dark);
    box(east,x,20.649,-14.461,.961,.676,.806,m.shade);
    box(east,x,21.066,-14.461,1.122,.094,1.003,m.dark);

    // A short cross-gable rises over the fourth floor on either side of
    // the oriel. Its slate cheeks die into the main roof pitch.
    for (const t of ends) {
      const roofPanel = new THREE.BoxGeometry(2.721,.114,3.49)
        .rotateZ(-t*Math.atan2(1.87,1.972));
      g.add(roofPanel,m.slate,[side*6.681+t*.98,17.245,-1.467]);
    }
    const cheek=localFace(side*2.321,0,-side*Math.PI/2);
    relief(cheek,[[side*.014,16.276],[side*1.855,16.276],[side*1.855,19.51],[side*.014,19.51]],-.109,.141,m.russet);
  }
  box(east,0,18.279,-1.793,4.635,2.437,.142,m.brick);
  box(east,0,19.529,-.993,4.873,.183,1.899,m.grey);
  box(east,0,19.667,-1.094,4.971,.105,1.568,m.dark);
  box(east,0,19.74,-1.082,4.91,.056,2.116,m.copper);
}

export function ampireBund(lots: Lot, material: MaterialFactory, font: Font) {
  // Keep the east wall bearing from way/380339971. OSM joins the adjacent
  // apartment at 1130.9. On the dimensioned elevation this corner actually
  // lies 6.2 m farther north, with a narrow lane beyond the round bay.
  const [,a,b]=lots.get('way/380339971')!.points;
  const angle = Math.atan2(b[1]-a[1],a[0]-b[0]);
  const midZ = 1124.7+18.42*Math.sin(angle);
  const midX = a[0]+(midZ-a[1])*(b[0]-a[0])/(b[1]-a[1]);
  const site = block('Ampire and Co Building', [midX,midZ], lots, material);
  const k = ampireKit(site,font);
  site.g.group.position.y = -.44;
  ampireFront(k);
  for (const s of ends) ampireTerrace(k,s);
  ampireCourtyard(k);
  ampireRoof(k);
  // Floor plates close the raised thresholds without flattening the deep
  // shop windows. The local x axis points north along the pedestrian street.
  for (const y of [.084,13.312])
    k.box(east,0,y,-9.413,23.772,.143,17.302,k.m.shade);
  // The central landing windows on the west wall look into the stair.
  // Recess only the back of the two floor plates crossing those windows.
  const well: Point[] = [[-11.886,-.762],[11.886,-.762],[11.886,-18.064],
    [2.286,-18.064],[2.286,-11.37],[-2.286,-11.37],[-2.286,-18.064],[-11.886,-18.064]];
  for (const y of [4.814,9.328]) site.g.extrude({points:well},y-.0715,.143,k.m.shade);
  const group = site.group();
  for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry>[])
    mesh.geometry.rotateY(angle);
  return group;
}
