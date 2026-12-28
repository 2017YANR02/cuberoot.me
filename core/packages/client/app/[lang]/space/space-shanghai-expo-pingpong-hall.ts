import * as THREE from 'three';
import { localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { entranceZ, ground, mezzanine, type Museum, type Skin } from './space-shanghai-expo-pingpong-kit';
import { sign, nameplate } from './space-shanghai-expo-pingpong-type';
import { players } from './space-shanghai-expo-pingpong-relief';

export const carpet = ground+.014;
export const ceiling = 4.375;
export const eastWall = 3.694;
export const westWall = -19.899;
export const divider = -5.5;

function layout(s:Museum) {
  const {m,g,box}=s;
  // 1F follows the Shanghai University of Sport plan. Enter on the left,
  // turn north through the four western rooms, then return on the east.
  const gallery:Plan=[
    [westWall,-26.1],[eastWall,-26.1],[eastWall,7.41],[divider,7.41],[divider,15.91],[westWall,15.91],
  ];
  g.extrude({points:gallery},ground-.042,carpet-ground+.042,m.dais);
  g.extrude({points:gallery},ceiling,mezzanine-ceiling-.123,m.dark);
  const h=ceiling-ground, centre=ground+h/2;
  const wall=(skin:Skin,z:number,left:number,right:number)=>box(skin,(left+right)/2,centre,z,right-left,h,.196);
  const along=(skin:Skin,x:number,lo:number,hi:number)=>box(skin,x,centre,(lo+hi)/2,.196,h,hi-lo);
  const lintel=(z:number,left:number,right:number)=>box(m.dais,(left+right)/2,3.807,z,right-left,1.15,.18);
  along(m.dark,westWall,-26.1,15.91);
  along(m.dark,eastWall,-26.1,7.41);
  wall(m.dark,-26.1,westWall,eastWall);
  for(const [z,left,right] of [[15.91,-18.19,-15.06],[6.98,-18.09,-15.19],[-2.84,-10.1,-6.79],[-14.24,-18.62,-15.7]]) {
    wall(m.dais,z,westWall,left);
    wall(m.dais,z,right,divider);
    lintel(z,left,right);
  }
  along(m.dais,divider,-26.1,-22.82);
  along(m.dais,divider,-19.65,15.91);
  box(m.dais,divider,3.809,-21.235,.19,1.142,3.17);
  wall(m.dais,-14.24,divider,.179);
  wall(m.dais,-14.24,3.198,eastWall);
  lintel(-14.24,.179,3.198);
  wall(m.dais,7.41,divider,-.18);
  wall(m.dais,7.41,2.78,eastWall);
  lintel(7.41,-.18,2.78);
  // Reserve the real vertical circulation bay between the Hall of Fame
  // and the 3D / VR wing. The 1F ceiling ends at the edge of that void.
  const ceilingPlan:Plan=[
    [westWall,15.91],[divider,15.91],[divider,7.41],[eastWall,7.41],[eastWall,-26.1],
    [18.62,-26.1],[18.62,18],[15.35,entranceZ(15.35)],[-19.899,entranceZ(-19.899)],
  ];
  const stair:Plan=[[4.191,5.89],[8.205,5.89],[8.205,-14.97],[4.191,-14.97]];
  g.extrude({points:ceilingPlan,holes:[stair]},ceiling+.037,mezzanine-ceiling-.185,m.white);
  box(m.white,6.196,11.817,-4.54,4.326,.189,21.292);
  box(m.steel,4,5.751,-4.54,.408,2.792,21.21);
  // Leave the mezzanine landing open along the east stringer.
  for(const [a,b] of [[-15.145,-4.97],[-2.634,6.065]]) {
    box(m.steel,8.42,5.751,(a+b)/2,.408,2.792,b-a);
  }
  for(const z of [-15.05,5.966])box(m.steel,6.167,5.762,z,4.039,2.795,.223);
  // The retail, cinema and VR entrances face the central foyer, across
  // the aisle from the international exhibition. Closed rooms stay opaque.
  along(m.white,8.914,-26.09,13.893);
  wall(m.white,13.893,8.91,18.6);
  wall(m.white,-25.961,eastWall,18.692);
  const corridor=localFace(8.814,0,Math.PI/2);
  for(const [z,title,colour] of [[8.85,'Shop',m.brown],[-2.42,'3D',m.blue],[-14.28,'VR',m.green]] as const) {
    s.plane(m.slate,corridor,z,1.87,.033,4.96,3.32);
    for(let j=-1;j<=1;j+=2) {
      s.plane(m.smoke,corridor,z+j*.651,1.595,.057,1.26,2.754);
      s.plane(m.steel,corridor,z+j*.195,1.331,.081,.034,.602);
      s.plane(colour,corridor,z+j*1.816,1.82,.066,.739,1.882);
      s.plane(m.ice,corridor,z+j*1.816,.97,.072,.652,.068);
    }
    sign(s,corridor,title,[z,3.19,.044],1.02,.294,m.opal);
  }
  // Marble enclosing the lift core and the last return to the entry hall.
  box(m.stone,-3.326,centre,11.711,4.538,h,8.53);
  const lift=localFace(-3.59,15.982,0);
  s.plane(m.dark,lift,0,1.584,.014,2.387,2.743);
  for(const j of [-1,1]) {
    s.plane(m.steel,lift,.503*j,1.496,.031,.988,2.559);
    box(m.chrome,-3.59+j*1.087,1.57,16.049,.107,2.714,.084);
  }
  s.plane(m.dark,lift,1.36,1.491,.041,.143,.313);
  s.plane(m.ice,lift,1.36,1.555,.048,.072,.062);
  s.plane(m.dark,lift,0,3.211,.031,.449,.273);
  sign(s,lift,'1',[0,3.219,.038],.114,.149,m.ice);
  const side=localFace(-1.046,11.66,-Math.PI/2);
  s.plane(m.slate,side,0,2.025,.026,2.22,2.417);
  for(const [label,y] of [['2F   China',2.66],['MF   Gallery',2.11],['1F   ITTF',1.558]] as const) {
    sign(s,side,label,[0,y,.041],1.584,.206,m.white);
  }
}

function desk(s:Museum) {
  const {m,g,box,plane,beam}=s;
  const counter=localFace(10.688,17.254,Math.PI);
  const ring=(w:number,d:number)=>roundedPlan(counter,w,d,4,40);
  g.extrude({points:ring(3.24,.69)},ground,.148,m.dark);
  g.extrude({points:ring(3.35,.76)},ground+.139,.832,m.brown);
  g.extrude({points:ring(3.37,.775)},ground+.939,.051,m.opal);
  g.extrude({points:ring(3.44,.824)},ground+.986,.084,m.white);
  for(let k=0;k<43;k++) {
    const x=(k-21)*.136;
    box(m.oak,10.688+x,.74,17.254+.763*(1-(x/3.35)**4)**.25,.048,.793,.028);
  }
  for(const x of [8.63,11.76]) {
    box(m.slate,x,1.297,17.272,.411,.043,.224);
    box(m.steel,x,1.431,17.272,.085,.319,.079);
    box(m.dark,x,1.653,17.272,.644,.352,.077);
    box(m.steel,x,1.641,17.317,.195,.091,.027);
    box(m.dark,x,1.299,16.98,.583,.046,.166);
    const brochure=localFace(x+.67,17.512,0);
    plane(m.blue,brochure,0,1.461,0,.304,.351);
    plane(m.white,brochure,0,1.571,.009,.288,.048);
    box(m.steel,x+.67,1.299,17.49,.349,.045,.194);
  }
  const rear=localFace(12.7,14.016,0);
  plane(m.slate,rear,0,2.26,.016,6.458,3.41);
  plane(m.brown,rear,0,2.26,.026,6.247,3.246);
  sign(s,rear,'游客服务中心',[0,2.952,.043],2.82,.385,m.opal);
  sign(s,rear,'Visitor Service',[0,2.476,.041],2.473,.221,m.white);
  for(const j of [-2,-1,0,1,2]) {
    plane(j%2?m.white:m.steel,rear,j*.925,1.553,.042,.734,.78);
    plane(j%2?m.blue:m.slate,rear,j*.925,1.819,.046,.683,.167);
  }
  for(const x of [9.11,16.48]) {
    box(m.stone,x,2.307,14.185,.405,4.189,.448);
    box(m.opal,x,2.421,14.418,.024,3.905,.019);
  }
  // Queue posts leave both the door axis and the gallery entrance open.
  for(const z of [15.53,17.81,20.17]) {
    s.cylinder(m.chrome,[6.319,.261,z],.187,.098,12,.123);
    s.cylinder(m.steel,[6.319,.766,z],.035,.974,8);
    s.cylinder(m.dark,[6.319,1.231,z],.066,.131,8);
    if(z<20)beam(m.red,[6.319,1.224,z],[6.319,1.224,z<16?17.81:20.17],.051,.024);
  }
}

function foyer(s:Museum) {
  const {m,box,beam,plane,cylinder,g}=s;
  const wall=localFace(-10.349,16.062,0);
  plane(m.stone,wall,0,2.317,.001,9.381,4.201);
  // Polished stone corner and the two-line backlit identification panel.
  for(let j=0;j<=4;j++)plane(m.matte,wall,0,.605+.889*j,.005,9.349,.011);
  for(let j=0;j<7;j++)plane(m.matte,wall,-4.131+1.371*j,2.316,.006,.009,4.184);
  const plaque=localFace(-7.798,16.113,0);
  box(m.steel,-7.798,2.232,16.113,3.974,1.203,.073);
  plane(m.ice,plaque,0,2.232,.044,3.903,1.155);
  nameplate(s,plaque,2.232,.067,3.541,m.dark);
  players(s);
  // Circular perforation grilles, a perimeter cove and recessed spots.
  for(const x of [-16.81,-11.46,-6.33,-.24,4.91,10.74]) {
    for(const z of [18.54,21.64,24.82,27.433]) {
      if(z>entranceZ(x)-.756)continue;
      cylinder(m.slate,[x,4.371,z],.147,.079,12);
      cylinder(m.opal,[x,4.322,z],.105,.029,12);
    }
    if(x<0) {
      box(m.steel,x,4.355,20.112,.794,.127,.742);
      for(let k=0;k<13;k++)box(m.matte,x,4.284,19.807+k*.05,.702,.021,.017);
    }
  }
  for(const j of [0,1,2,3]) {
    const z=17.084+.312*j;
    for(let k=0;k<27;k++) {
      const x=-14.713+k*.359;
      const hole=new THREE.CircleGeometry(.043,6).rotateX(Math.PI/2);
      g.add(hole,m.matte,[x,4.399,z]);
    }
  }
  beam(m.ice,[-15.058,4.271,16.249],[-1.045,4.271,16.249],.089,.139);
  box(m.white,-8.042,4.329,16.337,14.149,.148,.192);
  for(const x of [-17.04,-12.76,-8.48]) {
    const z=entranceZ(x)-2.24;
    const f=localFace(x,z,-.303);
    for(const j of [-1,1])box(m.slate,...f(j*.94,.408),.092,.406,.43);
    for(let j=-2;j<=2;j++)beam(m.oak,f(-1.292,.649,j*.124),f(1.292,.649,j*.124),.099,.096);
  }
  // Two waist-height turnstiles on the near side, with a fully open accessible bay.
  for(const z of [17.289,19.704,21.623]) {
    const plan=roundedPlan(localFace(-5.214,z,0),.824,.165,4,16);
    g.extrude({points:plan},ground,.906,m.steel);
    box(m.slate,-5.214,1.139,z,1.397,.061,.264);
    box(m.green,-4.755,1.176,z,.248,.017,.172);
  }
  // Down the eastern aisle the overhead signs are attached to ceiling rails.
  for(const z of [11.11,6.55,-16.118]) {
    for(const x of [5.441,7.154])box(m.steel,x,4.017,z,.041,.754,.051);
    box(m.slate,6.298,3.598,z,2.765,.396,.117);
    sign(s,localFace(6.298,z,0),z>10?'1F    ITTF':z>0?'3D    VR':'VR',[0,3.61,.075],1.793,.217,m.ice);
  }
}

export function museumHall(s:Museum) {
  layout(s);
  desk(s);
  foyer(s);
}
