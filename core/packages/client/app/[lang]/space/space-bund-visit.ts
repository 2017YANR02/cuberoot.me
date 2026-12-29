import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { trail, type GuidedRoute, type TourStart } from './space-bund-trails';
import type { BundWalk } from './space-bund-walk';

// The same collision solver serves guided and manual walking. A blocked door
// or a moved stair immediately hands control back, without crossing a wall.
const entrance = [
  [-1112.04,826.41], [-1107.7,833.01], [-1106.9,834.54], [-1106.75,837.83],
  [-1109.12,841.62], [-1110.6,845.32], [-1110.593,847.586],
  [-1111.3,850.23], [-1113.94,852.83], [-1115.06,855.28], [-1116.55,856.13],
];
const arc = Array.from({length:34}, (_,i) => {
  const a=.653+(1.5*Math.PI-.653)*(i-1)/31;
  return [-1119.5+2.501*Math.cos(a),855+2.501*Math.sin(a)];
});
// Stay on the walkway, descend the west stairs, then follow the
// pedestrian strip on the hotel side of Huangpu Road into the court.
// Both tours use exactly the same final lobby and stair geometry.
const waterfront = [
  [-1101.53,884.121],[-1113,886.5],[-1141,890],[-1154,889],[-1162.79,885.78],
  [-1169.34,883],[-1171.79,881.66],[-1171.97,879.8],[-1171.91,875.81],
  [-1171.83,873.24],[-1170.15,852.85],[-1168.69,837.05],[-1167.99,835.18],
  [-1166.13,834.61],[-1155.26,834.63],[-1152.46,834.47],[-1144.91,833.33],
  [-1141.63,832.99],[-1139.67,834.01],[-1137.4,835.29],[-1132.91,835.22],
  [-1124.81,833.92],[-1118.11,832.691],[-1113.8,831.2],[-1111.04,829.53],
  [-1110.1,828.31],[-1109.29,828.21],[-1108.47,829.84],
];

function tour(approach:number[][]) {
  const route=new THREE.CatmullRomCurve3([...approach,...entrance.slice(1),...arc,[-1118.25,852.51],[-1117.31,852.65]]
    .map(([x,z])=>new THREE.Vector3(x,0,z)));
  route.arcLengthDivisions=approach.length>1 ? 4096 : 1024;
  const length=route.getLength();
  return {length,at:(s:number)=>route.getPointAt(Math.min(1,s/length))};
}
const court=tour([entrance[0]]);
const river=tour(waterfront);
const fade=THREE.MathUtils.smoothstep;
const windowAt=(s:number,a:number,b:number,edge:number)=>
  fade(s,a,a+edge)*(1-fade(s,b-edge,b));

function approach(path:ReturnType<typeof tour>):GuidedRoute {
  const {length,at}=path;
  const outside=(s:number)=>fade(length-s,court.length+2,court.length+11);
  const stairs=(s:number)=>windowAt(s,71,84,3)*outside(s);
  return {length,at,
    speed(s) {
      return 1.64+.266*outside(s)-.612*stairs(s)-.63*fade(s,length-15,length-11);
    },
    look(s,eye) {
      const weight=outside(s);
      const aim=at(s+2.5+1.13*weight);
      // Look up from the flowers to the winding rail and then across the
      // void from the upper gallery. Damping is independent of the stride.
      const ascent=fade(s,length-15.7,length-12);
      const landing=fade(s,length-4.8,length-.65);
      aim.y=eye.y-.106+.72*ascent-.807*stairs(s);
      if (weight>0) {
        const glance=(x:number,y:number,z:number,blend:number)=>{
          const gaze=new THREE.Vector3(x,y,z).sub(eye).setLength(3.6);
          aim.lerp(gaze.add(eye),blend*weight);
        };
        glance(-1270,9.9,904,windowAt(s,4,26,8)*.83);
        glance(-1145,10.4,873,windowAt(s,31,55,8)*.625);
        glance(-1170,1.24,843,windowAt(s,86,111,6)*.7);
        glance(-1110,6.7,837,windowAt(s,128,155,9)*.55);
      }
      const interior=court.length-(length-s);
      aim.lerp(new THREE.Vector3(-1112.6,1.02,855.52),windowAt(interior,15,26,4)*.87);
      return aim.lerp(new THREE.Vector3(-1117.47,4.66,856.71),landing);
    },
  };
}

export class BundVisit {
  private distance=0;
  private foot:Vec3;
  private readonly heading=new THREE.Vector3();
  private readonly gazeTurn=new THREE.Quaternion();
  private readonly route:GuidedRoute;
  constructor(private floor:BundWalk, camera:THREE.PerspectiveCamera, key:TourStart) {
    this.route=key==='suzhouQuay' ? approach(river) : key==='regentDoor' ? approach(court) : trail(key,camera.position);
    this.foot=[camera.position.x,camera.position.y-1.65,camera.position.z];
    camera.getWorldDirection(this.heading);
  }
  // The guided eye eases up stairs. Manual movement and jumps need the
  // actual tread underfoot when the visitor takes control mid-stride.
  get standingFoot():Vec3 { return [...this.foot]; }

  tick(dt:number, camera:THREE.PerspectiveCamera, target:THREE.Vector3) {
    const {length,at}=this.route;
    const remaining=length-this.distance;
    const speed=this.route.speed(this.distance);
    const stride=Math.min(remaining,dt*speed);
    this.distance+=stride;
    const p=at(this.distance), b=this.foot;
    const step=this.floor.move(b,p.x-b[0],p.z-b[2]);
    const blocked=Math.hypot(step[0]-p.x,step[2]-p.z)>.113;
    const done=blocked||this.distance>=length;
    this.foot=step;
    const height=step[1]+1.65;
    camera.position.set(step[0],done?height:THREE.MathUtils.damp(camera.position.y,height,12,dt),step[2]);
    const aim=this.route.look(this.distance,camera.position);
    // Keep sharp changes of direction in the arrival court comfortable
    // even at a low frame rate. No limit applies once the visitor takes over.
    aim.sub(camera.position).normalize();
    // lookAt keeps the horizon level. A steep view of the tea tray would
    // otherwise turn faster in yaw than the same angle on the unit sphere.
    const horizontal=Math.hypot(this.heading.x,this.heading.z);
    const turn=Math.min(this.heading.angleTo(aim)*(1-Math.exp(-dt*4.8)),dt*.777*horizontal);
    if (turn>1e-6) {
      const axis=aim.crossVectors(this.heading,aim).normalize();
      this.heading.applyQuaternion(this.gazeTurn.setFromAxisAngle(axis,turn)).normalize();
    }
    target.copy(camera.position).addScaledVector(this.heading,2.5);
    camera.lookAt(target);
    return {stride:Math.hypot(step[0]-b[0],step[2]-b[2]),done};
  }
}
