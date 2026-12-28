import * as THREE from 'three';
import { panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { both, door, frame, lounge, oblong, pi, points, run, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import { stair, sweep } from './space-shanghai-qiantan-waldorf-podium';
import { first, second, staircase } from './space-shanghai-qiantan-waldorf-stair';
import { clubChair, divan, fittings, tulipTable } from './space-shanghai-qiantan-waldorf-fitout';

// An openwork astronomical clock inside the glass conservatory, distinct
// from the tall pendulum and two check-in desks in the smaller rotunda.
function globe(k:Waldorf, f:Face) {
  const {m}=k;
  const {drum,solid,loop,rod}=fittings(k,f);
  drum(m.bronze,[0,.061,0],.407,.12,.52,22);
  drum(m.timber,[0,.45,0],.222,.665,.121,18);
  drum(m.bronze,[0,.783,0],.71,.076,.417,22);
  drum(m.gold,[0,.842,0],.724,.046,.69,22);
  drum(m.bronze,[0,.887,0],.717,.049,.72,22);
  drum(m.marble,[0,.95,0],.381,.084,.397,8);
  drum(m.gold,[0,1.144,0],.137,.335,.289,16);
  const h=1.58;
  const dial=(r:number,thick:number,z:number,mat:THREE.Material) =>
    solid(mat,[0,h,z],new THREE.CylinderGeometry(r,r,thick,36).rotateX(pi/2));
  dial(.396,.126,0,m.gold);
  dial(.354,.145,0,m.bronze);
  loop(m.gold,[0,h,.087],.361,.024,true,32);
  loop(m.sill,[0,h,.085],.297,.006,true,28);
  loop(m.gold,[0,h,.086],.192,.004,true,24);
  for(let j=0;j<60;j++){
    const t=pi*j/30;
    const tick=(r:number):[number,number,number]=>[r*Math.cos(t),h+r*Math.sin(t),.084];
    rod(m.gold,tick(j%5?.325:.272),tick(.34),j%5?.007:.016);
  }
  for(const side of both){
    const arc=run(17,t=>[1.04*t-.52,side*.465*Math.sin(t*pi)]);
    for(let i=1;i<arc.length;i++){
      const [x,a]=arc[i-1], [u,b]=arc[i];
      rod(m.gold,[x,h+a,0],[u,h+b,0],.044);
    }
  }
  // A jewelled oblique arm crosses the small sky chart inside the dial.
  rod(m.sill,[-.212,h-.241,.104],[.212,h+.241,.104],.032);
  for(const side of both) {
    const dx=side*.018;
    rod(m.gold,[-.187+dx,h-.209-dx,.112],[.187+dx,h+.209-dx,.112],.006);
    for(let i=1;i<=7;i++) {
      const t=i*.025*side;
      solid(m.gold,[t,h+t*1.117,.128],new THREE.CircleGeometry(i%3?.008:.016,8));
    }
  }
  for(let i=1;i<36;i++) {
    const t=i*2.4, r=.298*Math.sqrt(i/37);
    solid(i%6?m.sill:m.ivory,[r*Math.cos(t),h+r*Math.sin(t),.077],new THREE.CircleGeometry(i%6?.0022:.0046,5));
  }
  rod(m.gold,[0,h,.124],[-.18,h+.093,.124],.016);
  rod(m.ivory,[0,h,.119],[.201,h+.123,.119],.012);
  for(const side of both) loop(m.gold,[.121*side,h+.022*side,.099],.067,.009,true,13);
  dial(.039,.077,.141,m.gold);
}

function reception(k:Waldorf) {
  const {m,g,north}=k;
  const a=frame(north,44.41,first,24.47,pi*.5);
  const {drum,lamp,box,loop,rod,solid,bouquet}=fittings(k,a);
  drum(m.rose,[0,.019,0],3.174,.032,3.174,28);
  drum(m.bronze,[0,4.676,0],2.393,.112,2.39,28);
  drum(m.sill,[0,4.614,0],2.339,.036,2.329,28);
  loop(m.opal,[0,3.884,0],1.081,.132,false,26);
  for(let i=0;i<3;i++) {
    const a=i*2*pi/3;
    rod(m.bronze,[Math.cos(a)*1.077,3.872,Math.sin(a)*1.077],[Math.cos(a)*.62,4.631,Math.sin(a)*.62],.037);
  }
  for(const s of both) {
    const d=frame(a,s*1.921,0,-.73,-s*.42);
    const desk=fittings(k,d);
    desk.box(m.timber,[0,.526,0],[1.714,1.003,.782],.134);
    desk.box(m.marble,[0,1.024,0],[1.79,.084,.895],.032);
    desk.box(m.bronze,[0,1.203,-.04],[.447,.298,.055],.024,-.14);
    desk.drum(m.gold,[0,1.069,0],.117,.044);
    for(let j=0;j<9;j++) desk.box(m.gold,[.146*(j-4),.518,.394],[.017,.876,.033]);
    bouquet(s*1.28,1.071,-.327,.84);
    lamp(s*2.47,1.337,-.447,.532,.124);
    box(m.sill,[s*3.086,2.432,-1.328],[.171,4.871,.137]);
  }
  // Radial bronze ribs continue into an arched case, as in the reception
  // elevation; use two dials with different centres and a real pendulum.
  box(m.bronze,[0,1.994,-3.41],[1.202,4.04,.16],.078);
  for(const s of both) for(let j=0;j<5;j++){
    rod(m.gold,[0,2.417,-3.31],[s*.587,.21+j*.922,-3.31],.017);
  }
  for(const [y,r] of [[2.72,.374],[2.037,.246]]) {
    loop(m.gold,[0,y,-3.236],r,.034,true,21);
    solid(m.ivory,[0,y,-3.232],new THREE.CylinderGeometry(r*.96,r*.96,.076,24).rotateX(pi/2));
    rod(m.bronze,[0,y,-3.176],[r*.61,y+r*.311,-3.176],.021);
    rod(m.bronze,[0,y,-3.176],[-r*.4,y+r*.652,-3.176],.025);
  }
  rod(m.gold,[0,.844,-3.19],[0,1.843,-3.19],.029);
  drum(m.gold,[0,.81,-3.184],.116,.137,.053);
  const wallPts=run(13,t=>planPoint(a,3.58*Math.cos(t*pi),-3.58*Math.sin(t*pi)));
  wall(g,wallPts,first,first+4.77,m.timber,undefined,false);
}

function conservatory(k:Waldorf) {
  const {m,g,north}=k;
  const c=frame(north,door,first,24.85,pi);
  const {drum,box,pot,lamp,arch}=fittings(k,c);
  drum(m.timber,[0,.016,0],3.25,.029,3.25,32);
  drum(m.sill,[0,4.81,0],3.78,.194,3.825,36);
  drum(m.opal,[0,4.693,0],3.601,.063,3.571,36);
  drum(m.plaster,[0,4.672,0],3.359,.11,3.353,36);
  for(const side of both) {
    arch(m.plaster,side*3.017,0,4.178,2.491,4.928,.252,2.066,3.52,.54);
    box(m.bronze,[side*3.044,1.769,4.196],[2.233,3.55,.089]);
    box(m.timber,[side*3.044,1.768,4.243],[2.032,3.335,.027]);
    box(m.bronze,[side*1.617,1.733,4.187],[.059,.043,.837]);
    for(const u of [-1,1]) lamp(side*1.617,1.734,4.187+.408*u,.595,.087);
    box(m.sill,[side*1.585,1.916,4.171],[.099,3.877,.132]);
    lamp(side*1.652,.346,4.899,.68,.156);
    pot(side*2.134,0,1.464,1.35,true);
    pot(side*2.172,0,-1.765,1.283,true);
    for(const corner of both) {
      const arc=run(6,t=>planPoint(c,side*3.321*Math.cos(.387+t*.801),corner*3.321*Math.sin(.387+t*.801)));
      wall(g,arc,first,first+4.607,m.clear,undefined,false);
      for(const p of arc) g.beam([p[0],first,p[1]],[p[0],first+4.626,p[1]],.031,m.gold);
    }
  }
  globe(k,frame(c,0,.032,0));
  divan(k,frame(c,-.089,.003,-4.389),2.28,m.amber);
  tulipTable(k,frame(c,0,.003,-3.31),m.marble,.405,.505);
  for(let j=0;j<7;j++){
    const x=(j-3)*1.038;
    box(m.plaster,[x,2.44,-5.026],[1.011,4.891,.091]);
    box(m.gold,[x+.515,2.44,-5.004],[.026,4.891,.1]);
  }
}

function foyer(k:Waldorf) {
  const { north,plate,m,g }=k;
  const f=frame(north,0,first,0);
  const {box,arch,pot,lamp}=fittings(k,f);
  const plan=points(north,[[8.84,20.2],[25.51,20.2],[25.51,16.252],[48.23,16.252],[48.23,30.044],[8.84,30.044]]);
  plate(m.marble,plan,first,.059);
  wall(g,[...plan.slice(3),...plan.slice(0,3)].reverse(),first,first+5.17,m.plaster,undefined,false);
  box(m.plaster,[36.818,4.937,23.151],[22.765,.276,13.772]);
  for(const side of both) box(m.plaster,[door+side*8.697,2.428,16.413],[6.902,4.855,.214]);
  for(const x of [19.1,22.14,25.18,28.22]){
    const d=frame(f,x,0,25.124,-pi/2);
    const fixture=fittings(k,d);
    fixture.arch(m.plaster,0,0,0,9.86,5.104,.394,5.916,4.329,.52);
    for(const s of both) {
      fixture.box(m.gold,[s*2.995,2.04,.212],[.023,4.105,.043]);
      fixture.lamp(s*2.733,1.951,.058,.531,.106);
      fixture.rod(m.bronze,[s*2.733,1.76,.058],[s*3.043,1.705,.058],.055);
    }
    box(m.line,[x,4.811,25.193],[.053,.041,4.982]);
  }
  // Thin inlays run to the first tread without crossing the stairwell.
  for(const z of [22.93,27.3]) box(m.sill,[23.64,.006,z],[11.853,.011,.048]);
  for(const z of [17.99,26.72]) for (const x of [29.92,41.23]) {
    box(m.sill,[x,2.42,z],[.11,4.86,.11]);
    lamp(x+.139,1.823,z,.653,.084);
  }
  for(const s of both){
    pot(36+s*4.413,0,17.58,1.055);
    box(m.bronze,[36+s*1.565,1.897,20.76],[.075,3.834,.079]);
    k.sheet(f,m.clear,36+s*1.565-.633,36+s*1.565+.633,0,3.779,20.713);
  }
  arch(m.plaster,36,0,20.688,3.572,4.902,.146,3.048,3.93,.36);
  box(m.plaster,[35.99,4.765,18.511],[9.793,.141,4.513]);
  for(const s of both) box(m.line,[36+s*3.25,4.678,18.51],[.049,.023,4.053]);
}

function peacockAlley(k:Waldorf) {
  const {north,west,m,plate,g}=k;
  const n=planPoint.bind(null,north),w=planPoint.bind(null,west);
  const plan:Plan=[n(8.64,17.88),n(20.2,17.88),n(20.2,30.44),
    w(37.6,-30.24),w(41.97,-25.86),w(41.97,-8.976),w(12.4,-8.976)];
  const {x,z,r,count}=stair;
  const hole=run(count,t=>n(x+r*Math.cos(sweep(t)),z+r*Math.sin(sweep(t))));
  hole.push(n(x,z));
  plate(m.marble,plan,second,.051,[hole]);
  wall(g,[plan[6],...plan.slice(0,6)].reverse(),second,second+5.08,m.plaster,undefined,false);
  plate(m.plaster,plan,second+4.919,.137);
  const inside=frame(west,0,second,0);
  const {box,pot,bouquet}=fittings(k,inside);
  for(const s of [15.51,29.28,37.59]) {
    box(m.rose,[s,.016,-13.88],[5.225,.032,4.139]);
    divan(k,frame(inside,s,.033,-15.251),2.614,m.jade,m.amber);
    tulipTable(k,frame(inside,s,.03,-13.991),m.marble,.614,.611);
    bouquet(s,.637,-13.95,1.09);
    for(const d of both){
      clubChair(k,frame(inside,s+d*.919,.032,-12.764,pi+d*.443),m.linen);
      pot(s+d*2.257,0,-10.433,1.185,true);
    }
    box(m.line,[s,4.775,-13.863],[4.132,.023,.062]);
  }
  // West deck: low private islands leave a continuous aisle next to the
  // balustrade. The centreline at s=21.5 leads directly through the door.
  const deck=frame(west,0,lounge,0);
  for(const s of [15.88,26.43,37.31,48.21]) {
    k.plate(m.oak,oblong(deck,s,-5.76,5.24,4.67,.53),lounge+.044,.045);
    tulipTable(k,frame(deck,s,.045,-5.6),m.marble,.478,.654);
    for(const side of both) clubChair(k,frame(deck,s+side*.944,.046,-5.71,side*pi/2),m.jade,m.sill);
    panel(g,deck,[.687,1.075,4.211],[s+2.879,.54,-5.61],m.leaves);
    panel(g,deck,[.753,.432,4.272],[s+2.879,.214,-5.61],m.sill);
  }
}

export function lobby(k:Waldorf) {
  foyer(k);
  conservatory(k);
  reception(k);
  peacockAlley(k);
  staircase(k);
}
