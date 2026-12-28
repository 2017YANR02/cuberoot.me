import * as THREE from 'three';
import { front, onFace, type Face, type Point } from './space-shanghai-block';
import { north, pair, reception, street, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { mark, maxx, plaque } from './space-shanghai-bund-river-hotel-signs';

function treads(k: RiverHotel, f: Face, w: number) {
  const {m,box}=k;
  for (let j=0;j<5;j++) {
    const top=street+(j+1)*.156, center=.062+.327*j;
    box(f,[w,top-.035,.332],[0,(top+.035)/2,-center],m.trim);
    box(f,[w+.021,.03,.064],[0,top-.014,.086-center],m.pier);
    box(f,[.376,.127,.015],[0,top-.093,.168-center],m.zinc);
    for(const d of pair) box(f,[w*.407,.015,.036],[d*w*.259,top+.004,.119-center],m.zinc);
  }
  for(const d of pair) {
    box(f,[.258,3.834,3.608],[d*(w/2+.114),2.189,-1.943],m.iron);
    for(let i=0;i<4;i++) box(f,[.033,3.154,.724],[d*(w/2-.028),2.287,-.723-i*.772],m.marble);
  }
}

function drum(k: RiverHotel) {
  const {g,m,box,flat,disc}=k;
  const z=3.481,r=1.372, top=3.774;
  disc([0,top+.051,z],r+.197,.204,m.iron,32);
  disc([0,top-.056,z],r+.054,.026,m.gold,32);
  disc([0,top-.086,z],r-.041,.045,m.iron,32);
  for(const d of pair) {
    for(let i=0;i<8;i++) {
      const p=(j:number):Point=>[d*r*Math.cos((j-4)*.193),z+r*Math.sin((j-4)*.193)];
      const f=front(p(i),p(i+1)), chord=r*2*Math.sin(.193/2);
      flat(f,chord,top-reception,[0,(top+reception)/2,0],m.clear);
      for(const y of [reception+.074,top-.172]) box(f,[chord+.009,.141,.09],[0,y,0],m.iron);
      if (i===0 || i===4 || i===7) {
        const [x,v]=p(i===7?8:i);
        box(north,[.075,top-reception,.079],[-x,(top+reception)/2,-v],m.iron);
      }
    }
    // Park the two leaves parallel to the direction of travel, clear of
    // the 1.65 m path. The revolving canopy stays fixed for walking.
    const f=front([d*.907,z-1.032],[d*.907,z+1.032]);
    flat(f,1.948,2.501,[0,2.334,0],m.clear);
    for(const u of pair) box(f,[.072,2.547,.085],[u*.949,2.339,0],m.iron);
    for(const y of [1.144,2.082,3.532]) box(f,[1.877,.079,.071],[0,y,0],y===2.082?m.gold:m.iron);
    box(north,[.986,.147,.166],[d*1.898,1.064,-z],m.iron);
    flat(north,1.035,2.548,[d*1.89,2.392,-z],m.clear);
    for(const u of [1.405,2.339]) box(north,[.081,2.716,.099],[d*u,2.353,-z],m.iron);
    for(const u of [-1,1]) {
      disc([d*.54,3.651,z+u*.561],.081,.03,m.bulb,10);
    }
  }
  g.box([2.931,.023,1.537],[0,reception+.013,5.573],m.nero);
}

export function foyer(k: RiverHotel) {
  const {m,g,disc,box,light}=k;
  treads(k,north,4.617);
  box(north,[4.716,.241,2.375],[0,reception-.121,-2.719],m.marble);
  box(north,[5.824,.269,5.232],[0,4.041,-1.333],m.iron);
  box(north,[5.979,.271,.154],[0,4.024,1.264],m.iron);
  box(north,[5.789,.032,.048],[0,3.968,1.359],m.gold);
  for(const d of pair) {
    const x=d*3.419;
    box(north,[.835,.786,.175],[x,2.811,.102],m.iron);
    box(north,[.845,.034,.227],[x,3.207,.126],m.gold);
    if (d<0) maxx(k,north,[x,2.819,.199],.582,m.gold);
    else {
      onFace(g,north,new THREE.TorusGeometry(.184,.014,4,18).translate(x,2.924,.198),m.gold);
      mark(k,north,'H',[x,2.92,.202],.154,.19,m.gold,.019);
      plaque(k,north,'华住会',[x,2.603,.201],.525,.146,m.gold);
    }
    for(let i=0;i<5;i++) disc([d*1.737,3.891,-.711+i*.927],.061,.039,m.edge,8);
    box(north,[.146,.196,4.988],[d*2.352,3.884,-1.345],m.iron);
  }
  for(const y of [4.532,4.819]) box(north,[1.898,.027,.046],[0,y,1.172],m.iron);
  for(const d of pair) box(north,[.049,.72,.048],[d*.666,4.52,1.166],m.iron);
  maxx(k,north,[0,4.618,1.226],1.742);
  mark(k,north,'by STEIGENBERGER',[0,4.046,1.348],1.937,.147,m.sign,.027);
  for(const [y,r] of [[3.861,.312],[3.793,.272],[3.714,.221]]) disc([0,y,.754],r,.072,y===3.793?m.gold:m.bulb,22);
  light([0,3.567,.754]);
  drum(k);
}

// Independent lift vestibule at 12 East Zhongshan No. 2 Road.
export function restaurantDoor(k: RiverHotel) {
  const {m,box,flat,disc,lip,river:f,light}=k;
  treads(k,f,4.716);
  box(f,[4.854,.346,5.017],[0,reception-.172,-4.01],m.marble);
  box(f,[4.836,.207,6.336],[0,3.892,-3.378],m.nero);
  box(f,[5.597,.898,.319],[0,4.352,-.073],m.iron);
  mark(k,f,'Da Ivo',[-2.016,4.353,.098],1.016,.346,m.edge);
  plaque(k,f,'意大利魔镜餐厅',[.526,4.353,.097],3.812,.379,m.edge);
  for (const d of pair) {
    const u=1.373*d;
    for(const z of [-.029,-1.386]) {
      const foot=z<-.4?reception:street+.156;
      k.g.beam(f(u,foot-.061,z),f(u,foot+.821,z),.051,m.gold);
    }
    k.g.beam(f(u,street+.95,.036),f(u,reception+.822,-1.414),.047,m.gold);
    // Shallow illuminated menu cases flank the independent lift.
    const x=d*1.808;
    box(f,[.943,2.326,.144],[x,2.143,-1.949],m.iron);
    flat(f,.861,2.171,[x,2.164,-1.873],m.gold);
    flat(f,.809,2.125,[x,2.164,-1.865],d<0?m.blue:m.teal);
    flat(f,.659,.026,[x,3.077,-1.858],m.bulb);
    mark(k,f,'Da Ivo',[x,2.95,-1.849],.481,.128,m.edge);
    for(let i=0;i<3;i++) {
      const h=1.526+i*.492;
      flat(f,.29,.299,[x-.183*d,h,-1.837],i===1?m.drape:m.ivory);
      for(let j=0;j<4;j++) flat(f,.288-.031*(j%3),.021,[x+.19*d,h+.099-.077*j,-1.821],j===0?m.bulb:m.gold);
      onFace(k.g,f,new THREE.CircleGeometry(.107,10).translate(x-.183*d,h,-1.829),i===0?m.red:m.teak);
    }
    box(f,[.17,3.124,3.102],[d*2.387,2.367,-5.049],m.nero);
    box(f,[.095,2.876,.242],[d*.994,2.395,-2.619],m.gold);
    flat(f,1.276,2.813,[d*1.679,2.392,-2.629],m.clear);
    for(const x of [.984,2.303]) box(f,[.131,2.857,.095],[x*d,2.409,-2.621],m.iron);
    for(const y of [1.108,2.062,3.712]) box(f,[1.3,.113,.141],[d*1.681,y,-2.593],m.iron);
    box(f,[.212,1.617,.123],[d*1.591,2.447,-6.288],m.gold);
    box(f,[.109,1.336,.089],[d*1.591,2.448,-6.209],m.bulb);
    lip(f,.836,2.235,.112,[d*.435,2.11,-6.161],m.gold);
  }
  box(f,[4.824,2.931,.147],[0,2.427,-6.468],m.wood);
  lip(f,2.013,2.402,.147,[0,2.176,-6.287],m.nero);
  mark(k,f,'23',[0,3.552,-6.372],.44,.274,m.gold,.027);
  for(const z of [-1.12,-3.616,-5.347]) {
    disc(f(0,3.751,z),.213,.103,m.gold,14);
    disc(f(0,3.695,z),.19,.044,m.bulb,14);
    light(f(0,3.53,z));
  }
}

