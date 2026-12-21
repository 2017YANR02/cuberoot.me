import * as THREE from 'three';
import { between, corners, localFace, panel, ribbon, scaled, wall, type Plan, type Point } from './space-shanghai-block';
import { avenueTree } from './space-shanghai-avenue';
import { plantMaterial } from './space-shanghai-planting';
import { reflectivePool } from './space-shanghai-glass';
import { rotaryDoor } from './space-shanghai-tower-fittings';
import { up } from './space-shanghai-tower-layout';
import sceneData from './space-shanghai-tower-gardens.json';
import type { TowerKit } from './space-shanghai-tower-kit';
import type { Vec3 } from './space-state';

const { gardens, pool, rooms } = sceneData;

function indoorPlants(k: TowerKit) {
  const { g, finish }=k;
  const leaves=plantMaterial(finish('atrium sprays',0xffffff,0,.81,.02));
  const green=finish('date fronds',0x657a42,.012,.77,.161);
  const bark=finish('planter soil',0x52422b,.012,.791,.081);
  for (const q of gardens) {
    const pad=q.bench.xz as Plan;
    if (pad.length) {
      const [a,b]=q.bench.y;
      g.extrude({points:pad},q.y-.09,b-q.y+.09,k.stone);
      g.extrude({points:pad},b,.082,k.oak);
      const [x,z]=pad[0];
      for (let i=0;i<pad.length;i++) {
        const p=pad[i],v=pad[(i+1)%pad.length];
        const length=Math.hypot(p[0]-v[0],p[1]-v[1]);
        if (length<1.56 || Math.hypot(x-p[0],z-p[1])<.1) continue;
        k.cove.strut(up(p,a+.11),up(v,a+.11),.028);
      }
    }
    for (const v of q.fixtures) {
      const [lo,hi]=v.y, outline=v.xz as Plan;
      const center:Point=outline.reduce<Point>((p,v)=>[p[0]+v[0]/outline.length,p[1]+v[1]/outline.length],[0,0]);
      g.extrude({points:scaled(outline,.887,center)},lo-.086,hi-lo+.016,k.stone);
      g.extrude({points:outline},hi-.082,.084,v.plant.length ? k.porcelain : k.oak);
      if (!v.plant.length) continue;
      g.extrude({points:scaled(outline,.818,center)},hi,.021,bark);
      const [x,y,z]=v.plant, h=v.top-y, r=v.radius;
      if (!v.palm) {
        avenueTree(g,[x,y,z,h*.442,h*.558,r,r*.837,x+z,2],bark,leaves);
        continue;
      }
      g.add(new THREE.CylinderGeometry(.079,.106,h-.413,9),bark,[x,y+h*.5-.206,z]);
      for (let n=0; n<9; n++) g.add(new THREE.CylinderGeometry(.146,.115,.071,8),bark,[x,v.top-.493-.069*n,z]);
      for (let i=0;i<17;i++) {
        const line=(d:number)=>Array.from({length:13},(_,n):Vec3=>{
          const f=n/12, cut=n%2 ? .58 : 1;
          const t=i*2.397+x+d*(.013+.191*cut*Math.sin(f*2.94));
          const span=(f+.034+.059*d*d)*r*(1.117+.238*Math.cos(i*4.17));
          return [x+span*Math.cos(t),v.top-.473+.511*Math.sin(2.854*f)-.118*d*d-.072*i*f*f,z+span*Math.sin(t)];
        });
        const a=line(-1),b=line(0),c=line(1);
        ribbon(g,a,b,green); ribbon(g,b,c,green);
        ribbon(g,c,b,green); ribbon(g,b,a,green);
      }
    }
  }
}

function skyLobbies(k: TowerKit) {
  const { g, seal, bronze, skylight, cove, steel, coat }=k;
  for (const q of gardens) {
    const r=q.r, t=q.angle*Math.PI/180;
    const [x,z]=q.door;
    const [lo,hi]=q.doorY;
    const f=localFace(x,z,t-Math.PI/2);
    if (q.floor!==84) {
      rotaryDoor({g,seal,light:cove.material,bronze:bronze.material,glass:skylight,trim:steel.material},[x,z],lo,hi-lo,r,t);
    } else {
      panel(g,f,[r*2,hi-lo,.121],[0,(lo+hi)*.5,.151],skylight);
      for (const u of [-r,0,r]) panel(g,f,[.059,hi-lo,.163],[u,(lo+hi)*.5,.151],bronze.material);
    }
    const [a,b]=q.rails as Plan[];
    for (const line of [a,b]) {
      steel.chain(line.map(p=>up(p,q.railY)),.39,4,false,.255);
      cove.chain(line.map(p=>up(p,q.railY-.145)),.085,4,false,.039);
    }
    for (let i=0; i<a.length; i+=3) steel.strut(up(a[i],q.railY),up(b[i],q.railY),.11,4,.17);
    for (let i=1; i<a.length; i+=2) {
      for (const f of [.227,.773]) {
        const p=between(a[i],b[i],f);
        g.add(new THREE.CylinderGeometry(.088,.075,.081,8),cove.material,up(p,q.railY-.109));
      }
    }
    if (q.floor===101) {
      const front=localFace(x,z,t-Math.PI/2);
      for (const side of [-1,1]) {
        panel(g,front,[3.01,.438,.85],[side*4.13,lo+.224,1.319],coat);
        panel(g,front,[2.92,.149,.777],[side*4.13,lo+.476,1.319],k.leather);
      }
    }
  }
  indoorPlants(k);
}

function hotelPool(k: TowerKit) {
  const {g}=k;
  const porcelain=k.finish('pool mosaic',0x458191,.217,.331,.19);
  const water=reflectivePool(k.finish('pool surface',0x4991a1,.362,.211,.001));
  for (const [q,m] of [[pool.bowl,porcelain],[pool.water,water],[pool.deck,k.oak]] as const) {
    const base=q===pool.water?q.y[0]:393.29;
    g.extrude({points:corners(q.xz as Plan)},base,q.y[1]-base,m);
  }
  for (const x of [-8.252,8.252]) {
    for (const dx of [-.32,.32]) {
      const u=x+dx;
      k.stays.chain([[u,393.07,20.57],[u,394.26,20.57],[u,394.39,20.85],[u,394.32,21.16],[u,393.289,21.36]],.041,6);
    }
  }
  for (const line of rooms) {
    const path=line as Plan;
    wall(g,path,424.6,428.9,k.charcoal);
    k.bronze.chain(path.map(p=>up(p,428.777)),.094);
  }
}

export function towerGardens(k: TowerKit) {
  skyLobbies(k);
  hotelPool(k);
}
