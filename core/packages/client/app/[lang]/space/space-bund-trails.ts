import * as THREE from 'three';
import type { ShanghaiView } from './space-shanghai';
import { riverBend } from './space-xuhui-running';
import { world, world3 } from './space-xuhui-survey';
import type { Vec3 } from './space-state';
import { bundPaths, bundPathTours, isBundPath } from './space-bund-paths';

export const walkTours = [
  {key:'tankMeadow', zh:'穿过花径到五号罐', en:'Flower walk to Tank 5'},
  {key:'tankWater', zh:'从水院到城市广场', en:'Reflecting pools to the plaza'},
  {key:'westBundRun', zh:'从江边栈道看龙华机场', en:'River boardwalk to the heliport'},
  {key:'westBundDreamWalk', zh:'从梦中心江畔到船坞', en:'Gate M waterfront to the dock'},
  {key:'westBundWaves', zh:'沿波浪栈道看大剧院', en:'Wave walk to the theatre'},
  {key:'westBundGate2Entry', zh:'穿过二号楼走上连廊', en:'Cross the Building 2 skybridge'},
  {key:'westBundGate4Entry', zh:'登上四号楼滨江露台', en:'Building 4 river terrace'},
  {key:'westBundLuminaLink', zh:'沿空中连桥走向星扬', en:'Skybridge to Lumina'},
  {key:'westBundMediaSteps', zh:'从腾讯花园走到诺布中心', en:'Tencent gardens to Norbuland'},
  {key:'westBundMediaSpiral', zh:'登上红色旋梯去花园广场', en:'Red stair to the garden plaza'},
  {key:'suzhouQuay', zh:'沿江步行到丽晶', en:'Riverside walk to the Regent'},
  {key:'regentDoor', zh:'丽晶大堂与旋梯', en:'Regent lobby and staircase'},
  {key:'regentRoom', zh:'江景房走到阳台', en:'River room to balcony'},
  {key:'astorGate', zh:'走进浦江饭店孔雀厅', en:'Explore Peacock Hall'},
  {key:'redHallSteps', zh:'滨江台阶到红楼拱廊', en:'Riverside steps to the Red House'},
  {key:'receptionEntry', zh:'世界会客厅看山水屏', en:'Landscape screen at the Grand Halls'},
  {key:'creekBridge', zh:'外白渡桥到黄浦公园', en:'Waibaidu Bridge to Huangpu Park'},
  ...bundPathTours,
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
  if (isBundPath(key)) return bundPaths[key].stops;
  switch (key) {
    case 'tankMeadow': return [
      [world(35,19.37),1.58,world3(48,8,9)], [world(44.5,20.51),1.46,world3(58,6.9,9)],
      [world(53.64,16.8),1.63,world3(72,5.64,11)], [world(62.3,11.96),1.73],
      [world(67.27,12.11),1.64,world3(97,8,12)], [world(76.47,15.86),1.52,world3(99,11,8)],
      [world(84.04,22.35),1.67,world3(102,8,31)], [world(90.36,30.08),1.66],
      [world(99.17,34.44),1.42,world3(114,10,46)], [world(109.13,34.19),1.55,world3(126,4,45)],
      [world(119.07,33.08),1.56,world3(142,1.8,40)], [world(129,32.95),1.71],
      [world(139.06,33.4),1.64,world3(148,2,52)], [world(148,39),1.42,world3(120,9.2,57)],
      [world(150,47),1.06,world3(105,8.4,56)],
    ];
    case 'westBundLuminaLink': return [
      [world(-177.43,406),1.045,world3(-170.2,14.11,389.69)],
      [world(-175.348,399.18),1.314,world3(-157,14.116,365.05)],
      [world(-172.62,394.01),1.347,world3(-126,4.4,370.63)],
      [world(-170.766,390.594),1.326,world3(-145,10.22,336.22)],
      [world(-168.929,385.983),1.176,world3(-165.8,12.48,376.113)],
      [world(-168.051,381.365),.964,world3(-168.3,11.94,373.46)],
    ];
    case 'westBundMediaSteps': return [
      [world(-404.62,413.12),1.225,world3(-391.56,10.11,440.13)],
      [world(-403.914,414.611),1.02],
      [world(-400.574,421.157),1.116],
      [world(-396.172,429.907),1.124],
      [world(-392.37,437.853),1.145],
      [world(-388.424,444.521),1.36,world3(-353.76,14.19,460.7)],
      [world(-384.875,449.133),1.376],
      [world(-379.907,452.716),1.411,world3(-332.3,18,430)],
      [world(-369.91,454.24),1.456],
      [world(-352.508,454.445),1.62,world3(-336.81,12.96,474.7)],
      [world(-336.2,455.4),1.63,world3(-315.41,16.91,445.036)],
      [world(-322.46,456.37),1.731],
      [world(-309.601,457.11),1.743,world3(-280,14,447.99)],
      [world(-299.083,458.298),1.652],
      [world(-287.67,459.243),1.72,world3(-236.118,17.346,451.13)],
      [world(-275.681,459),1.452],
      [world(-266.809,458.94),1.227,world3(-212.01,13.581,445.09)],
      [world(-258.87,457.7),1.422],
      [world(-247.232,456.125),1.28,world3(-211.91,14.739,452.894)],
    ];
    case 'westBundMediaSpiral': return [
      [world(-134.696,455.18),1.13,world3(-140.12,6.612,469.423)],
      [world(-134.967,458.265),0.871],
      [world(-135.418,460.561),0.977],
      [world(-134.965,464.013),0.977],
      [world(-135.37,467.475),0.977],
      [world(-136.593,470.607),0.977],
      [world(-138.514,473.099),0.977],
      [world(-140.943,474.706),0.977],
      [world(-143.642,475.271),0.977],
      [world(-146.345,474.737),0.977],
      [world(-148.785,473.158),0.977],
      [world(-150.723,470.688),0.977],
      [world(-151.968,467.571),0.977],
      [world(-152.397,464.113),0.977],
      [world(-152.391,461.602),0.93,world3(-162.43,11.7,459.619)],
      [world(-153.812,460.128),0.992],
      [world(-155.643,460.227),1.188],
      [world(-160.5,462),1.159,world3(-177,12.6,462)],
      [world(-169.42,462.224),1.357],
      [world(-174.78,461.2),1.288,world3(-190,14.6,453)],
      [world(-178.792,458.6),1.284],
      [world(-186.4,458.206),1.522,world3(-218,15.6,468)],
      [world(-195.213,457.582),1.53],
      [world(-208.617,456.741),1.643,world3(-223,11.9,472)],
      [world(-223.74,456.026),1.474],
      [world(-222.4,458.33),0.916,world3(-227,8.264,472)],
      [world(-224.26,461.27),1.011,world3(-225,4.91,479)],
      [world(-224.72,467.34),1.043,world3(-226,4.57,482.46)],
      [world(-224.72,472.826),1.174,world3(-225,3.18,482.95)],
      [world(-224.72,479.008),1.106,world3(-219,3.09,484.18)],
      [world(-224.42,480.916),1.021,world3(-218.861,3.01,484.86)],
      [world(-220.422,481.802),0.943,world3(-213.07,3.35,484.29)],
      [world(-215.676,481.17),0.868,world3(-211.47,3.136,484.415)],
      [world(-213.74,481.35),0.689,world3(-211.47,3.11,484.417)],
    ];
    case 'westBundRun': {
      // Walk north on the same spline as the track, looking back at the
      // five tanks before taking the last bend towards the control tower.
      const curve:Stop[]=[];
      for(let i=riverBend.length-1;i>0;i-=4){
        const [x,z]=riverBend[i],s=1-i/(riverBend.length-1);
        let gaze:Vec3|undefined;
        if(s>.347&&s<.522)gaze=world3(117,8,-46);
        if(s>=.522&&s<.747)gaze=world3(178,4,-95);
        if(s>=.747)gaze=world3(194,6,-98);
        curve.push([world(x,z),s>.34&&s<.56?1.66:1.961,gaze]);
      }
      return [
        [world(236.24,33.72),1.96], [world(233.45,19.53),1.85], ...curve,
        [world(...riverBend[0]),1.612,world3(191,6,-94)],
      ];
    }
    case 'tankWater': return [
      [world(-18.38,52.6),1.19,world3(1,1.06,48.4)], [world(-17.19,54.63),1.14,world3(12,2.4,45)],
      [world(-13.16,55),1.34,world3(22,2.9,40)], [world(-3,55.03),1.49,world3(35,4.2,27)],
      [world(8,55.13),1.44,world3(41,8.8,4)], [world(18,54.94),1.43,world3(37,3.3,32)],
      [world(25,55),1.56,world3(74,5.4,47)], [world(36,58),1.37,world3(72,6,47)],
      [world(46,62),1.32,world3(44,6.2,23)], [world(51,62.8),1.15,world3(44,6.2,13)],
    ];
    case 'westBundGate2Entry': return [
      [world(242.679,337.522),1.39,world3(226,4,341)],
      [world(238.108,343.013),1.52,world3(217.7,5.2,342.03)],
      [world(233.326,343.149),1.64],
      [world(224.964,342.055),1.51],
      [world(215.401,341.28),1.766,world3(197,8,339)],
      [world(202.732,340.213),1.64],
      [world(191.253,339.479),1.64],
      [world(179.811,338.323),1.54,world3(166,3.8,339)],
      [world(176.766,337.385),1.17,world3(165,2.2,329)],
      [world(175.909,336.115),0.913,world3(175,2.05,319)],
      [world(176.284,334.781),0.877,world3(186,3.86,329.7)],
      [world(177.734,334.532),0.826,world3(192,7.1,336.124)],
      [world(183.659,335.187),0.91,world3(193,7.34,336.21)],
      [world(188.758,335.749),1.05,world3(203.1,7.634,337.33)],
      [world(195.894,336.537),1.34],
      [world(200.804,337.079),1.14,world3(218,10,343)],
      [world(202.415,337.723),1.022,world3(228.5,6.9,344)],
      [world(202.771,340.046),0.924,world3(236,6.4,347)],
      [world(202.521,342.212),0.636,world3(236,6.4,347)],
    ];
    case 'westBundGate4Entry': return [
      [world(249.96,386.73),1.44,world3(231,6,389)],
      [world(244.21,384.9),1.43,world3(224,5,381)],
      [world(240.6,380.813),1.47,world3(223,6.2,371)],
      [world(232.77,372.767),1.64],
      [world(223.732,371.89),1.64],
      [world(209.945,365.428),1.693,world3(180,6,368)],
      [world(198.456,364.496),1.64],
      [world(189.028,363.279),1.433,world3(157,8,373)],
      [world(183.827,363.277),1.22,world3(168,8,389)],
      [world(183.142,364.942),1.061,world3(185,5,377)],
      [world(183.101,365.986),0.885,world3(191,5.77,367)],
      [world(183.957,366.379),0.942,world3(198,7.85,368)],
      [world(189.115,366.949),0.971,world3(198,7.85,368)],
      [world(194.512,367.545),1,world3(204,8,370)],
      [world(195.497,368.1),0.845,world3(209,8.11,371)],
      [world(195.761,369.414),0.91,world3(219,7.6,374)],
      [world(195.466,372.095),0.669,world3(219,7.33,374)],
    ];
    case 'westBundDreamWalk': return [
      [world(259.61,356.44),1.28,world3(253,4,406)],
      [world(259.61,364.91),1.42,world3(252,2,387)],
      [world(256.33,375.61),1.56,world3(233,7,394)],
      [world(254.11,385.692),1.67,world3(228.5,5.9,401.5)],
      [world(255.472,399.5),1.65,world3(225,4,426)],
      [world(255.61,413.381),1.82,world3(255,6,435)],
      [world(253.49,423.913),1.72,world3(262,8,443)],
      [world(250.92,431.66),1.39,world3(265,6,443.5)],
      [world(250.78,437.78),1.27,world3(277,7,449)],
      [world(254.871,440.619),1.14,world3(284.652,7,449.901)],
      [world(258.26,441.671),0.795,world3(284.652,7.04,449.901)],
    ];
    case 'westBundWaves': return [
      [world(260.91,346.46),1.2,world3(241,3.25,330)],
      [world(259.36,339.87),1.41,world3(267,1.83,323)],
      [world(262.68,336.1),1.41,world3(291,2.3,330)],
      [world(272.475,335.69),1.68,world3(289,2,308)],
      [world(284.725,335.46),1.58,world3(294,2,311)],
      [world(293.61,334.7),1.55,world3(291,3,306)],
      [world(295.545,331.68),1.32,world3(294,3,306)],
      [world(295.23,318),1.61,world3(293,3,293)],
      [world(294.8,310.47),1.72,world3(284,3,279)],
      [world(294.7,300.45),1.518,world3(252,5,274)],
      [world(294.42,293),1.371,world3(212,8,228)],
      [world(294.13,282),1.76,world3(224,11,213)],
      [world(294.68,266),1.674,world3(211,11,211)],
      [world(290.87,257.96),1.551,world3(208,11,214)],
      [world(283.57,249.43),1.42,world3(194,9,222)],
      [world(273.63,240.02),1.581,world3(195,5,249)],
      [world(258.67,243.25),1.531,world3(214,2,259)],
      [world(246.57,249.22),1.31,world3(215,1.2,261)],
    ];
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
