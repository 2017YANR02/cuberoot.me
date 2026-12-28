import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { bearing, centre, crook, lanterns, west } from './space-bund-rock-lane-plan';
import { sides, site, type Lane, type Mat } from './space-bund-rock-lane-kit';

function lamps(h: Lane) {
  const {g,m,box,rod,turn} = h;
  const patina = h.finish('verdigris bell shades',0x284444,.39,.501,.082);
  for (const [x,z] of lanterns) {
    const f = site(x,z,bearing(west,z)), base = f(0,0);
    turn(base,[[.148,-.04],[.148,.07],[.116,.118],[.088,.64],[.074,4.97],[.068,5.81]],m.copper,10);
    turn(base,[[.13,.551],[.13,.628],[.109,.673],[.098,.746]],m.copper,10);
    turn(base,[[.089,3.494],[.122,3.514],[.126,3.542],[.078,3.568]],m.copper,10);
    turn(base,[[.088,4.936],[.113,4.972],[.121,4.994],[.075,5.046]],m.copper,10);
    turn(base,[[.092,5.59],[.124,5.625],[.122,5.707],[.088,5.743]],m.copper,10);
    turn(base,[[.082,5.771],[.052,5.89],[.026,5.908]],m.iron,10);
    // Copper crook, diagonal brace, turned black cap and recessed opal
    // diffuser. The narrow lip is wider than the cone above it.
    const reach: Plan = [[0,5.652],[.917,5.652],[crook,5.618],[crook,5.476]];
    for (let i = 1; i < reach.length; i++) {
      const [d,y] = reach[i-1], [e,v] = reach[i];
      rod(f,[0,y,d],[0,v,e],.067,m.copper);
    }
    const brace: Plan = [[.036,5.178],[.107,5.39],[.241,5.511],[.397,5.57],[.582,5.582],[.719,5.617]];
    const casting = new THREE.Shape(brace.map(([d,y]) => new THREE.Vector2(d,y)));
    casting.lineTo(.051,5.623);
    casting.closePath();
    onFace(g,f,new THREE.ExtrudeGeometry(casting,{depth:.034,bevelEnabled:false})
      .rotateY(-Math.PI/2).translate(.017,0,0),m.copper);
    for (let i=1; i<brace.length; i++) {
      const [r,y]=brace[i-1], [t,v]=brace[i];
      rod(f,[0,y,r],[0,v,t],.043,m.copper);
    }
    box(f,[0,5.561,crook],[.151,.158,.14],m.copper);
    const bell = f(0,0,crook);
    turn(bell,[[.062,5.39],[.052,5.762],[.018,5.808]],m.copper,9);
    turn(bell,[[.055,5.672],[.079,5.694],[.079,5.719],[.042,5.74]],m.iron,9,false);
    turn(bell,[[.362,4.834],[.361,4.868],[.225,4.933],[.166,5.035],
      [.139,5.305],[.117,5.386],[.071,5.421]],patina,14);
    turn(bell,[[.197,5.018],[.2,5.045],[.165,5.054]],m.iron,14,false);
    turn(bell,[[.128,5.37],[.131,5.393],[.088,5.418]],m.copper,12,false);
    g.add(new THREE.RingGeometry(.214,.362,14,1,-Math.PI/2).rotateX(Math.PI/2),m.iron,f(0,4.834,crook));
    g.add(new THREE.SphereGeometry(1,12,6).scale(.242,.079,.242),m.glass,f(0,4.864,crook));
  }
}

// Low domed bollards at the stone channel, with a recess containing a
// second light on the tree side. Keep the major door axes unobstructed.
function posts(h: Lane) {
  const {m,turn,box} = h;
  function bollard(f: Face, lit: boolean) {
    turn(f(0,0),[[.123,-.024],[.122,.455],[.117,.469],[.119,.479],[.121,.492],[.065,.51]],m.steel,9);
    if (lit) {
      box(f,[0,.288,.11],[.114,.233,.021],m.iron);
      box(f,[0,.377,.123],[.098,.033,.014],m.glass);
    }
  }
  const shopRows = [
    [927.6,930.4,936.4,938.9,942.7,945.4,948.1],
    [958,963.7,966.1,968.8,971.48,974.1,976.72,979.41,981.53,986.4],
    [989.2,992.15,995,997.9,1000.51,1005.8,1008.78,1014.02,1019.56,1022.31,1025.1,1027.95,1032.6,1035.17],
    [1040.37,1042.24,1044.19,1046.05,1047.98,1049.86,1053.04,1055.21,1057.34,1059.66,1062.04],
    [1063.82,1066.56,1069.31,1072.07,1074.87,1079.95,1082.94,1085.8,1088.59,1091.36],
    [1102.66,1105.38,1108.02,1112.87,1115.58,1118.29],
    [1127.58,1130.29,1133.22,1136.13,1139.47,1141.23,1144.82,1147.69,1150.57,1153.49,1156.4,1159.29],
  ];
  for (const z of shopRows.flat()) {
    const setback = z >= 1100 ? 2.01 : z > 1063 && z < 1076 ? 4.23 : 3.25;
    bollard(site(west(z)+setback,z,bearing(west,z)),false);
  }
  // Empty bays in the line of trees correspond to public garden entries,
  // the former consulate drive and the beginning of the hotel access.
  for (const z of [
    931.79,934.93,938,940.24,946.43,949.16,958.9,964.6,967.2,973.1,975.66,981.6,
    984.43,990.72,993.27,999.1,1001.65,1007.43,1010.38,1016.13,1019.11,1024.62,
    1027.44,1042.92,1046,1051.74,1054.53,1060.65,1063.22,1069.07,1071.76,1077.7,1080.37,
    1092.88,1095.55,1101.14,1103.79,1109.31,1112.09,1117.84,1120.53,
    1126.06,1128.95,1134.82,1137.39,1150.52,1153.22,1158.92,1161.73,1167.16,1169.95,
  ]) bollard(site(centre(z)+3.46,z,bearing(centre,z)+Math.PI),true);
}

function signs(h: Lane, font: Font) {
  const {g,m,box,turn} = h;
  const disc = (f: Face,y: number,r: number,d: number,mat: Mat) =>
    onFace(g,f,new THREE.CircleGeometry(r,28).translate(0,y,d),mat);
  const board = (f: Face,y: number,r: number,mat: Mat) => {
    const discBody = new THREE.CylinderGeometry(r,r,.037,28).rotateX(Math.PI/2).translate(0,y,.098);
    onFace(g,f,discBody,m.steel);
    disc(f,y,r-.008,.122,mat);
  };
  // The pedestrian-only section begins at the Peninsula service entrance.
  const stop = site(centre(1084.16)+3.38,1084.16,-.131);
  turn(stop(0,0), [[.103,-.015],[.102,.174],[.053,.272],[.046,3.41]],m.iron);
  board(stop,3.08,.391,m.red);
  box(stop,[0,3.08,.131],[.527,.105,.013],m.white);
  board(stop,2.315,.342,m.blue);
  for (const [x,y,k] of [[-.062,2.27,1],[.148,2.22,.65]]) {
    disc((u,v,d) => stop(u+x,v,d),y+.218*k,.049*k,.137,m.white);
    box(stop,[x,y+.051*k,.14],[.068*k,.187*k,.012],m.white);
    for (const s of sides) {
      h.rod(stop,[x,y-.021*k,.14],[x+s*.068*k,y-.188*k,.14],.03*k,m.white,.014);
      h.rod(stop,[x,y+.118*k,.14],[x+s*.127*k,y+.033*k,.14],.028*k,m.white,.012);
    }
  }

  const post = site(west(1156.98)+2.42,1156.98,-.118);
  turn(post(0,0),[[.142,-.044],[.142,.158],[.076,.49],[.069,3.535],[.08,3.556],[.032,3.581]],m.steel);
  board(post,3.063,.378,m.red);
  disc(post,3.063,.316,.129,m.blue);
  for (const s of sides) onFace(g,post,new THREE.BoxGeometry(.652,.047,.014)
    .rotateZ(s * Math.PI/4).translate(0,3.063,.142+s*.002),m.red);
  box(post,[0,2.529,.103],[.79,.283,.048],m.white);
  // Printed characters lie on the face of the sign, not extruded letters.
  const type = new THREE.ShapeGeometry(font.generateShapes('全路段',1),3);
  type.computeBoundingBox();
  const bounds = type.boundingBox!, c = bounds.getCenter(new THREE.Vector3());
  type.translate(-c.x,-c.y,0).scale(.622/(bounds.max.x-bounds.min.x),.17/(bounds.max.y-bounds.min.y),1);
  onFace(g,post,type.translate(0,2.529,.134),m.dark);
}

export function streetDetails(h: Lane, font: Font) {
  const {m,box,turn,g} = h;
  lamps(h);
  posts(h);
  signs(h,font);

  // Cast catch basins sit across the dressed course. The secondary slots
  // are geometry so the kerb rhythm survives a Blender export.
  for (const z of [922.6,948.1,966.1,984.97,1001.2,1020.89,1043.4,1062.1,
    1082.3,1102.17,1121.26,1139.2,1158.1,1176.5]) {
    const f = site(centre(z)+3.22,z,bearing(centre,z));
    box(f,[0,.002,0],[.594,.008,.286],m.dark);
    for (let i = -4; i <= 4; i++) box(f,[i*.061,.008,0],[.031,.007,.266],m.iron);
    for (const s of sides) box(f,[0,.007,.126*s],[.576,.009,.014],m.steel);
  }
  // Street-side double-outlet hydrants at the YWCA and True Light.
  for (const hydrant of [site(west(1081.08)+3.024,1081.08,bearing(west,1081.08)),
    site(centre(942.47)+4.31,942.47,bearing(centre,942.47))]) {
    turn(hydrant(0,0),[[.115,-.034],[.121,.042],[.083,.113],[.087,.597],[.114,.62],[.114,.675],
      [.085,.721],[.032,.745],[.029,.791]],m.red,12);
    for (const s of sides) {
      onFace(g,hydrant,new THREE.CylinderGeometry(.067,.072,.156,10)
        .rotateZ(Math.PI/2).translate(.12*s,.472,0),m.red);
      onFace(g,hydrant,new THREE.CylinderGeometry(.078,.078,.049,10)
        .rotateZ(Math.PI/2).translate(.208*s,.472,0),m.iron);
    }
  }
}
