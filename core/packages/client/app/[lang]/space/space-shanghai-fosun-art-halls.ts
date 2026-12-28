import * as THREE from 'three';
import { front, length, localFace, panel, wall, wordmark, type Plan, type Point } from './space-shanghai-block';
import { fillet, level, range, rect, type FosunKit } from './space-shanghai-fosun-art-kit';

// The venue's empty-room photographs give three deliberately different
// ceilings: brass coves in the entrance, an exposed black theatrical grid
// above the balcony and white tracks in the upper gallery.
function coffers({ g, m, strip, box }: FosunKit) {
  const top = level.foyer+4;
  for (let i=0; i<15; i++) {
    const ring = (w: number) => fillet(rect(0,0,11.84-.405*i-w,7.61-.472*i-w),1.23-.052*i,4);
    const a = ring(0), b = ring(.35), y = top-.145+.041*Math.cos(i*.86);
    strip(b,a,y,i%3===1 ? m.gold : m.bronze);
    wall(g,a,y,top,m.dark);
    wall(g,b.slice().reverse(),y,top,m.gold);
    if (i%3===0) strip(ring(.395),ring(.36),top-.014,m.light);
  }
  for (const z of [-6.395,-3.552,3.552,6.395]) {
    for (const i of range(11)) {
      const x = (i-5)*1.74;
      box(x,top-.123,z,.16,.246,.14,m.black);
      g.add(new THREE.PlaneGeometry(.103,.103).rotateX(Math.PI/2),m.white,[x,top-.247,z]);
    }
  }
}

function welcome({ g, m, font, box, post }: FosunKit) {
  const y = level.foyer;
  // Ticket counter and a recessed shelf wall, leaving the stair entrance
  // clear on the left when approached from the centre of the hall.
  const desk = fillet(rect(2.16,-5.84,3.14,.46),.39,5);
  g.extrude({points:desk},y,.94,m.walnut);
  g.extrude({points:fillet(rect(2.16,-5.84,3.21,.52),.44,5)},y+.94,.078,m.ivory);
  box(2.16,y+.92,-5.373,5.55,.026,.026,m.light);
  box(2.16,y+.049,-5.37,5.52,.098,.025,m.dark);
  for (let i=-4; i<=4; i++) box(2.16+i*.603,y+.492,-5.38,.021,.807,.019,m.coupler);
  for (let i=-3; i<=3; i++) {
    const x = 1+i*1.17;
    box(x,2.026,-7.799,.023,4,.017,m.coupler);
    box(x,2.026,7.801,.023,4,.017,m.coupler);
  }
  for (const x of [.73,3.42]) {
    box(x,y+1.104,-5.89,.128,.17,.12,m.dark);
    box(x,y+1.275,-5.89,.564,.322,.056,m.black);
    box(x,y+1.265,-5.922,.521,.273,.01,m.teal);
    for (let i=0; i<3; i++) box(x-.545,y+1.032+.027*i,-5.731,.225,.027,.27,i===1 ? m.cinnabar : m.ivory);
  }
  wordmark(g,localFace(0,-7.804,0),font,'FOSUN FOUNDATION',[2.16,2.63,0],4.94,.278,m.light,{weight:0,depth:.045,curveSegments:2});
  for (const x of [-8.63,8.57]) {
    box(x,1.495,7.46,4.12,2.94,.47,m.walnut);
    for (const i of range(4)) {
      const h = .42+i*.608;
      box(x,h,7.182,4.12,.06,.289,m.gold);
      box(x,h+.48,7.193,4,.034,.102,m.light);
      for (const j of range(9)) {
        const high = .179+((i+2*j)%4)*.049;
        const pos = x+(j-4)*.426;
        const mat = [m.seat,m.teal,m.ivory,m.cinnabar][(i+j)%4];
        box(pos,h+.031+high/2,7.139,.253,high,.082,mat);
        g.add(new THREE.PlaneGeometry(.149,.052).rotateY(Math.PI),m.gold,[pos,h+.031+high*.64,7.097]);
      }
    }
  }
  // Low café tables along one side, keeping the long view through the hall.
  for (const x of [-4.6,-1.1,2.4,5.9]) {
    post(x,y+.715,4.77,.578,.071,m.walnut,16);
    post(x,y+.342,4.77,.083,.69,m.dark,8);
    post(x,y+.025,4.77,.28,.05,m.dark,10);
    for (const side of [-1,1]) {
      const z = 4.77+.954*side;
      box(x,y+.43,z,.604,.126,.553,m.seat);
      for (const a of [-.233,.233]) {
        g.beam([x+a,y,z-side*.243],[x+a,y+.838,z+side*.304],.041,m.walnut);
        g.beam([x+a,y,z+side*.235],[x+a,y+.466,z-side*.239],.041,m.walnut);
      }
      box(x,y+.771,z+side*.273,.602,.166,.061,m.walnut);
    }
  }
  for (const [x,z] of [[-10.7,-5.61],[10.19,5.47]]) {
    g.add(new THREE.CylinderGeometry(.359,.279,.575,12),m.coupler,[x,y+.288,z]);
    for (const j of range(12)) {
      const t = j*2.4, h = .493+.257*Math.sin(t*1.21), c = Math.cos(t), s = Math.sin(t);
      const leaf = new THREE.OctahedronGeometry(1).scale(.072,h,.124).rotateZ(-.54).rotateY(-t);
      g.add(leaf,m.teal,[x+.237*c,y+.437+h*.77,z+.237*s]);
    }
  }
}

// The splayed service core sits directly under the stepped ribs. Locate the
// cladding joints on its straight runs, keeping the rounded corners intact.
function pierPanels({ g,m }: FosunKit, near: Plan) {
  function face(a: Point, b: Point, vent = false) {
    const w = length(a,b), f = front(a,b), n = Math.max(2,Math.round(w/1.14));
    for (let i=1; i<n; i++) {
      panel(g,f,[.032,4.19,.018],[(i/n-.5)*w,level.foyer+2.095,.005],m.black);
    }
    for (const y of [.24,2.72,3.67]) panel(g,f,[w,.033,.031],[0,y,.008],m.black);
    if (vent) {
      const width = 2*w/n-.135;
      panel(g,f,[width,2.11,.047],[0,1.45,.014],m.black);
      for (const side of [-1,1]) panel(g,f,[width/2-.047,2.026,.056],[side*width/4,1.45,.027],m.facing);
      for (let i=0; i<9; i++) panel(g,f,[width-.164,.024,.046],[0,1.82+i*.065,.062],m.coupler);
      panel(g,f,[.054,.284,.092],[.104,1.159,.094],m.gold);
    }
  }
  for (let i=1; i<=4; i++) face(near[i*7+6],near[(i*7+7)%near.length],i===2);
  face([-13.51,-7.8],[-13.51,-13.88],true);
  face([-13.51,-13.88],[11.96,-13.88]);
  face([11.96,-13.88],[11.96,-7.8],true);
}

export function foyer(site: FosunKit) {
  const { g, m, box, glazing } = site;
  const y = level.foyer;
  // Two concrete service cores carry the oversailing gallery. The opening
  // between their ends is 24 by 15.6 m, with a folding screen at either end.
  const base = fillet([[-13.65,-13.93],[12.15,-13.93],[12.15,7.68],[15.42,7.68],
    [15.42,11.82],[9.32,15.62],[-7.33,11.82],[-7.33,7.91],[-12.15,7.91],[-12.15,-7.73],[-13.65,-7.73]],.28,3);
  g.extrude({points:base},-.21,y+.21,m.marble);
  const near = fillet([[-7.21,7.8],[15.26,7.8],[15.26,11.73],[9.3,15.47],[-7.21,11.73]],.81);
  g.extrude({points:near},y,level.stage-.045,m.facing);
  // The stair is enclosed by the N3 core. Only the side piers, return
  // and lintel are solid at street level, leaving a two-metre doorway.
  const rearHeight = level.stage-.05;
  box(-9.65,y+rearHeight/2,-10.84,7.72,rearHeight,6.08,m.facing);
  box(8.54,y+rearHeight/2,-10.84,6.84,rearHeight,6.08,m.facing);
  box(-.334,y+rearHeight/2,-13.57,10.91,rearHeight,.62,m.facing);
  box(.76,y+rearHeight/2,-8.36,8.72,rearHeight,1.12,m.black);
  box(-4.693,3.39,-8.36,2.19,1.34,1.12,m.black);
  for (const x of [-5.734,-3.658]) box(x,1.38,-7.798,.1,2.71,.128,m.gold);
  box(-4.695,2.754,-7.791,2.18,.085,.131,m.gold);
  for (const x of [-10.61,-7.89,7.82,10.01]) {
    box(x,1.39,-7.72,2.02,2.729,.16,m.dark);
    for (const side of [-1,1]) box(x+side*.464,1.355,-7.628,.908,2.637,.029,m.coupler);
    box(x,2.635,-7.602,.36,.035,.025,m.light);
  }
  for (const side of [1,-1]) {
    glazing(localFace(12*side,0,-Math.PI*side/2),15.6,y,y+4,12,5.06,3.14);
    for (const z of [-2.67,2.67]) {
      for (const i of [0,1,2]) box(side*(11.82-.247*i),1.59,z,.038,3.12,.248,m.dark);
      box(side*12.109,1.29,z,.074,1.241,.044,m.gold);
      for (const h of [.71,1.87]) box(side*12.057,h,z,.146,.043,.041,m.gold);
    }
    box(side*12.058,3.185,0,.061,.041,5.263,m.light);
  }
  glazing(localFace(-9.214,7.8,0),5.46,y,y+4,4,0,3.14);
  pierPanels(site,near);
  coffers(site);
  welcome(site);
}

function trackLights({ g,m,box }: FosunKit, white: boolean) {
  const h = white ? level.gallery+3.2 : level.stage+6.5;
  const n = white ? 8 : 12, width = white ? 17.27 : 15.86;
  for (let i=0; i<n; i++) {
    const x = (i-(n-1)/2)*(white ? 2.78 : 2.43);
    const frame = white ? m.seat : m.black;
    box(x,h-.083,0,.094,.166,width,frame);
    if (!white) {
      box(x+.35,h-.107,0,.108,.214,width,m.dark);
      box(x-.32,h-.108,0,.076,.216,width,m.dark);
    }
    for (let j=-4; j<=4; j++) {
      const z = j*width/9;
      box(x,h-.24,z,.172,.15,.194,frame);
      g.add(new THREE.PlaneGeometry(.132,.153).rotateX(Math.PI/2),m.white,[x,h-.317,z]);
    }
  }
  if (!white) for (let i=-3; i<=3; i++) {
    const path = new THREE.CylinderGeometry(.104,.104,30,6,1,true).rotateZ(Math.PI/2);
    g.add(path,m.dark,[0,h-.097,i*2.32]);
  }
}

// Temporary layouts vary. The coloured studies and folded metal installation
// are original stand-ins and deliberately leave the two viewing axes clear.
function exhibition({ g, m, box, post }: FosunKit) {
  const y = level.stage;
  const finishes = [m.cinnabar,m.gold,m.teal,m.walnut,m.bronze];
  box(.34,y+.187,3.85,9.98,.374,2.1,m.ivory);
  for (let i=0; i<31; i++) {
    const x = .34+(i-15)*.302;
    const t = i/30, wave = t*Math.PI*2;
    const height = 1.09+2.62*Math.sin(wave+.44)**2;
    const depth = .56*Math.sin(wave);
    const fin = new THREE.BoxGeometry(.125,height,.81).rotateY(.88*Math.cos(wave));
    g.add(fin,finishes[Math.floor(t*4+.35)],[x,y+.374+height/2,3.85+depth]);
  }
  for (const x of [-7.5,7.5]) {
    const z = -4.98;
    box(x,y+.216,z,3.74,.432,2.07,m.walnut);
    for (let j=0; j<4; j++) {
      const radius = .604+.18*Math.sin(j*2.53);
      const ring = new THREE.TorusGeometry(radius,.097,5,22).rotateY(j*.46-.75);
      g.add(ring,j%2 ? m.gold : m.teal,[x-1.24+.824*j,y+.514+radius,z]);
    }
  }
  for (const side of [-1,1]) {
    const h = level.gallery;
    for (const i of range(4)) {
      const z = -5.94+i*3.96;
      box(11.21*side,h+1.62,z,.164,2.04,2.6,m.walnut);
      box(11.121*side,h+1.62,z,.048,1.96,2.515,m.seat);
      const color = finishes[(i+(side+1)*2)%finishes.length];
      for (const j of range(8)) {
        const height = .76+.583*Math.sin(i*.88+j*.81);
        box(11.084*side,h+1.62+.173*Math.cos(i+j*.57),z+(j-3.5)*.27,.032,height,.236,j<4 ? m.teal : color);
      }
      box(side*11.155,h+1.136,z+1.491,.05,.156,.269,m.ivory);
    }
    const x = 5.43*side;
    box(x,h+.427,2.39,3.283,.115,.642,m.walnut);
    for (const k of [-1,1]) box(x+k*1.277,h+.187,2.39,.163,.374,.511,m.dark);
  }
  box(0,level.gallery+.319,6.428,10.46,.638,1.45,m.ivory);
  for (const i of range(7)) {
    const x = (i-3)*1.47, height = .48+.696*Math.cos(i*.564)**2;
    post(x,level.gallery+.638+height/2,6.43,.315,height,finishes[i%5],14);
    post(x,level.gallery+.668+height,6.43,.217,.08,m.gold,14);
  }
}

export function galleries(site: FosunKit) {
  const { glazing, box, m } = site;
  for (const white of [false,true]) {
    const y = white ? level.gallery : level.stage;
    const w = white ? 11.3 : 15.5, d = white ? 8.9 : 8.2;
    const h = white ? 3.2 : 6.5, lining = white ? m.ivory : m.facing;
    const solid = white ? w : 10.36;
    box(0,y+h/2,d+.082,solid*2+(white ? .32 : 0),h,.164,lining);
    const l = -5.65, r = -3.62;
    box((l-solid)/2,y+h/2,-d-.081,solid+l,h,.162,lining);
    box((r+solid)/2,y+h/2,-d-.081,solid-r,h,.162,lining);
    box((l+r)/2,y+(h+2.58)/2,-d-.081,r-l,h-2.58,.162,lining);
    if (!white) {
      for (const x of [l,r]) box(x,y+1.29,-8.7,.06,2.58,.676,m.facing);
      box((l+r)/2,y+(h+2.58)/2,-8.7,r-l,h-2.58,.676,m.facing);
    }
    for (const side of [-1,1]) {
      if (white) box((w+.081)*side,y+h/2,0,.162,h,2*d+.017,lining);
      else {
        glazing(localFace(w*side,0,-Math.PI*side/2),2*d,y,y+h,14,3.28,4.54);
        for (const z of [-d,d]) {
          glazing(localFace((solid+w)*side/2,z,0),w-solid-.086,y,y+h,4,0,4.54);
          box(side*solid,y+h/2,z,.238,h,.357,m.dark);
          box(side*solid,y+h-.18,z,.284,.063,.416,m.light);
        }
        for (const z of [-1.64,1.64]) box((w+.11)*side,y+h/2,z,.257,h,.247,m.black);
        // Warm fluted soffit outside the black grid of the exhibition hall.
        box((w+.654)*side,y+h-.026,0,1.309,.052,d*2,m.bronze);
        for (let i=1; i<6; i++) {
          box((w+.217*i)*side,y+h-.068,0,.044,.034,d*2,i===1 ? m.light : m.gold);
        }
      }
    }
    if (!white) for (const s of [-1,1]) {
      box(0,y+h-.293,s*(d-.035),solid*2,.065,.114,m.gold);
      for (let i=-4; i<=4; i++) {
        const x = i*solid/5;
        if (s<0 && x>l && x<r) continue;
        box(x,y+h/2,s*(d+.089),.03,h,.197,m.black);
      }
    }
    for (const x of [l,r]) box(x,y+1.29,-d-.094,.065,2.58,.191,m.gold);
    box(0,y+.07,d,2*w,.14,.074,white ? m.seat : m.dark);
    box((l-w)/2,y+.07,-d,w+l,.14,.074,white ? m.seat : m.dark);
    box((r+w)/2,y+.07,-d,w-r,.14,.074,white ? m.seat : m.dark);
    trackLights(site,white);
  }
  exhibition(site);
}
