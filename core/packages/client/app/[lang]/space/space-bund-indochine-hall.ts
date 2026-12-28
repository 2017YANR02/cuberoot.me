import * as THREE from 'three';
import { planPoint, ribbon, type Face, type Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';

// The lit inner diffuser has a cylindrical middle and spherical ends. It
// sits below the inserted concrete slab, independent of the rooftop glass.
// https://imagepphcloud.thepaper.cn/pph/image/178/748/755.jpg
function luminousVault(k: BankKit, f: Face) {
  const { m, g, box } = k;
  const half = 2.946, y = 8.032, rise = 1.784;
  const radius = (half*half+rise*rise)/(2*rise), limit = Math.asin(half/radius);
  const z0 = -16.537, long = 5.371;
  const height = (r: number) => y+Math.sqrt(radius*radius-r*r)+rise-radius;
  const meridian = seq(21).map(i => radius*Math.sin(limit*(i-10)/10));
  const cross = (d: number, drop = 0) => meridian.map(x => f(x,height(x)-drop,d));
  ribbon(g,cross(z0+long),cross(z0-long),m.vault);
  for (const j of seq(13)) {
    const d = z0+long*(j/6-1);
    ribbon(g,cross(d+.027,.017),cross(d-.027,.017),m.iron);
  }
  for (const s of pair) {
    const d = z0+s*long;
    const rim = (r: number, drop = 0) => seq(17).map(i => f(
      r*Math.cos(i*Math.PI/16), height(r)-drop, d+s*r*Math.sin(i*Math.PI/16)));
    const r = [.033,...meridian.slice(11)];
    for (const j of seq(r.length-1)) ribbon(g,rim(r[j+(s<0?1:0)]),rim(r[j+(s>0?1:0)]),m.vault);
    for (const i of seq(15)) {
      const phi = (i+1)*Math.PI/16;
      const rib = (a: number) => r.map(t=>f(t*Math.cos(a),height(t)-.023,d+s*t*Math.sin(a)));
      ribbon(g,rib(phi+s*.012),rib(phi-s*.012),m.iron);
    }
    for (const a of [2.172,2.327]) {
      ribbon(g,rim(a-.033*s,.028),rim(a+.033*s,.028),m.gold);
      box(f,s*a,height(a)-.027,z0,.054,.057,long*2,m.gold);
    }
    g.add(new THREE.CylinderGeometry(.205,.176,.067,16),m.gold,f(0,y+rise-.014,d));
    // Enclose the corners between the semicircular diffuser and the
    // rectangular ceiling. The return reveals are visible from the door.
    const edge = seq(17).map(i=>planPoint(f,half*Math.cos(i*Math.PI/16),d+s*half*Math.sin(i*Math.PI/16)));
    g.extrude({points:[...edge,planPoint(f,-half,d+s*2.991),planPoint(f,half,d+s*2.991)]},7.786,.398,m.cream);
    box(f,0,7.896,d+s*4.535,6.034,.535,3.126,m.cream);
    box(f,s*3.424,7.882,z0,.971,.57,22.874,m.cream);
    box(f,s*3.875,7.622,z0,.83,.27,22.919,m.cream);
    box(f,s*3.875,7.475,z0,.978,.091,22.915,m.carving);
    box(f,s*7.228,7.926,z0,6.591,.691,23.071,m.cream);
    for (const j of seq(8)) {
      const depth = z0+(j-3.5)*2.754;
      box(f,7.129*s,7.488,depth,6.221,.366,.267,m.cream);
      box(f,7.129*s,7.332,depth,6.353,.11,.402,m.carving);
      box(f,3.876*s,7.425,depth,.234,.017,1.527,m.zinc);
    }
  }
  box(f,0,y+rise-.018,z0,.208,.04,long*2+.063,m.gold);
  for (const s of pair) box(f,.113*s,y+rise-.024,z0,.035,.069,long*2,m.iron);
}

function westDoors(k: BankKit, f: Face) {
  const { m, box, place, arch } = k;
  box(f,0,3.962,-.243,20.989,7.379,.445,m.cream);
  box(f,0,1.971,.064,2.907,3.41,.202,m.teak);
  place(f,new THREE.CircleGeometry(1.347,18,0,Math.PI),[0,3.649,.069],m.teak);
  arch(f,0,3.639,.053,1.217,.175,.194,m.teak);
  arch(f,0,3.638,.057,.893,.119,.123,m.teak,13);
  box(f,0,3.782,.239,3.956,.253,.367,m.teak);
  box(f,0,3.998,.206,4.18,.171,.533,m.teak);
  for (const s of pair) {
    box(f,s*6.133,.947,.041,8.69,1.233,.156,m.teak);
    box(f,s*6.133,1.568,.076,8.68,.099,.205,m.copper);
    box(f,s*3.111,3.017,.139,1.579,.973,.143,m.iron);
    k.pane(f,s*3.111,3.017,.216,1.411,.827,m.vault);
    box(f,s*4.592,3.936,.008,.666,7.237,.321,m.cream);
    box(f,s*4.592,.565,.039,.784,.471,.509,m.carving);
    box(f,s*4.592,5.043,.261,.239,.074,.273,m.iron);
    place(f,new THREE.ConeGeometry(.134,.361,5).rotateZ(Math.PI),
      [s*4.592,4.847,.262],m.vault);
    for (const y of [1.022,1.936,2.962]) {
      box(f,s*.668,y,.154,1.134,.88,.079,m.copper);
      box(f,s*.668,y,.202,1.008,.762,.067,m.teak);
    }
    box(f,s*1.645,1.99,.14,.378,3.398,.456,m.teak);
    box(f,s*1.645,3.584,.161,.523,.249,.519,m.teak);
    box(f,.157*s,1.609,.295,.057,.484,.121,m.gold);
  }
  for (const x of [-6.071,-1.904,0,1.904,6.071]) {
    box(f,x,7.207,.493,.057,.739,.061,m.iron);
    place(f,new THREE.ConeGeometry(.353,.29,6).rotateZ(Math.PI),[x,6.748,.49],m.vault);
    place(f,new THREE.CylinderGeometry(.39,.38,.083,6),[x,6.894,.489],m.iron);
  }
}

// Paired seats and the central bowl of orchids, without the temporary
// festive display board seen in front of them in the 2026 photographs.
function centreAisle(k: BankKit, f: Face) {
  const { g, m, box, place, lathe } = k;
  const centre = -16.561;
  box(f,0,.822,centre,.706,.987,7.481,m.teak);
  for (const s of pair) {
    box(f,s*.762,.542,centre,.774,.428,7.356,m.iron);
    for (const j of seq(5)) {
      const z = centre+(j-2)*1.463;
      box(f,s*.748,.798,z,.852,.189,1.418,m.iron);
      box(f,s*.424,1.083,z,.224,.551,1.422,m.iron);
      box(f,s*.783,.978,z+.677,.791,.244,.115,m.teak);
    }
  }
  const z = -13.415;
  box(f,0,1.323,z,1.025,.12,1.127,m.teak);
  lathe(f,0,1.371,z,[[.24,0],[.327,.315],[.359,.337],[.352,.378],[.272,.353]],m.copper,10);
  for (const i of seq(9)) {
    const a = i*2.4;
    place(f,new THREE.OctahedronGeometry(1).scale(.128,.243,.068).rotateZ(1.13).rotateY(a),
      [-.215*Math.cos(a),1.786,z+.215*Math.sin(a)],m.leaf);
  }
  for (const i of seq(7)) {
    const s = i-3, x = s*.096, d = z+.143*Math.cos(i*2.29), h = 2.332-.015*s*s;
    g.beam(f(x*.21,1.677,z),f(x,h,d),.022,m.leaf);
    for (const j of seq(4)) {
      const dx = s*.028*j;
      place(f,new THREE.IcosahedronGeometry(1).scale(.112,.091,.087).rotateZ(-dx),
        [x+dx,h+.031*Math.sin(i*2.4)-j*j*.016,d+j*.037],m.rose);
    }
  }
}

function vestibule(k: BankKit, f: Face) {
  const { m, box, strip } = k;
  // A glazed transom gives a real sight line onto the backlit barrel.
  box(f,0,4.026,-3.362,3.043,.516,5.122,m.teak);
  box(f,0,2.926,-3.741,2.693,.414,.379,m.teak);
  box(f,0,3.658,-3.739,2.67,.251,.422,m.teak);
  box(f,0,2.801,-3.572,1.695,.052,.161,m.copper);
  box(f,0,.348,-1.487,2.082,.018,.619,m.teak);
  for (const s of pair) {
    box(f,s*1.291,2.033,-3.348,.4,3.61,5.104,m.teak);
    box(f,s*1.012,2.079,-3.711,.338,3.511,.405,m.teak);
    for (const i of seq(5))
      strip(f,s*(.878+i*.042),1.941,-3.503,.015,1.948,.054,m.copper,'y');
    box(f,s*1.012,.857,-3.589,.361,1.046,.311,m.teak);
    box(f,s*1.012,1.344,-3.528,.383,.096,.295,m.copper);
    for (const z of [-2.427,-4.721]) {
      box(f,s*1.072,1.119,z,.09,1.494,1.58,m.copper);
      box(f,s*1.018,1.111,z,.034,1.367,1.463,m.teak);
    }
  }
}

// Only the documented central axis seen through the open bronze doors:
// six supporting columns, a pale marble aisle and the restored west doors.
// The window linings, pilasters and seated teller desks are in bund29Hall.
export function bankingHall(k: BankKit, f: Face) {
  const { m, box, lathe, place } = k;
  const z0 = -16.537;
  box(f,0,.301,-15.793,20.893,.078,24.253,m.cream);
  box(f,0,.303,-2.683,2.284,.078,1.995,m.cream);
  box(f,0,10.193,z0,20.849,.392,30.973,m.aggregate);
  box(f,0,6.207,-4.863,20.778,4.91,.478,m.cream);
  const profile: Point[] = [[.353,1.44],[.366,1.551],[.287,1.684],[.233,6.819],
    [.287,6.883],[.313,6.972],[.358,7.053],[.352,7.169]];
  for (const s of pair) {
    box(f,s*5.986,2.027,-4.831,9.165,3.606,.574,m.cream);
    for (const j of seq(3)) {
      const x = s*3.875, z = z0+(j-1)*7.317;
      box(f,x,.919,z,.746,1.197,.73,m.cream);
      box(f,x,1.464,z,.882,.144,.893,m.carving);
      lathe(f,x,0,z,profile,m.cream,12);
      box(f,x,7.137,z,.807,.228,.804,m.cream);
      box(f,x,7.326,z,.897,.188,.961,m.carving);
      for (const sign of pair) {
        place(f,new THREE.CylinderGeometry(.142,.142,.697,10)
          .rotateX(Math.PI/2),[x+sign*.308,7.11,z+.061],m.carving);
        place(f,new THREE.RingGeometry(.055,.092,8),[x+sign*.308,7.11,z+.42],m.cream);
      }
    }
  }
  luminousVault(k,f);
  vestibule(k,f);
  centreAisle(k,f);
  westDoors(k,move(f,0,-27.864));
}
