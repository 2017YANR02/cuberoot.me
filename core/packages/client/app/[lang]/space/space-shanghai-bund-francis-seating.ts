import { localFace, type Plan } from './space-shanghai-block';
import { floor, indexes, pi, signs, type Workshop } from './space-shanghai-bund-francis-kit';

function bench(k:Workshop,x:number,z:number,w:number) {
  const { m,box,panel }=k;
  const a=floor;
  // The side cheeks carry both the seat and the raked backrest. The
  // kneeler behind each bench belongs to the row behind it.
  const cheek:Plan=[[-.206,a],[.259,a],[.26,a+.856],[.187,a+.935],
    [.099,a+.918],[.024,a+.548],[-.206,a+.477]];
  for(const s of signs) {
    const f=localFace(x+s*(w-.075)/2,z,pi/2);
    panel(m.wood,f,cheek,-.037,.074);
  }
  box(m.wood,x,a+.454,z-.068,w-.091,.066,.398);
  box(m.dark,x,a+.227,z+.021,.122,.45,.359);
  box(m.wood,x,a+.853,z+.197,w-.099,.063,.091);
  box(m.dark,x,a+.168,z+.299,w-.158,.041,.238);
  const u=x-w/2+.069,v=x+w/2-.069;
  // The two visible leaves of the panel have different finishes.
  const y=a+.526,h=a+.835;
  m.wood.quad([u,y,z+.179],[v,y,z+.179],[v,h,z+.222],[u,h,z+.222]);
  m.dark.quad([u,y,z+.134],[u,h,z+.177],[v,h,z+.177],[v,y,z+.134]);
  m.dark.quad([u,y,z+.134],[v,y,z+.134],[v,y,z+.179],[u,y,z+.179]);
}

export function seating(k:Workshop) {
  const { m,box,shaft }=k;
  // Keep the full width of the crossing open; rows on either side of
  // the red runner are set out from the photographed choir view.
  for(const s of signs) {
    for(const i of indexes(21)) {
      if(i===2 || i===3) continue;
      const z=-8.16+i*1.06;
      bench(k,s*2.832,z,3.091);
      bench(k,s*9.469,z,3.847);
    }
    box(m.sill,s*1.103,floor+.009,6.509,.056,.018,31.943);
    box(m.bronze,s*1.014,floor+.017,6.51,.025,.012,31.912);
    box(m.rug,s*7.34,floor+.005,6.029,.126,.01,30.883);
  }
  box(m.rug,0,floor+.008,6.519,2.167,.016,31.98);
  for(const i of indexes(24)) {
    const z=-8.653+1.314*i;
    for(const s of signs) {
      const x=.933*s;
      m.ochre.quad([x,floor+.017,z-.138],[x-.036,floor+.017,z],[x,floor+.017,z+.138],[x+.036,floor+.017,z]);
    }
  }
  // Font by the west side of the vestibule, photographed from the open door.
  const x=-1.867,z=18.787;
  shaft(m.sill,x,z,[[.346,floor],[.366,floor+.095],[.211,floor+.182],[.146,floor+.677],
    [.21,floor+.716],[.458,floor+.919],[.467,floor+.998],[.427,floor+1.027],
    [.382,floor+1.011],[.303,floor+.867],[0,floor+.813]],12);
  shaft(m.gold,x,z,[[.469,floor+.941],[.47,floor+.983]],12);
  shaft(m.glass,x,z,[[.342,floor+.952],[0,floor+.951]],12);
  // Two smaller ledger stands flank the side entrances.
  for(const s of signs) {
    box(m.dark,s*10.19,floor+.43,25.289,1.032,.862,.457);
    box(m.wood,s*10.19,floor+.88,25.245,1.146,.078,.576);
    box(m.paper,s*10.27,floor+.938,25.222,.287,.052,.326);
    box(m.wine,s*10.27,floor+.968,25.222,.296,.011,.341);
  }
}
