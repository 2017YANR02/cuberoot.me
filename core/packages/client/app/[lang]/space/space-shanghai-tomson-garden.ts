import * as THREE from 'three';
import { block, corners, front, length, localFace, panel, planPoint, roundedPlan, scaled, sides, wall, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory, ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { plantMaterial } from './space-shanghai-planting';
import { tomsonRotunda } from './space-shanghai-tomson-rotunda';
import { tomsonLandscape } from './space-shanghai-tomson-landscape';
import { path } from './space-shanghai-plaza';
import { member, railing } from './space-shanghai-walkway';

export const TOMSON_PODIUM_IDS=['way/964405396','way/964405397','way/964405398','way/964405399','way/964405400'];

// Fit the lobby centre to the nine points of the east arc. Coordinates of
// garden features below are metres on the long axis of the illustrated plan.
// The mapped towers, pool and walks override features in the early brochure.
function courtyard(polygons:ShanghaiPolygon[], material:MaterialFactory){
  const anchor:Point=[-215.336,2000.412];
  const site=block('Tomson Riviera podium and garden',anchor,new Map(polygons.map(p=>[p.id,p])),material);
  const {g,finish}=site;
  const local=localFace(0,0,.770241);
  const pt=(u:number,v:number)=>planPoint(local,u,v);
  const plan=(points:Plan)=>points.map(([x,z])=>pt(x,z));
  const rel=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
  const circle=(centre:Point,r:number,n=48)=>roundedPlan(localFace(...centre,.770241),r,r,2,n);
  const box=(x:number,z:number,y:number,w:number,d:number,h:number,m:THREE.Material)=>
    panel(g,local,[w,h,d],[x,y+h/2,z],m);
  const disc=([x,z]:Point,y:number,r:number,h:number,m:THREE.Material,n=36,base=r)=>
    g.add(new THREE.CylinderGeometry(r,base,h,n),m,[x,y+h/2,z]);
  const ring=(centre:Point,y:number,r:number,width:number,h:number,m:THREE.Material,n=48)=>
    g.extrude({points:circle(centre,r,n),holes:[circle(centre,r-width,n)]},y,h,m);
  const slab=(points:Plan,y:number,h:number,m:THREE.Material,holes?:Plan[])=>
    g.extrude({points:corners(points),holes},y,h,m);
  return {
    ...site,local,pt,plan,rel,circle,box,disc,ring,slab,
    limestone:exteriorFinish(finish('Cream limestone',0xe6d5b9,.07,.58,.072),'ashlar'),
    marble:exteriorFinish(finish('Travertine',0xb79c76,.16,.294,.008),'marble'),
    drive:exteriorFinish(finish('Banded drive',0xbb9e87,.091,.661,.006),'court'),
    pale:finish('Ivory marble',0xf3e5d1,.149,.286,.116),
    shadow:finish('Honed plinth',0x413a35,.119,.406,.01),
    bronze:finish('Bronze',0x7a5638,.652,.27,.048),
    gold:finish('Brass',0xd2a763,.694,.235,.076),
    light:finish('Downlights',0xffdfa5,.157,.284,2.89),
    glass:architecturalGlass(finish('Clear panes',0x98afba,.265,.184,.001)),
    water:reflectivePool(finish('Jet pool',0x3a7067,.458,.17,.001)),
    windows:curtain(finish('Bronze glass',0x4d5a5c,.384,.221,.001),'foyer'),
    grass:finish('Roof turf',0x536c42,.018,.865,.03),
    hedge:finish('Boxwood',0x304827,.038,.847,.035),
    bark:finish('Bark',0x675446,0,.881),
    leaves:plantMaterial(finish('Crown foliage',0xf9fcfa,0,.901,.014)),
    petals:finish('Scarlet flowers',0xbd3348,.06,.718,.097),
  };
}
export type TomsonCourt=ReturnType<typeof courtyard>;

function clubhouses(site:TomsonCourt,polygons:ShanghaiPolygon[]){
  const {g,pt,plan,slab,box,disc,ring,windows,outline,grass,limestone,pale,bronze,light,shadow,glass,gold}=site;
  for(const [id,h] of [[396,7.44],[397,4.97],[399,5.42],[400,3.72]]){
    if(!polygons.some(p=>p.id==='way/'+(964405000+id))) continue;
    const edges=outline(964405000+id);
    const focus=edges.reduce<Point>((p,[x,z])=>[p[0]+x/edges.length,p[1]+z/edges.length],[0,0]);
    slab(edges,.093,.583,shadow);
    slab(edges,.595,.39,limestone);
    wall(g,edges,.837,h-.34,windows);
    if(id===396) slab(scaled(edges,1.016,focus),3.546,.342,limestone);
    slab(scaled(edges,1.013,focus),h-.567,.592,limestone);
    slab(scaled(edges,1.039,focus),h-.328,.171,bronze);
    slab(scaled(edges,.956,focus),h+.014,.121,id===399?grass:shadow);
    sides(edges,(a,b,i,w)=>{
      const face=front(a,b);
      const n=Math.ceil(w/3.246);
      for(let j=0;j<n;j++){
        const u=w*(.5-j/n);
        if(w>=1.34||i%3===0){
          panel(g,face,[.458,h,.557],[u,h/2,.057],limestone);
          panel(g,face,[.512,.821,.635],[u,.55,.081],pale);
          panel(g,face,[.638,.28,.72],[u,h-.661,.098],bronze);
          panel(g,face,[.158,.48,.123],[u,2.441,.369],light);
        }
        panel(g,face,[.111,h-.96,.146],[u-w/n*.5,h*.5,.058],bronze);
      }
      panel(g,face,[w,.097,.283],[0,3.374,.047],gold);
      panel(g,face,[w,.051,.142],[0,h-.395,.246],light);
    });
  }
  if(!polygons.some(p=>p.id==='way/964405399')) return;
  const terrace=plan([[28.41,39.44],[32.44,39.52],[32.826,48.86],[43.171,48.768],
    [43.284,50.276],[67.61,50.941],[76.802,40.927]]);
  railing(g,bronze,terrace.map(([x,z])=>[x,5.55,z]),1.09,1.49,glass);
  box(38.963,36.664,5.544,8.95,9.55,.268,limestone);
  box(38.963,36.664,5.77,8.35,9.16,.211,bronze);
  for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){
    box(38.963+i*1.584,36.664+j*1.702,5.964,1.52,1.646,.094,windows);
  }
  const o=pt(48.366,36.327);
  ring(o,5.51,2.831,.399,.457,pale);
  disc(o,5.864,2.459,.352,gold,36,2.693);
  disc(o,6.141,1.057,.465,windows,36,2.492);
  disc(o,6.552,1.157,.163,bronze);
  for(let i=0;i<13;i++){
    const x=47.939+i*1.763;
    box(x,44.771,5.576,.137,8.413,.079,limestone);
  }
}

// A covered crossing follows the mapped walkway. Each terminal bay stops
// against the lobby edge, the C/D porticos or the circular drop-off.
function arcade(site:TomsonCourt,roads:ShanghaiRoad[]){
  const {g,rel,pt,bronze,pale,drive,limestone,glass,gold,light}=site;
  const road=roads.find(r=>r.id===964405406);
  const axis:Plan=road?road.points.map(rel).reverse():site.plan([[9.88,-1.94],[24.16,-1.72],[40.6,.72],[56.67,3.94],[112.91,16.67]]);
  path(g,axis,4.514,.192,drive,{curb:pale,rail:.067});
  const arms:Plan[]=[axis.slice(0,-1).concat([pt(92.5,12.05),pt(106.77,15.28),pt(109.949,16.02)]),
    [pt(92.9,10.344),pt(94.55,3)], [pt(107.34,17.037),pt(111.7,30.96)]];
  const posts:Plan=[];
  for(const [branch,row] of arms.entries()){
    if(branch)path(g,row,3.162,.184,drive,{curb:pale,rail:.057});
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i],face=front(a,b);
      const n=Math.max(1,Math.round(length(a,b)/4.276)), span=length(a,b)/n;
      const at=(j:number)=>(n*.5-j)*span;
      for(let j=0;j<n;j++){
        const u=at(j+.5);
        // Bronze channels, transparent sloping lights and short brackets.
        for(const side of [-1,1]){
          panel(g,face,[span+.018,.247,.173],[u,3.958,1.445*side],bronze);
          panel(g,face,[span+.018,.073,.077],[u,3.847,1.512*side],gold);
          for(const v of [0,.5]) {
            const x=at(j+v);
            member(g,bronze,face(x,4.096,1.562*side),face(x,4.422,0),.106,.132);
            const pane=new THREE.BoxGeometry(span*.5-.04,.044,1.57);
            pane.rotateX(.206*side).translate(x-span*.25,4.264,.78*side);
            const points=pane.getAttribute('position');
            for(let k=0;k<points.count;k++) points.setXYZ(k,...face(points.getX(k),points.getY(k),points.getZ(k)));
            pane.computeVertexNormals();
            g.add(pane,glass);
          }
        }
        panel(g,face,[span+.017,.15,.201],[u,4.386,0],bronze);
      }
      for(let j=0;j<=n;j++){
        const u=at(j);
        if(j===n&&i<row.length-1)continue;
        panel(g,face,[.133,.144,3.231],[u,3.957,0],gold);
        panel(g,face,[.326,.067,.326],[u,3.859,0],light);
        for(const side of [-1,1]){
          const pos=planPoint(face,u,1.372*side);
          if(posts.some(p=>length(p,pos)<1.053))continue;
          posts.push(pos);
          panel(g,face,[.23,3.827,.228],[u,2.042,1.372*side],limestone);
          panel(g,face,[.295,.57,.295],[u,.484,1.372*side],bronze);
          member(g,gold,face(u,3.372,1.372*side),face(u,3.932,.8*side),.075);
        }
      }
    }
  }
}

export function tomsonGrounds(polygons:ShanghaiPolygon[],material:MaterialFactory,roads:ShanghaiRoad[]){
  if(!polygons.some(p=>p.kind==='building'&&TOMSON_PODIUM_IDS.includes(p.id)))return null;
  const site=courtyard(polygons,material);
  site.g.group.userData.reconstruction='Mapped podium, pond and walks. Dome and landscape inferred from Tomson reports and public photographs.';
  clubhouses(site,polygons);
  if(polygons.some(p=>p.id==='way/964405398')){
    tomsonRotunda(site);
    arcade(site,roads);
    tomsonLandscape(site,polygons,roads);
  }
  return site.group();
}
