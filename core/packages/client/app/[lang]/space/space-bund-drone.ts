import * as THREE from 'three';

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
const track = new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
// Keep arc interpolation below a single frame's travel at the tighter bends.
track.arcLengthDivisions = 2048;
const sight = new THREE.CatmullRomCurve3(stations.map(([,,,x,y,z])=>new THREE.Vector3(x,y,z)));

// The origin and lens are private to one flight, including while the user
// switches between an automated shot and manual controls.
export class BundDrone {
  private readonly origin: THREE.Vector3;
  private readonly aim: THREE.Vector3;
  private readonly lens: number;
  private readonly northBank = new THREE.Vector3(-1188,19,851);
  private angle = -.158;
  private distance = 0;
  plan:FlightPlan = null;
  get automatic() { return this.plan==='circle'||this.plan==='flyby'; }
  constructor(private camera:THREE.PerspectiveCamera,private target:THREE.Vector3) {
    this.origin=camera.position.clone();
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
          this.camera.fov=49;
        }
        this.tick(0,0);
      }
    } else if (action==='circle') {
      if (previous!=='circle') {
        this.plan='circle';
        const p=this.camera.position;
        this.angle=Math.atan2(p.x-this.northBank.x,p.z-this.northBank.z);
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
    if (this.plan==='flyby') {
      const length=track.getLength();
      this.distance=Math.min(length,this.distance+Math.min(speed,28)*seconds);
      const t=track.getUtoTmapping(this.distance/length,this.distance);
      track.getPoint(t,this.camera.position);
      sight.getPoint(t,this.target);
      if (this.distance===length) this.plan=null;
    } else {
      const radius=212;
      this.angle+=Math.min(speed,28)*seconds/radius;
      this.camera.position.set(Math.sin(this.angle)*radius,145-19,Math.cos(this.angle)*radius).add(this.northBank);
      this.target.copy(this.northBank);
    }
    this.camera.lookAt(this.target);
  }
}
