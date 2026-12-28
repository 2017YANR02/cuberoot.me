import { TorusGeometry } from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { length, lobby, rect, sides, upper, type Hospital } from './space-shanghai-bund-qin-hospital-kit';
import { bayLights, plant, settee, teaTable } from './space-shanghai-bund-qin-hospital-furnish';
import { label } from './space-shanghai-bund-qin-hospital-signs';

const ceiling=3.718;
const pitch=length/14;
const centre=lobby+1.887;
function privacyDoor(k:Hospital,f:Face,z:number,y:number,glass:boolean){
  const {m,plate}=k;
  plate(m.iron,f,z,y+1.236,.004,1.421,2.467,.157);
  plate(glass?m.frost:m.oak,f,z,y+1.189,.091,1.281,2.381,.056);
  plate(m.zinc,f,z+.439,y+1.161,.152,.053,.544,.063);
  if(glass){
    for(const dy of [1.398,1.522,1.591])plate(m.white,f,z,y+dy,.123,1.259,.037,.016);
  }else{
    plate(m.gold,f,z+.919,y+1.592,.062,.273,.175,.079);
  }
}

function corridors(k:Hospital,y:number,a:number,b:number){
  const {m,box,bar}=k;
  const height=4.512;
  // Leave a two-sided cross passage from both north stair landings and an
  // unobstructed 3.6 metre spine behind the public reception rooms.
  for(const x of [-8.637,2.057])box(m.cream,x,y+height*.5,-.043,.191,height,60.848);
  for(const [lo,hi] of [[-30.467,a],[b,30.381]]){
    box(m.cream,6.056,y+height*.5,(hi+lo)*.5,.185,height,hi-lo);
    for(const z of [lo,hi])box(m.cream,10.817,y+height*.5,z,9.596,height,.177);
  }
  for(const z of [-30.454,30.437]){
    box(m.plaster,-6.667,y+height*.5,z,17.508,height,.218);
    for(const x of [-11.708,-1.798,11.714])box(m.plaster,x,y+height*.5,z,5.814,height,.18);
  }
  for(let j=-5;j<=5;j++){
    const z=j*pitch;
    // Square heads express the flat-slab warehouse frame in the unlined bays.
    for(const x of [-10.391,-5.205,-.001,10.393]) {
      if(x>9&&z>a-.435&&z<b+.436)continue;
      box(m.cream,x,y+2.224,z,.473,4.467,.471);
      box(m.cream,x,y+4.288,z,1.066,.421,1.052);
    }
    if(j%2===0)box(m.plaster,-11.994,y+height*.5,z,6.463,height,.16);
    if(z<a-1.68||z>b+1.68)privacyDoor(k,localFace(5.978,0,Math.PI/2),z,y,true);
    if(j%2===0)privacyDoor(k,localFace(2.177,0,-Math.PI/2),-z,y,false);
  }
  box(m.white,4.116,y+3.357,0,3.861,.223,60.814);
  for(const s of sides){
    const x=4.091+s*1.548;
    box(m.gold,x,y+3.211,0,.128,.084,60.617);
    box(m.glow,x+s*.137,y+3.227,0,.103,.043,60.72);
    box(m.zinc,x,y+.009,0,.035,.016,60.803);
  }
  for(let j=-9;j<=9;j++){
    const v=j*3.149;
    bar(m.light,[3.673,y+3.201,v],[4.646,y+3.201,v],.159,.044);
  }
  for(const s of sides){
    box(m.cream,.09,y+3.704,s*32.892,30.317,.289,4.911);
    for(let i=-4;i<=4;i++){
      box(m.light,i*3.151,y+3.542,s*32.892,.886,.048,.168);
    }
  }
  box(m.white,10.792,y+ceiling+.088,(a+b)/2,9.514,.186,b-a);
  box(m.plaster,6.241,y+3.531,(a+b)/2,.527,.759,b-a);
}

function counter(k:Hospital){
  const {m,plate,bar}=k;
  const f=localFace(6.225,7.645,-Math.PI/2);
  plate(m.oak,f,0,centre,0,6.677,3.731,.233);
  for(const t of sides)plate(m.oak,f,3.278*t,centre,.94,.189,3.727,1.995);
  plate(m.oak,f,0,lobby+3.443,.922,6.699,.561,2.257);
  plate(m.glow,f,0,lobby+3.128,1.69,6.091,.048,.188);
  plate(m.copper,f,0,centre,.127,5.982,2.426,.087);
  label(k,f,m.white,'首尔丽格',[0,lobby+2.424,.183],1.892,.397);
  label(k,f,m.white,'SeouLeaguer',[0,lobby+2.017,.186],2.637,.238);
  plate(m.dark,f,0,lobby+.122,1.707,6.528,.228,.841);
  plate(m.gold,f,0,lobby+.672,1.688,6.594,.907,.868);
  plate(m.cream,f,0,lobby+1.153,1.669,6.664,.087,1.028);
  plate(m.glow,f,0,lobby+1.079,2.139,6.349,.035,.028);
  for(let j=-6;j<=6;j++){
    bar(m.patina,f(j*.434-.224,lobby+.294,2.132),f(j*.434+.077,lobby+1.041,2.134),.012,.011);
  }
  for(const t of sides){
    const p=t*1.475;
    plate(m.zinc,f,p,lobby+1.244,1.575,.399,.074,.298);
    plate(m.zinc,f,p,lobby+1.369,1.587,.081,.313,.057);
    plate(m.white,f,p,lobby+1.629,1.597,.616,.441,.081);
    plate(m.zinc,f,p,lobby+1.637,1.652,.081,.079,.036);
    plate(m.blue,f,t*2.52,lobby+1.341,2.001,.294,.297,.039);
    plate(m.white,f,t*2.52,lobby+1.366,2.026,.183,.13,.025);
  }
  plant(k,7.976,lobby+1.204,7.646,.103,true);
}

function teaNiche(k:Hospital){
  const {m,box,plate}=k;
  const f=localFace(10.456,4.859,Math.PI);
  plate(m.oak,f,0,upper+1.743,.178,5.959,3.496,.131);
  plate(m.white,f,0,upper+1.847,.282,4.993,2.951,.173);
  for(const t of sides)plate(m.white,f,t*2.481,upper+1.689,1.018,.205,3.344,1.823);
  plate(m.white,f,0,upper+3.295,1.138,5.184,.283,2.158);
  plate(m.light,f,0,upper+3.118,2.042,4.931,.079,.296);
  plate(m.black,f,0,upper+.19,1.698,4.696,.359,.838);
  plate(m.white,f,0,upper+.734,1.661,4.739,.891,.871);
  plate(m.pale,f,0,upper+1.204,1.694,4.759,.093,.921);
  plate(m.gold,f,0,upper+2.194,.408,1.545,1.341,.086);
  plate(m.pale,f,0,upper+2.194,.468,1.461,1.282,.061);
  for(let j=0;j<7;j++){
    const t=j*2*Math.PI/7;
    const x=.294*Math.cos(t),v=.292*Math.sin(t);
    k.bar(m.red,f(x*.053,upper+2.178+v*.057,.523),f(x,upper+2.179+v,.524),.186,.193,7);
  }
  for(let j=0;j<4;j++){
    const x=11.154+j*.178;
    k.disk(m.white,x,upper+1.325,3.229,.066,.151,.073,9);
    k.disk(m.patina,x,upper+1.411,3.229,.058,.014,.057,8);
  }
  box(m.iron,8.987,upper+1.521,3.405,.419,.583,.387);
  box(m.zinc,8.982,upper+1.596,3.174,.354,.26,.083);
  plant(k,10.117,upper+1.258,3.011,.185,true);
}

function reception(k:Hospital){
  const {m,slab,box}=k;
  slab(m.dark,rect(6.088,15.343,4.829,10.347),lobby+.017,.024);
  for(const s of sides){
    const z=7.588+s*5.153;
    box(m.oak,10.751,lobby+.012,z,9.285,.023,4.844);
    bayLights(k,11.627,lobby+ceiling,z,4.566,2.894);
    const wall=localFace(14.327,z,Math.PI/2);
    settee(k,wall,lobby+.023,2,m.slate);
    teaTable(k,12.789,lobby+.023,z,false);
    settee(k,localFace(11.343,z,-Math.PI/2),lobby+.023,1,m.sofa);
    plant(k,14.253,lobby+.023,z+s*1.582,.374);
    for(const d of sides) {
      const a=z+1.953*d;
      box(m.plaster,15.063,lobby+1.76,a,.226,3.418,.504);
      box(m.copper,15.042,lobby+1.329,a,.303,.126,.539);
    }
  }
  for(const z of [5.618,9.592])bayLights(k,11.823,lobby+ceiling,z,5.294,2.791);
  counter(k);
}

function upperLounge(k:Hospital){
  const {m,box,plate,slab}=k;
  const z=-2.536;
  const wall=localFace(6.118,z,-Math.PI/2);
  slab(m.dark,rect(6.025,15.329,-9.978,4.982),upper+.014,.023);
  plate(m.pale,wall,0,upper+1.835,0,8.623,3.666,.132);
  for(const t of sides){
    plate(m.oak,wall,t*4.591,upper+1.843,.016,.761,3.688,.177);
    plate(m.light,wall,t*4.218,upper+1.847,.126,.039,3.686,.048);
    const x=6.814;
    settee(k,localFace(x,z+t*1.161,-Math.PI/2),upper+.016,2,m.sofa);
    teaTable(k,8.349,upper+.016,z+t*1.149,true,t===1);
    plant(k,6.871,upper+.016,z+t*3.246,.487);
    box(m.gold,7.052,upper+.911,z+t*2.351,.343,1.805,.428);
    box(m.glow,7.052,upper+1.858,z+t*2.351,.365,.199,.449);
  }
  label(k,wall,m.light,'SEOULEAGUER',[0,upper+2.416,.087],3.175,.321);
  label(k,wall,m.light,'MEDICAL SKIN CENTER',[0,upper+1.991,.091],2.988,.157);
  const x=9.647;
  for(const [r,h,w] of [[2.416,.064,.069],[1.826,.276,.042],[1.339,.274,.053]]){
    const geo=new TorusGeometry(r,w,6,48).rotateX(Math.PI/2);
    k.g.add(geo,r===1.826?m.gold:m.light,[x,upper+ceiling-h,z]);
  }
  k.disk(m.white,x,upper+ceiling-.126,z,2.207,.248,2.168,44);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    k.disk(m.light,x+1.979*Math.cos(a),upper+ceiling-.264,z+1.979*Math.sin(a),.079,.044,.082,7);
  }
  teaNiche(k);
}

export function clinic(k:Hospital) {
  corridors(k,lobby,0,3*pitch);
  corridors(k,upper,-2*pitch,pitch);
  reception(k);
  upperLounge(k);
}
