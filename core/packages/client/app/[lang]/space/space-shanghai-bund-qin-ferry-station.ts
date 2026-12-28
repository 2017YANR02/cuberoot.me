import { CircleGeometry } from 'three';
import { localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { back, front, pair, rect, roof, terrace, third, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { emblem, print, roofSigns } from './space-shanghai-bund-qin-ferry-signs';

function rounded(a:number,b:number,z:number,d:number,r:number):Plan {
  const p:Plan=[];
  for(const [x,y,k] of [[b-r,d-r,0],[a+r,d-r,1],[a+r,z+r,2],[b-r,z+r,3]])
    for(let i=0;i<=7;i++){
      const v=(k+i/7)*Math.PI*.5;
      p.push([x+r*Math.cos(v),y+r*Math.sin(v)]);
    }
  return p;
}

function windowSet(k:FerryKit,f:Face,x:number,z:number,y:number,w:number,h:number,broad=false) {
  const {m,plate,pane}=k;
  pane(f,x-w/2,x+w/2,y,y+h,z-.056);
  for(const s of pair) {
    plate(m.dark,f,x+s*w*.5,y+h/2,z,w*.022+.027,h+.084,.163);
    plate(m.iron,f,x+s*w*(broad?.293:.036),y+h/2,z-.012,.053,h,.096);
    plate(m.iron,f,x,y+h*(s+1)/2,z-.013,w+.048,.066,.152);
  }
  for(const t of broad?[.31,.76]:[.486])plate(m.iron,f,x,y+h*t,z-.011,w,.058,.102);
  plate(m.zinc,f,x,y-.055,z+.003,w+.15,.061,.31);
  if(!broad&&y>third){
    for(let i=0;i<6;i++)plate(m.tile,f,x,y+.471+.141*i,z-.163,w-.129,.069,.035);
  }
}

function stationStoreys(k:FerryKit) {
  const {m,slab,box,plate,disk,bar}=k;
  const outer=rounded(-7.69,7.69,-7.58,7.66,2.072);
  slab(m.white,outer,terrace,.353);
  slab(m.white,outer,third,.238);
  slab(m.white,rect(-5.56,5.56,-7.58,7.59),roof,.29);
  slab(m.asphalt,rect(-5.334,5.334,-7.37,7.37),roof+.039,.04);
  // The gallery is open to the terrace at the rear. Two levels of northern
  // glazing read as individual three-part ribbons with opaque spandrels.
  for(const side of pair) {
    const f=side===-1?front:back;
    for(const deck of side===-1?[terrace,third]:[third]){
      const low=deck===terrace,top=low?third-.21:roof-.24;
      const sill=deck+(low?.61:.641),head=deck+(low?2.646:2.695);
      plate(m.white,f,0,(sill+deck)/2,7.438,11.08,sill-deck,.24);
      plate(m.white,f,0,(top+head)/2,7.438,11.08,top-head,.24);
      for(const x of [-3.535,0,3.535]){
        const w=side===-1?2.104:1.724;
        windowSet(k,f,x,7.472,sill,w,head-sill,side===-1);
        for(const s of pair){
          const width=(3.535-w)/2;
          plate(m.white,f,x+s*(w+width)/2,(sill+head)/2,7.433,width+.025,head-sill+.013,.244);
        }
        if(side===-1&&low){
          plate(m.iron,f,x,third-.012,7.552,2.153,1.473,.101);
          for(const t of [-1,-.579,.579,1])plate(m.zinc,f,x+t*1.052,third-.012,7.619,.044,1.48,.043);
          for(const t of [-.715,-.107,.69])plate(m.zinc,f,x,third+t,7.618,2.151,.037,.039);
        }
        if(side===1&&x!==0){
          // Upper pivoted ventilators, shaded in summer.
          const y=head-.036;
          for(const s of pair)bar(m.dark,f(x+s*.826,y,7.485),f(x+s*.826,y-.933,7.804),.044);
          bar(m.dark,f(x-.826,y-.933,7.804),f(x+.826,y-.933,7.804),.051);
          k.batch(m.glass).quad(f(x-.823,y,7.485),f(x+.823,y,7.485),
            f(x+.823,y-.931,7.804),f(x-.823,y-.931,7.804));
        }
      }
      for(const s of pair)plate(m.white,f,s*5.426,(head+sill)/2,7.413,.256,head-sill+.016,.229);
    }
    for(const [y,w,d] of [[roof-.619,.042,.09],[roof-.152,.084,.104],[roof-.025,.134,.178]])
      plate(m.white,f,0,y,7.542,11.224,w,d);
    // Rounded return on the stream-lined white balcony at either end.
    for(const s of pair){
      const bend=(r:number):Plan=>Array.from({length:10},(_,i)=>{
        const a=i*Math.PI/18;
        return planPoint(f,s*(5.539+r*Math.sin(a)),5.457+r*Math.cos(a));
      });
      slab(m.white,[...bend(2.105),...bend(1.896).reverse()],side===-1?8.836:8.712,side===-1?4.52:1.191);
      const leg=localFace(-s*7.527,0,s*Math.PI*.5);
      const z=side===-1?5.166:-4.935;
      plate(m.white,leg,-s*z,6.027,.035,.908,3.403,.166);
    }
    const sideWall=localFace(side*7.568,0,-side*Math.PI/2);
    for(const which of pair) {
      const u=which*2.203;
      windowSet(k,sideWall,u,0,terrace+1.06,1.72,1.703);
    }
    for(const [u,w] of [[-4.24,2.357],[0,2.69],[4.24,2.357]])plate(m.white,sideWall,u,6.014,-.024,w,3.419,.193);
    plate(m.white,sideWall,0,terrace+.534,-.024,10.78,1.068,.199);
    plate(m.white,sideWall,0,7.37,-.024,10.78,.604,.199);
    plate(m.white,sideWall,0,8.278,-.015,11,.93,.215);
    for(const u of [-3.598,0,3.598]) {
      windowSet(k,sideWall,u,-2.153,third+.861,1.769,1.518);
      for(const t of pair)plate(m.white,sideWall,u+t*1.342,9.365,-2.168,.916,3.102,.223);
    }
    for(const [y,h] of [[8.247,.86],[10.568,.745]])plate(m.white,sideWall,0,y,-2.168,10.854,h,.234);
    box(m.white,side*5.392,9.397,-6.356,.229,3.143,2.003);
    box(m.white,side*5.392,9.396,6.356,.245,3.18,2.008);
    for(const z of [-4.918,4.899]){
      disk(m.white,side*7.141,8.194,z,.581,7.743,.581,22);
      box(m.white,side*6.226,11.792,z,1.843,.499,.633);
    }
    for(const y of [11.136,11.837])box(m.white,side*7.164,y,.013,.346,.328,9.668);
    box(m.white,side*5.521,10.96,0,.129,.321,14.952);
    box(m.white,side*5.521,11.185,0,.178,.162,14.995);
    for(const a of [-1,1]) {
      const x=a*4.983;
      bar(m.dark,[x,roof,side*6.514],[x,roof+.327,side*6.514],.054);
      box(m.iron,x,roof+.344,side*6.514,.256,.146,.149);
      box(m.warm,x,roof+.358,side*6.594,.23,.11,.016);
    }
    const x=side*3.223;
    box(m.zinc,x,roof+.326,.225,1.605,.684,2.657);
    for(const zz of [-.471,.907]) {
      disk(m.dark,x,roof+.693,zz,.532,.064,.533,16);
      for(const t of pair)box(m.iron,x+t*.206,roof+.735,zz,.023,.059,1.01);
    }
    box(m.white,side*5.285,9.15,-7.559,.277,3.715,.109);
    box(m.white,side*5.306,9.181,7.551,.236,3.674,.108);
    for(const x of [1.056,4.562]){
      box(m.white,side*x,10.747,-7.641,.156,.352,.195);
      bar(m.white,[side*x,10.443,-7.568],[side*x,10.817,-7.754],.091,.104);
    }
    const vent=localFace(side*6.537,-7.281,Math.PI+side*.516);
    plate(m.dark,vent,0,6.173,.092,.755,1.342,.084);
    plate(m.iron,vent,0,6.164,.143,.622,1.224,.024);
    plate(m.dark,vent,0,6.533,.166,.651,.063,.025);
    k.pane(vent,-.311,.311,5.58,6.763,.158);
  }
  roofSigns(k);
}

// Simple back-of-house partitions prevent long sightlines through all four
// street windows. The staff level has no visitor spawn or public staircase.
function upperRooms(k:FerryKit) {
  const {m,box}=k;
  box(m.wall,-.964,9.451,-1.061,8.72,3.287,.111);
  box(m.wall,1.889,9.429,3.911,.14,3.309,6.84);
  for(const z of [-5.231,-2.323,2.085,5.692]){
    for(const s of pair)box(m.lamp,s*2.851,10.882,z,1.302,.086,.156);
  }
  for(const s of pair){
    for(const x of [-3.535,0,3.535]){
      const z=5.598*s;
      box(m.wall,x,third+.822,z,2.084,.079,.752);
      for(const t of pair)box(m.tile,x+t*.932,third+.416,z,.072,.831,.666);
      box(m.iron,x+.147,third+.995,z,.061,.286,.083);
      box(m.dark,x+.147,third+1.266,z,.631,.396,.081);
      box(m.zinc,x+.147,third+1.279,z-s*.046,.592,.342,.041);
      box(m.iron,x,third+.864,z-s*.762,.47,.577,.162);
      box(m.iron,x,third+.543,z-s*.798,.124,1.097,.157);
    }
  }
}

function landing(k:FerryKit) {
  const {m,box,slab,plate,pane}=k;
  // Recessed doors open onto the step-free riverside terrace.
  for(const s of pair){
    const x=s*5.189;
    box(m.white,x,5.994,7.378,.388,3.347,.395);
    box(m.zinc,x,4.385,7.379,.401,.128,.402);
    box(m.steel,s*1.361,5.656,6.296,.059,2.684,.099);
    pane(back,Math.min(s*1.394,s*5.218),Math.max(s*1.394,s*5.218),4.36,7.01,6.285);
    pane(back,Math.min(s*1.705,s*3.137),Math.max(s*1.705,s*3.137),4.358,6.91,6.395);
    for(const u of [1.725,3.092,4.884])box(m.steel,s*u,5.633,6.393,.027,2.596,.036);
    box(m.steel,s*1.917,5.496,6.449,.027,.623,.029);
    const turn=(r:number):Plan=>Array.from({length:9},(_,i)=>{
      const t=i*Math.PI/16;
      return [s*(5.218+r*Math.sin(t)),4.155+r*Math.cos(t)];
    });
    const bend=turn(2.13);
    for(let i=1;i<bend.length;i++){
      const [a,b]=bend[i-1],[c,d]=bend[i];
      k.batch(m.glass).quad([a,4.35,b],[c,4.35,d],[c,7.01,d],[a,7.01,b]);
      k.bar(m.steel,[a,4.371,b],[c,4.371,d],.077,.081);
      k.bar(m.zinc,[a,7.005,b],[c,7.005,d],.084,.069);
      if(i%4===1)k.bar(m.steel,[a,4.369,b],[a,7.012,b],.042);
    }
    slab(m.wall,[...turn(2.174),...turn(2.081).reverse()],7.592,.551);
    box(m.white,s*7.365,6.021,4.083,.309,3.45,.174);
  }
  box(m.white,0,7.356,7.443,10.805,.951,.217);
  box(m.wall,0,7.26,6.279,11.285,.531,.098);
  for(const y of [6.947,7.05]) box(m.steel,0,y,6.376,10.632,.053,.101);
  for(let i=-10;i<=10;i++)box(m.oak,i*.498,7.373,6.876,.022,.371,1.047);
  for(const z of [6.461,6.825,7.179])box(m.oak,0,7.39,z,10.578,.336,.021);
  print(k,back,m.navy,'上海旅游咨询服务中心',.66,7.494,7.565,5.7,.355);
  print(k,back,m.navy,'Shanghai Tourist Information Center',.66,7.168,7.566,5.613,.124);
  k.g.add(new CircleGeometry(.342,24),m.navy,[-2.833,7.358,7.567]);
  print(k,back,m.trim,'i',-2.833,7.369,7.577,.319,.481);
  // A flat sign on short brackets clears the rounded gallery fascia.
  const f=localFace(6.863,7.254,-.638);
  for(const t of pair)plate(m.zinc,f,t*.617,8.112,-.142,.113,.847,.193);
  plate(m.white,f,0,8.114,0,1.986,1.282,.128);
  for(const s of pair){
    plate(m.red,f,s*.979,8.112,.068,.03,1.25,.016);
    plate(m.red,f,0,8.114+s*.626,.068,1.951,.031,.018);
  }
  print(k,f,m.red,'杨树浦驿站',0,8.228,.085,1.821,.37);
  print(k,f,m.red,'YANGSHUPU STATION',0,7.843,.085,1.804,.145);
}

function marquee(k:FerryKit){
  const {m,box,plate,slab}=k;
  const cap=(d:number)=>rounded(-5.72-d,5.72+d,-8.507-d,-7.196,.561+d);
  slab(m.white,cap(0),5.734,1.897);
  for(const [y,d] of [[5.573,.052],[5.689,.099],[5.781,.129]])slab(m.white,cap(d),y,.061);
  for(const x of [-3.58,.323,3.302]) {
    box(m.wall,x,5.805,-7.816,1.327,.157,.333);
    for(let i=0;i<5;i++)k.disk(m.leaf,x+(i-2)*.232,5.931-.015*(i%2),-7.826,.154,.126+(i%3)*.03,.087,6);
  }
  plate(m.steel,front,-.57,4.475,8.549,7.853,1.118,.12);
  plate(m.navy,front,-.57,4.493,8.622,7.744,.993,.029);
  plate(m.amber,front,-.57,4.017,8.644,7.749,.093,.022);
  plate(m.trim,front,-2.421,4.489,8.647,1.632,1.034,.027);
  emblem(k,front,-2.421,4.523,8.667,.986);
  print(k,front,m.trim,'秦皇岛路渡口',.762,4.665,8.657,3.594,.422);
  print(k,front,m.trim,'QIN HUANG DAO ROAD PIER',.763,4.253,8.661,3.26,.152);
  box(m.white,0,3.556,-7.464,6.66,.48,.377);
  box(m.black,.55,3.528,-7.727,5.82,.412,.204);
  print(k,front,m.led,'请下车推行',-.747,3.532,7.837,2.16,.246);
  box(m.steel,4.85,2.146,-7.732,2.162,3.748,.513);
  box(m.navy,4.85,2.866,-8.018,2.057,2.11,.064);
  const stream=[-.917,-.534,-.308,-.107,.25,.545,.762,.928];
  for(const y of [2.383,2.497,2.648]){
    k.batch(m.sky).chain(stream.map((x,i)=>[4.85+x,y+.043*Math.sin(i*2+y),-8.078]),.014);
  }
  for(let i=0;i<16;i++) {
    const h=.133+((i*79)%13)/37;
    box(i%3?m.sky:m.lamp,4.045+i*.108,2.746+h/2,-8.077,.066,h,.022);
  }
  print(k,front,m.warm,'上海轮渡',-4.85,3.591,8.09,1.465,.242);
  print(k,front,m.trim,'SHANGHAI FERRY',-4.85,2.133,8.089,1.645,.124);
}

export function station(k:FerryKit) {
  stationStoreys(k);
  upperRooms(k);
  landing(k);
  marquee(k);
}
