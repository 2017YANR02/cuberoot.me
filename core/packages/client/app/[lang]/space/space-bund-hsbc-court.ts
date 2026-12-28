import * as THREE from 'three';
import { sides, tau, type Stonework } from './space-bund-hsbc-kit';
import type { Point } from './space-shanghai-block';
import {
  landing, lionBay, lionDepth, postDepth, postOffset, lampX, lampZ, lowLantern, postLantern, sill,
} from './space-bund-hsbc-layout';

function steps(k:Stonework) {
  const {m,slab,box}=k;
  // Old steps are inverted: the top slab (Y=.22, Z=1.5..4.9) is the
  // widest one. Bed the terrace over that slab, close the gap by the wall
  // and take four equal risers down to the actual pavement (-.44 m).
  const rise=(landing+.44)/4;
  for (let i=0; i<4; i++) {
    const d=4.964+.349*i, half=16.54+.347*i;
    const y=landing-i*rise;
    slab(0,y-rise-.008,y,.028-i*.003,d,2*half,i ? m.granite : m.floor);
    slab(0,y-.087,y+.002,d-.022,d+.023,half*2+.036,m.riser);
    for (const s of sides) {
      slab(s*half,y-.086,y+.001,.063,d-.025,.052,m.riser);
      for (let j=0; j<3; j++) {
        const z=d-1.17-j*1.188;
        box(s*(half+.018),y-.083,z,.031,.161,.007,m.shadow);
      }
    }
    // Joints across each tread are staggered like the blocks of the
    // lion plinths, with short stones at the corners.
    for (let j=-14; j<=14; j++) {
      const x=1.114*j+(i%2-.5)*.51;
      k.g.add(new THREE.PlaneGeometry(.009,.083),m.shadow,[x,y-.042,d+.026]);
      k.g.add(new THREE.PlaneGeometry(.009,.073),m.shadow,[x,y-.124,d+.004]);
      if (i) k.g.add(new THREE.PlaneGeometry(.007,.294).rotateX(-Math.PI/2),m.shadow,[x,y+.003,d-.171]);
    }
  }
}

function dado(k:Stonework, x:number, w:number, n:number, z:number) {
  const {m,slab,frame}=k;
  slab(x,landing,.533,.025,z+.114,w+.012,m.granite);
  slab(x,.53,.619,.014,z+.063,w+.008,m.cornice);
  slab(x,.612,1.114,.023,z,w,m.granite);
  slab(x,1.105,1.197,.037,z+.042,w+.006,m.cornice);
  for (let i=0; i<n; i++) frame(x+((i+.5)/n-.5)*w,.855,z+.003,w/n-.087,.361,.026,.052,m.cornice);
}

function lionPlinth(k:Stonework, x:number) {
  const {m,slab}=k;
  const z=lionDepth, extension=1.453;
  slab(x,landing-.012,sill-.276,z-.695,z+.661,2.98,m.shadow);
  for (let i=-2; i<=2; i++) {
    slab(x+i*.602,landing-.013,sill-.436,z-.712,z+.695,.596,i%2 ? m.riser : m.granite);
  }
  for (let i=-1; i<=1; i++) {
    slab(x+i*.623,sill-.445,sill,z-.641,z+.632,.617,i ? m.granite : m.riser);
  }
  for (const s of sides) {
    for (let i=0; i<3; i++) {
      const end=extension-.139*i;
      slab(x+s*(end+.934)/2,sill-.446+i*.142,sill-.262+i*.127,
        z-.651+i*.074,z+.637-i*.062,end-.939,i===1 ? m.riser : m.granite);
    }
  }
}

function lionWindow(k:Stonework, x:number) {
  const {m,slab,box,frame,disc}=k;
  // Two solid blank fields in the old model. Build out the jambs and
  // returns so both the high blind and the low window sit inside them.
  const margin=3.936;
  slab(x,landing-.021,6.43,.018,.328,margin*2-.009,m.course);
  for (const s of sides) {
    const w=margin-1.317;
    for (let i=0; i<9; i++) {
      const y=1.163+i*.493, d=.518+.019*(i%2);
      slab(x+s*(margin+1.317)/2,y,y+.478,.307,d,w-.008,m.granite);
      slab(x+s*(margin+1.317)/2,y+.009,y+.051,d-.014,d+.012,w-.018,m.cornice);
    }
    dado(k,x+s*(margin+1.327)/2,margin-1.335,5,.471);
  }
  slab(x,landing,1.454,.272,.541,2.642,m.granite);
  for (const [bottom,top,depth] of [[1.456,3.535,.452],[4.538,5.584,.441]]) {
    const h=top-bottom, y=(bottom+top)/2;
    slab(x,bottom,top,.342,depth,1.118,m.sheer);
    frame(x,y,depth+.018,1.164,h+.013,.043,.086,m.black);
    for (const dx of [-.432,-.116,0,.116,.432]) {
      box(x+dx,y,depth+.046,dx ? .016 : .033,h-.044,.038,m.black);
    }
    for (const dy of [.092,h-.1,h*.642]) box(x,bottom+dy,depth+.057,1.115,.021,.033,m.black);
    if (h>1.5) box(x,top-.666,depth+.044,1.119,.076,.079,m.black);
    for (const s of sides) {
      slab(x+s*.716,bottom-.037,top+.043,.302,.648,.282,m.granite);
      slab(x+s*.751,bottom+.138,top-.089,.591,.703,.149,m.cornice);
    }
  }
  slab(x,1.267,1.462,.369,.794,1.916,m.riser);
  slab(x,3.537,3.81,.324,.682,1.763,m.cornice);
  for (let j=-9; j<=9; j++) box(x+j*.08,3.687,.684,.037,.19,.044,m.granite);
  for (const s of sides) {
    slab(x+s*1.042,.688,4.223,.294,.629,.389,m.granite);
    slab(x+s*1.281,.677,4.265,.334,.731,.178,m.cornice);
    slab(x+s*1.163,.695,4.106,.521,.7,.208,m.cornice);
    for (let j=0; j<9; j++) disc(x+s*1.147,1.293+j*.321,.716,.064,.048,m.granite);
    slab(x+s*.756,4.456,5.632,.321,.628,.239,m.cornice);
    slab(x+s*.829,4.566,5.531,.578,.765,.119,m.granite);
    disc(x+s*.836,5.416,.742,.096,.069,m.cornice);
  }
  slab(x,3.812,4.116,.307,.707,2.593,m.granite);
  slab(x,4.117,4.244,.321,.76,2.722,m.cornice);
  for (let j=-3; j<=3; j++) disc(x+j*.379,3.976,.718,.064,.048,m.cornice);
  for (let j=-8; j<=8; j++) box(x+j*.16,4.214,.782,.089,.109,.235,m.granite);
  slab(x,4.25,4.491,.311,.97,2.985,m.cornice);
  slab(x,5.588,6.394,.295,.583,2.63,m.granite);
  slab(x,5.517,5.66,.343,.782,2.157,m.cornice);
}

function turned(k:Stonework, x:number, z:number, profile:Point[], mat:THREE.Material, n=16) {
  k.g.add(new THREE.LatheGeometry(profile.map(pair=>new THREE.Vector2(...pair)),n),mat,[x,0,z]);
}

// The lantern has eight flat panes with a narrow waist below its lower
// shoulder. Rails follow the actual glass junctions, including the cap.
function lantern(k:Stonework, x:number, y:number, z:number, scale:number) {
  const {g,m}=k;
  const levels:Point[]=[[.103,.014],[.309,.245],[.304,.506],[.146,.693]];
  const point=(i:number,j:number):[number,number,number] => {
    const [r,h]=levels[i], a=j*tau/8;
    return [x+r*scale*Math.sin(a),y+h*scale,z+r*scale*Math.cos(a)];
  };
  for (let i=0; i<levels.length; i++) {
    const [r,h]=levels[i];
    if (i>0) {
      const [prev,low]=levels[i-1];
      g.add(new THREE.CylinderGeometry(r*scale,prev*scale,(h-low)*scale,8,1,true),m.lantern,[x,y+(low+h)*scale/2,z]);
    }
    for (let j=0; j<8; j++) {
      const p=point(i,j);
      k.rail(p,point(i,j+1),.027*scale,m.black);
      if (i>0) k.rail(point(i-1,j),p,.025*scale,m.black);
    }
  }
  g.add(new THREE.CylinderGeometry(.041*scale,.17*scale,.074*scale,8),m.black,[x,y+.716*scale,z]);
  g.add(new THREE.SphereGeometry(.059*scale,8,5),m.gate,[x,y+.773*scale,z]);
}

function pillarLamp(k:Stonework, x:number) {
  const {g,m,slab}=k;
  const z=postDepth;
  slab(x,landing-.01,.49,z-.489,z+.486,.952,m.shadow);
  slab(x,.481,.546,z-.473,z+.471,.911,m.granite);
  g.add(new THREE.CylinderGeometry(.4,.405,.423,8).rotateY(Math.PI/8),m.granite,[x,.752,z]);
  turned(k,x,z,[[.325,.947],[.318,1.153],[.325,1.176],[.342,1.215],[.308,3.826],
    [.345,3.929],[.346,3.98],[.384,3.997],[.402,4.058],[.445,4.088]],m.post,20);
  for (const h of [.969,3.955]) {
    g.add(new THREE.CylinderGeometry(.352,.348,.027,20),m.cornice,[x,h,z]);
  }
  slab(x,4.077,4.219,z-.461,z+.468,.933,m.cornice);
  slab(x,4.117,4.194,.449,z-.314,.628,m.granite);
  turned(k,x,z,[[.317,4.213],[.314,4.257],[.25,4.289],[.216,4.33],[.155,4.431],
    [.118,4.579],[.087,4.739],[.109,4.756],[.102,4.83],[.146,4.889]],m.black);
  lantern(k,x,postLantern,z,1.104);
}

function lowLamp(k:Stonework, x:number) {
  const {g,m}=k;
  const z=lampZ;
  g.add(new THREE.CylinderGeometry(.216,.229,.126,12),m.gate,[x,landing+.061,z]);
  turned(k,x,z,[[.182,.352],[.174,.818],[.156,.888],[.114,.936],[.094,.952],
    [.079,2.38],[.093,2.465],[.152,2.573]],m.black,12);
  lantern(k,x,lowLantern,z,1.083);
}

export function entranceCourt(k:Stonework) {
  steps(k);
  for (const s of sides) {
    const x=s*lionBay;
    lionWindow(k,x);
    lionPlinth(k,x);
    for (const side of sides) pillarLamp(k,x+side*postOffset);
    lowLamp(k,s*lampX);
    dado(k,s*3.1,2.123,4,.213);
    dado(k,s*8.826,1.014,2,.267);
  }
}
