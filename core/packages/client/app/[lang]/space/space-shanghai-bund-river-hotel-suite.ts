import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { pair, pi, roomWidth, suite as y, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { chair, flower, turn } from './space-shanghai-bund-river-hotel-decor';
import { bath } from './space-shanghai-bund-river-hotel-bath';
import { bedroom } from './space-shanghai-bund-river-hotel-bedroom';

function parquet(k: RiverHotel,f: Face,left: number,right: number,near: number,far: number) {
  const {m,g,slab}=k;
  slab(f,right-left,near-far,[(left+right)/2,y-.006,(near+far)/2],m.parquet,.52);
  // Alternate rectangular strips over the continuous parquet backing.
  const nx=Math.floor((right-left)/.39),nz=Math.floor((near-far)/.39);
  const dx=(right-left)/nx,dz=(near-far)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++) {
    const along=(i+j)%2===0;
    const part=new THREE.PlaneGeometry((along?.315:1)*dx-.003,(along?1:.315)*dz-.003);
    onFace(g,f,part.rotateX(-pi/2).translate(left+(i+(along?.484:.5))*dx,y,near-(j+(along?.5:.484))*dz),m.teak);
  }
}

function sitting(k: RiverHotel) {
  const {m,g,river:f,box,round,disc,shadow}=k;
  box(f,[.104,2.413,3.242],[3.568,y+1.208,-6.919],m.drape);
  box(f,[.257,.175,3.302],[3.447,y+2.543,-6.512],m.ivory);
  box(f,[.046,.042,3.271],[3.378,y+2.443,-6.512],m.bulb);
  // L sofa and a low lacquer table on the woven mat.
  box(f,[1.885,2.717,.154],[2.817,y+1.345,-8.624],m.ivory);
  box(f,[1.693,.17,.843],[2.694,y+.139,-8.067],m.wood);
  box(f,[.747,.17,1.021],[3.092,y+.139,-7.226],m.wood);
  round(f,[1.73,.268,.862],[2.688,y+.326,-8.023],m.silk,.047);
  round(f,[.779,.269,1.041],[3.106,y+.326,-7.096],m.silk,.047);
  round(f,[1.699,.704,.158],[2.687,y+.504,-8.421],m.silk,.056,-.051);
  round(f,[.777,.502,.145],[3.124,y+.58,-7.581],m.silk,.059,-.116);
  round(f,[.145,.294,.823],[1.889,y+.548,-8.033],m.silk);
  for (const d of pair) round(f,[.526,.452,.22],[2.687+d*.304,y+.651,-8.212],d<0?m.drape:m.silk,.083,-.21);
  k.slab(f,2.11,2.364,[2.317,y+.023,-7.233],m.drape,.282);
  for(const d of pair) {
    box(f,[.024,.008,2.191],[2.317+d*.959,y+.026,-7.233],m.ivory);
    box(f,[1.929,.008,.026],[2.317,y+.029,-7.233+d*1.096],m.ivory);
  }
  const coffee=turn(f,2.173,-7.013,-.211);
  for(const d of pair) for(const s of pair) box(coffee,[.029,.233,.029],[.248*d,y+.132,.157*s],m.wood);
  for(const [r,level,h] of [[.45,.286,.192],[.467,.391,.036]]) {
    const leaf=new THREE.CylinderGeometry(r,r,h,20).scale(1,1,.71);
    onFace(g,coffee,leaf.translate(0,y+level,0),h>.1?m.wood:m.nero);
  }
  disc(coffee(.106,y+.417,.094),.135,.024,m.silk,12);
  for(let i=0;i<5;i++) k.globe(coffee(.106+Math.cos(i*1.267)*.064,y+.462,.094+Math.sin(i*1.267)*.066),.042,i%2?m.gold:m.red);
  box(coffee,[.168,.023,.194],[-.173,y+.423,-.045],m.ivory);
  shadow(f(2.173,y,-7.013),.579);
  shadow(f(2.739,y,-7.885),.951,.684);
  // Desk, writing mat and polished task lamp.
  const desk=turn(f,3.518,-5.537,pi/2);
  box(desk,[1.893,.071,.568],[0,y+.709,.293],m.wood);
  box(desk,[1.896,.016,.574],[0,y+.752,.294],m.nero);
  box(desk,[.672,.473,.529],[-.58,y+.467,.282],m.wood);
  for (const d of pair) {
    box(desk,[.045,.685,.434],[d*.889,y+.341,.274],m.wood);
    box(desk,[.57,.171,.033],[-.58,y+.448+.106*d,.559],m.teak);
    box(desk,[.067,.029,.028],[-.58,y+.45+.106*d,.588],m.gold);
  }
  box(desk,[.596,.019,.372],[.277,y+.763,.326],m.drape);
  flower(k,desk,[.767,y+.763,.272],.084);
  disc(desk(-.628,y+.777,.231),.11,.033,m.silver);
  disc(desk(-.628,y+1.013,.231),.014,.49,m.silver,8);
  disc(desk(-.628,y+1.229,.231),.201,.071,m.silver,16,.07);
  disc(desk(-.628,y+1.192,.231),.147,.023,m.bulb);
  chair(k,turn(desk,.302,.942,-.147),y);
  k.light(desk(-.628,y+1.117,.231));
}

function passage(k: RiverHotel) {
  const {m,box,disc,globe,light,river:f}=k;
  const left=-5.267,right=9.618,w=right-left,c=(left+right)/2;
  k.slab(f,w,2.023,[c,y,-10.931],m.drape,.314);
  box(f,[w,.127,2.022],[c,y+2.446,-10.931],m.wood);
  box(f,[w,2.48,.147],[c,y+1.228,-11.91],m.wood);
  for(const x of [left,right]) box(f,[.127,2.47,2.055],[x,y+1.224,-10.924],m.wood);
  for(const z of [-11.693,-10.133]) box(f,[w,.007,.043],[c,y+.004,z],m.gold);
  const opening=1.168;
  box(f,[opening,.611,.168],[1.129,y+2.407,-9.904],m.wood);
  box(f,[5.837,2.742,.169],[-2.371,y+1.364,-9.904],m.wood);
  box(f,[right-1.709,2.742,.169],[(right+1.709)/2,y+1.364,-9.904],m.wood);
  for (const x of [.528,1.73]) box(f,[.091,2.219,.21],[x,y+1.095,-9.904],m.teak);
  box(f,[.064,2.109,1.098],[.553,y+1.053,-9.32],m.wood);
  box(f,[.091,.036,.193],[.619,y+.987,-8.903],m.gold);
  for(let j=-1;j<=1;j++) {
    const x=1.129+4.869*j;
    if (j) {
      box(f,[1.046,2.142,.034],[x,y+1.066,-10.004],m.teak);
      box(f,[.159,.043,.109],[x-.283,y+1.046,-10.051],m.gold);
    }
    // Lit shelves in the wood-lined passage mark individual entrances.
    const niche=turn(f,x+1.303,-9.953,pi);
    box(niche,[.641,2.461,.259],[0,y+1.232,.097],m.wood);
    box(niche,[.487,.761,.047],[0,y+1.431,.227],m.ivory);
    box(niche,[.512,.033,.198],[0,y+1.107,.323],m.teak);
    box(niche,[.546,.036,.209],[0,y+1.792,.323],m.bulb);
    box(niche,[.542,.654,.019],[0,y+1.44,.44],m.clear);
    disc(niche(0,y+1.179,.342),.082,.103,m.gold,8);
    globe(niche(0,y+1.329,.336),.098,m.silk,[1,1.471,.68]);
    disc(niche(0,y+1.472,.336),.039,.124,m.silk,8,.057);
    light(niche(0,y+1.73,.34));
    box(f,[.106,2.393,.227],[x+.887,y+1.21,-11.753],m.wood);
    disc(f(x,y+2.376,-10.971),.088,.042,m.bulb);
    light(f(x,y+2.274,-10.971));
  }
}

function casing(k: RiverHotel) {
  const {m,box,river:f}=k;
  box(f,[7.524,.126,9.52],[0,y+2.801,-5.062],m.ivory);
  for (const d of pair) {
    box(f,[.124,2.812,9.58],[d*3.679,y+1.384,-5.086],m.ivory);
    box(f,[.049,.114,9.563],[d*3.605,y+.067,-5.086],m.wood);
    const x=d*k.riverWidth/8;
    const w=roomWidth-.076;
    box(f,[w,.597,.185],[x,y+.279,-.436],m.ivory);
    box(f,[w,.377,.177],[x,y+2.604,-.436],m.ivory);
    box(f,[w,.026,.311],[x,y+.576,-.403],m.nero);
    for(const s of pair) box(f,[.044,1.879,.272],[x+s*w/2,y+1.498,-.376],m.iron);
    box(f,[1.169,2.812,.171],[d*3.157,y+1.384,-.434],m.ivory);
  }
  box(f,[1.719,2.811,.177],[0,y+1.384,-.432],m.ivory);
  box(f,[.167,2.788,5.113],[0,y+1.386,-2.926],m.ivory);
  box(f,[.165,2.787,2.851],[0,y+1.385,-8.407],m.ivory);
  box(f,[.174,.479,1.538],[0,y+2.551,-6.218],m.ivory);
  for(const z of [-5.488,-6.98]) box(f,[.213,2.358,.071],[0,y+1.168,z],m.wood);
  // Sliding bathroom partition and threshold.
  box(f,[2.116,2.761,.123],[2.65,y+1.386,-4.407],m.marble);
  box(f,[.336,2.761,.124],[.201,y+1.386,-4.406],m.ivory);
  box(f,[1.283,.481,.131],[.963,y+2.538,-4.406],m.ivory);
  for (const x of [.367,1.596]) box(f,[.069,2.376,.153],[x,y+1.176,-4.406],m.wood);
  box(f,[1.249,.038,.186],[.978,y+.004,-4.406],m.marble);
  box(f,[3.659,.326,1.789],[1.819,y+2.637,-8.989],m.ivory);
  for(let i=0;i<3;i++) box(f,[2.303,.022,.024],[1.842,y+2.54+i*.043,-8.085],m.nero);
  const shelf=turn(f,.087,-7.909,-pi/2);
  for(const d of pair) box(shelf,[.057,2.499,.386],[d*.697,y+1.253,.189],m.wood);
  box(shelf,[1.34,2.498,.064],[0,y+1.253,.012],m.wood);
  box(shelf,[1.357,.788,.383],[0,y+.39,.182],m.wood);
  box(shelf,[1.359,.74,.383],[0,y+2.068,.182],m.wood);
  box(shelf,[1.389,.043,.448],[0,y+.797,.218],m.nero);
  box(shelf,[.573,.021,.239],[.278,y+.831,.181],m.silver);
  for (const d of pair) {
    k.disc(shelf(.308+.113*d,y+.897,.173),.06,.124,m.silk,10);
    k.disc(shelf(.308+.113*d,y+.959,.173),.051,.011,m.nero,10);
  }
  k.disc(shelf(-.242,y+.987,.171),.127,.316,m.silver,10,.081);
  k.disc(shelf(-.242,y+1.161,.171),.079,.048,m.nero,10);
}

export function guestSuite(k: RiverHotel) {
  const {river:f,disc,m}=k;
  casing(k);
  passage(k);
  parquet(k,f,-3.69,0,-.384,-9.962);
  parquet(k,f,0,3.69,-4.385,-9.962);
  bedroom(k);
  bath(k);
  sitting(k);
  for(const [x,z,h] of [[-1.075,-3.768,2.719],[-2.392,-5.611,2.719],[2.135,-6.671,2.719],
    [1.271,-9.194,2.452],[1.064,-3.452,2.719],[2.618,-1.224,2.719]]) {
    disc(f(x,y+h,z),.064,.046,m.bulb,10);
    k.light(f(x,y+h-.088,z));
  }
}
