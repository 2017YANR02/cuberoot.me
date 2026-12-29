import * as THREE from 'three';
import { onWestBund, world3 } from './space-xuhui-survey';
import { createShanghaiFlight } from './space-shanghai-flight-path';

export type FlightPlan = 'circle' | 'flyby' | 'paused' | null;
export type FlightAction = 'home' | 'down' | 'horizon' | 'circle' | 'flyby';

// A low pass from the memorial to the Regent, over Suzhou Creek. Position
// and aim are paired at each station. Arc-length motion avoids speed changes
// near the two tighter bends above the steel trusses.
const stations = [
  [-1102,36,1118, -1159,30,1017],
  [-1066,43,1039, -1158,30,1016],
  [-1091,34,986, -1221,19,923],
  [-1161,18,953, -1250,14,909],
  [-1226,17,927, -1273,13,887],
  [-1274,29,912, -1276,11,872],
  [-1304,32,881, -1273,17,836],
  [-1295,30,860, -1247,12,856],
  [-1261,25,864, -1217,11,863],
  [-1228,16,892, -1204,10,856],
  [-1180,14,917, -1166,12,855],
  [-1139,16,925, -1115,18,856],
  [-1101,24,912, -1117,21,855],
  [-1072,34,899, -1115,22,850],
  [-1037,54,904, -1137,20,852],
] as const;
// Follow the runway to the planted roof, then cross the old pump house
// and the courtyard between the dome and the theatre. Positions and aim
// are in the same surveyed axes as the park paths.
const westStations = [
  [256,82,-216, 65,15,-84],
  [158,48,-164, 32,6,-66],
  [92,33,-93, 15,5,-11],
  [45,27,-52, 11,12,-6],
  [17,26,-25, 4,13,-4],
  [21,23,1, 5,12,0],
  [26,20,27, 43,10,2],
  [52,14,49, 92,10,16],
  [75,18,38, 106,13,19],
  [106,28,30, 120,10,50],
  [134,20,30, 155,5,46],
  [172,12,24, 193,3,27],
  [213,16,31, 177,5,51],
  [226,26,65, 130,9,82],
  [188,37,110, 96,14,180],
  [145,49,156, 90,23,203],
  [160,45,245, 116,19,226],
  [212,62,291, 143,16,315],
  [282,79,328, 143,19,364],
  [302,96,455, 120,19,279],
] as const;
// Climb out of AI Plaza along the gap between both towers, fly past
// the hotel canopy, then turn south to the red stair and the skybridge.
// Heights and sight lines are in the same world frame as the footpaths.
const towerStations = [
  [-94,140,259, -346,111,172],
  [-117,101,175, -329,66,141],
  [-155,71,134, -309,32,77],
  [-209,46,106, -295,14,79],
  [-265,29,92, -327,12,90],
  [-337,29,92, -398,20,103],
  [-396,47,108, -433,37,157],
  [-450,65,143, -506,21,196],
  [-446,91,198, -495,65,279],
  [-429,133,254, -347,81,318],
  [-395,151,338, -284,89,364],
  [-392,181,427, -249,102,416],
  [-366,179,490, -207,78,444],
  [-296,156,539, -213,61,446],
  [-224,116,540, -164,25,479],
  [-146,67,515, -140,8,465],
  [-107,49,460, -161,13,405],
  [-107,65,388, -173,18,355],
  [-116,99,328, -223,77,327],
  [-98,155,240, -244,131,340],
] as const;
type Station=readonly [number,number,number,number,number,number];
function flight(stations:readonly Station[], local=false) {
  const point=(x:number,y:number,z:number)=>local ? new THREE.Vector3(...world3(x,y,z)) : new THREE.Vector3(x,y,z);
  const track = new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>point(x,y,z)));
  // Keep arc interpolation below a single frame's travel at the tighter bends.
  track.arcLengthDivisions = 2048;
  const sight = new THREE.CatmullRomCurve3(stations.map(([,,,x,y,z])=>point(x,y,z)));
  return {track,sight};
}
const northBank=flight(stations);
const tankPark=flight(westStations,true);
const towers=flight(towerStations,true);

// The origin and lens are private to one flight, including while the user
// switches between an automated shot and manual controls.
export class BundDrone {
  private readonly origin: THREE.Vector3;
  private readonly aim: THREE.Vector3;
  private readonly lens: number;
  private readonly centre:THREE.Vector3;
  private readonly route:ReturnType<typeof flight>;
  private readonly radius:number;
  private readonly rise:number;
  private local: ReturnType<typeof createShanghaiFlight>;
  private angle = -.158;
  private distance = 0;
  plan:FlightPlan = null;
  get speedLimit() { return this.automatic ? this.local?.maxSpeed ?? 28 : undefined; }
  get automatic() { return this.plan==='circle'||this.plan==='flyby'; }
  constructor(private camera:THREE.PerspectiveCamera,private target:THREE.Vector3,private view='') {
    this.origin=camera.position.clone();
    const west=onWestBund(this.origin);
    const skyline=west && /^westBund(AI|Media|Lumina)/.test(view);
    this.route=skyline ? towers : west ? tankPark : northBank;
    this.radius=skyline ? 343 : west ? 134 : 212;
    this.rise=skyline ? 116 : west ? 79 : 126;
    this.centre=skyline ? new THREE.Vector3(...world3(-332,90,255)) :
      west ? new THREE.Vector3(...world3(56,6,17)) : new THREE.Vector3(-1188,19,851);
    this.aim=target.clone();
    this.lens=camera.fov;
  }

  action(action:FlightAction) {
    const previous=this.plan;
    this.plan=null;
    if (action==='flyby') {
      if (previous==='flyby') this.plan='paused';
      else {
        this.plan='flyby';
        if (previous!=='paused') {
          this.distance=0;
          this.local=createShanghaiFlight(this.view,action,this.camera.position,this.target);
          this.camera.fov=49;
        }
        this.tick(0,0);
      }
    } else if (action==='circle') {
      if (previous!=='circle') {
        this.plan='circle';
        const p=this.camera.position;
        this.distance=0;
        this.local=createShanghaiFlight(this.view,action,p,this.target);
        this.angle=Math.atan2(p.x-this.centre.x,p.z-this.centre.z);
        this.camera.fov=46;
        this.tick(0,0);
      }
    } else if (action==='home') {
      this.camera.position.copy(this.origin);
      this.target.copy(this.aim);
      this.camera.fov=this.lens;
    } else {
      const euler=new THREE.Euler().setFromQuaternion(this.camera.quaternion,'YXZ');
      euler.x=action==='down' ? -Math.PI/2+.0005 : 0;
      this.target.copy(this.camera.position).add(new THREE.Vector3(0,0,-8).applyEuler(euler));
    }
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
  }

  tick(seconds:number,speed:number) {
    if (!this.automatic) return;
    speed=Math.min(speed,this.speedLimit!);
    if (this.local) {
      this.distance+=speed*seconds;
      if (this.local.sample(this.distance,this.camera.position,this.target)) this.plan=null;
    } else if (this.plan==='flyby') {
      const {track,sight}=this.route;
      const length=track.getLength();
      this.distance=Math.min(length,this.distance+speed*seconds);
      const t=track.getUtoTmapping(this.distance/length,this.distance);
      track.getPoint(t,this.camera.position);
      sight.getPoint(t,this.target);
      if (this.distance===length) this.plan=null;
    } else {
      const radius=this.radius;
      this.angle+=speed*seconds/radius;
      this.camera.position.set(Math.sin(this.angle)*radius,this.rise,Math.cos(this.angle)*radius).add(this.centre);
      this.target.copy(this.centre);
    }
    this.camera.lookAt(this.target);
  }
}
