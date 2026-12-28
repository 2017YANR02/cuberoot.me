import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { arc, both, doric, shift, span, uplight, type NewsKit } from './space-bund-news-kit';

function balconyWindow(k:NewsKit, f:Face, width:number) {
  const {m,box,flat,cut,shape,rail,rod,oval}=k;
  // Raised surround, Roman arch, wedge-shaped keystone and wrought balcony.
  // The opening turns both corners and continues onto each side elevation.
  const r=.783, spring=33.18, sill=31.51;
  box(f,0,31.116,.034,width,.681,.522,m.dark);
  box(f,0,31.272,.131,width+.074,.179,.624,m.sandstone);
  const arch=arc(0,spring,r,.776,16);
  const rim=arc(0,spring,r+.141,.904,16);
  const cap=arc(0,spring,r+.144,.911,16);
  shape(f,arch.concat(rim.reverse()),.524,.098,m.sandstone);
  shape(f,[[-r-.144,34.481],...cap,[r+.144,34.481]],.434,.025,m.dark);
  const back=shift(f,0,-.397);
  shape(back,[[-r,sill],...arch,[r,sill]],.042,0,m.recess);
  for(const side of both) {
    const w=width*.5-r-.141;
    box(f,side*(r+.141+w/2),32.85,.043,w,3.28,.626,m.dark);
    box(f,side*(r+.069),32.312,.098,.15,1.749,.644,m.sandstone);
    for (const offset of [1.02,1.766]) {
      box(f,side*offset,32.793,.136,.146,3.067,.211,m.sandstone);
      box(f,side*offset,34.262,.162,.204,.158,.223,m.trim);
      box(f,side*offset,34.371,.181,.249,.081,.243,m.trim);
    }
    box(f,side*1.391,32.932,.077,.463,2.477,.112,m.sandstone);
    box(f,side*1.391,32.942,.103,.414,2.388,.089,m.dark);
    oval(f,side*1.39,34.285,.104,.136,.141,.065,m.sandstone,0,8,4);
    oval(f,side*1.39,34.286,.137,.091,.096,.053,m.trim,0,7,3);
    for(const h of [31.181,31.329])
      box(f,side*.667,h,.322,.18,.151,.494,m.sandstone);
    rod(f,[side*.793,32.196,.501],[side*.793,32.196,-.043],.036,m.metal);
    for(let j=1;j<5;j++) box(f,side*.794,31.831,.114*j,.023,.76,.035,m.iron);
  }
  shape(f,[[-.096,33.937],[.096,33.937],[.151,34.182],[-.151,34.182]],.284,.163,m.trim);
  box(f,0,31.464,.556,1.792,.162,1.042,m.dark);
  box(f,0,31.548,.589,1.836,.052,.923,m.sandstone);
  rail(f,0,31.564,.529,1.625,.661,true);
  cut(back,0,32.344,.148,1.5,1.61,.127,m.cove);
  flat(back,0,32.344,.022,1.492,1.602,m.glazing[1]);
  box(back,0,32.82,.071,1.513,.082,.062,m.iron);
  for(const x of [-.54,0,.54]) box(back,x,32.344,.063,.046,1.586,.051,m.metal);
  for(const side of both) {
    const w=(width-1.41)/2;
    box(f,side*(1.41+w)/2,30.362,.097,w,1.085,.587,m.dark);
    uplight(k,f,side*1.423,29.855,.427,.219);
  }
  cut(f,0,30.341,.089,1.414,1.03,.206,m.cove);
  flat(f,0,30.341,-.114,1.413,1.03,m.glazing[1]);
  box(f,0,30.304,-.057,1.417,.051,.074,m.iron);
  for(const t of [-1,0,1]) box(f,t*.193,30.322,-.083,.038,1.04,.058,m.iron);
}

function pediment(k:NewsKit, f:Face, width:number) {
  const {box,shape,m}=k;
  const w=width/2;
  box(f,0,34.583,.083,width,.273,.59,m.dark);
  box(f,0,34.807,.192,width+.134,.198,.692,m.sandstone);
  box(f,0,34.979,.302,width+.268,.151,.812,m.trim);
  box(f,0,35.137,.419,width+.376,.166,.908,m.sandstone);
  for(const dir of both) box(f,dir*width*.303,34.846,.249,.291,.241,.126,m.trim);
  const hw=w+.091, rise=.827;
  shape(f,[[-hw,35.142],[0,35.142+rise],[hw,35.142]],.601,.154,m.dark);
  shape(f,[[-hw+.211,35.233],[0,35.191+rise],[hw-.211,35.233]],.097,.219,m.sandstone);
  for(const dir of both) {
    for(const [h,w1,d] of [[35.154,.159,.398],[35.321,.073,.497],[35.399,.083,.558]]) {
      shape(f,[[dir*(hw+.035),h],[0,h+rise],[0,h+rise+w1],
        [dir*(hw+.035),h+w1]],d+.313,d,m.trim);
    }
    for(let j=0;j<8;j++) {
      const t=(j+.5)/8;
      box(f,dir*t*hw,35.119+(1-t)*rise,.394,.105,.106,.192,m.sandstone);
    }
  }
  for(const i of span(15)) box(f,(i-7)*width/15,34.948,.418,.112,.103,.166,m.trim);
}

// Each dome is carried on eight pairs. The orthogonal openings are framed
// by two pairs on the face and by return pairs on the sides, with a stepped
// cruciform cornice above. Stone uprights behind the shafts leave the four
// dark apertures open near the corners of the Bund skyline.
function lantern(k:NewsKit, x:number, z:number) {
  const {m,east,oval,box,profile,rod,g,finish,place}=k;
  const center=shift(east,x,z);
  const turn=(j:number)=>{
    const axis=j*Math.PI/2;
    const [xx,,zz]=center(0,0);
    const [p,,q]=center(1,0);
    return localFace(xx,zz,Math.atan2(q-zz,p-xx)+axis);
  };
  box(center,0,35.777,1.462,2.966,.592,2.937,m.dark);
  box(center,0,36.059,1.509,3.068,.179,3.023,m.trim);
  box(center,0,36.219,1.362,2.759,.211,2.726,m.dark);
  for(const i of span(4)) {
    const f=turn(i);
    for(const side of both) {
      const u=.853*side;
      box(f,u,37.221,1.134,.738,2.189,1.005,m.dark);
      box(f,u,37.246,1.184,.631,2.218,.827,m.sandstone);
      for(const dx of [-.208,.208]) {
        const a=u+dx;
        profile(f,a,1.377,[[.188,36.141],[.187,36.263],[.16,36.349],[.138,38.022],
          [.179,38.053],[.174,38.121],[.194,38.182]],m.sandstone,12);
        for(const sign of both) oval(f,a+sign*.125,38.096,1.511,.068,.066,.046,m.trim,0,6,3);
        box(f,a,38.217,1.57,.377,.131,.386,m.trim);
      }
      box(f,u,38.315,1.663,.876,.143,.835,m.sandstone);
      box(f,u,38.48,1.711,.958,.189,.926,m.dark);
      box(f,u,38.661,1.832,.985,.117,1.07,m.trim);
      for(const j of span(5)) box(f,u+(j-2)*.179,38.562,1.815,.082,.095,.179,m.trim);
      uplight(k,f,side*.501,36.126,1.487,.149);
    }
    box(f,0,38.123,1.062,1.048,.417,.489,m.sandstone);
    box(f,0,37.207,.591,1.031,1.996,.188,m.recess);
    box(f,0,38.272,1.155,.779,.151,.351,m.trim);
    box(f,0,38.661,1.836,.711,.115,.932,m.sandstone);
    box(f,0,38.555,1.879,.304,.227,.358,m.trim);
    for (const side of both) {
      box(f,side*1.015,38.991,1.141,.243,.624,.392,m.sandstone);
      oval(f,side*1.015,39.24,1.123,.116,.141,.109,m.trim,0,7,4);
    }
  }
  box(center,0,38.498,1.229,2.464,.324,2.462,m.dark);
  box(center,0,38.926,1.152,2.329,.486,2.302,m.sandstone);
  box(center,0,39.134,1.198,2.401,.112,2.398,m.trim);
  profile(center,0,0,[[1.219,39.111],[1.237,39.204],[1.16,39.391],[1.096,39.559],
    [.984,39.741],[.797,39.916],[.567,40.063],[.307,40.161],[.078,40.2]],m.trim,24);
  place(center,new THREE.CylinderGeometry(.091,.148,.103,10).translate(0,40.194,0),m.copper);
  bundFlag(g,finish,center(0,40.182,0),3.505,2.164,.061);
  rod(center,[.042,43.519,.005],[-.212,43.783,.012],.022,m.iron);
  rod(center,[-.212,43.772,.01],[-.212,44.147,.01],.022,m.iron);
}

// The heavy red enamel letters have rounded crowns and flat, sloped feet.
function aia(k:NewsKit) {
  const {m,east,rod,box,shape}=k;
  box(east,0,29.96,.681,5.538,.096,.127,m.metal);
  for(const x of [-2.269,-1.08,0,1.08,2.269]) {
    box(east,x,29.831,.651,.071,.424,.087,m.metal);
    rod(east,[x,29.976,.532],[x,31.068,-.464],.053,m.iron);
  }
  const a:Plan=[[-1.101,0],[-.793,0],[-.554,.366],[.557,.366],[.779,0],[1.103,0],
    [.322,1.398],[.255,1.49],[.146,1.57],[0,1.607],[-.14,1.573],[-.259,1.492],[-.329,1.397]];
  const hole:Plan=[[-.388,.641],[-.106,1.193],[-.055,1.251],[0,1.262],[.061,1.249],[.112,1.181],[.39,.641]];
  const shapeA=(u:number,height:number,front:number,mat:typeof m.red)=>{
    const outline=new THREE.Shape(a.map(([x,y])=>new THREE.Vector2(x,y)));
    outline.holes=[new THREE.Path(hole.map(([x,y])=>new THREE.Vector2(x,y)))];
    const geo=new THREE.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false});
    k.place(east,geo.translate(u,30.011,front-height),mat);
  };
  for(const side of both){
    shapeA(side*1.499,.221,.784,m.red);
    shapeA(side*1.499,.066,.831,m.neon);
  }
  shape(east,[[-.194,30.023],[.194,30.023],[.194,31.61],[-.194,31.61]],.261,.834,m.neon);
}

function loggia(k:NewsKit) {
  const {east,m,box,rail,flat}=k;
  box(east,0,32.442,-2.742,8.144,5.95,.392,m.dark);
  box(east,0,30.866,-.241,8.151,.416,2.716,m.sandstone);
  for(const sign of both) {
    box(east,sign*3.993,32.477,-.159,.214,5.686,2.721,m.dark);
    box(east,sign*2.514,30.021,-.734,1.357,1.32,2.081,m.dark);
  }
  for(const [x,w] of [[-3.578,.741],[-.93,.539],[0,.903],[.93,.539],[3.578,.741]]) {
    flat(east,x,30.037,-1.194,w,1.328,m.glazing[1]);
    box(east,x,30.259,-1.106,w,.056,.137,m.metal);
  }
  for(const x of [-2.952,-1.477,0,1.477,2.952]) {
    flat(east,x,32.498,-2.719,1.169,2.517,m.glazing[x===0?3:1]);
    box(east,x,32.505,-2.674,.049,2.574,.081,m.iron);
    box(east,x,33.047,-2.663,1.227,.067,.098,m.iron);
  }
  for (const x of [-3.556,-1.544,-1.044,1.044,1.544,3.556])
    doric(k,east,x,-.407,31.032,34.348,.207,16);
  for(const x of [-2.538,0,2.538]) rail(east,x,31.056,-.617,1.916,.884,true);
  box(east,0,34.526,-.054,8.219,.399,2.844,m.sandstone);
  box(east,0,34.757,.101,8.177,.147,1.202,m.trim);
  box(east,0,34.916,.164,8.198,.197,1.211,m.dark);
  box(east,0,35.128,.267,8.235,.216,1.274,m.sandstone);
  box(east,0,35.282,.338,8.275,.103,1.328,m.trim);
  for(const i of span(31)) box(east,(i-15)*.256,35.02,.294,.127,.144,.231,m.trim);
  box(east,0,35.471,-.037,8.309,.294,.675,m.dark);
  for(const i of span(26)) box(east,(i-12.5)*.313,35.684,.047,.127,.303,.197,m.sandstone);
  box(east,0,35.859,.119,8.322,.133,.567,m.trim);
  aia(k);
}

function roof(k: NewsKit) {
  const {m,box,east,ends,flat,rod}=k;
  // The projecting, flat-topped service rooms are visible from the south.
  // Retain the long western roof. Hidden plant is kept low and set back.
  for(const {face,width,end} of ends) {
    box(face,0,35.812,.113,width,.509,.462,m.dark);
    box(face,0,36.032,.18,width+.047,.122,.543,m.sandstone);
    if (!end) continue;
    const edge=shift(face,end*width*.5);
    for(const [i,[u,w,h]] of [[7.79,5.417,1.529],[15.881,6.977,1.878],[28.729,4.197,1.235]].entries()){
      const x=-end*u;
      box(edge,x,35.47+h*.5,-.552,w,h,3.911,i===0?m.dark:m.wall);
      box(edge,x,35.501+h,-.481,w+.229,.189,4.061,m.trim);
      for(const s of both) {
        box(edge,x+s*(w/2-.138),35.503+h*.5,-.441,.286,h,.322,m.sandstone);
        if(i===1) continue;
        const xc=x+s*w*.198;
        flat(edge,xc,35.614+.54*h,-.546,1.187,.494,m.glazing[1]);
        box(edge,xc,35.331+.54*h,-.409,1.251,.097,.209,m.sandstone);
        for(let j=0;j<4;j++) box(edge,xc+(j-1.5)*.193,35.614+.54*h,-.51,.022,.5,.064,m.iron);
      }
    }
    rod(edge,[-end*10.446,36.837,-1.818],[-end*12.544,36.837,-1.818],.085,m.cove);
    // The inner face of the taller rooftop room is screened by the lower
    // pods. Two banks of louvres sit back from the eaves on each return.
    for(const u of [-end*14.113,-end*17.672]){
      box(edge,u,36.393,-4.398,2.526,.962,.094,m.iron);
      for(const j of span(6)) box(edge,u,36.082+j*.132,-4.454,2.41,.057,.108,m.copper);
    }
  }
  for(const [u,v,width,d,h] of [[-1.627,-16.9,4.835,11.175,1.302],[-3.617,-33.093,6.164,10.382,.912],
    [-3.739,-46.48,9.549,4.185,1.431]]) {
    box(east,u,35.489+h*.5,v+d/2,width,h,d,m.sandstone);
    box(east,u,35.589+h,v+d/2+.144,width+.291,.234,d+.291,m.deck);
    for(const s of both) {
      box(east,u+s*width*.279,35.611+h,v+d/2-.11,.108,.233,d-.21,m.cove);
      const dx=u+s*width*.232;
      box(east,dx,35.571+h*.5,v+d/2+.031,width*.36,h*.67,.093,m.iron);
      for(const j of span(5))
        box(east,dx,35.571+(j*.113+.27)*h,v+d/2+.094,width*.358,.047,.089,m.copper);
    }
  }
  for(const side of both){
    const x=-2.322+side*1.045;
    box(east,x,35.794,-24.341,1.634,.615,2.987,m.iron);
    for(const j of span(7)) box(east,x,35.556+.081*j,-24.239,1.472,.035,.116,m.copper);
  }
}

export function newsAttic(k: NewsKit) {
  loggia(k);
  roof(k);
  const w=k.half-4.012;
  for(const {face,width,end} of k.ends.slice(0,2)){
    const x=-end*(4.012+k.half)/2;
    const a=shift(k.east,x);
    const b=shift(face,end*(width-4.353)/2);
    balconyWindow(k,a,w);
    balconyWindow(k,b,4.353);
    pediment(k,a,w);
    pediment(k,b,4.353);
    lantern(k,x,-2.059);
  }
}
