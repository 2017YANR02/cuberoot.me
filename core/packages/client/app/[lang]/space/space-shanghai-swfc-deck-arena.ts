import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { arenaClear, arenaCourses, arenaFloor, arenaHalf } from './space-shanghai-swfc-deck-plan';
import { depth, letters, surface, trim } from './space-shanghai-swfc-deck-kit';

// Mori's Sky Arena photo shows paired anchors halfway up each thin post,
// four horizontally ribbed piers and a two-storey view of the river.
function curtain(k: Studio, side: number) {
  const {m,add} = k;
  for (let i=1;i<arenaCourses.length;i++) {
    const a = arenaCourses[i-1]-arenaFloor, b = arenaCourses[i]-arenaFloor;
    const w = arenaHalf, z0 = side*depth(a), z1 = side*depth(b);
    const pane = new THREE.BufferGeometry();
    pane.setAttribute('position',new THREE.Float32BufferAttribute([
      -w,a,z0, -w,b,z1, w,b,z1, w,a,z0,
    ],3));
    pane.setAttribute('uv',new THREE.Float32BufferAttribute([0,a, 0,b, 2*w,b, 2*w,a],2));
    pane.setIndex(side < 0 ? [0,1,2,0,2,3] : [2,1,0,3,2,0]);
    pane.computeVertexNormals();
    add(m.glass,pane);
  }
  // Behind the 400 mm upper perimeter beam the last panes end at the
  // unaltered +432 grid line. The room below has an 8 m clear height.
  const z = (y: number,d: number) => side*(depth(y)-d);
  trim(k,m.shale,0,8.194,z(8.194,.194),27.5,.413,.28,-side*.15);
  trim(k,m.ink,0,7.96,z(7.96,.195),27.48,.082,.379);
  trim(k,m.smoke,0,.058,z(.058,.111),27.48,.116,.18);
  for (const y of [2.1,4.2,6.3])
    trim(k,m.silver,0,y,z(y,.101),27.47,.082,.151);
  for (let i=-11;i<=11;i++) {
    const x = i*1.2;
    if (i%2===0) {
      // Inner skins of the deeper paired uprights. The original 126 mm
      // sill-to-transom sections and the upper mullions remain outside.
      const y=3.99;
      trim(k,m.smoke,x,y,z(y,.204),.317,8.055,.222,-side*.149);
      for (const a of both) trim(k,m.silver,x+.086*a,y,z(y,.324),.162,8.055,.035,-side*.149);
      for (const h of [1.98,5.97])
        trim(k,m.ink,x,h,z(h,.345),.32,.012,.011,-side*.149);
    } else {
      // The existing SWFC has 1.2 m posts only above the lower window
      // band. Fill the missing lower post and add its bearing shoes.
      trim(k,m.silver,x,2.075,z(2.075,.093),.086,4.07,.104,-side*.149);
      // A slim interior glazing stop continues behind the existing 53 mm
      // upper mullion. It never replaces that exterior piece.
      trim(k,m.silver,x,6.017,z(6.017,.094),.073,3.424,.075,-side*.151);
      for(const h of [3.985,7.65]) {
        trim(k,m.smoke,x,h,z(h,.105),.156,.14,.133);
        trim(k,m.silver,x,h+.085,z(h+.085,.125),.33,.048,.212);
        for (const s of both) trim(k,m.silver,x+s*.126,h+.146,z(h+.146,.103),.039,.096,.121);
      }
    }
  }
  for (const x of [-4.8,4.8]) {
    const v = side*11.484;
    trim(k,m.washed,x,4,v,.989,8,1.005);
    trim(k,m.silver,x,.055,v,1.004,.11,1.021);
    // Shallow alternating flutes on the two visible faces of each pier.
    for (let i=0;i<78;i++) {
      const y=.176+i*.1;
      for (const s of both) {
        const strip=new THREE.PlaneGeometry(.984,.041);
        if(s<0) strip.rotateY(pi);
        add(m.grey,strip,x,y,v+s*.506);
      }
    }
    for (const s of both) trim(k,m.silver,x+s*.497,4,v,.014,7.98,1.014);
  }
}

function endWall(k: Studio, sign: number) {
  const {m}=k;
  // Work looking at the wall, +z facing back into the auditorium.
  k.place(sign*arenaHalf,0,0,sign*pi/2,()=>{
    trim(k,m.shale,0,5.495,-.13,24.32,5.01,.254);
    trim(k,m.plaster,0,4.55,-.042,3.898,3.1,.075);
    for (const s of both) {
      trim(k,m.washed,s*7.054,3.047,-.115,10.206,6.094,.227);
      // Raked side returns meet the curved curtain behind the covers.
      for (let j=1;j<arenaCourses.length;j++) {
        const a=arenaCourses[j-1]-arenaFloor, b=arenaCourses[j]-arenaFloor;
        k.strip(m.washed,1,(t,high)=>{
          const y=a+(b-a)*t;
          return [s*(high === (s>0) ? 12.13 : depth(y)-.004),y,.002];
        });
      }
      for(let i=0;i<8;i++) {
        const x=s*(1.96+(i+.5)*1.277);
        for (const y of [1.543,4.55])
          trim(k,m.plaster,x,y,.019,1.264,2.994,.036);
      }
      trim(k,m.smoke,s*7.038,.056,.048,10.17,.112,.047);
      // The inclined corner pier, clad on the inside of the two piers.
      trim(k,m.washed,s*11.579,3.076,.342,.607,6.19,.607,0,-s*.19);
      trim(k,m.silver,s*11.578,3.078,.657,.621,6.18,.026,0,-s*.19);
      trim(k,m.ink,s*1.912,1.477,-.031,.096,2.954,.332);
      trim(k,m.silver,s*1.867,1.459,.119,.029,2.918,.055);
    }
    // High black return grilles and the suspended loudspeakers.
    for(let i=0;i<19;i++) trim(k,m.smoke,0,6.153+i*.097,.078,24.295,.043,.14,-.26);
    for (const x of [-11.53,-6.05,0,6.05,11.53]) trim(k,m.ink,x,7.04,.049,.067,1.881,.043);
    for (const x of [-8.37,8.37]) {
      trim(k,m.ink,x,7.259,.441,.702,1.017,.469,.18);
      trim(k,m.smoke,x,7.209,.679,.648,.971,.019,.18);
      for (const c of both) k.rod(m.ink,[x+c*.259,7.638,.412],[x+c*.265,8,.461],.022,.022,false);
    }
    trim(k,m.smoke,0,3.01,-.062,3.953,.165,.402);
    trim(k,m.glow,0,2.922,-.073,3.694,.011,.043);
    trim(k,m.silver,0,.004,-.13,3.814,.008,.231);
  });
}

function ceiling(k: Studio) {
  const { m,add }=k;
  const y = arenaClear;
  surface(k,m.shale,-arenaHalf,arenaHalf,-12.3,12.3,y,false,.91);
  for(let n=-3;n<=3;n++) {
    const x=n*3.6;
    trim(k,m.ink,x,7.948,0,.089,.103,22.48);
    trim(k,m.smoke,x,7.889,0,.065,.019,22.451);
    for (const z of [-10,-5,0,5,10]) {
      // Each twin head is a gimballed cylinder on a common black carrier.
      trim(k,m.ink,x,7.808,z,.162,.146,.482);
      for (const s of both) {
        const dz=z+.128*s;
        const a=.273*s;
        add(m.smoke, new THREE.CylinderGeometry(.074,.09,.178,8).rotateX(a),x,7.667,dz);
        add(m.glow,new THREE.CircleGeometry(.072,8).rotateX(pi/2+a),
          x,7.575,dz-Math.sin(a)*.095);
      }
    }
  }
  for (let n=-3;n<=3;n++) {
    const z=3.65*n;
    trim(k,m.ink,0,7.983,z,27.46,.033,.179);
    if (n%2===0) trim(k,m.silver,0,7.956,z+.096,27.44,.021,.019);
    for (let j=-4;j<=4;j++) {
      const x=3.6*j;
      if (Math.abs(x)<13.3) trim(k,m.ink,x+.411,7.932,z,.293,.074,.192);
    }
  }
  for (let n=-4;n<4;n++) {
    const x=(n+.5)*3.6;
    for (let j=-3;j<3;j++) {
      const z=(j+.5)*3.65;
      add(m.ink,new THREE.CircleGeometry(.25,12).rotateX(pi/2),x,7.986,z);
      add(m.smoke,new THREE.RingGeometry(.23,.28,12).rotateX(pi/2),x,7.971,z);
      trim(k,m.silver,x+.806,7.989,z,.023,.018,3.5);
    }
  }
}

// The plan shows a narrow passage between pantry and restrooms leading to
// the paired lifts at the end of the diagonal. Only the public side is open.
function liftLobby(k: Studio, font: Font) {
  const {m}=k;
  const end=-32.92;
  surface(k,m.shale,end,-13.75,-1.96,1.96,0,true,.47);
  surface(k,m.washed,end,-13.75,-1.99,1.99,2.984,false,.51);
  trim(k,m.ink,-23.32,-.099,0,19.3,.188,3.94);
  trim(k,m.ink,end-.12,1.51,0,.21,3.077,4.158);
  for (const s of both) {
    const z=1.998*s;
    trim(k,m.smoke,-23.36,1.497,z,19.27,2.998,.087);
    for (let i=0;i<15;i++) {
      const x=end+.642+i*1.274;
      if (i===8 || i===11) {
        trim(k,m.shale,x,1.16,1.938*s,1.173,2.319,.035);
        trim(k,m.silver,x,2.337,1.907*s,1.211,.024,.069);
        for(const d of both)trim(k,m.silver,x+d*.59,1.16,1.908*s,.024,2.322,.065);
        k.rod(m.silver,[x+.429,.842,1.854*s],[x+.429,1.24,1.854*s],.029);
        for (const y of [.883,1.201]) k.rod(m.silver,[x+.429,y,1.84*s],[x+.429,y,1.931*s],.026);
      } else trim(k,m.washed,x,1.19,1.93*s,1.259,2.291,.047);
      trim(k,m.plaster,x,2.666,1.93*s,1.259,.621,.045);
      trim(k,m.silver,x,.046,1.913*s,1.27,.078,.048);
      if (i%2===0) {
        trim(k,m.smoke,x,2.965,.967*s,.255,.04,.139);
        for(const v of both)k.disc(m.glow,x+.063*v,2.934,.967*s,.044,.028,.044,1,8);
      }
    }
    trim(k,m.silver,-23.354,2.97,1.785*s,19.096,.042,.16);
    trim(k,m.glow,-23.35,2.944,1.785*s,19.038,.023,.035);
    // Cabinet reveals and recessed double sliding doors.
    for (const d of both) {
      trim(k,m.silver,end+.028,1.143,s*.955+d*.333,.074,2.263,.651);
      trim(k,m.smoke,end+.122,1.171,s*.955+d*.71,.215,2.37,.061);
    }
    trim(k,m.smoke,end+.114,2.374,s*.955,.216,.086,1.491);
    trim(k,m.ink,end+.059,2.601,s*.955,.059,.288,.712);
    trim(k,m.silver,end+.115,.012,s*.955,.212,.024,1.347);
    letters(k,font,'94',m.glow,end+.093,2.6,s*.955,.148,.32,pi/2);
    for (let j=1;j<16;j++)
      trim(k,m.smoke,end+j*1.195,.001,s*.963,.012,.002,1.913);
  }
  trim(k,m.silver,end+.049,1.11,0,.075,.589,.172);
  for (const y of [1.046,1.19])
    k.rod(m.glow,[end+.087,y,0],[end+.097,y,0],.058);
  trim(k,m.ink,-14.27,2.65,0,.127,.463,3.052);
  for(const s of both) k.rod(m.ink,[-14.27,2.871,s*1.332],[-14.27,2.989,s*1.332],.025);
  letters(k,font,'SKY ARENA 94',m.glow,-14.337,2.649,0,.225,2.642,-pi/2);
}

export function arena(k: Studio, font: Font) {
  const { m }=k;
  // Do not double the walking plane. The structure stops just below it.
  trim(k,m.smoke,0,-.102,0,27.51,.197,26.995);
  // Half-metre carpet tiles with alternating nap are visible in the
  // operator's full-resolution shot. Vary the ambient coefficient per tile
  // in the existing shader, without layering a second face over the floor.
  const carpet=new THREE.PlaneGeometry(arenaHalf*2,27,55,54).rotateX(-pi/2).toNonIndexed();
  k.add(m.rug,carpet);
  const uv=carpet.attributes.uv;
  for(let i=0;i<55*54;i++) {
    const x=i%55,z=Math.floor(i/55);
    const factor=.885+.039*Math.sin(x*71.7+z*37.1)+.069*((x+z)%2);
    for(let j=0;j<6;j++) uv.setX(6*i+j,factor);
  }
  for(const s of both) {
    curtain(k,s);
    endWall(k,s);
  }
  ceiling(k);
  liftLobby(k,font);
  // The 95F transfer meets the east sill at U=14.11.
  surface(k,m.shale,13.75,14.11,-1.93,1.93,0);
  for(const s of both) {
    trim(k,m.smoke,13.85,1.43,s*1.901,.328,2.86,.049);
  }
}
