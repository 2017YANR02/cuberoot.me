import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import {
  highAxes, highTop, highWall, xisanAnchor, xisanHigh, xisanLow, xisanUnits, xisanWays,
} from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The 03-01 planning sheet marks five six-storey buildings across the
// boundary. A height match to the neighbouring tower would put one of
// these at 30.8 m. All five share a ridge and stepped gray tiled roofs.
export const xisanRow: ShanghaiSite = {
  key:xisanLow, ways:xisanWays,
  build(lots,material) {
    const k = riverLot('Xisan old lanes',lots,material,xisanWays[0],1,0x5f7580,0xdad5ca,0x37735e);
    const {m,g,finish} = k;
    const tiles = new Members(g,finish('Grey pitched roof',0x636c72,.09,.64,.028));
    const wall = new Members(g,finish('Painted plaster',0xe3ddcf,.048,.67,.023));
    const ledge = 17.68, ridge = 19.33;
    for (const [index,way] of xisanWays.entries()) {
      const short = lots.get('way/'+way)!.points.length===5;
      const {box,frame,face,band,slab} = index ? k.axes(way,short?1:2) : k;
      const {units,hall} = xisanUnits(short);
      slab(index%2 ? m.fascia : wall,hall,.151,ledge);
      band(m.stone,hall,.171,.623,.067);
      band(m.trim,hall,ledge-.23,.27,.151);
      for (const {a,b,v,d,n} of units) {
        const step = (b-a)/n;
        // A hipped roof over each section. A shallow chimney sits to either
        // side of the ridge above the stairwell and the service rooms.
        const [p,q,r,s] = rect(a,v-.233,b,v+d+.233).map(([x,z])=>frame(x,ledge,z));
        const l = frame(a+2.71,ridge,v+d/2), t = frame(b-2.71,ridge,v+d/2);
        tiles.quad(p,l,t,q);
        tiles.quad(s,r,t,l);
        tiles.triangle(s,l,p);
        tiles.triangle(r,q,t);
        m.trim.strut(l,t,.123);
        for (let i=0; i<n; i++) {
          const x = a+(i+.5)*step;
          for (const side of [-1,1]) {
            box(m.stone,x+side*5.5,v+d*.362,19.12,.626,.793,1.681);
            box(m.fascia,x+side*5.5,v+d*.362,19.964,.836,1.01,.141);
          }
          const north = face(x-step/2,v,x+step/2,v);
          const south = face(x+step/2,v+d,x-step/2,v+d);
          sheet(m.shade,north,.168,2.66,-1.175,1.175,.123);
          for (let j=-6; j<=6; j++) {
            const w = j%6===0 ? .067 : .027;
            const centre = j*.196;
            sheet(m.accent,north,.173,2.637,centre-w,centre+w,.172);
          }
          box(m.accent,x,v-.278,2.721,2.872,.918,.114);
          box(m.glow,x,v-.49,2.654,.604,.116,.035);
          box(m.stone,x,v-.163,.223,2.631,.53,.156);
          box(m.accent,x+1.813,v-.109,1.524,.584,.271,1.461);
          for (let j=0; j<6; j++)
            sheet(m.trim,north,.933+j*.227,.987+j*.227,-2.027,-1.616,.261);
          for (const y of [3.42,3.825]) {
            sheet(m.shade,north,y,y+.047,-step/2,step/2,.198);
            sheet(m.trim,north,y+.091,y+.117,-step/2,step/2,.195);
          }
          for (const side of [-1,1])
            m.trim.strut(north(side*1.42,.22,.133),north(side*1.42,ledge,.133),.105);
          for (let j=0; j<6; j++) {
            const y = .626+j*2.887;
            if (j) sheet(m.skin,north,y-.32,y+.989,-.714,.714,.046,0,j,2,j+1);
            for (const side of [-1,1]) {
              for (const off of [3.21,5.52,8.1]) {
                const u = side*off;
                sheet(m.skin,north,y+.382,y+1.951,u-.763,u+.763,.055,0,j,2,j+1);
                sheet(m.clear,south,y+.41,y+2.053,u-1.028,u+1.028,.082,0,j,3,j+1);
                if (j===0 || (off===3.21 && (index+j)%3===0)) {
                  for (const h of [.52,1.28,1.92])
                    sheet(m.trim,north,y+h,y+h+.046,u-.821,u+.821,.243);
                  for (let l=-3; l<=3; l++) {
                    const t = u+l*.255;
                    sheet(m.trim,north,y+.388,y+1.96,t-.024,t+.024,.232);
                  }
                }
              }
              const ac = (3.87+.443*((i+index+j)%3))*side;
              if (j!==2 || side<0) {
                box(m.stone,x-ac,v-.194,y+2.266,.92,.456,.61);
                sheet(m.grille,north,y+2.01,y+2.517,ac-.364,ac+.334,.438);
                sheet(m.trim,north,y+1.843,y+1.976,ac-.498,ac+.498,.403);
              }
              if ((index+j+i)%3===1) {
                const drier = 5.41*side;
                m.trim.strut(south(drier-1.86,y+.512,.446),south(drier+1.86,y+.512,.446),.052);
                for (const t of [-1.776,1.776])
                  m.trim.strut(south(drier+t,y+.512,.446),south(drier+t,y+.254,.104),.053);
              }
            }
            sheet(m.skin,south,y+.46,y+2.071,-1.55,1.55,.092,0,j,4,j+1);
            sheet(m.trim,south,y+.295,y+.463,-step/2,step/2,.119);
          }
        }
        for (const [x,sign] of [[a,-1],[b,1]]) {
          if (sign<0 ? a!==units[0].a : b!==units[units.length-1].b) continue;
          const edge = face(x,v+d*(1-sign)/2,x,v+d*(1+sign)/2);
          for (let i=0; i<6; i++) {
            const y = 1.021+i*2.887;
            sheet(m.skin,edge,y,y+1.52,-1.51,-.33,.064,0,i,2,i+1);
            sheet(m.skin,edge,y,y+1.52,.33,1.51,.064,0,i,2,i+1);
          }
          m.trim.strut(edge(2.16,.26,.092),edge(2.16,ledge,.092),.108);
        }
      }
    }
    tiles.flush();
    wall.flush();
    return k.group();
  },
};

export const xisanTowers: ShanghaiSite = {
  key:xisanHigh, ways:[], requires:xisanWays,
  build(lots,material) {
    const source = highAxes.map(axis=>{
      const at = siteAxis(axis);
      return { anchor:xisanAnchor, perimeter:highWall.map(pt=>at(...pt)) };
    });
    const k = riverLot('Xisan riverside blocks',lots,material,source[0],0,0x648098,0xe3e4df,0x5d8a92);
    const {g,m,finish,door} = k;
    const windows = new Members(g,curtain(finish('Balconies',0x779199,.42,.235,.002),'apartment'));
    for (const [i,parcel] of source.entries()) {
      const {face,box,slab,band} = i ? k.axes(parcel,0) : k;
      const delta = 2.93;
      slab(m.stone,highWall,plinthBottom,.164);
      slab(m.fascia,highWall,.154,highTop);
      band(m.stone,highWall,.18,.619,.144);
      band(m.trim,highWall,highTop-.66,.316,.307);
      highWall.forEach((a,j)=>{
        const b = highWall[(j+1)%highWall.length], w = length(a,b);
        const f = face(...a,...b);
        if (w<4) return;
        if (j===4 || j===10) door(f,3.33,1.44);
        const n = Math.round(w/3.01), step = w/n;
        for (let l=0; l<n; l++) {
          const x = (l+.5)*step-w/2;
          const bay = (j===0 || j===6) && l%3!==2;
          if (bay) {
            m.fascia.strut(f(x-step*.467,.686,.187),f(x-step*.467,52.96,.187),.191,4,.447);
            sheet(windows,f,.916,52.89,x-step*.45,x+step*.45,.128,l*3,0,l*3+3,18);
            sheet(m.trim,f,.881,52.96,x-step*.45-.079,x-step*.45,.175);
          }
          for (let r=(j===4 || j===10)?1:0; r<18; r++) {
            const y = r*delta+.316;
            if (bay) {
              sheet(m.fascia,f,y+.227,y+.888,x-step*.469,x+step*.469,.238);
              sheet(m.trim,f,y+.781,y+.883,x-step*.48,x+step*.48,.261);
            } else {
              const radius = step*(j%3===0 ? .376 : .284);
              sheet(m.skin,f,y+.74,y+2.362,x-radius,x+radius,.071,2*l,r,2*l+2,r+1);
              if (j%3===2) {
                sheet(m.trim,f,y+.664,y+.762,x-radius-.021,x+radius+.021,.116);
                sheet(m.trim,f,y+.762,y+2.362,x-.028,x+.028,.098);
              }
              if (l===0 && (r+i)%4!==0) {
                sheet(m.grille,f,y+.146,y+.683,x-.77,x+.12,.241);
                sheet(m.stone,f,y+.052,y+.149,x-.863,x+.233,.273);
              }
            }
          }
        }
      });
      const h = highTop;
      box(m.stone,16.44,7.15,h+.077,17.87,11.53,.21);
      box(m.fascia,16.76,7.34,h+1.673,9.56,7.63,3.473);
      box(m.trim,16.76,7.34,h+3.39,9.88,7.94,.213);
      for (const u of [13.04,16.23,19.42])
        box(m.grille,u,11.17,h+1.92,1.36,.097,1.128);
      plant({box,m},22.76,4.65,h+.141,3.19,4.67);
      for (const x of [8.47,10.2,23.71,25.44]) {
        const z = x<11 ? 14.81 : -.87;
        box(m.shade,x,z,h+.181,1.52,2.91,.414);
        box(m.trim,x,z,h+.393,1.36,2.72,.07);
      }
    }
    windows.flush();
    return k.group();
  },
};
