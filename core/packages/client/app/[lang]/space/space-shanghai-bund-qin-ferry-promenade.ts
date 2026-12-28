import { IcosahedronGeometry } from 'three';
import { pair, street, terrace, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { spanDeck } from './space-shanghai-walkway';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const top=terrace+.027;
const half=1.538;
const far=28.781;
const turnY=2.228;

// OSM 1370139918. Keep the two east runs independent so a pedestrian can
// reverse direction at either end without crossing the ferry gates below.
function ramp(k:FerryKit,a:Vec3,b:Vec3,posts:number) {
  const {m,g,bar,guard}=k;
  const at=(t:number,side:number,h=0):Vec3=>[
    a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t+side*half,
  ];
  spanDeck(g,m.stone,[at(0,-1),at(1,-1)],[at(0,1),at(1,1)],.405);
  for(const s of pair){
    guard([at(0,s*.965),at(1,s*.965)],m.dark,1.118,1.634,m.iron,4);
    bar(m.iron,at(0,s*.989,-.385),at(1,s*.989,-.385),.096,.072);
    bar(m.white,at(0,s*.947,.052),at(1,s*.947,.052),.157,.104);
    bar(m.warm,at(0,s*.999,-.263),at(1,s*.999,-.263),.024,.022);
    const n=Math.round((b[0]-a[0])*2.32);
    for(let i=1;i<n;i++)bar(m.dark,at(i/n,s*.959,.141),at(i/n,s*.959,1.054),.015);
  }
  for(let j=1;j<=posts;j++){
    const t=j/(posts+1),[x,y,z]=at(t,0,-.409);
    if(y>.674){
      k.disk(m.iron,x,(y-.213)/2,z,.166,y+.159,.167,8);
      k.box(m.iron,x,y-.119,z,.396,.251,2.724);
      k.box(m.steel,x,.16,z,.62,.277,.626);
    }
    // A shallow expansion strip sits across the deck above each bearing.
    bar(m.zinc,at(t,-.914,.004),at(t,.914,.004),.069,.009);
  }
}

function eastTurn(k:FerryKit) {
  const {g,m,guard,bar}=k;
  const arc=(d:number,h=0):Vec3[]=>Array.from({length:13},(_,j)=>{
    const t=j*Math.PI/12;
    return [far+Math.sin(t)*d,turnY+h,3.716-Math.cos(t)*d];
  });
  spanDeck(g,m.stone,arc(1.817+half),arc(1.817-half),.405);
  for(const s of pair){
    guard(arc(1.817+s*half*.965),m.dark,1.118,1.634,m.iron,4);
    k.batch(m.iron).chain(arc(1.817+s*half*.989,-.385),.064);
    k.batch(m.warm).chain(arc(1.817+s*half*.998,-.264),.027);
  }
  for(const z of [2.247,5.113]){
    bar(m.iron,[far+.85,-.27,z],[far+.85,1.895,z],.361);
    k.box(m.iron,far+.855,1.751,z,1.73,.188,.647);
  }
}

function lampPost(k:FerryKit,x:number,y:number,z:number,height:number,arms:number) {
  const {m,disk,bar}=k;
  disk(m.dark,x,y+.101,z,.193,.202,.149,8);
  disk(m.dark,x,y+.471,z,.117,.611,.078,8);
  disk(m.dark,x,y+height/2,z,.063,height,.042,8);
  disk(m.iron,x,y+height-.026,z,.097,.277,.119,8);
  for(let j=0;j<arms;j++){
    const t=j*2*Math.PI/arms;
    const at=(d:number,h:number):Vec3=>[x+Math.cos(t)*d,y+height+h,z+Math.sin(t)*d];
    const curve=Array.from({length:8},(_,i)=>at(.341*(1-Math.cos(i*Math.PI/7)),.405*Math.sin(i*Math.PI/7)));
    k.batch(m.dark).chain(curve,.044);
    const [u,v,w]=curve[7];
    bar(m.dark,[u,v,w],[u,v-.105,w],.063);
    disk(m.iron,u,v-.17,w,.221,.175,.067);
    disk(m.dark,u,v-.263,w,.264,.033);
    disk(m.warm,u,v-.321,w,.087,.093,.171);
  }
}

function riversideTree(k:FerryKit,x:number,z:number,index:number) {
  const {m,disk,bar,g}=k;
  const trunk:Vec3=[x,street+2.131,z];
  disk(m.tile,x,street+.123,z,.842,.246,.876,10);
  disk(m.teak,x,street+.249,z,.733,.024,.717,8);
  disk(m.teak,x,street+1.254,z,.129,2.061,.087,8);
  for(let i=0;i<6;i++){
    const angle=i*2.397+index*1.04,h=street+2.955+i*.211+.163*Math.sin(index*7.337);
    const f=1.213-.147*i;
    const top:Vec3=[x+Math.cos(angle)*f,h,z+Math.sin(angle)*f];
    bar(m.teak,trunk,top,.052,.054,5);
    const foliage=new IcosahedronGeometry(.975+.107*Math.cos(angle),0);
    foliage.scale(1.174,1.131-.077*i,1.145).rotateY(angle);
    g.add(foliage,m.leaf,top);
  }
}

export function promenade(k:FerryKit) {
  const {m,guard,slab,box}=k;
  const plan:Plan=[[-10.747,7.563],[-7.77,7.563],[-7.77,4.65],[-7.373,4.65],[-6.58,6.273],
    [-5.45,6.324],[5.439,6.324],[6.491,6.137],[7.33,4.784],[7.737,4.177],[7.737,3.995],
    [11.833,3.995],[11.833,10.639],[-10.747,10.639]];
  slab(m.stone,plan,top,.418);
  const on=(p:Plan)=>p.map(([x,z]):Vec3=>[x,top,z]);
  guard(on([[-10.747,10.585],[11.772,10.585],[11.772,7.017]]),m.dark,1.118,1.634,m.iron,4);
  guard(on([[-10.747,7.617],[-7.716,7.617],[-7.716,5.397]]),m.dark,1.118,1.634,m.iron,4);
  guard(on([[7.757,4.049],[11.833,4.049]]),m.dark,1.118,1.634,m.iron,4);
  for(const x of [-9.388,-5.481,5.491,10.564]) {
    box(m.iron,x,2.016,9.088,.291,3.891,.318);
    box(m.iron,x,3.831,9.088,.47,.249,2.949);
  }
  ramp(k,[-54.456,street,9.917],[-10.747,top,9.101],6);
  ramp(k,[11.833,top,5.533],[far,turnY,5.533],2);
  ramp(k,[10.001,street,1.899],[far,turnY,1.899],2);
  eastTurn(k);
  for(const x of [-9.838,10.391])lampPost(k,x,top,10.166,3.852,2);
  slab(m.stone,[[-58.514,7.838],[-54.456,8.379],[-54.456,11.455],[-58.563,14.743],[-60.016,13.405]],street,.421);
  const forecourt:Plan=[[-20.958,40.694],[-17.758,36.167],[-17.58,32.17],[-15.841,-15.933],
    [-11.974,-15.933],[-11.974,7.745],[-8.24,7.745],[-8.24,39.52],[-11.375,39.52],[-11.375,46.703],[-16.37,46.703]];
  slab(m.stone,forecourt,street,.581);
  for(const [i,z] of [-4.894,17.416,26.385,33.072].entries()){
    riversideTree(k,-14.854-z*.019,z,i);
  }
  guard([[-8.374,street,16.866],[-8.374,street,39.381],[-11.512,street,39.381],
    [-11.512,street,46.545],[-16.299,street,46.545]],m.dark,1.084);
  for(const z of [17.436,29.624,42.697]){
    const x=z>39?-13.725:-10.513;
    lampPost(k,x+1.032,street,z,4.122,3);
    for(let i=0;i<4;i++)box(m.wood,x+i*.151,street+.487,z-2.164,.13,.072,2.561);
    for(let i=0;i<3;i++)box(m.wood,x-.04-i*.039,street+.643+i*.135,z-2.164,.068,.121,2.547);
    for(const t of pair) {
      const a=z-2.164+t*1.046;
      box(m.iron,x+.209,street+.228,a,.085,.441,.09);
      box(m.iron,x+.209,street+.419,a,.636,.064,.081);
      k.bar(m.iron,[x-.026,street+.411,a],[x-.142,street+.981,a],.057);
    }
  }
}
