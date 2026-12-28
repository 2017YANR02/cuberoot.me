import * as THREE from 'three';
import { drum, floor, pi, sides, type Foyer, type Frame } from './space-shanghai-bund-service-interior-kit';

// With the forecourt to the right, one third of the inlay carries the
// traffic across to the courtyard. The glass drum retains its own mat.
export function paving({ east:f, m, northAt, axis }: Foyer) {
  const margin = axis - 3.51;
  // The four-millimetre joints have a shallow bed. Do not leave slots
  // reaching the old polished slab 18 mm below the new finish.
  f.slab(m.umber,[[-11.204,-5.815],[-1.34,-5.815],[-1.34,-7.102],[1.34,-7.102],
    [1.34,-5.815],[northAt(5.815)-.088,-5.815],[northAt(19.958)-.088,-19.958],
    [-11.204,-19.958]],.002,floor-.0025);
  function strip(mat: THREE.Material, lo: number, hi: number, near: number, far: number, bays: number, skew = false) {
    const n = Math.ceil((far-near)/1.386);
    for (let row=0;row<n;row++) for (let j=0;j<bays;j++) {
      const width = (hi-lo)/bays, depth = (far-near)/n;
      const grid = new THREE.PlaneGeometry(1,1,Math.ceil(width/.235),Math.ceil(depth/.235)).rotateX(-pi/2);
      const points = grid.getAttribute('position');
      for (let i=0;i<points.count;i++) {
        const d = near + (row+.5)*depth - points.getZ(i)*(depth-.004);
        const end = skew ? northAt(d)-.088 : hi;
        const w = (end-lo)/bays;
        points.setXYZ(i,lo+(j+.5)*w+points.getX(i)*(w-.004),floor,-d);
      }
      f.add(mat,grid);
    }
  }
  strip(m.dark,-11.204,margin,5.815,19.961,4);
  strip(m.stone,margin,margin+7.02,7.102,20.004,6);
  strip(m.stone,margin,-1.34,5.815,7.102,5);
  strip(m.dark,margin+7.02,2.69,7.102,19.958,2);
  strip(m.dark,1.34,2.69,5.815,7.102,1);
  strip(m.pearl,2.69,7.212,5.815,20.21,4);
  strip(m.dark,7.212,10.7,5.815,20.21,3,true);
  for (const x of [margin,margin+7.02,2.69,7.212]) {
    const start = x===margin+7.02 ? 7.103 : 5.816;
    f.box(m.umber,x,floor-.004,-(19.84+start)/2,.017,.011,19.84-start);
  }
}

export function portals({ east, court, pitch, m }: Foyer) {
  // The existing headers, hinge jambs, mat and rotation gear stay in the
  // original shell. Leave 11 cm beneath the east door above its raised sill.
  function pivot(f: Frame, span: number, low: number, high: number, from: number, to: number) {
    const s = Math.sign(span), length = Math.abs(span);
    f.add(m.glass,new THREE.PlaneGeometry(length,high-low),span/2,(low+high)/2);
    f.box(m.ink,span/2,low+.017,0,length,.034,.028);
    f.box(m.ink,span/2,high-.016,0,length,.032,.034);
    f.box(m.chrome,span-s*.006,(low+high)/2,0,.012,high-low-.066,.013);
    for (const y of [low+.046,high-.043]) {
      f.box(m.ink,.068*s,y,0,.14,.079,.051);
      f.disc(m.chrome,0,y,0,.024,.117,10);
    }
    const handle = span-s*.104;
    for (const out of sides) {
      f.disc(m.ink,handle,(from+to)/2,.067*out,.019,to-from,10);
      for (const h of [from+.065,to-.065]) {
        f.bar(m.chrome,[handle,h,.002*out],[handle,h,.069*out],.025);
        f.box(m.ink,handle,h,.011*out,.039,.051,.021);
      }
    }
  }
  pivot(east.place(-2.556,0,-drum,-1.481),1.135,.111,2.816,.641,1.878);
  for (const s of sides) {
    pivot(court.place((6.5+.5*s)*pitch-.036*s,0,-.014,s*1.493),-s*(pitch*.5-.047),.068,2.664,.514,2.1);
  }
  // Pictograms sit inside the glass returns on the pilasters, as in the
  // north elevation photograph. The central sightline stays completely open.
  for (const [i,sign] of [[2,-1],[5,1]]) {
    const plate = court.place((i+.65)*pitch,.558,-.687,pi);
    plate.box(m.ink,0,0,0,.334,.141,.027);
    plate.box(m.pine,0,0,.014,.318,.132,.006);
    plate.box(m.diode,-.078*sign,0,.02,.095,.011,.006);
    for (const dy of [-.021,.021])
      plate.bar(m.diode,[-.132*sign,0,.022],[-.109*sign,dy,.022],.01,false);
    plate.box(m.diode,.072*sign,0,.019,.06,.088,.009);
    plate.box(m.pine,.074*sign,-.006,.025,.042,.072,.005);
    plate.oval(m.diode,.039*sign,.025,.026,.011,.011,.006,8);
    for (const [u,h,t,k] of [[.042,.011,.061,-.016],[.061,-.016,.041,-.038],
      [.061,-.016,.089,-.027],[.029,-.008,.045,.006],[.045,.006,.079,.006]])
      plate.bar(m.diode,[u*sign,h,.032],[t*sign,k,.032],.011,false);
  }
}

function pier({m,contact}: Foyer, f: Frame) {
  contact(f.at(0,0,0),.682,.655);
  const a=.397, b=.361;
  const octagon = (r: number): [number,number][] => [
    [-b-r,-a-r],[b+r,-a-r],[a+r,-b-r],[a+r,b+r],
    [b+r,a+r],[-b-r,a+r],[-a-r,b+r],[-a-r,-b-r],
  ];
  f.slab(m.stone,octagon(0),.022,8.477);
  f.slab(m.umber,octagon(-.009),0,.032);
  f.slab(m.umber,octagon(.017),8.469,8.509);
  f.slab(m.pearl,octagon(.003),8.508,9.582);
  for (let side=0;side<4;side++) {
    const face = f.place(0,0,0,side*pi/2);
    for (const s of sides) {
      face.box(m.umber,s*.306,4.251,.391,.025,8.395,.032);
      face.box(m.umber,s*.255,4.227,.392,.013,8.351,.029);
      face.box(m.umber,s*.325,8.39,.395,.152,.014,.027);
    }
    face.box(m.gold,0,8.439,.398,.629,.016,.027);
    face.box(m.umber,0,8.426,.394,.634,.012,.028);
  }
}

export function lining(k: Foyer) {
  const {m,east,axis,gallery,wall} = k;
  for (const s of sides) for (const d of [10.244,16.077]) {
    const f = east.place(axis+s*4.491,floor,-d);
    pier(k,f);
    if (d===10.244 && s<0) {
      // Enamel no-smoking pictogram on the approach to the seating bay.
      const badge = f.place(0,1.472,.405);
      badge.box(m.chrome,0,0,0,.162,.162,.018);
      badge.box(m.china,0,0,.009,.152,.152,.008);
      badge.add(m.sienna,new THREE.TorusGeometry(.057,.006,5,24),0,0,.016);
      badge.bar(m.sienna,[-.04,.041,.024],[.04,-.041,.024],.011,false);
      badge.box(m.ink,.004,-.013,.015,.062,.01,.004);
      badge.box(m.ink,-.034,-.013,.015,.006,.01,.004);
      badge.tube(m.umber,[[-.034,-.003,.018],[-.03,.008,.018],[-.036,.018,.018],
        [-.029,.028,.018]],.002,6);
      for (const edge of sides) badge.oval(m.chrome,edge*.064,edge*.064,.013,.005,.005,.004,6);
    }
  }
  const south = east.place(-11.064,0,-7.143,-pi/2);
  const run = wall-7.143;
  for (let j=0;j<6;j++) {
    const x=(j+.5)*run/6;
    south.box(m.stone,x,3.916,-.109,run/6-.012,7.648,.232);
    south.box(m.umber,x,8.421,-.139,run/6-.009,1.354,.227);
    if (j) south.box(m.umber,j*run/6,3.916,-.002,.013,7.64,.011);
  }
  south.box(m.ink,run/2,.063,-.006,run,.082,.063);
  south.box(m.pearl,run/2,7.747,-.002,run,.051,.095);
  south.box(m.diode,run/2,7.774,-.027,run-.052,.019,.024);
  const left = -11.158-axis, right = k.rear[0]-6.045-axis;
  // The panel stands forward of the rear doors. The stone returns step
  // back into the two existing reveals without covering the bronze pulls.
  const end = 1.282;
  gallery.slab(m.stone,[[-1.61,0],[1.61,0],[.954,-end],[-.954,-end]],-.006,3.074);
  gallery.box(m.stone,(left+right)/2,6.094,-end/2,right-left,6.048,end);
  for (const side of sides) {
    const x = side>0 ? right : left;
    gallery.slab(m.stone,[[x,0],[3.077*side,0],[2.452*side,-end],[x,-end]],0,3.08);
    gallery.box(m.umber,(x+3.077*side)/2,.041,.008,Math.abs(x)-3.077,.082,.031);
    gallery.box(m.umber,2.342*side,3.068,-.041,1.51,.025,.091);
    gallery.box(m.diode,2.346*side,3.043,-.439,1.356,.017,.047);
    gallery.box(m.umber,2.349*side,3.07,-.439,1.382,.053,.072);
    gallery.box(m.umber,4.083*side,4.54,-.002,.014,9.056,.019);
    gallery.box(m.umber,5.956*side,4.54,-.002,.014,9.056,.019);
  }
  gallery.box(m.pearl,(left+right)/2,9.226,-.517,right-left,.226,1.021);
  gallery.box(m.diode,(left+right)/2,9.125,.012,right-left,.041,.056);
}

// Two nested tracks, grazing coves and fine paired downlights under the
// existing slab. Lights in the next bay keep the wall facing the river dim.
export function ceiling({ m, east, axis, wall }: Foyer) {
  const roof = east.place(axis,0,0);
  const start=7.082, run=wall-start;
  roof.box(m.plaster,0,9.315,-start-run/2,7.588,.397,run);
  roof.box(m.plaster,0,9.56,-start-run/2,7.086,.311,run-.293);
  for (const sign of sides) {
    roof.box(m.diode,sign*3.803,9.363,-start-run/2,.043,.092,run-.042);
    roof.box(m.pearl,sign*3.834,9.129,-start-run/2,.128,.104,run-.011);
    roof.box(m.plaster,sign*3.883,9.31,-start-run/2,.042,.361,run-.018);
    roof.box(m.diode,sign*3.921,9.389,-start-run/2,.057,.032,run-.023);
    for (const [x,offset] of [[2.011,.92],[2.947,.445]]) {
      const z1=start+offset, z2=wall-offset;
      roof.box(m.ink,sign*x,9.107,-(z1+z2)/2,.109,.056,z2-z1);
      roof.box(m.umber,sign*(x+.063),9.104,-(z1+z2)/2,.023,.052,z2-z1);
      if (sign>0) for (const d of [z1,z2])
        roof.box(m.ink,0,9.103,-d,2*x-.035,.047,.105);
      for (let i=0;i<5;i++) for (const s of sides) {
        const d=(z1+z2)/2+(i-2)*2.157+.061*s;
        roof.disc(m.chrome,sign*x,9.08,-d,.035,.028,10);
        roof.disc(m.diode,sign*x,9.066,-d,.026,.013,10);
      }
    }
  }
  for (let i=1;i<5;i++) roof.box(m.umber,0,9.116,-start-run*i/5,3.922,.004,.009);
  for (let i=-1;i<=1;i++) roof.box(m.ink,i*.99,9.107,-wall+.661,.283,.043,.147);
  // Cross-axis reveal above the table, set back from the glazed north wall.
  const bridge = east.place(4.986,0,-12.973,pi/2);
  bridge.box(m.plaster,0,9.407,0,11.072,.283,7.181);
  bridge.box(m.plaster,0,9.623,0,10.754,.24,6.923);
  for (const side of sides) {
    bridge.box(m.ink,side*3.955,9.259,0,.091,.045,6.75);
    bridge.box(m.diode,side*5.508,9.269,0,.038,.034,7.105);
    for (let j=-2;j<=2;j++) for (const k of sides) {
      bridge.disc(m.diode,side*3.953,9.237,j*1.418+k*.057,.025,.018,8);
    }
  }
}
