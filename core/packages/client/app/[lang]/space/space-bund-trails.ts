import * as THREE from 'three';
import type { ShanghaiView } from './space-shanghai';
import type { Vec3 } from './space-state';

export const walkTours = [
  {key:'suzhouQuay', zh:'沿江步行到丽晶', en:'Riverside walk to the Regent'},
  {key:'regentDoor', zh:'丽晶大堂与旋梯', en:'Regent lobby and staircase'},
  {key:'regentRoom', zh:'江景房走到阳台', en:'River room to balcony'},
  {key:'astorGate', zh:'走进浦江饭店孔雀厅', en:'Explore Peacock Hall'},
  {key:'redHallSteps', zh:'滨江台阶到红楼拱廊', en:'Riverside steps to the Red House'},
  {key:'receptionEntry', zh:'世界会客厅看山水屏', en:'Landscape screen at the Grand Halls'},
  {key:'creekBridge', zh:'外白渡桥到黄浦公园', en:'Waibaidu Bridge to Huangpu Park'},
] as const satisfies readonly {key:ShanghaiView; zh:string; en:string}[];
export type TourStart=typeof walkTours[number]['key'];
export function isTourStart(view:string):view is TourStart {
  return walkTours.some(t=>t.key===view);
}

type Point=[number,number];
type Stop=[point:Point, speed:number, gaze?:Vec3];
type Start=Exclude<TourStart,'regentDoor'|'suzhouQuay'>;
export interface GuidedRoute {
  length:number;
  at(s:number):THREE.Vector3;
  speed(s:number):number;
  look(s:number,eye:THREE.Vector3):THREE.Vector3;
}

// A station is anchored to an aisle, tread or doorway in the local plan.
// Speed is in m/s. A gaze point may stay on an exhibit while we walk by it.
function plan(x:number,z:number,a:number) {
  const c=Math.cos(a),s=Math.sin(a);
  return (u:number,v:number):Point=>[x+c*u-s*v,z+s*u+c*v];
}
const astor=plan(-1240,812,Math.atan2(10.2,56.7));
const wharf=plan(-1026.15,823.5,-.58355159436583);
const bridge=plan(-1271.75,900.15,.267);
const law:Vec3=[-1205.531,1.119,805.635], skylight:Vec3=[-1188.966,5.74,794.052];
const desk:Vec3=[-1189.271,1.459,795.749], gong:Vec3=[-1192.161,1.53,786.017];
const screen:Vec3=[-977.435,8.46,774.775],river:Vec3=[-549,78,1550];
const bed:Vec3=[-1115.65,39.314,851.857],tea:Vec3=[-1115.27,39.303,855.264];
const arch:Vec3=[-1020.44,12.557,832.13];
const regent:Vec3=[-1113,18.91,860.44];
const pearl:Vec3=[-391,120,1499];
function stops(key:Start):Stop[] {
  switch (key) {
    case 'regentRoom': return [
      [[-1113.764,851.542],.53,bed], [[-1113.704,852.635],.46,bed],
      [[-1113.731,853.934],.46,[-1117.504,39.433,853.33]],
      [[-1113.749,854.384],.36,[-1117.492,39.473,853.74]],
      [[-1113.932,854.517],.34,[-1117.449,39.403,854.12]],
      [[-1114.23,854.529],.37,[-1117.349,39.347,854.77]],
      [[-1115.431,854.524],.42,[-1116.95,39.14,856.23]],
      [[-1115.991,854.54],.31,[-1116.283,39.32,856.298]],
      [[-1116.223,854.745],.247,[-1115.707,39.26,856.171]],
      [[-1116.221,855.628],.278,tea],
      [[-1116.114,856.131],.383,[-1114.836,39.649,856.586]],
      [[-1115.71,856.602],.425,[-1113.631,39.974,858.965]],
      [[-1115.476,856.967],.424,river],
      [[-1115.393,857.591],.51,river], [[-1115.407,858.329],.45,river],
      [[-1115.624,858.996],.24,river],
    ];
    case 'astorGate': return [
      [astor(32.79,7),1.48,[-1208.09,2.77,817.756]],
      [astor(32.79,3),1.26], [astor(32.79,.11),1.24,law],
      [astor(32.79,-4.961),1.17,law],[astor(32.79,-7.17),.76,law],
      [astor(33.67,-8.1),.82], [astor(38.8,-8.1),1.33],
      [astor(44.68,-8.1),1.29,[-1191.26,2.69,807.38]],
      [astor(46.67,-8.1),.91], [astor(47.05,-9.41),.93],
      [astor(47.05,-12.5),.948], [astor(47.05,-15.4),1.13,skylight],
      [astor(47.05,-19.79),1.01,skylight], [astor(47.43,-21.58),.813,desk],
      [astor(48.56,-22.22),.641,desk], [astor(50.167,-23.42),.869,desk],
      [astor(50.22,-26.229),.985,desk],[astor(50.22,-29.607),1.17,gong],
      [astor(48.92,-30.872),1.06,gong],[astor(45.44,-31.109),.99,gong],
      [astor(43.42,-31.04),.72,gong],
    ];
    case 'redHallSteps': return [
      [wharf(-33.2,39.64),1.27],[wharf(-33.2,35),1.12],
      [wharf(-33.2,29.37),1.15],[wharf(-33.2,25.14),1.32,arch],
      [wharf(-32.52,23.61),1.47,arch],[wharf(-21,23.61),1.68,arch],
      [wharf(-7,23.61),1.61,arch],[wharf(-1.38,23.61),1.36,arch],
      [wharf(0,22.45),1.29,arch],[wharf(0,18.47),1.22,[-1020.4,8.45,831.23]],
      [wharf(0,15.21),1.06],[wharf(0,12.29),.978],[wharf(0,10.41),.849],
      [wharf(-.761,9.63),.856],[wharf(-3.6,9.63),1.07],
      [wharf(-6.77,9.63),.933,[-1031.535,8.5,838.658]],
      [wharf(-8.73,9.63),.775,[-1031.535,8.5,838.658]],
    ];
    case 'receptionEntry': return [
      [wharf(66.1,15),1.38,[-966.01,9.32,789.74]],[wharf(67.5,10),1.46],
      [wharf(67.5,5.3),1.29],[wharf(67.5,2.84),1.26,screen],
      [wharf(67.5,-3.67),1.46,screen],[wharf(66.31,-8.73),1.21,screen],
      [wharf(62.62,-9.41),1.21,[-965.144,9.22,778.241]],
      [wharf(59.7,-7.42),1.23,[-969.93,11.7,782.67]],
      [wharf(59.7,-2),1.29,[-963.317,7.68,787.192]],
      [wharf(61.1,.224),1.14,[-963.317,7.68,787.192]],
      [wharf(66.2,.6),1.26,screen],[wharf(72.75,.64),1.25,screen],
      [wharf(75.6,-1.02),.79,screen],
    ];
    case 'creekBridge': return [
      [bridge(7.55,-35),1.81], [bridge(7.55,-22),1.677,regent],
      [bridge(7.55,-9),1.676,regent], [bridge(7.55,5),1.62,[-1154,15,1017]],
      [bridge(7.55,20),1.761,pearl], [bridge(7.55,36),1.823],
      [bridge(7.55,51.8),1.791], [bridge(7.55,54),1.605],
      [[-1280.21,962.77],1.597],[[-1281.815,970.686],1.41],
      [[-1281.283,972.103],1.29],[[-1275.32,972.06],1.714],
      [[-1271.94,971.2],1.836],[[-1266.181,963.8],1.719],
      [[-1262.436,962.448],1.72],[[-1256.122,961.655],1.721,pearl],
      [[-1241.282,967.813],1.818,pearl],[[-1225.14,974.274],1.739,regent],
      [[-1210.95,980.66],1.24,[-1270.07,10.811,901.86]],
    ];
  }
}

// Derive the arc distance for each landmark once so a change to a bend
// cannot leave the camera pointing at the previous exhibit.
export function trail(key:Start,eye:THREE.Vector3):GuidedRoute {
  const keys:Stop[]=[[[eye.x,eye.z],key==='regentRoom'?.455:1.4],...stops(key)];
  const curve=new THREE.CatmullRomCurve3(keys.map(([[x,z]])=>new THREE.Vector3(x,0,z)));
  curve.arcLengthDivisions=(keys.length-1)*64;
  const length=curve.getLength();
  const marks=curve.getLengths().filter((_,i)=>i%64===0);
  const at=(s:number)=>curve.getPointAt(Math.min(1,s/length));
  const next=(s:number)=>s>=length?marks.length-1:marks.findIndex((m,i)=>i>0&&m>=s);
  return {length,at,
    speed(s) {
      const i=next(s);
      return THREE.MathUtils.lerp(keys[i-1][1],keys[i][1],THREE.MathUtils.smoothstep(s,marks[i-1],marks[i]));
    },
    look(s,eye) {
      const i=next(s);
      const forward=at(s+Math.max(1.32,keys[i][1]*2));
      forward.y=eye.y-.056;
      const gaze=(j:number)=>{
        const p=keys[j][2];
        return (p ? new THREE.Vector3(...p) : forward.clone()).sub(eye).normalize();
      };
      return gaze(i-1).lerp(gaze(i),THREE.MathUtils.smootherstep(s,marks[i-1],marks[i])).normalize().add(eye);
    },
  };
}
