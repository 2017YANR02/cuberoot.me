import type { Material } from 'three';
import type { Face } from './space-shanghai-block';
import { frame, type TrueLightRooms } from './space-shanghai-zhenguang-explore-kit';

export function stock(room: TrueLightRooms) {
  const { m, floor, quad, rect, box, post, stud } = room;
  const packs = [m.paper, m.wine, m.lightClay, m.sage, m.earth] as const;

  // The dark glass, short shoulder, cap and wrap label have separate
  // surfaces. Distant shelves use hexagons. Pump bottles use eight sides.
  function bottle(f: Face, x: number, y: number, z: number, h: number, pump = false,
    label: Material | null = m.paper, jar = false) {
    const r = h * (jar ? .468 : pump ? .193 : .225);
    const n = pump ? 8 : 6, barrel = h * (pump ? .587 : jar ? .768 : .686);
    const neck = h * (pump ? .725 : jar ? .795 : .809), cap = jar ? r*.968 : r*.581;
    const angle = (i: number) => (i-.5) * Math.PI*2/n;
    const ring = (i: number, radius: number, rise: number) =>
      f(x+radius*Math.sin(angle(i)),y+rise,z+radius*Math.cos(angle(i)));
    const cover = pump ? .848*h : h;
    const center = f(x, y+cover, z);
    for (let i = 0; i < n; i++) {
      const j = (i+1)%n;
      const a = ring(i,r,barrel), b = ring(j,r,barrel), c = ring(i,cap,neck), d = ring(j,cap,neck);
      const e = ring(i,cap,cover), k = ring(j,cap,cover);
      quad(m.amber,ring(i,r,0),ring(j,r,0),b,a);
      quad(m.amber,a,b,d,c);
      quad(m.black,c,d,k,e);
      quad(m.black,center,e,k);
      if (label && (i<=1 || i===n-1 || pump && Math.abs(i-n/2)<=1)) {
        const radius = r+.0009;
        quad(label,ring(i,radius,.185*barrel),ring(j,radius,.185*barrel),
          ring(j,radius,.727*barrel),ring(i,radius,.727*barrel));
      }
    }
    if (pump) {
      post(f,x,y+h*.911,z,.0058,h*.13,m.black,6);
      box(f,x,y+h*.975,z+.014,.014,.011,.062,m.black);
      box(f,x,y+h*.952,z+.042,.012,.012,.011,m.black);
      for (const scale of [.52,.62]) rect(f,x-.013,x+.013,y+scale*barrel,y+scale*barrel+.003,
        z+(r+.0009)*Math.cos(Math.PI/n)+.0008,m.black);
    }
  }

  function carton(f: Face, x: number, y: number, z: number, w: number, h: number, mat: Material) {
    box(f,x,y+h*.5,z,w,h,w*.823,mat);
    const ink = mat === m.paper ? m.bronze : m.paper;
    rect(f,x-w*.36,x+w*.213,y+.671*h,y+.708*h,z+w*.412+.001,ink);
    rect(f,x-w*.36,x+w*.324,y+.585*h,y+.607*h,z+w*.412+.001,ink);
  }
  function tube(f: Face, x: number, y: number, z: number, h: number, mat: Material) {
    box(f,x,y+.012,z,.032,.024,.03,m.black);
    const a = f(x-.018,y+.024,z+.015), b = f(x+.018,y+.024,z+.015);
    const c = f(x+.033,y+h,z+.002), d = f(x-.033,y+h,z+.002);
    const e = f(x-.018,y+.024,z-.015), k = f(x+.018,y+.024,z-.015);
    quad(mat,a,b,c,d); quad(mat,k,e,d,c); quad(mat,b,k,c); quad(mat,e,a,d);
    rect(f,x-.019,x+.019,y+.634*h,y+.689*h,z+.009,m.bronze);
  }

  // Shelving is set between successively projecting pilasters. The step
  // rhythm continues up to the ceiling in the architect's interior photos.
  function display(f: Face, width: number, seed: number, colored = false) {
    const half = width/2;
    box(f,0,1.485,.034,width,2.89,.071,m.earth);
    box(f,0,.462,.134,width-.082,.716,.198,m.darkClay);
    const doors = Math.ceil(width/.49);
    for (let i=0; i<doors; i++) {
      const u = (i+.5)/doors-.5;
      box(f,u*(width-.102),.449,.243,(width-.102)/doors-.005,.735,.034,m.earth);
    }
    for (const s of [-1,1]) {
      box(f,s*(half-.039),1.542,.195,.084,2.949,.389,m.earth);
      box(f,s*(half+.044),1.534,.133,.083,2.934,.259,m.lightClay);
      box(f,s*(half+.128),1.538,.087,.086,2.941,.166,m.earth);
    }
    const shelves = 5;
    const productStyles = [0,1,0,3,0,2,1,0,0,2,0,0,1];
    for (let j=0; j<=shelves; j++) {
      const y = .856+j*.272;
      box(f,0,y,.191,width-.076,.028,.354,m.lightClay);
      if (j>0) {
        box(f,0,y-.019,.285,width-.192,.011,.029,m.cove);
        box(f,0,y-.034,.347,width-.089,.011,.018,m.darkClay);
      }
      if (j === shelves) break;
      const count = Math.floor((width-.238)/.103);
      for (let i=0; i<count; i++) {
        const cluster = Math.floor(i/5), key = seed*17 + cluster*5 + j*3;
        const u = ((i+.5)/count-.5)*(width-.214) + (i%5-2)*(-.012);
        const z = .235+.013*(cluster%2), h = .14+.013*(key%5);
        const style = colored ? 1 : productStyles[key%productStyles.length];
        if (style === 1) carton(f,u,y+.014,z,.074,h,packs[key%packs.length]);
        else if (style === 2) tube(f,u,y+.014,z,h+.014,key%3 === 0 ? m.sage : m.paper);
        else bottle(f,u,y+.014,z,style===3 ? .086 : h,false,key%6===0 ? m.lightClay : m.paper,style===3);
      }
    }
  }

  function fragrance() {
    // Two-sided case in the narrow light beside the street door. The
    // bottle and carton sides share a single opaque central backboard.
    const yaw = .143, x = 1.34, z = 1.075;
    const f = frame(floor,x,z,yaw);
    box(f,0,1.373,0,1.025,2.614,.041,m.darkClay);
    for (const s of [-1,1]) {
      box(f,s*.525,1.38,0,.046,2.63,.398,m.earth);
      box(f,s*.544,1.391,0,.019,2.547,.42,m.lightClay);
    }
    box(f,0,.14,0,1.019,.144,.393,m.earth);
    box(f,0,2.618,0,1.021,.144,.396,m.earth);
    const cols = 7, rows = 10, pitch = 1.012/cols;
    for (const front of [true,false]) {
      const side = front ? frame(floor,x,z,yaw+Math.PI) : f;
      for (let i=1; i<cols; i++)
        box(side,(i-cols/2)*pitch,1.38,.108,.011,2.352,.18,m.lightClay);
      for (let j=0; j<=rows; j++) {
        const y = .216+j*.233;
        box(side,0,y,.108,1.013,.012,.181,m.lightClay);
        if (j>0) box(side,0,y-.018,.078,.993,.014,.031,m.cove);
        if (j===rows) break;
        for (let i=0; i<cols; i++) {
          const u = (i+.5-cols/2)*pitch;
          if (front) bottle(side,u,y+.006,.118,.147,false,null);
          else carton(side,u,y+.006,.12,.089,.184,m.bronze);
        }
      }
    }
    // Shallow recesses in the side leaf carry the ceramic scent disks.
    const cheek = frame(floor,x+.554*Math.cos(yaw),z+.554*Math.sin(yaw),yaw-Math.PI/2);
    for (let i=0; i<6; i++) {
      const y = .625+i*.297;
      stud(cheek,0,y,.006,.097,.016,m.bronze,14);
      stud(cheek,0,y,.016,.085,.014,m.salt,16);
    }
  }

  function wallCases() {
    const north: [number,number,number][] = [[2.10,2.16,2],[5.415,2.422,1],[8.729,2.408,3]];
    for (const [x,w,seed] of north) display(frame(floor,x,6.582,Math.PI),w,seed);
    display(frame(floor,11.08,4.841,Math.PI/2),1.542,8,true);
    // End panels follow the solid back wall, just past the eastern glazing.
    for (const [x,w] of [[.598,.52],[3.683,.634],[7.111,.66],[10.412,.652]]) {
      const f = frame(floor,x,6.591,Math.PI);
      box(f,0,1.544,.033,w,2.95,.079,m.earth);
      for (let i=0; i<3; i++) {
        const u = (i-1)*.118;
        box(f,u,1.543,.089+i*.053,.113,2.942,.145+i*.103,i===1 ? m.lightClay : m.earth);
      }
    }
    fragrance();
  }
  function refill(f: Face, l: number, r: number, y: number, z: number, count: number) {
    box(f,(l+r)/2,y+.008,z,r-l+.068,.016,.164,m.bronze);
    for (let i=0; i<count; i++) {
      const x = l+(i+.5)*(r-l)/count;
      bottle(f,x,y+.016,z,.191+.007*(Math.floor(i/4)%2),true);
    }
  }
  return { wallCases, refill, bottle };
}
