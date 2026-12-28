import * as THREE from 'three';
import { room, foyer, type Hotel, type Fittings } from './space-shanghai-pudong-atour-kit';

const middle = 10.265;

// The actual restaurant has rectangular light tracks with radiused corners.
// Keep the central opening empty so each nested return shows the next one.
function rim(k:Fittings,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,r:number,t:number,d:number,horizontal=false) {
  const loop=(inset:number) => {
    const p:THREE.Vector2[]=[];
    for(let j=0;j<4;j++) for(let i=0;i<=4;i++) {
      const a=(j+i/4)*Math.PI/2;
      const u=(j===0 || j===3 ? 1:-1)*(w/2-r);
      const v=(j<2?1:-1)*(h/2-r);
      p.push(new THREE.Vector2(u+(r-inset)*Math.cos(a),v+(r-inset)*Math.sin(a)));
    }
    return p;
  };
  const outer=new THREE.Shape(loop(0));
  outer.holes.push(new THREE.Path(loop(t)));
  const shell=new THREE.ExtrudeGeometry(outer,{bevelEnabled:false,depth:d});
  if(horizontal) shell.rotateX(Math.PI/2);
  k.add(mat,shell,x,y,z);
}

function chairs(k:Fittings,x:number,z:number,heading:number,mat:THREE.Material) {
  const {m,rod,disc,add}=k;
  // Continuous upholstery wrapping around both arms, tapered metal legs.
  const points:THREE.Vector2[]=[];
  for (const r of [.313,.252]) for(let j=0;j<=9;j++) {
    const u=(r>.28?j:9-j)/9;
    const a=(u-.5)*2.827;
    points.push(new THREE.Vector2(r*Math.sin(a),-r*Math.cos(a)));
  }
  const back=new THREE.ExtrudeGeometry(new THREE.Shape(points),{depth:.335,bevelEnabled:false});
  add(mat,back.rotateX(-Math.PI/2),x,.479,z,heading);
  disc(mat,.274,.088,x,.455,z,12,.276);
  const c=Math.cos(heading),s=Math.sin(heading);
  for(const a of [-1,1]) for(const b of [-1,1]) {
    const u=c*a-s*b,v=c*b+s*a;
    rod(m.midnight,[x+u*.211,.004,z+v*.211],[x+u*.172,.427,z+v*.172],.021);
  }
}

function tables(h:Hotel) {
  const k=room(h,0,foyer),{m,box,disc,flowers}=k;
  for(const [row,z] of [-19.987,-23.126,-26.189].entries()) {
    for(const direction of [-1,1]) {
      const x=middle+direction*1.711;
      const four=(row+direction)===1;
      disc(m.midnight,.326,.273,x,.137,z,12,.041);
      disc(m.midnight,.042,.427,x,.485,z,10);
      if(four) box(m.midnight,1.336,.049,.789,x,.721,z,.02);
      else disc(m.midnight,.48,.049,x,.723,z,20);
      for(const side of [-1,1]) {
        const mat=side*direction===1?m.textile:row===1?m.citrus:m.wall;
        if(four) for(const dx of [-.346,.346]) chairs(k,x+dx,z+side*.636,side<0 ? Math.PI:0,mat);
        else chairs(k,x,z+side*.659,side<0?Math.PI:0,mat);
      }
      if(row===0||direction===1) flowers(x-.123,.748,z,.661);
      box(m.oak,.133,.119,.102,x+.117,.805,z,.013);
      box(m.linen,.086,.083,.018,x+.117,.9,z);
    }
  }
  // Windowless high table running alongside the backlit wall.
  box(m.grey,.764,1.021,5.156,16.579,.519,-23.473);
  box(m.tile,1.19,.064,5.435,16.512,1.058,-23.473,.024);
  for(let j=0;j<4;j++) stool(room(h,16.53,foyer,-25.441+j*1.309,Math.PI/2),0,1.006);
  for(const z of [-25.678,-21.309]) flowers(16.701,1.093,z,.891);
  box(m.midnight,6.655,.279,.666,middle,.141,-28.449);
  box(m.warm,6.535,.034,.053,middle,.061,-28.097);
  box(m.textile,6.685,.146,.699,middle,.352,-28.446,.056);
  for(const s of [-1,1]) for (const u of [1.054,3.1]) box(m.rose,.027,.439,.026,middle+u*s,.561,-28.58);
  box(m.textile,6.677,.312,.164,middle,.703,-28.575,.063);
}

function stool(k:Fittings,x:number,z:number) {
  const {m,box,disc,rod}=k;
  disc(m.textile,.239,.076,x,.737,z,12);
  for(const s of [-1,1]) {
    rod(m.midnight,[x+s*.221,.005,z+.211],[x+s*.203,1.066,z+.156],.024);
    rod(m.midnight,[x+s*.226,.005,z-.209],[x+s*.203,.738,z-.131],.024);
    box(m.midnight,.022,.023,.385,x+s*.219,.28,z);
  }
  box(m.midnight,.423,.025,.024,x,.241,z-.19);
  box(m.wall,.503,.135,.123,x,1.047,z+.163,.05);
}

function drinks(h:Hotel) {
  const k=room(h,2.374,foyer,-21.333,-Math.PI/2);
  const {m,box,disc,rod,flowers,spot}=k;
  box(m.rose,5.81,2.251,.184,0,1.267,.084);
  box(m.midnight,3.029,1.602,.353,0,1.608,.383);
  for(const side of [-1,1]) {
    for(const y of [1.037,1.6,2.15]) {
      box(m.midnight,1.291,.036,.284,2.181*side,y,.279);
      box(m.warm,1.224,.013,.014,2.181*side,y-.019,.411);
    }
    for(let i=0;i<5;i++) {
      const x=side*(1.71+.197*i),y=(i%2===0?1.057:1.619);
      disc(i%2?m.pane:m.midnight,.045,.183,x,y+.091,.347,8,.042);
      disc(m.midnight,.022,.104,x,y+.23,.347,6,.017);
      box(m.oak,.059,.063,.011,x,y+.104,.393);
    }
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.742;
    box(m.steel,.038,1.577,.03,x-.359,1.597,.58);
    box(i%2?m.warm:m.uv,.016,1.543,.022,x-.322,1.597,.602);
    for(let j=0;j<4;j++) {
      const y=1.058+j*.313;
      box(m.steel,.659,.018,.164,x,y,.568);
      for(let l=0;l<5;l++) {
        const u=x+(l-2)*.123;
        const mat=[m.leaf,m.plum,m.citrus,m.rose][(i+2*j)%4];
        box(mat,.072,.169,.076,u,y+.104,.591);
        k.pane(m.steel,.035,.064,u,y+.216,.608);
        k.pane(m.linen,.058,.048,u,y+.096,.632);
      }
    }
    k.pane(m.glass,.683,1.552,x,1.614,.676);
  }
  box(m.midnight,5.569,.086,.611,0,.878,.583,.028);
  box(m.rose,5.109,.094,.731,0,.068,2.165,.041);
  box(m.steel,5.139,.905,.784,0,.552,2.166,.114);
  for(let i=0;i<53;i++) box(m.grey,.011,.819,.023,(i-26)*.094,.554,2.562);
  box(m.warm,5.022,.041,.05,0,.992,2.573);
  box(m.rose,5.423,.078,.886,0,1.051,2.183,.034);
  flowers(2.164,1.093,2.281,1.076);
  for(const u of [-1.437,0,1.437]) stool(k,u,3.037);
  // Inset sink and faucet at the service side of the back bar.
  box(m.frame,.761,.014,.331,.763,.925,.636);
  rod(m.steel,[.542,.903,.529],[.542,1.211,.529],.023,true);
  rod(m.steel,[.542,1.208,.529],[.821,1.208,.601],.024,true);
  for(const x of [-1.134,-.762,-.381]) {
    disc(m.glass,.059,.011,x,1.095,2.155,10);
    disc(m.steel,.008,.101,x,1.147,2.155,7);
    disc(m.glass,.021,.084,x,1.241,2.155,12,.091);
    disc(x<-.8?m.citrus:m.plum,.047,.042,x,1.245,2.155,10,.078);
  }
  // Floating Art Deco canopy, independently supported from the exposed slab.
  box(m.steel,5.826,.205,2.227,0,2.616,1.464,.079);
  for(let j=0;j<3;j++) box(m.uv,5.667,.024,.028,0,2.556+j*.068,2.567);
  for(const x of [-2.525,2.525]) for(const z of [.526,2.333]) box(m.frame,.034,.74,.034,x,3.074,z);
  for(const z of [1.18,1.57,1.962]) {
    box(m.rose,3.066,.141,.174,0,2.441,z);
    box(m.warm,2.997,.119,.183,0,2.404,z);
    spot(0,2.304,z);
  }
  for (const u of [-1.74,1.74]) spot(u,2.383,2.336);
}

// A small generic lunar exhibit in the rear recess, modelled as part of
// the dining room. The moon, tether, glove and backpack are separate parts.
function lunar(h:Hotel) {
  const k=room(h,4.495,foyer,-31.256),{m,add,box,orb,disc,rod}=k;
  box(m.plum,3.706,2.996,.049,0,1.504,.068);
  add(m.uv,new THREE.TorusGeometry(1.282,.042,5,36),0,1.451,.154);
  add(m.steel,new THREE.TorusGeometry(1.345,.046,5,36),0,1.451,.129);
  box(m.midnight,3.407,.172,1.428,0,.089,.782);
  disc(m.tile,.421,.151,0,.251,.911,16);
  rod(m.steel,[0,.312,.911],[0,.77,.863],.045,true);
  orb(m.linen,.203,.277,.183,0,.923,.933,1);
  box(m.steel,.322,.373,.171,0,.966,.749,.062);
  box(m.frame,.179,.121,.064,0,.984,1.105,.023);
  box(m.uv,.113,.026,.017,0,.991,1.14);
  orb(m.wall,.266,.267,.263,0,1.353,.968,2);
  orb(m.steel,.228,.186,.117,0,1.34,1.147,2);
  for(const s of [-1,1]) {
    const foot=s===1?.48:.609;
    rod(m.steel,[.105*s,.829,.959],[.128*s,foot,.927-s*.074],.122,true);
    orb(m.wall,.107,.083,.144,s*.131,foot,.967-s*.074,1);
    rod(m.steel,[s*.137,1.053,.94],[s*.306,1.034,.978],.128,true);
    rod(m.wall,[s*.306,1.034,.978],[s*.451,1.157,1.036],.117,true);
    orb(m.frame,.077,.077,.084,s*.458,1.16,1.032,1);
  }
  rod(m.steel,[-.451,1.157,1.036],[-.521,2.089,.985],.011);
  orb(m.steel,.267,.268,.266,-.523,2.171,.985,2);
  for(let i=0;i<6;i++) orb(m.grey,.044,.037,.04,-.526+.151*Math.cos(i*2.094),2.167+.142*Math.sin(i*1.04),1.173);
}

function reflections(h:Hotel) {
  const k=room(h,0,foyer),{m,box,spot,down}=k;
  box(m.midnight,6.433,2.974,.057,middle,1.502,-31.387);
  for(let j=0;j<5;j++) {
    const y=1.658, z=-29.976-j*.248;
    const w=6.011-j*.372, height=2.336-j*.233;
    rim(k,m.midnight,middle,y,z,w,height,.833-.091*j,.146,.139);
    rim(k,j%2===1?m.white:m.uv,middle,y,z+.145,w-.074,height-.074,.795-.091*j,.044,.017);
  }
  for (const u of [-1.877,1.877]) spot(middle+u,2.549,-29.657);
  for(let j=0;j<3;j++) {
    const z=-19.557-j*3.547;
    for(const s of [-1,1]) {
      const x=middle+3.477*s;
      box(m.frame,.446,3.677,.446,x,1.834,z);
      for(let i=0;i<6;i++) {
        const u=(i-2.5)*.078;
        box(m.steel,.043,3.312,.052,x+u,1.66,z+.222);
        box(m.steel,.052,3.312,.043,x-.222*s,1.66,z+u);
      }
      box(m.rose,.524,.083,.524,x,.049,z);
      box(m.steel,.041,.624,.036,x-.107*s,3.307,z-.586);
      down(x-.684*s,3.212,z+.484,.064);
    }
    box(m.frame,7.359,.184,.461,middle,3.236,z);
    box(m.warm,6.435,.027,.046,middle,3.135,z+.124);
    box(m.steel,6.521,.062,2.852,middle,3.243,z-.549);
    for(const s of [-1,1]) {
      const x=middle+s*1.578;
      rim(k,m.steel,x,3.201,z-.591,3.07,2.614,.182,.072,.183,true);
      rim(k,m.white,x,3.016,z-.591,3.061,2.605,.177,.019,.018,true);
    }
    spot(middle,2.91,z-.248);
  }
  // Open-track side ceilings and linear pendants above the banquette.
  for(let j=0;j<7;j++) {
    const x=3.142+j*2.357;
    for(const z of [-18.429,-28.731]) {
      box(m.frame,.041,.177,.046,x,3.474,z);
      down(x,3.385,z,.075);
    }
  }
  for(const z of [-18.429,-28.731]) box(m.frame,15.541,.083,.068,10.269,3.585,z);
  for(let j=0;j<4;j++) {
    const y=2.215+j*.145;
    box(m.rose,6.922,.103,.112,middle,y,-28.47);
    box(m.warm,6.883,.052,.043,middle,y,-28.391);
  }
  for(const s of [-1,1]) box(m.steel,.027,1.51,.026,middle+s*2.973,2.897,-28.469);
}

export function dining(h:Hotel) {
  const {m,span,box}=room(h,0,foyer);
  span(m.tile,2.288,18.334,-.035,0,-31.495,-16.56);
  span(m.shadow,2.245,18.38,3.621,3.708,-31.56,-16.574);
  span(m.wall,2.232,2.374,0,3.647,-31.547,-16.545);
  span(m.wall,18.219,18.371,0,3.654,-31.528,-16.482);
  span(m.grey,2.279,18.367,0,3.696,-31.588,-31.437);
  span(m.tile,2.283,5.722,0,3.667,-16.712,-16.562);
  span(m.tile,12.855,18.316,0,3.667,-16.717,-16.559);
  span(m.tile,5.648,12.948,3.152,3.644,-16.704,-16.58);
  for(let i=0;i<13;i++) {
    const z=-17.178-i*1.134;
    box(m.tile,.062,2.711,1.111,18.154,1.608,z);
    box(m.rose,.021,2.718,.026,18.114,1.608,z-.559);
  }
  for(const y of [.211,3.012]) box(m.warm,.032,.037,14.654,18.112,y,-24.017);
  tables(h);
  drinks(h);
  reflections(h);
  lunar(h);
}

