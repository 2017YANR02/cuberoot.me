import * as THREE from 'three';
import { front, planPoint, scaled, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type CityGeometry } from './space-shanghai-geometry';
import type { MuseumKit } from './space-shanghai-map';
import plan from './space-shanghai-map-plan.json';
import { tree } from './space-shanghai-planting';
import { pavedLot } from './space-shanghai-plaza';
import { member, railing } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

function gardenWalk(g: CityGeometry, kit: MuseumKit) {
  // The museum's upper door and the landing on the river promenade have
  // different datums. Maintain a continuous bearing and a level crossfall.
  function deck(points: Plan, low: number, high: number, material: THREE.Material) {
    const geo=new THREE.ExtrudeGeometry(shanghaiShape({points}),{depth:high-low,bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    const p=geo.getAttribute('position');
    for(let j=0;j<p.count;j++){
      p.setY(j,p.getY(j)+low+.66*THREE.MathUtils.clamp((p.getZ(j)-30.24)/27.934,0,1));
    }
    geo.computeVertexNormals();
    g.add(geo,material);
  }
  deck(plan.span as Plan,5.98,6.7,kit.pearl);
  for(const side of plan.parapets as Plan[])deck(side,6.697,7.8,kit.pearl);
  deck(plan.trough as Plan,7.16,7.47,kit.chalk);
  deck(plan.trough as Plan,7.468,7.628,kit.green);
  const [a,b]=plan.trough as Plan;
  for(let i=0;i<48;i++){
    const t=(i+.5)/48;
    const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
    g.add(new THREE.IcosahedronGeometry(.185).scale(1.32,.85,1),
      i%7<2?kit.redFlowers:i%7<4?kit.marigold:kit.green,[x-.116,7.618+t*.66,z-.086]);
  }
}

function northStair(g: CityGeometry, kit: MuseumKit) {
  const z=-31.47, rise=6.7/42,run=.302;
  const stations: Point[]=[[-45.7,0]];
  for(let n=0;n<3;n++){
    const x=-45.7+5.688*n;
    const h=rise*14*(n+1);
    for(let i=0;i<14;i++){
      const y=rise*(14*n+i+1),u=x+i*run;
      g.box([run,.367,4.364],[u+run/2,y-.1835,z],kit.chalk);
      g.box([.043,.024,4.274],[u+.0215,y+.008,z],kit.steel);
    }
    const u=x+14*run,w=n===2?.546:1.46;
    g.box([w,.367,5.1],[u+w/2,h-.1835,z],kit.pearl);
    stations.push([u,h],[u+w,h]);
    if(n<2)g.box([.827,h,3.62],[u+w/2,h/2,z],kit.pearl);
  }
  for(const dz of [-2.4,2.4]){
    const points:Vec3[]=stations.map(([x,y])=>[x,y,z+dz]);
    for(let i=0;i<points.length-1;i++)member(g,kit.pearl,points[i],points[i+1],.37,.409);
    railing(g,kit.bronze,points,1.077,1.528,kit.clear);
  }
}

function eastCourt(g: CityGeometry, p: Plan, kit: MuseumKit) {
  const f=front(p[13],p[12]);
  // The road between the fountain court and the east facade remains open.
  const edge: Plan = [[-11.742,23.1],[13.572,23.1],[15.79,32.8],[14.5,44.679],
    [16.74,51.863],[9.87,52.335],[-2.31,56.52],[-12.193,63.395],[-15.85,45.13],[-14.25,30.32]];
  pavedLot(g,edge.map(([x,d])=>planPoint(f,x,d)),kit.outside,.073);
  const at=(y:number)=>f(.765,y,36.912);
  g.add(new THREE.CylinderGeometry(7.384,7.399,.528,80),kit.pearl,at(.327));
  g.add(new THREE.CylinderGeometry(7.451,7.451,.087,80),kit.chalk,at(.567));
  g.add(new THREE.CylinderGeometry(6.935,6.935,.017,80),kit.water,at(.622));
  for(const r of [2.427,4.322,6.356]){
    const n=Math.round(3*r);
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      const v=f(.765+r*Math.cos(a),.692,36.912+r*Math.sin(a));
      g.add(new THREE.CylinderGeometry(.102,.14,.129,8),kit.steel,v);
      g.add(new THREE.CylinderGeometry(.079,.079,.054,8),kit.lamps,[v[0],.751,v[2]]);
    }
  }
  const pole=f(2.523,.624,36.77), mast=f(6.049,12.947,36.77);
  member(g,kit.pearl,pole,mast,.276,.276,true);
  for(const s of [-1,1]){
    const lawn:Plan=[[14.8,24.1],[21.11,24.1],[21.473,49.11],[16.31,47.982],[16.54,31.929]];
    g.extrude({points:lawn.map(([x,d])=>planPoint(f,s*x,d))},.035,.379,kit.green);
    for(let i=0;i<5;i++){
      const u=s*(17.814+.693*Math.sin(i*20.51));
      const v=f(u,.274,25.728+i*5.414);
      tree(g,v,4.98+1.33*Math.cos(i*2.853+s),1.687+.361*Math.sin(i),kit.dark,kit.leaves);
    }
  }
  for(const u of [-25.763,-19.213,-13.663,23.43,29.84]){
    const v=f(u,.07,12.293);
    tree(g,v,5.2+.816*Math.sin(u),2.07,kit.dark,kit.leaves);
  }
}

export function museumYards(g: CityGeometry, p: Plan, kit: MuseumKit) {
  pavedLot(g,[[-72,-18],[-2,-53],[25,-67],[79,25],[9,62],[-4,69],[-44,68],[-65,42],[-71,25],[-73,7]],
    kit.outside,.062);
  (plan.garden as Plan[]).forEach((points,i)=>{
    const solid=i<3||i>=13;
    const red=i===3||(i>=6&&i<=8);
    const centre=points.reduce<Point>((c,[x,z])=>[c[0]+x/points.length,c[1]+z/points.length],[0,0]);
    g.extrude({points},.064,.173,kit.chalk);
    g.extrude({points:scaled(points,.975,centre)},.218,.093,red?kit.redFlowers:kit.green);
    if(solid)return;
    g.extrude({points:scaled(points,red?.749:.583,centre)},.303,.037,red?kit.marigold:kit.redFlowers);
    g.extrude({points:scaled(points,red?.558:.269,centre)},.334,.034,red?kit.redFlowers:kit.marigold);
  });
  for(const [x,z,h] of [[-47.26,60.72,5.5],[-41.56,62.75,4.23],[-36.69,60.32,5.819],
    [-51.95,-34.19,3.635],[-60.67,-32.53,5.76],[-66.25,-32.12,4.18]]){
    tree(g,[x,.238,z],h,h*.371,kit.dark,kit.leaves);
  }
  northStair(g,kit);
  gardenWalk(g,kit);
  eastCourt(g,p,kit);
}
