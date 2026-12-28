import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { counterclockwise, offsetPoint, onFace, ribbon, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';
import type { Vec3 } from './space-state';
import { bundDeckY, bundEastX, bundParkEdge, bundParkSteps, bundPlazaY, bundWestX } from './space-bund-promenade-grade';
import { bundFlag } from './space-bund-flag';
import { at, frame, parkKit, seed, xy, type ParkKit } from './space-bund-huangpu-park-kit';
import { westernPond, pondRim } from './space-bund-huangpu-park-pond';
import { wisteria } from './space-bund-huangpu-park-pergola';
import { pujiangTide } from './space-bund-huangpu-park-pujiang';

// The garden is bounded by Zhongshan East No. 1 Road, the back of the
// Suzhou Creek walk, the three existing Memorial staircases and the river
// terrace. No part of the tower, podium or bridge is recreated here.
const road:Plan=[[-1284.6,1020.1],[-1281,1033.8],[-1274.3,1055.6],[-1266.7,1081.5],
  [-1262.3,1101.9],[-1260.7,1110.1],[-1258.2,1125.6],[-1256.6,1145.5],
  [-1255.9,1159.9],[-1256,1171.7],[-1256.7,1183.2],[-1257.5,1196.2]];
// North kerb of the service road (178412238). Its first tangent continues
// under the promenade to the opening in the west wall.
const exit:Plan=[[-1227.5,1208.9],[-1232.7,1207.9],[-1235.2,1207.4],
  [-1244.7,1205.5],[-1248,1204.2],[-1252.5,1201.3],[-1257.5,1196.2]];
const plan=(points:Plan):Plan=>points.map(([x,z])=>xy(x,z));

function gardens(k:ParkKit) {
  const {g,paving,pale,soil,slate,box}=k;
  const parkSide:Plan=[],curb:Plan=[],levels:number[]=[];
  const kerb=road.map((_,i)=>offsetPoint(road,i,-5.768));
  const drops=[1178.36,1180.066,1186.525,1188.224];
  for(const [i,[x,z]] of kerb.entries()) {
    const prev=kerb[Math.max(0,i-1)];
    for(const station of [...drops.filter(v=>v>prev[1]&&v<z),z]) {
      const u=station===z?x:prev[0]+(x-prev[0])*(station-prev[1])/(z-prev[1]);
      const crossing=station>=drops[1]&&station<=drops[2];
      parkSide.push([u+(crossing?1.774:.652),station]);
      curb.push([u,station]);
      levels.push(crossing?-.239:-.099);
    }
  }
  const face=(p:Point,h:number)=>at(p[0],h,p[1]);
  // Drop and widen the kerb at the Beijing Road crossing (178412508).
  const lip=curb.map((p,i)=>face(p,levels[i]));
  ribbon(g,parkSide.map(p=>face(p,0)),lip,pale);
  ribbon(g,lip,curb.map(p=>face(p,-.302)),pale);
  const joint:Point=[bundWestX(1085),1085],exitZ=1207.3205097728442;
  const perimeter:Plan=[
    [-1282.26,980.3],[-1275.3,977.583],[-1268.31,979.224],[-1239.3,989.43],[-1214.69,989.398],
    [-1215.39,998.64],[-1202.12,1001.951],[-1204.004,1013.719],[-1201.913,1023.627],
    [-1213.07,1034.336],[-1204.37,1050.991],[-1189.066,1048.022],[-1180.535,1062.416],
    [-1170.842,1071.952],[-1169.05,1071.098],[-1165.91,1084.649],joint,
    ...bundParkEdge.filter(([,z])=>z>1085&&z<=1206.3),
    [bundWestX(exitZ),exitZ],
    ...exit.slice(0,-1).map((_,i)=>offsetPoint(exit,i,2)),...parkSide.slice().reverse(),[-1282.97,998.8],
  ];
  const outer=counterclockwise(plan(perimeter));
  g.add(new THREE.ShapeGeometry(shanghaiShape({points:outer,holes:[pondRim]})).rotateX(-Math.PI/2),paving);
  wall(g,outer,-.464,0,pale);
  wall(g,pondRim.slice().reverse(),-.414,0,k.stone);

  // The eastern flight of the Memorial lands 186 mm below the park.
  // Carry that exact level to the start of the sloping riverside walk.
  const east:Plan=[joint,[-1165.91,1084.649],[-1159.855,1081.461],[-1163.143,1067.833],
    [-1158.79,1065.49],[-1156.509,1064.327],[-1160.309,1072.603],[-1155.6,1074.9],[bundEastX(1085),1085]];
  const bottom=bundDeckY(1085)-bundPlazaY;
  g.extrude({points:plan(east)},bottom-.33,.33,paving);
  const axis=frame(-1208.753,1042.684,-.48171);
  // The mast visible above the canopy in views from the north bank
  // stands on the long Memorial axis in the lower square.
  const mast=-37.986;
  for(let i=0;i<3;i++) {
    const width=2.693-i*.683;
    box(axis,mast,.057+i*.135,0,width,.156,width,i===1?slate:pale);
  }
  k.post(axis(mast,.393),.296,.107,k.metal,.247,12);
  bundFlag(g,k.finish,axis(mast,.495),14.58,3.36,.083);
  for(const s of [-1,1]) {
    box(axis,-21.1,.005,s*6.318,41.47,.016,.286,slate);
    box(axis,-21.1,.008,s*5.928,41.47,.011,.075,pale);
    for(let j=0;j<8;j++) {
      const u=-3.354-j*5.109;
      box(axis,u,.008,s*5.543,.214,.021,.222,k.dark);
      box(axis,u,.021,s*5.543,.133,.011,.141,k.glow);
      k.light.lamp(axis(u,0,s*5.543),2.073,.248);
    }
  }
  // Curbs fit the small, overlapping OSM lawns to the actual paths. The
  // discontinuities in the western band are deliberate cross-paths.
  function bed(points:Plan,h=.084) {
    const edge=counterclockwise(plan(points));
    const ring=[edge[edge.length-1],...edge,edge[0]];
    const inside=edge.map((_,i)=>offsetPoint(ring,i+1,.15));
    g.extrude({points:edge},-.072,h+.072,pale);
    g.extrude({points:inside},h-.018,.048,soil);
  }
  // Northern grove and the pond bank below the creek esplanade.
  bed([[-1276.86,981.35],[-1268.31,980.76],[-1257.23,984.63],[-1240.02,990.684],
    [-1229.02,991.05],[-1228.99,995.051],[-1235.311,995.368],[-1241.629,994.91],[-1249.78,995.52],
    [-1256.24,995.163],[-1266.11,993.32],[-1271.63,992.16],[-1275.74,987.83]]);
  bed([[-1276.48,995.58],[-1268.116,995.06],[-1260.93,997.72],[-1263.94,1000.37],
    [-1263.43,1007.46],[-1254.83,1035.24],[-1255.61,1042.75],[-1263.85,1045.98],
    [-1274.983,1010.68]]);
  bed([[-1260.811,1006.763],[-1253.634,1008.23],[-1246.54,1008.702],[-1237.99,1009.201],
    [-1234.683,1012.41],[-1232.61,1023.754],[-1233.774,1029.767],[-1241.13,1033.896],
    [-1250.961,1039.31],[-1254.72,1027.47]]);
  // The two pockets under the existing thirty-eight Memorial trees.
  bed([[-1229.82,998.218],[-1226.46,996.169],[-1219.78,995.107],[-1216.2,1000.07],
    [-1206.248,1003.291],[-1205.317,1011.84],[-1204.614,1020.069],[-1208.76,1028.532],
    [-1216.07,1033.264],[-1222.977,1037.699],[-1227.897,1031.033],[-1230.341,1016.441]]);
  bed([[-1214.523,1054.341],[-1208.784,1052.507],[-1201.58,1053.403],[-1193.391,1051.969],
    [-1187.276,1056.387],[-1180.882,1065.364],[-1173.946,1071.46],[-1172.848,1078.003],
    [-1177.14,1093.786],[-1182.841,1103.019],[-1186.043,1104.094],[-1196.676,1084.609],
    [-1202.978,1074.17],[-1210.039,1065.923]]);
  // Way 744515517 and the older, almost coincident 178564472.
  bed([[-1240.294,1090.448],[-1234.16,1084.295],[-1221.28,1073.568],[-1217.266,1074.286],
    [-1212.453,1085.541],[-1205.917,1095.364],[-1196.287,1112.498],[-1194.291,1119.721],
    [-1196.462,1133.482],[-1198.41,1143.612],[-1203.489,1149.026],[-1208.1,1148.456],
    [-1212.7,1147.276],[-1218.713,1149.061],[-1221.643,1149.582],[-1226.862,1137.843],
    [-1233.231,1113.022],[-1238.246,1096.178]],.055);
  // Streetside planting, way 744515516.
  bed([[-1256.457,1090.471],[-1251.032,1085.282],[-1247.358,1089.826],[-1244.404,1097.072],
    [-1240.775,1115.667],[-1238.153,1125.512],[-1230.392,1144.919],[-1239.254,1149.257],
    [-1246.996,1150.55],[-1248.184,1126.529],[-1252.543,1104.474]]);
  bed([[-1246.994,1156.771],[-1237.144,1153.687],[-1229.412,1149.475],[-1227.159,1156.004],
    [-1227.414,1166.093],[-1229.878,1179.021],[-1234.398,1184.856],[-1240.719,1185.674],
    [-1247.117,1178.384]]);
  bed([[-1261.477,1050.152],[-1257.3,1048.934],[-1253.659,1055.187],[-1259.046,1057.499]]);
}

function riverStair(k:ParkKit) {
  const {g,pale,slate,dark,metal,rail,box}=k;
  const [z0,z1]=bundParkSteps,dx=bundWestX(z1)-bundWestX(z0),dz=z1-z0;
  const z=(z0+z1)/2,f=frame(bundWestX(z),z,Math.atan2(dz,dx));
  const half=Math.hypot(dx,dz)/2-.164;
  const rise=bundDeckY(z)-bundPlazaY;
  // Two flights of eleven rises with a broad landing. Construct the
  // cheek and stair in section, leaving no hidden coplanar box faces.
  const step=(j:number)=>j*.353+(j>=11?1.886:0);
  const y=(j:number)=>rise*(1-j/22);
  const section=(profile:Plan,u:number,width:number,m:THREE.Material)=>{
    const shape=new THREE.Shape(profile.map(([v,h])=>new THREE.Vector2(v,h)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false});
    onFace(g,f,geo.translate(0,0,-width/2).rotateY(-Math.PI/2).translate(u,0,0),m);
  };
  const stairs:Plan=[[-.025,-.071]];
  for(let i=0;i<21;i++) {
    const h=y(i+1);
    stairs.push([i?step(i):-.025,h],[step(i+1),h]);
    box(f,0,h+.005,step(i+1)-.077,2*half-.473,.015,.041,dark);
    box(f,0,h-.017,step(i+1)-.012,2*half-.439,.042,.063,pale);
  }
  stairs.push([step(21),-.071]);
  section(stairs,0,2*half-.392,slate);
  const lip=(j:number)=>step(j)-(j>10?1.886:0);
  const treads=[0,3,6,9,10,11,14,17,20,21];
  for(const side of [-1,1]) {
    const u=side*(half-.111);
    const cheek:Plan=[[0,-.097],[-.014,rise+.173],[lip(11),y(11)+.173],
      [step(11),y(11)+.173],[step(21),.173],[step(21),-.097]];
    section(cheek,u,.221,pale);
    for(let j=0;j<treads.length;j++) {
      const i=treads[j],v=i===10?lip(11):step(i);
      const height=i===10?y(11):i===21?0:y(i);
      const a=f(u,height+.126,v);
      g.beam(a,f(u,height+1.107,v),.078,dark);
      box(f,u,height+.236,v,.157,.088,.178,metal);
      if(!j)continue;
      const prev=treads[j-1];
      for(const h of [.419,.754,1.074]) {
        rail(f(u,(prev===10?y(11):y(prev))+h,prev===10?lip(11):step(prev)),f(u,height+h,v),
          h>1?.087:.036,h>1?.072:.039,h>1?metal:dark,.021);
      }
    }
  }
}

function planting(k:ParkKit,font:Font) {
  const {g,bark,leaf,moss,hedge,light,box,bush,spray}=k;
  const rand=seed(1868);
  // Broad, low camphor crowns around the pool and the southern parterre.
  // Every limb forks from the trunk, with a change of taper at the elbow.
  const axis=new THREE.Vector3(0,1,0);
  const twig=(a:Vec3,b:Vec3,r:number,tip:number)=>{
    const v=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const rot=new THREE.Quaternion().setFromUnitVectors(axis,v.clone().normalize());
    const p=new THREE.Vector3().fromArray(a).addScaledVector(v,.5);
    g.add(new THREE.CylinderGeometry(tip,r,v.length()+.046,5,1,true),bark,p.toArray(),rot);
  };
  function camphor(x:number,z:number,h:number,r:number) {
    const seedling=seed(Math.round(x*452.7+z*81.3));
    const s=frame(x,z,seedling()*6.28);
    const offset=(seedling()-.5)*.083*h;
    const trunk=new THREE.CylinderGeometry(.011*h,.024*h,.416*h,7,2);
    const p=trunk.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+offset*(.5+p.getY(i)/(.416*h))**2);
    trunk.computeVertexNormals();
    g.add(trunk,bark,s(0,.204*h));
    for(let j=0;j<8;j++) {
      const a=j*2.397+seedling()*.27;
      const u=Math.cos(a),v=Math.sin(a),d=r*(.817-.067*j);
      const knee=s(offset+d*u*.47,h*(.43+j*.018),d*v*.47);
      const end=s(offset+d*u,h*(.472+j*.041),d*v);
      twig(s(offset*.71,(.318+.009*j)*h),knee,h*.0139,h*.009);
      twig(knee,end,h*.0092,h*.0049);
      for(let i=0;i<16;i++) {
        const b=i*2.41+j,up=(i+seedling())/16;
        const f=seedling()*.32*r;
        const root:Vec3=[end[0]+f*Math.cos(b),end[1]+(up-.51)*.364*r,end[2]+f*Math.sin(b)];
        spray(root,b,-.341+1.59*up,r*(.464+.433*seedling()));
      }
    }
  }
  // Height and spread of the four individually documented veteran trees
  // in the 2023 park survey. Their positions are estimates from the paths.
  for(const [x,z,h,r,id] of [
    [-1238.7,1175.63,14,6,'0389'],[-1192.46,1081.7,14,7,'0977'],
    [-1259.443,991.073,9,3,'1122'],[-1233.946,993.763,16,8.5,'0892'],
  ] as const) {
    tree(g,at(x,-.167,z),h,r,bark,leaf);
    const f=frame(x,z,.14);
    for(const side of [-1,1]) {
      g.beam(f(.08*side,3.269,0),f(1.642*side,.056,-.356),.068,k.dark,.068,true);
      box(f,1.642*side,.128,-.356,.181,.142,.174,k.pale);
    }
    const d=.023*h-.011*1.661/.48+.008;
    box(f,0,1.494,d,.296,.171,.037,k.dark);
    // Printed digits, not extruded lettering. At this scale, retaining a
    // full sign bevel would produce sub-millimetre shards in the export.
    const label=new THREE.ShapeGeometry(font.generateShapes(id,1),1).center();
    const size=label.boundingBox!.getSize(new THREE.Vector3());
    label.scale(.219/size.x,.057/size.y,1);
    // The outline of the printed 1 can have a collinear sample. Discard
    // sub-precision slivers before translating the plate into site space.
    const pos=label.attributes.position,indices=label.index!.array,ink:number[]=[];
    for(let i=0;i<indices.length;i+=3) {
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const x=pos.getX(a),y=pos.getY(a);
      const cross=(pos.getX(b)-x)*(pos.getY(c)-y)-(pos.getX(c)-x)*(pos.getY(b)-y);
      if(Math.abs(cross)>1e-7)ink.push(a,b,c);
    }
    label.setIndex(ink);
    onFace(g,f,label.translate(0,1.49,d+.022),k.pale);
  }
  // Keep rows out of the middle of the granite forecourt and the diagonal
  // path. The taller canopies are on the road and on the two pond banks.
  const large:Plan=[
    [-1269,986],[-1245.22,992.492],[-1275.3,998.63],[-1267.6,1007.51],[-1261.31,1029.72],
    [-1259.89,1014.48],[-1246.61,1011.41],[-1236.8,1020.13],[-1247.72,1027.766],
    [-1250.27,1032.81],[-1257.66,1039.21],[-1178.746,1081.709],[-1183.33,1096.76],
    [-1251.32,1091.091],[-1246.412,1101.11],[-1244.82,1112.85],[-1242.087,1125.57],
    [-1241.93,1140.337],[-1232.73,1141.53],[-1242.65,1158.789],[-1232.51,1156.617],
    [-1236.27,1165.05],[-1234.53,1177.3],[-1232,1088.64],[-1215.154,1092.124],
    [-1221.023,1104.778],[-1210.24,1103.77],[-1209.261,1112.23],[-1197.98,1118.1],
    [-1200.57,1131.72],[-1211.072,1128.757],[-1219.422,1137.68],[-1221.31,1126.85],
    [-1202.385,1141.94],
  ];
  for(const [i,[x,z]] of large.entries()) {
    const h=8.64+rand()*6.31;
    const r=h*(.343+.115*rand());
    if(i%4===1)tree(g,at(x,-.127,z),h,r,bark,leaf);
    else camphor(x,z,h,r);
  }
  camphor(-1219.337,1143.42,12.548,5.811);
  camphor(-1215.416,1133.592,14.673,7.228);
  camphor(-1205.337,1131.084,13.523,6.361);
  camphor(-1200.413,1145.108,11.117,5.647);
  // Two dark ranks of dragon junipers frame the flag. Their low, upright
  // branch fans leave a clear opening for the worker's face and raised arm.
  const f=frame(-1209.58,1142.25,.17);
  for(const s of [-1,1])for(let j=0;j<4;j++) {
    const u=s*(3.328+.797*j),v=2.01-1.471*j;
    const h=6.52+rand()*2.89;
    k.post(f(u,.146,v),.119,h*.821,bark,.044,6);
    for(let i=0;i<11;i++) {
      const a=i*2.403+j,d=i/11,q=.546-.246*d;
      const rise=h*(.342+.469*d),out=.937*(1-d);
      const p=f(u+Math.cos(a)*out,rise,v+Math.sin(a)*out);
      twig(f(u,rise-.196*h,v),p,h*.0071,h*.0033);
      const sprig=new THREE.IcosahedronGeometry(1).scale(q,.111*h,q*.87).rotateY(a);
      g.add(sprig,moss,p);
      for(let t=0;t<12;t++) {
        const b=t*2.397+a;
        const start:Vec3=[p[0]+q*.72*Math.cos(b),rise-.161*h+rand()*.219*h,p[2]+q*.72*Math.sin(b)];
        spray(start,b,.954+.573*rand(),h*(.132+rand()*.154));
      }
    }
  }
  for(const s of [-1,1])for(let i=0;i<6;i++) {
    const u=s*(3.674+.648*i),v=4.361-.514*i;
    bush(f(u,.134,v),1.584,1.135+rand()*.383,1.636,hedge);
  }
  // Discontinuous clusters of lower planting under the mature canopy.
  const borders:Plan[]=[
    [[-1271,987.46],[-1257,992.34],[-1241,993.685]], [[-1271.549,999.31],[-1261.7,1035.4]],
    [[-1258.13,1009.9],[-1248.55,1011.17],[-1236.21,1011.33]], [[-1248.09,1034.38],[-1236.81,1029.13]],
    [[-1227.294,998.157],[-1227.376,1006.916],[-1225.4,1015.36]],
    [[-1225.144,1009.766],[-1209.038,1006.042]],
    [[-1225.6,1033.722],[-1209.69,1026.629]], [[-1210.749,1056.114],[-1195.2,1054.38]],
    [[-1202.367,1070.348],[-1185.55,1099.3]], [[-1176.113,1076.174],[-1182.08,1099.017]],
    [[-1253.898,1091.203],[-1248.85,1113.218],[-1245.781,1147.459]],
    [[-1244.444,1158.925],[-1244.31,1176.411],[-1238.107,1182.915]],
    [[-1233.422,1154.913],[-1230.328,1168.517]], [[-1224.571,1137.707],[-1219.84,1146.278]],
    [[-1219.338,1078.5],[-1206.161,1095.357]], [[-1197.432,1115.951],[-1199.763,1131.613]],
    [[-1235.256,1094.21],[-1220.032,1080.423]], [[-1217.77,1125.363],[-1201.727,1123.308]],
  ];
  for(const line of borders)for(let i=1;i<line.length;i++) {
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
    const count=Math.ceil(Math.hypot(dx,dz)/2.291);
    for(let j=0;j<count;j++) {
      const t=(j+.23)/count,u=x+t*dx+rand()-.5,v=z+t*dz+rand()-.5;
      const w=1.364+rand()*.784,h=.527+rand()*.672;
      bush(at(u,.143,v),w,h,w*.827);
      for(let b=0;b<9;b++) {
        const a=b*2.41;
        spray(at(u+Math.cos(a)*w*.804,.147,v+Math.sin(a)*w*.63),a,.68+rand()*.746,.393+.511*rand());
      }
    }
  }
  for(const [x,z,a] of [[-1263.89,1034.4,-1.289],[-1257.38,1013.48,1.313],[-1232.83,1014.28,-1.352],
    [-1234.56,1029.86,-.432],[-1218.596,1035.516,-.496],[-1233.636,1080.306,2.454],
    [-1200.061,1078.404,1.117],[-1240.057,1110.801,-1.728],[-1230.274,1140.03,-1.922],
    [-1229.793,1172.248,-1.33],[-1232.962,1184.011,-.863]]) {
    const seat=frame(x,z,a);
    k.bench(seat,.012,2.072);
    light.shade(seat(0,0),1.314,.516,a,.52);
  }
}

function lamps(k:ParkKit) {
  const {g,dark,metal,glow,light}=k;
  const turning=(profile:Plan)=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),7);
  const standard=turning([[.169,-.058],[.134,.182],[.112,.184],[.091,.809],[.068,.814],
    [.047,3.168],[.103,3.174],[.166,3.341]]);
  const rim=turning([[.163,3.766],[.238,3.762],[.249,3.833],[.056,3.999],[.012,4.056]]);
  const lens=turning([[.128,3.327],[.202,3.773]]);
  const band=(r:number)=>turning([[r-.046,0],[r,.032],[r-.029,.073]]);
  for(const [x,z] of [[-1262.04,998.5],[-1242.178,1008.467],[-1250.517,1039.825],[-1271.07,1031.58],
    [-1230.395,1022.481],[-1237.69,1065.37],[-1207.39,1067.59],[-1182.692,1107.154],
    [-1243.161,1094.262],[-1248.518,1115.491],[-1232.042,1139.583],[-1195.813,1138.047],
    [-1248.407,1173.775],[-1227.683,1175.98],[-1221.18,1191.355]]) {
    const f=frame(x,z);
    g.add(standard.clone(),dark,f(0,0));
    g.add(rim.clone(),dark,f(0,0));
    g.add(lens.clone(),glow,f(0,0));
    for(const y of [.191,.773,3.116])g.add(band(y>3?.099:.127),metal,f(0,y));
    light.lamp(f(0,0),7.06,.412);
  }
}

export function huangpuPark(lots:Lot,material:MaterialFactory,font:Font) {
  const k=parkKit(lots,material);
  gardens(k);
  riverStair(k);
  westernPond(k);
  wisteria(k);
  pujiangTide(k);
  planting(k,font);
  lamps(k);
  return k.assemble();
}
