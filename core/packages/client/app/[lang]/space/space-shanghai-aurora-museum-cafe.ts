import * as THREE from 'three';
import { localFace, panel, type Point } from './space-shanghai-block';
import { levels, type Atelier } from './space-shanghai-aurora-museum-kit';

const base=levels[4];
// The three left-hand lights share the centres and the reveals of the
// original opal box. The opaque slot towards the staircase stays in place.
export function riverWindow(k: Atelier, exhibition = false) {
  const {m}=k;
  const dy=exhibition?levels[5]-levels[4]:0;
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material) =>
    k.box(x,y+dy,z,w,h,d,mat);
  const slab=(a:number,b:number,c:number,d:number,y:number,h:number,mat:THREE.Material) =>
    k.slab(a,b,c,d,y+dy,h,mat);
  slab(-10.94,5.82,13.94,14.19,17.146,.831,m.ash);
  slab(-10.94,5.82,13.94,14.19,20.14,1.184,m.ash);
  for(const [a,b] of [[-10.94,-8.01],[3.69,5.82]])
    box((a+b)/2,18.051,14.065,b-a,1.814,.244,m.ash);
  slab(-8.026,3.722,13.694,15.304,17.178,.079,m.limestone);
  slab(-8.026,3.722,13.937,15.304,18.985,.057,m.ash);
  box(-2.162,17.125,13.694,11.78,.029,.024,m.ink);
  box(-2.162,17.199,15.202,11.716,.051,.137,m.steel);
  box(-2.162,18.906,15.196,11.716,.059,.15,m.steel);
  for(const x of [-7.971,-4.125,-.195,3.663]) {
    box(x,18.05,15.218,.104,1.83,.226,m.steel);
    box(x,18.05,15.339,.116,1.829,.032,m.basalt);
  }
  for(const x of [-7.976,3.664])box(x,18.051,14.546,.092,1.773,1.22,m.ash);
  for(const x of [-6.09,-2.16,1.77]){
    k.panel([x,18.05+dy,15.242],3.777,1.758,0,m.pane);
    for(const y of [17.168,18.932])box(x,y,15.264,3.851,.056,.082,m.steel);
    for(const y of [17.284,18.823])box(x,y,15.069,3.826,.046,.038,m.basalt);
  }
  if (exhibition) {
    k.slab(-10.94,5.82,13.94,14.19,25.54,1.302,m.ash);
    k.box(-2.626,25.327,13.891,16.892,.08,.128,m.track);
    return;
  }
  // The smaller study window near the staff end remains frosted.
  box(-9.43,18.004,13.872,1.35,1.586,.099,m.teal);
  box(-9.43,18.004,13.808,1.206,1.459,.055,m.cove);
}

function chair(k: Atelier, x: number, z: number, yaw: number) {
  const {g,m}=k, f=localFace(x,z,yaw);
  for(const a of [-1,1])for(const b of [-1,1])
    g.beam(f(.238*a,base,.228*b),f(.213*a,base+.417,.206*b),.027,m.steel);
  panel(g,f,[.531,.079,.513],[0,base+.411,0],m.basalt);
  panel(g,f,[.524,.052,.51],[0,base+.48,0],m.ink);
  for(const a of [-1,1])g.beam(f(.228*a,base+.448,.195),f(.228*a,base+.845,.27),.029,m.steel);
  panel(g,f,[.512,.356,.057],[0,base+.716,.26],m.ink);
  panel(g,f,[.502,.043,.069],[0,base+.908,.263],m.basalt);
}

function service(k: Atelier, x: number, z: number){
  const {g,m,disk,profile}=k, y=base+.756;
  disk(x,y+.006,z,.106,m.paper,14);
  profile(x,y,z,[[.04,.014],[.056,.022],[.064,.095],[.058,.095],[.054,.077]],m.paper,10);
  disk(x,y+.079,z,.055,m.walnut,10);
  g.add(new THREE.TorusGeometry(.028,.007,4,7).scale(.89,1,1),m.paper,[x+.063,y+.054,z]);
}

function cafe(k: Atelier){
  const {g,m,slab,box,post,profile,beam,text}=k;
  // Published area about 81 m². The river-side row is kept well clear
  // of the main cross aisle and the return from the stair.
  box(-8.196,18.227,10.682,.146,3.815,6.724,m.ash);
  box(-2.255,18.226,7.429,11.88,3.828,.165,m.ash);
  box(3.63,18.226,8.248,.151,3.828,1.718,m.alabaster);
  box(3.63,18.226,13.281,.151,3.828,1.397,m.alabaster);
  box(3.615,19.737,10.821,.183,.796,3.558,m.alabaster);
  text('A CAFE 5',[3.714,18.041,13.28],-Math.PI/2,1.049,.123,m.ink);
  box(-2.212,16.383,7.528,11.64,.127,.026,m.steel);
  // The plaster ceiling is fluted in the direction of the glazing.
  slab(-8.116,3.566,7.509,13.945,19.917,.106,m.ash);
  for(let j=0;j<59;j++)box(-2.276,19.789,7.566+j*.107,11.676,.048,.026,m.alabaster);
  for(const z of [8.87,11.14,13.26]){
    box(-2.274,19.756,z,11.62,.066,.074,m.basalt);
    for (const x of [-6.98,-4.61,-1.44,1.83])
      box(x,19.714,z,.148,.039,.064,m.cove);
  }
  for(const x of [-4.815,-1.52,1.765])for(const z of [9.04,12.307]){
    post(x,base+.715,z,.484,.079,m.slate,20);
    post(x,base+.667,z,.448,.034,m.ink,18);
    post(x,base+.343,z,.047,.629,m.steel,10);
    for(const a of [-1,1])beam([x-.337,base+.026,z-.31*a],[x+.337,base+.026,z+.31*a],.044,m.steel);
    for(const a of [-1,1])chair(k,x+.804*a,z,a*-Math.PI/2);
    if(z>10&&x<0)service(k,x+.185,z-.074);
    if(x>0&&z<10){
      box(x,base+.773,z,.283,.036,.202,m.walnut);
      box(x,base+.797,z,.271,.016,.194,m.paper);
    }
  }
  // The service counter, sink, espresso machine and stack of saucers are
  // recessed at the landward end. Reflections use the shared clear glass.
  box(-6.833,16.817,9.668,.634,.994,3.64,m.ash);
  box(-6.833,17.343,9.668,.71,.067,3.69,m.steel);
  box(-6.51,16.531,9.668,.031,.158,3.648,m.basalt);
  box(-7.917,16.77,9.668,.423,.9,3.74,m.slate);
  box(-7.917,17.237,9.668,.428,.048,3.74,m.steel);
  for(const z of [8.484,9.258,10.04,10.821])box(-7.691,16.832,z,.028,.657,.739,m.ash);
  box(-7.818,17.492,8.573,.47,.46,.835,m.ink);
  for(const z of [8.368,8.76]) {
    box(-7.556,17.654,z,.065,.153,.238,m.steel);
    box(-7.481,17.384,z,.14,.077,.242,m.basalt);
  }
  for(let i=0;i<5;i++)post(-6.82,17.393+i*.019,10.822,.124,.017,m.paper,12);
  post(-7.886,17.39,10.114,.025,.297,m.steel,8);
  beam([-7.886,17.523,10.114],[-7.765,17.523,10.114],.041,m.steel);
  // Foliage at the window end, as seen against the Bund.
  const line: Point[] = [[.154,0],[.218,.388],[.213,.419],[.183,.416],[.178,.37]];
  profile(-7.336,base,13.01,line,m.alabaster,14);
  post(-7.336,base+.354,13.01,.186,.032,m.walnut,12);
  for(let i=0;i<8;i++){
    const a=i*2.4, h=base+1.012+.133*i;
    const leaf:[number,number,number]=[-7.336+.255*Math.cos(a),h,13.01+.255*Math.sin(a)];
    beam([-7.336,base+.374,13.01],leaf,.012,m.serpent);
    const blade=new THREE.IcosahedronGeometry(1,0).scale(.241,.028,.092)
      .rotateZ(.28*Math.sin(2.7*i)).rotateY(-a);
    g.add(blade,m.serpent,[leaf[0]+.145*Math.cos(a),h,leaf[2]+.145*Math.sin(a)]);
  }
}

function archive(k: Atelier){
  const {m,box,panel:glass}=k;
  // Twin display islands follow the plan. The central, staggered reading
  // ledges are shallow enough to pass on either side of each column.
  for(const x of [-5.02,1.504]){
    box(x,16.691,3.17,4.144,.739,1.17,m.teal);
    box(x,17.081,3.17,4.327,.047,1.27,m.alabaster);
    for(const z of [2.571,3.769]){
      glass([x,17.337,z],4.21,.476,0,m.pane);
      box(x,17.588,z,4.246,.028,.025,m.steel);
    }
    for (const s of [-1,1])glass([x+2.107*s,17.337,3.17],1.199,.476,Math.PI/2,m.pane);
    k.g.add(new THREE.PlaneGeometry(4.213,1.197).rotateX(-Math.PI/2),m.pane,[x,17.589,3.17]);
    for(let j=-2;j<=2;j++){
      box(x+.734*j,17.148,3.17,.476,.087,.633,j%2?m.walnut:m.ink);
      box(x+.734*j,17.196,3.17,.449,.014,.598,m.paper);
      for(const t of [-1,1])box(x+.734*j+.104*t,17.208,3.17,.128,.009,.331,j%2?m.loess:m.jade);
    }
    box(x,16.675,5.07,4.03,.089,.498,m.oak);
    for(const s of [-1,1])box(x+1.54*s,16.481,5.07,.143,.322,.339,m.ink);
  }
  // Short reading shelves occupy the back of the research room.
  for(const x of [-7.146,-2.995,1.154]){
    box(x,17.718,-5.701,4.1,2.78,.56,m.walnut);
    for(let i=0;i<5;i++){
      const y=16.639+i*.476;
      box(x,y,-5.379,4.094,.052,.367,m.oak);
      box(x,y+.412,-5.247,4.015,.018,.022,m.track);
      for(let j=0;j<21;j++){
        const h=.263+.092*Math.sin(j*5.33+i);
        box(x-1.868+j*.186,y+.028+h/2,-5.316,.169,h,.241,[m.ash,m.loess,m.cobalt,m.walnut,m.paper,m.teal][(i+j)%6]);
      }
    }
  }
  for(let i=0;i<2;i++){
    if(i===0)box(8.012,17.43,-5.883,1.831,2.225,.143,m.basalt);
    box(7.59+i*.844,17.397,-5.781,.82,2.149,.084,m.steel);
  }
}
export function researchAndCafe(k: Atelier) {
  riverWindow(k);
  cafe(k);
  archive(k);
}
