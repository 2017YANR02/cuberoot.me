import * as THREE from 'three';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { frame, pi, sides, type JazzKit } from './space-bund-peace-jazz-kit';

// In place of reproducing the historic portraits, use small two-tone studies
// of the instruments. The mouldings, mounts and edge lighting are separate
// from the prints. Each image is drawn on a local 2 × 1 field.
function study(k: JazzKit, f: Face, width: number, n: number) {
  const { m, add, box, sheet } = k;
  const h = .68*width;
  box(f,m.oak,0,0,.025,width,h,.05);
  sheet(f,m.trim,0,0,.051,width-.041,h-.041);
  sheet(f,m.ivory,0,0,.053,width-.048,h-.048);
  const field = width*.823, reverse = n>=4;
  const dark = reverse ? m.trim : m.ink, pale = reverse ? m.ink : m.trim;
  sheet(f,pale,0,0,.055,field,field/2);
  const scale=field*.5;
  let layer=.055;
  const print=(geo: THREE.BufferGeometry, x: number, y: number, mat: THREE.Material) => {
    layer+=.00079;
    add(f,mat,geo.scale(scale,scale,1),x*scale,y*scale,layer);
  };
  const stroke=(x: number, y: number, w: number, h: number, angle=0, color=dark) =>
    print(new THREE.PlaneGeometry(w,h).rotateZ(angle),x,y,color);
  const oval=(x: number, y: number, w: number, h: number, color=dark) =>
    print(new THREE.CircleGeometry(1,14).scale(w,h,1),x,y,color);
  const cut=(p: Point[])=>print(new THREE.ShapeGeometry(
    new THREE.Shape(p.map(v=>new THREE.Vector2(...v)))),0,0,dark);
  if (n===0) {
    // Bell, return and valve block of a trumpet.
    cut([[-.79,.083],[.19,.137],[.54,.19],[.69,.243],[.82,.372],
      [.82,-.174],[.672,-.084],[.532,-.028],[.306,.023],[-.79,.024]]);
    oval(-.523,-.041,.198,.176);
    oval(.203,-.041,.18,.181);
    stroke(-.16,-.044,.775,.35);
    stroke(-.16,-.044,.765,.204,0,pale);
    for(const x of [-.544,.222]) oval(x,-.044,.111,.102,pale);
    for (let i=-1;i<=1;i++) {
      stroke(-.172+i*.163,-.031,.084,.584);
      stroke(-.172+i*.163,.257,.119,.045);
    }
    stroke(-.791,.058,.059,.153);
  } else if (n===1) {
    // Lower bout, bridge and tuning pegs of an upright bass.
    oval(-.459,-.089,.379,.346);
    oval(.062,-.089,.253,.277);
    stroke(.201,-.089,1.298,.091);
    stroke(-.32,-.089,.073,.467,0,pale);
    for(const a of sides) {
      stroke(.529,-.089+.088*a,.046,.174);
      stroke(.529,-.089+.188*a,.094,.041);
      stroke(-.004,-.089+.028*a,1.441,.014,0,pale);
    }
    oval(.797,-.089,.094,.113);
  } else if (n===2) {
    // Grand piano keyboard.
    stroke(0,.257,1.793,.294);
    for(let i=0;i<=16;i++) {
      const x=(i-8)*.112;
      stroke(x,-.136,.012,.534);
      if(i>0 && i<16 && i%7!==3 && i%7!==0) stroke(x,-.024,.073,.316);
    }
  } else if (n===3) {
    // Floor tom and cymbal.
    stroke(-.182,-.087,.954,.456);
    oval(-.182,-.322,.47,.10);
    oval(-.182,.14,.47,.089,m.rug);
    for(let i=-2;i<=2;i++) stroke((-.182+i*.181),-.142,.029,.278,0,pale);
    stroke(.489,-.093,.037,.676);
    stroke(.489,.254,.747,.05,-.129);
    oval(.489,.254,.114,.071);
    for(const a of sides) stroke((-.152+a*.231),.319,.443,.029,a*.27);
  } else if (n===4) {
    // Grand piano, seen from the audience.
    cut([[-.736,-.07],[-.736,.043],[-.641,.043],[-.641,.137],[.456,.137],
      [.624,.107],[.708,.014],[.603,-.07]]);
    cut([[-.603,.389],[.487,.206],[.659,.147],[.513,.144],[-.603,.338]]);
    stroke(-.402,.219,.024,.226,-.172);
    for(const x of [-.582,.469]) stroke(x,-.218,.058,.347);
    stroke(.043,-.172,.047,.235);
    stroke(.011,-.297,.124,.021);
    stroke(-.71,.011,.097,.031,0,pale);
  } else if (n===5) {
    // Bell brace, tuning slide and long paired tubes of the trombone.
    cut([[-.557,.141],[.012,.141],[.162,.183],[.266,.302],[.266,-.076],
      [.138,.052],[-.557,.074]]);
    oval(-.528,.006,.163,.137);
    oval(-.528,.006,.099,.076,pale);
    stroke(-.289,-.103,.498,.06);
    stroke(.231,-.088,.613,.061);
    for(const a of sides) stroke(.413,-.126+a*.115,.638,.046);
    for(const x of [-.284,.137,.727]) stroke(x,-.074,.043,.343);
    stroke(.034,-.239,.172,.041);
    stroke(-.06,-.239,.03,.104);
  } else if (n===6) {
    // Ribbon microphone with an open yoke.
    oval(0,.294,.219,.124);
    oval(0,-.053,.219,.121);
    stroke(0,.122,.441,.347);
    for(let i=-2;i<=2;i++) for(const a of sides)
      stroke(.108*a,.126+.07*i,.157,.029,0,pale);
    for(const a of sides) {
      stroke(.314*a,.054,.041,.328);
      stroke(.197*a,-.163,.313,.041,.51*a);
      stroke(.268*a,.071,.106,.056);
    }
    stroke(0,-.311,.066,.216);
    stroke(0,-.404,.397,.028);
  } else {
    // Saxophone bell, crook and mouthpiece.
    cut([[-.628,.21],[-.356,.394],[-.201,.352],[.237,-.26],[.312,-.284],
      [.359,-.229],[.331,-.107],[.193,.042],[.623,.213],[.573,.063],
      [.583,-.184],[.471,-.363],[.282,-.416],[.137,-.351],[-.288,.269],[-.369,.297]]);
    stroke(-.593,.213,.202,.051,.485);
    for(let i=0;i<4;i++) oval(-.221+i*.081,.108-i*.114,.042,.04);
  }
}

export function gallery(k: JazzKit) {
  const { m, sheet, box, light, profile } = k;
  // Two rows of framed pictures under a recessed light on the bar return.
  const back=localFace(7.03,13.57,pi);
  box(back,m.walnut,0,1.979,.121,4.716,2.161,.096);
  for (const s of sides) {
    box(back,m.oak,2.246*s,1.991,.193,.196,2.205,.124);
    box(back,m.oak,0,1.974+s*.878,.211,4.491,.177,.179);
    box(back,m.bronze,0,1.977+s*.803,.272,4.317,.022,.034);
  }
  for(let i=0;i<4;i++) {
    const u=(i-1.5)*1.03;
    for (let j=0;j<2;j++) study(k,frame(back,u,1.616+j*.709,.174),.874,i+j*4);
    light(back(u,2.716,.533),.296);
  }
  sheet(back,m.spot,0,2.756,.255,4.142,.037,1,pi/2);

  // Shallow peaked stone surround on the side wall beside the bandstand.
  const end=localFace(9.796,3.325,pi/2);
  sheet(end,m.stone,0,1.97,0,6.65,3.94,.363);
  for(const [y,h,d] of [[3.024,.102,.16],[3.113,.038,.196],[3.146,.046,.125]]) {
    const w=3.255;
    profile(end,m.trim,[[-w,y],[0,y+.206],[w,y],[w,y+h],[0,y+h+.206],[-w,y+h]],0,d);
  }
  box(end,m.trim,0,.677,.104,6.634,.075,.209);
  box(end,m.oak,0,.309,.069,6.631,.618,.138);
  for(const s of sides) {
    box(end,m.trim,s*3.085,1.839,.075,.278,3.498,.147);
    box(end,m.trim,s*3.086,.219,.136,.368,.412,.224);
    box(end,m.trim,s*3.088,3.401,.153,.409,.216,.24);
    light(end(1.994*s,2.797,.67),.25);
  }
  // Blank wall monitor. No embedded video, portraits or sound.
  box(end,m.ink,0,1.916,.092,1.84,1.072,.11);
  sheet(end,m.piano,0,1.916,.151,1.779,1.003);
  sheet(end,m.silver,0,1.393,.151,.047,.008);
  study(k,frame(end,-1.99,1.898,.025),1.328,1);
  study(k,frame(end,2.043,1.607,.025),.883,7);
  study(k,frame(end,2.043,2.252,.025),.883,3);
}
