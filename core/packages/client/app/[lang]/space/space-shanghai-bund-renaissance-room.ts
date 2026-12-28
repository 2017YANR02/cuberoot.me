import * as THREE from 'three';
import { localFace, roundedPlan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { guestLeft, guestRight, pi, room as y, signs, south, west, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { floorLamp, printPanel } from './space-shanghai-bund-renaissance-furnishings';
import { print } from './space-shanghai-bund-renaissance-signs';

function gallery(k:Hotel) {
  const {m,box,span,part,drum,downlight}=k;
  span(m.wood,-1.463,10.878,y,y+2.968,-5.547,-5.4);
  span(m.wood,12.278,19.907,y,y+2.986,-5.547,-5.4);
  box(m.wood,11.578,y+2.613,-5.47,1.42,.772,.182);
  span(m.wood,19.838,19.99,y,y+2.982,-5.397,4.986);
  span(m.wood,-1.498,19.835,y,y+2.971,4.863,5.035);
  span(m.wall,-1.578,-1.417,y,y+2.96,-5.409,-3.471);
  span(m.wall,-1.578,-1.416,y,y+2.973,3.437,4.939);
  span(m.wall,-1.458,19.934,y+2.95,y+3.074,-5.482,4.927);
  for (let i=0;i<4;i++) {
    const x=[.45,5.375,11.583,16.588][i];
    const open=i===2;
    for(const s of signs) {
      box(m.oak,x+.739*s,y+1.143,-5.389,.094,2.272,.139);
      box(m.gold,x+.673*s,y+1.144,-5.41,.038,2.247,.145);
    }
    box(m.oak,x,y+2.25,-5.359,1.551,.124,.126);
    if(!open) {
      box(m.oak,x,y+1.098,-5.36,1.336,2.199,.085);
      box(m.black,x+.458,y+1.038,-5.293,.095,.268,.042);
      box(m.gold,x+.388,y+1.034,-5.249,.185,.047,.065);
    } else {
      box(m.oak,10.946,y+1.097,-6.164,.082,2.192,1.364);
      box(m.gold,11.025,y+1.022,-6.712,.084,.047,.211);
      box(m.black,12.648,y+1.493,-5.367,.448,.213,.084);
      print(k,south,m.gold,'19',[12.648,y+1.494,-5.317],.161,.118);
    }
    downlight(x,y+2.947,-4.48);
  }
  // A racetrack of curved glass and frosted horizontal bands opposite
  // the rooms, traced by two concentric ceiling coves.
  const point=(j:number,d=0):[number,number]=>{
    const a=2*pi*j/44;
    return [9.327+Math.sign(Math.cos(a))*4.03+(2.128+d)*Math.cos(a),-.13+(2.128+d)*Math.sin(a)];
  };
  for(let j=0;j<44;j++) {
    const at=(u:number,h:number,d:number):Vec3=>{const [x,z]=point(u,d);return [x,y+h,z];};
    const strip=(a:typeof m.steel,b:number,t:number,d:number)=>{
      a.quad(at(j,b,d),at(j,t,d),at(j+1,t,d),at(j+1,b,d));
    };
    strip(m.clear,.03,2.876,0);
    strip(m.steel,0,2.957,-.084);
    strip(m.wall,.642,.846,.015);
    strip(m.wall,1.41,1.62,.015);
    strip(m.gold,.04,.102,.034);
    for (const r of [.15,.475]) {
      strip(m.opal,2.836,2.92,r);
      strip(m.oak,2.88,2.95,r+.098);
    }
    if(j%3===0) m.bronze.strut(at(j,.048,.018),at(j,2.86,.018),.021);
  }
  for(let j=0;j<42;j++) {
    const x=-.553+.479*j;
    for (const s of signs) {
      const z=s*3.831-.225;
      for (const t of signs) {
        const p=(u:number,v:number):Vec3=>[x+u,y+.007,z+v];
        m.gold.quad(p(.024,.128*t),p(.173,.326*t),p(.127,.36*t),p(-.011,.182*t));
      }
    }
  }
  drum(m.gold,[-5.074,y+.07,0],.792,.106,22);
  drum(m.leather,[-5.074,y+.286,0],.852,.346,26,.824);
  drum(m.oak,[-5.074,y+.445,0],.831,.051,26,.796);
  part(m.gold,west,[1.06,.046,3.91],[-.758,y+2.838,-1.257]);
  printPanel(k,west,-.263,y+1.436,-19.771,1.46,1.092);
}

function bath(k:Hotel) {
  const {m,box,slab,span,part,drum,soft,downlight}=k;
  span(m.marble,12.399,15.139,y-.046,y+.021,-8.424,-5.534);
  box(m.marble,12.391,y+1.437,-7.886,.112,2.888,1.178);
  box(m.marble,12.39,y+1.439,-5.815,.109,2.888,.564);
  box(m.marble,12.392,y+2.542,-6.699,.108,.754,1.252);
  box(m.marble,13.81,y+.304,-8.396,2.67,.612,.107);
  k.pane(m.clear,south,12.38,15.209,y+.609,y+2.825,-8.407);
  for(const x of [12.437,15.105]) box(m.steel,x,y+1.73,-8.409,.056,2.24,.092);
  span(m.marble,15.037,15.14,y,y+2.84,-8.376,-5.563);
  // Freestanding bath with a recessed bowl, chrome spout and towel.
  const frame=localFace(13.799,-7.891,0);
  const rim=roundedPlan(frame,1.078,.414,3.74,24);
  const inside=roundedPlan(frame,.992,.352,3.74,24);
  slab(m.linen,rim,y+.585,.471,[inside]);
  slab(m.linen,rim,y+.127,.097);
  drum(m.steel,[13.052,y+.138,-7.889],.053,.024);
  m.steel.chain([[12.632,y+.016,-7.85],[12.632,y+.745,-7.85],[12.683,y+.809,-7.85],
    [12.74,y+.844,-7.85],[12.898,y+.844,-7.85],[12.943,y+.792,-7.85]],.033,8);
  box(m.linen,13.858,y+.604,-7.548,.413,.031,.201);
  box(m.linen,13.858,y+.425,-7.455,.414,.363,.033);
  box(m.oak,14.742,y+.695,-6.504,.593,.266,1.497);
  box(m.oak,14.742,y+.171,-6.504,.593,.053,1.498);
  for(const z of [-7.217,-5.785]) box(m.oak,14.746,y+.414,z,.564,.518,.055);
  box(m.marble,14.714,y+.833,-6.504,.675,.056,1.524);
  box(m.steel,15.003,y+1.699,-6.545,.044,1.586,1.554);
  for(const z of [-7.254,-5.836]) box(m.opal,14.946,y+1.692,z,.069,1.585,.064);
  for(const s of signs) {
    box(m.linen,14.692,y+.912,-6.471+s*.283,.491,.125,.039);
    box(m.linen,14.692+s*.23,y+.909,-6.471,.04,.126,.531);
    soft(m.linen,south,[.446,.135,.39],[14.741,y+.268,-6.49+.331*s],.061);
  }
  m.steel.chain([[14.921,y+.91,-6.481],[14.921,y+1.118,-6.481],
    [14.732,y+1.118,-6.481],[14.713,y+1.087,-6.481]],.033,6);
  for(const z of [-7.097,-6.971]) drum(m.clear,[14.61,y+.934,z],.041,.138,8,.027);
  box(m.wall,13.42,y+.543,-5.667,.604,1.059,.199);
  const wc=localFace(13.42,-6.023,0);
  soft(m.linen,wc,[.438,.398,.654],[0,y+.24,0],.126);
  part(m.steel,wc,[.169,.067,.031],[0,y+.819,.207]);
  downlight(13.808,y+2.824,-6.681);
}

function bed(k:Hotel) {
  const {m,soft,box,part,drum}=k;
  const f=localFace(13.99,-10.498,pi/2);
  // A tailored duvet pulled over the front rail, with separately
  // rounded pillows and an upholstered pillow wall above the oak rail.
  part(m.wood,f,[1.824,.276,1.886],[0,y+.172,.03]);
  soft(m.oak,f,[1.993,.265,2.092],[0,y+.266,.036],.068);
  soft(m.linen,f,[1.987,.235,2.045],[0,y+.481,.024],.108);
  soft(m.linen,f,[2.104,.168,1.773],[0,y+.643,.247],.081);
  soft(m.linen,f,[2.098,.082,.363],[0,y+.733,-.464],.034);
  soft(m.linen,f,[2.058,.354,.083],[0,y+.488,1.093],.036);
  for (let i=0;i<5;i++) {
    const v=-.534+i*.039;
    part(m.wall,f,[2.059,.0026,.0041],[0,y+.774,v]);
  }
  for (const s of signs) {
    soft(m.linen,f,[.901,.146,.443],[.466*s,y+.697,-.748],.06,-.062);
    soft(m.linen,f,[.926,.164,.449],[.479*s,y+.812,-.711],.068,.121,s*.044);
    soft(m.wall,f,[.879,.281,.291],[.465*s,y+.976,-.848],.095,-.54,s*.058);
    soft(m.linen,f,[.084,.345,1.628],[1.015*s,y+.501,.282],.037);
  }
  part(m.oak,f,[2.552,1.139,.12],[0,y+.563,-1.055]);
  for(let i=0;i<7;i++) for(let j=0;j<5;j++)
    soft(m.wall,f,[.366,.337,.099],[(i-3)*.365,y+1.284+j*.335,-1.051],.036);
  for (const s of signs) {
    const z=-10.498+s*1.505;
    box(m.steel,15.098,y+1.543,z,.06,2.423,.689);
    box(m.oak,14.841,y+.521,z,.544,.168,.671);
    box(m.oak,14.95,y+.225,z,.243,.462,.577);
    box(m.wall,14.977,y+.764,z,.062,.122,.218);
    drum(m.opal,[14.887,y+1.998,z],.057,1.219,12);
    drum(m.steel,[14.887,y+2.734,z],.027,.287,7);
    k.lights.push([14.841,y+1.688,z]);
  }
  spanConsole(k);
}

function spanConsole(k:Hotel) {
  const {m,box,part}=k;
  box(m.oak,10.944,y+.48,-10.751,.313,.863,2.777);
  box(m.marble,10.944,y+.912,-10.751,.352,.043,2.807);
  box(m.black,10.895,y+1.614,-10.535,.107,.795,1.379);
  box(m.blue,10.956,y+1.619,-10.535,.016,.724,1.317);
  for(const z of [-11.41,-10.705,-10.036]) box(m.wood,11.111,y+.528,z,.017,.171,.026);
  box(m.oak,10.954,y+.51,-7.756,.344,.943,1.194);
  box(m.oak,10.956,y+2.257,-7.758,.342,1.057,1.191);
  box(m.black,10.98,y+1.103,-7.861,.323,.276,.268);
  for (const z of [-7.531,-7.367]) {
    k.drum(m.linen,[11.031,y+1.044,z],.048,.125,8,.058);
    part(m.steel,south,[.071,.021,.041],[11.088,y+1.067,z]);
  }
}

function windowNook(k:Hotel) {
  const {m,box,drum,soft}=k;
  // Extend the carpet into the actual faceted bay, keeping the two
  // narrow return panes clear from the work chair.
  k.slab(m.cyan,[[guestLeft,-14.281],[12.158,-15.092],[guestRight,-14.281],
    [guestRight,-8.431],[12.339,-8.431],[12.339,-5.51],[guestLeft,-5.51]],y+.018,.067);
  for(let j=0;j<4;j++) for(let i=0;i<38;i++) {
    const z=-14.254+i*.176;
    const x=11.108+.956*j+.391*Math.sin(i*.254+j*.76);
    if (z>-8.5&&x>12.34) continue;
    k.disk(j%2===0?i%6===0?m.jade:m.blue:m.oak,[x,y+.021,z],.061,.055,7);
  }
  for (const s of signs) {
    const x=12.938+1.892*s;
    for(let i=0;i<8;i++) {
      const u=x+(i-3.5)*.065;
      box(m.wall,u,y+1.397,-14.118+.042*(i%2),.094,2.758,.123,(i%2?.546:-.547));
    }
    box(m.wood,x,y+2.797,-14.157,.597,.091,.289);
  }
  box(m.wall,12.95,y+2.797,-14.133,4.369,.167,.347);
  box(m.opal,12.949,y+2.718,-14.001,3.611,.049,.037);
  box(m.wood,13.709,y+.098,-13.518,1.684,.163,.689);
  soft(m.blue,south,[1.793,.337,.829],[13.709,y+.295,-13.514],.113);
  soft(m.blue,south,[1.769,.536,.196],[13.706,y+.657,-13.827],.089,-.121);
  soft(m.blue,south,[.176,.445,.784],[14.542,y+.498,-13.481],.083);
  for(const s of signs) {
    soft(m.jade,south,[.425,.402,.152],[13.964+.218*s,y+.685,-13.631],.065,-.309,s*.113);
    box(m.gold,13.964+.218*s,y+.601,-13.532,.409,.061,.019);
  }
  drum(m.marble,[13.694,y+.637,-12.828],.281,.039,20);
  m.steel.strut([13.872,y+.029,-12.814],[13.69,y+.636,-12.829],.036,7);
  drum(m.steel,[13.847,y+.048,-12.833],.174,.028);
  floorLamp(k,14.83,y+.019,-13.563,1.737);
  printPanel(k,west,-12.819,y+1.898,-15.095,.608,.864);
  const table=new THREE.CylinderGeometry(1,1,.038,22).scale(.772,1,.448);
  k.g.add(table,m.clear.material,[11.625,y+.769,-12.507]);
  const rim=Array.from({length:24},(_,i):Vec3=>
    [11.625+.77*Math.cos(i*pi/12),y+.761,-12.507+.445*Math.sin(i*pi/12)]);
  m.steel.chain(rim,.019,4,true);
  for(const x of [10.988,12.246]) drum(m.oak,[x,y+.39,-12.536],.047,.747,8);
  m.steel.chain([[11.069,y+.792,-12.45],[11.293,y+1.175,-12.482],
    [11.233,y+1.206,-12.501],[11.58,y+1.309,-12.551]],.017,5);
  k.bead(m.opal,[11.581,y+1.298,-12.558],.137,.026,.041);
  drum(m.steel,[11.788,y+.244,-13.374],.044,.42,8);
  soft(m.wall,south,[.559,.106,.51],[11.788,y+.478,-13.363],.04);
  soft(m.wall,south,[.551,.598,.084],[11.788,y+.774,-13.602],.032,-.048);
  for(let i=0;i<5;i++) {
    const x=11.788+.296*Math.sin(i*2*pi/5),z=-13.374+.296*Math.cos(i*2*pi/5);
    m.steel.strut([11.788,y+.171,-13.374],[x,y+.077,z],.029);
    k.bead(m.black,[x,y+.052,z],.041,.039,.037);
  }
}
export function guestRoom(k:Hotel) {
  const {m,box,downlight}=k;
  gallery(k);
  for (const x of [guestLeft,guestRight]) box(m.wall,x,y+1.575,-9.916,.137,3.181,8.913);
  box(m.linen,12.942,y+2.932,-9.902,4.556,.207,8.943);
  box(m.wall,12.956,y+2.842,-14.582,4.52,.171,1.043);
  box(m.glow,12.936,y+2.795,-8.584,4.152,.061,.037);
  for(const z of [-6.826,-9.394,-11.473,-13.069]) downlight(11.782,y+2.82,z,.063);
  bath(k);
  bed(k);
  windowNook(k);
}
