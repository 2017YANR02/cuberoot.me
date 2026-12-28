import * as THREE from 'three';
import { localFace, onFace, removeCollinearCaps, wordmark } from './space-shanghai-block';
import { ground, signs, type Ship } from './space-shanghai-expo-ship-kit';

// The glazed lookout is labelled on the west side, with CSSC facing the
// river and Longhua East Road. No event billboards or temporary exhibits.
export function shipNames({ g, m, font }: Ship) {
  const west = localFace(-56.685,27,Math.PI/2);
  function letter(shapes: THREE.Shape[], u: number, w: number) {
    const geo = new THREE.ExtrudeGeometry(shapes, { depth:.182, bevelEnabled:false, curveSegments:3 });
    removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const a = geo.boundingBox!.getCenter(new THREE.Vector3());
    const b = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.translate(-a.x,-a.y,0).scale(w/b.x,3.626/b.y,1).translate(u,33.04,.028);
    onFace(g,west,geo,m.red.material);
  }
  const boat = font.generateShapes('船',1);
  // The city font has no standalone 舶. Its left radical is shared with 船.
  // Use only complete glyph contours from the existing sign font.
  const hull = boat.filter(shape => shape.getPoints(4).every(p => p.x < .65));
  letter(font.generateShapes('中',1),-9.05,3.472);
  letter(font.generateShapes('国',1),-4.525,3.61);
  letter(boat,0,3.718);
  letter(hull,3.462,1.63);
  letter(font.generateShapes('白',1),5.423,1.847);
  letter(font.generateShapes('馆',1),9.05,3.82);
  for (const side of signs) {
    const face = localFace(side*38.5,82.345*side,side>0?0:Math.PI);
    wordmark(g,face,font,'CSSC',[0,33.04,.023],16.45,3.65,m.red.material,
      { depth:.199, weight:0, slant:.203, spacing:-.035, curveSegments:4 });
  }
}

// Fixed elements on the north side of the open works, including the
// splayed entrance and raised panelled wing. The public concourse stops at
// the closed core. Recent fit-out photos do not establish the rooms beyond.
// https://www.sohu.com/a/770925995_120244154
export function shipHall(k: Ship) {
  const { m, box, round } = k;
  const north = -77.7;
  // Rear service face. The western portion stands clear of the ground
  // for a transverse through-route between the retained factory columns.
  box(m.foil,-31.22,15.61,-59.81,43.87,16.19,35.78);
  box(m.vent,-31.22,23.97,-59.81,42.78,.661,34.75);
  box(m.zinc,-31.22,7.54,-59.8,44.12,.469,35.98);
  for (const x of [-50.7,-31.2,-11.7]) {
    for (const z of [-73.43,-58,-43.98]) {
      round(m.iron,[x,3.85,z],.558,7.59,.56,10);
      round(m.base,[x,.506,z],.771,.697,.812,10);
    }
  }
  for (const z of [-72.2,-64.2,-56.2,-48.2]) {
    box(m.dark,-31.2,7.035,z,43.15,.54,.32);
    box(m.wash,-31.2,6.762,z,40.9,.056,.107);
  }
  for (const side of signs) {
    const z=-59.81+side*17.942;
    box(m.web,-31.22,15.71,z,43.912,15.304,.11);
    box(m.zinc,-31.22,15.71,z+.097*side,42.94,14.37,.121);
    for (let i=0; i<=30; ++i) {
      box(m.foil,-52.612+i*1.426,15.715,z+.156*side,.063,14.41,.117);
    }
  }
  box(m.base,7.27,11.963,-62.76,27.068,23.54,30.09);
  box(m.vent,7.246,12.03,north-.135,23.415,13.2,.209);
  for (const x of [-2.515,17.37]) {
    box(m.web,x,8.896,-79.001,4.416,17.44,2.576);
    box(m.iron,x,2.403,-80.313,2.761,4.41,.098);
    box(m.zinc,x,4.658,-80.36,2.952,.235,.552);
  }

  // A folded upper face steps back from the projecting entry canopy.
  box(m.base,7.27,15.276,-40.284,27.065,16.879,14.962);
  m.foil.quad([-6.28,6.814,-29.73], [20.815,6.814,-29.73],
    [20.815,23.726,-32.83], [-6.28,23.726,-32.83], -6.28,6.814,20.815,23.726);
  for (let j=0; j<=14; ++j) {
    const x=-6.26+j*1.932;
    m.zinc.strut([x,6.81,-29.711],[x,23.716,-32.81],.073,4,.063);
  }
  for (let j=1; j<=5; ++j) {
    const h=6.814+16.912*j/6, z=-29.708-3.1*j/6;
    m.web.strut([-6.24,h,z],[20.8,h,z],.035,4,.039);
  }
  for (const x of [-6.28,20.815]) {
    m.zinc.triangle([x,6.814,-29.73],[x,23.726,-32.83],[x,6.814,-32.83]);
    box(m.web,x,3.62,-38.301,.235,6.977,19.037);
    box(m.iron,x,1.399,-38.307,.294,2.432,18.78);
  }
  box(m.foil,7.264,6.495,-38.367,27.27,.762,19.12);
  box(m.vent,7.254,3.821,-47.655,24.341,4.06,.188);
  // Park the two glass leaves behind the angled jambs, leaving the
  // central opening clear from the assembly floor into the forehall.
  for (const s of signs) {
    const x=7.26+7.96*s;
    const l=x-4.244,r=x+4.244;
    m.iron.quad([l,ground,-26.98],[r,ground,-26.98],[r,6.91,-25.56],[l,6.91,-25.56]);
    for (const a of [l,r]) m.web.quad([a,ground,-26.98],[a,6.91,-25.56],
      [a,6.91,-29.04],[a,ground,-29.04]);
    box(m.iron,x,3.534,-28.999,8.515,6.799,.109);
    box(m.dark,x,1.949,-26.098,8.495,3.467,.18);
    box(m.zinc,x,3.697,-26.144,8.519,.117,.259);
    box(m.vent,x,1.907,-25.987,6.31,2.52,.074);
    for (let j=-1; j<=1; ++j) box(m.iron,x+3.158*j,1.917,-25.899,.081,2.65,.136);
    for (let j=0; j<14; ++j) {
      const h=.66+j*.191;
      m.web.quad([x-3.11,h,-25.829],[x+3.11,h,-25.829],[x+3.11,h+.082,-25.963],[x-3.11,h+.082,-25.963]);
    }
    box(m.iron,x,.571,-25.895,6.52,.123,.262);
    box(m.web,x,3.263,-25.874,6.52,.117,.351);
    box(m.dark,x,6.9,-27.282,8.522,.122,3.514);
    const jamb=7.26+3.75*s;
    box(m.dark,jamb,1.974,-27.211,.171,3.615,3.84);
    box(m.iron,jamb,2.926,-34.94,.331,5.455,.35);
    box(m.zinc,jamb,5.777,-34.94,.494,.79,.494);
    const u=7.26+2.71*s;
    m.clear.quad([u-.951,.24,-28.994],[u+.951,.24,-28.994],[u+.951,3.55,-28.994],[u-.951,3.55,-28.994]);
    box(m.zinc,7.26+1.779*s,1.882,-28.994,.093,3.267,.115);
    box(m.zinc,7.26+1.943*s,1.423,-28.92,.046,.955,.114);
    for (const h of [.294,3.5]) box(m.zinc,u,h,-29.008,1.947,.092,.121);
    for (const z of [-30.94,-33.81,-36.68,-39.55]) {
      const l=7.26+s*8.356;
      box(m.iron,l,5.94,z,9.554,.155,.103);
    }
    // Small return panels at either side of the taper are visible through
    // the shaded gap underneath the south-facing lip.
    for (let j=0; j<6; ++j) {
      const u=x-3.886+j*1.551;
      m.web.strut([u,3.709,-26.249],[u,6.85,-25.565],.048);
    }
    for (const j of [-1,1]) box(m.web,x+j*3.941,1.917,-25.995,.126,3.426,.107);
    // Recessed service doors and regularly spaced wall washers.
    const door=7.26+9.26*s;
    box(m.iron,door,1.766,-42.422,3.72,3.272,.557);
    box(m.web,door,1.692,-42.117,3.44,2.946,.083);
    for (const v of signs) box(m.zinc,door+.082*v,1.443,-42.048,.041,.63,.064);
    box(m.lamp,door,3.146,-42.065,2.817,.079,.183);
    box(m.dark,door,3.383,-42.279,4.02,.12,.834);
    for (const z of [-41.05,-37.81,-34.57,-31.33]) {
      box(m.zinc,7.26+s*13.316,3.317,z,.23,5.958,.209);
      box(m.wash,7.26+s*13.171,3.317,z,.082,3.701,.094);
    }
  }
  // Edge of the canopy and stainless-steel sill.
  box(m.web,7.26,5.371,-27.261,7.498,3.164,3.548);
  for (let i=-6; i<=6; ++i) {
    const x=7.26+i*1.901;
    m.zinc.strut([x,6.972,-29.069],[x,6.972,-25.545],.062);
  }
  box(m.zinc,7.26,6.945,-25.502,24.45,.139,.14);
  box(m.zinc,7.26,ground+.008,-28.946,7.203,.023,.157);
  box(m.iron,7.26,ground+.004,-27.783,6.208,.019,1.865);
  for (let i=-6; i<=6; ++i) {
    const z=-27.783+.143*i;
    m.web.quad([4.19,.227,z-.031],[4.19,.227,z+.031],[10.33,.227,z+.031],[10.33,.227,z-.031]);
  }
  box(m.wash,7.26,3.777,-26.697,7.402,.071,.207);
  box(m.zinc,7.26,3.893,-25.478,7.476,.184,.157);
  for (const x of [4.18,10.34]) round(m.lamp,[x,3.763,-27.802],.144,.056,.119,12);
  for (const s of signs) {
    const x=7.26+13.038*s;
    box(m.web,x,1.343,-35.934,.236,.099,12.993);
    box(m.zinc,x,2.309,-35.898,.11,.091,12.978);
    box(m.dark,x,.383,-35.944,.289,.344,13.066);
    box(m.base,7.26+s*13.51,2.555,-27.87,3.135,4.931,2.274);
  }
  for (let j=0; j<8; ++j) {
    const z=-30.14-j*1.625;
    box(m.dark,7.26,6.051,z,26.721,.229,.236);
    for (const s of signs) box(m.lamp,7.26+6.41*s,5.913,z,9.213,.058,.109);
  }
  box(m.iron,7.26,3.614,-42.657,26.81,6.846,.29);
  for (let i=-6; i<=6; ++i) {
    const x=7.26+i*1.98;
    box(m.web,x,3.01,-42.478,1.919,5.43,.092);
    if (i%2===0) box(m.zinc,x,3.012,-42.409,1.802,5.312,.076);
  }
  box(m.dark,7.26,1.834,-42.355,5.748,3.251,.348);
  for (const s of signs) {
    box(m.blue,7.26+1.279*s,1.755,-42.183,2.526,3.083,.073);
    box(m.zinc,7.26+.122*s,1.43,-42.101,.072,.914,.122);
  }
  box(m.lamp,7.26,3.373,-42.053,5.34,.08,.201);
  // Exposed channels in the large concrete assembly floor.
  for (const x of [-52.67,-9.7,19.72,51.41]) {
    m.web.quad([x-.126,ground+.006,-81],[x-.126,ground+.006,81],
      [x+.126,ground+.006,81],[x+.126,ground+.006,-81]);
    for (let i=-4; i<=4; ++i) {
      const z=i*18;
      box(m.dark,x,ground-.013,z,.383,.045,1.039);
      for (let j=-3; j<=3; ++j) {
        const v=z+j*.143;
        m.zinc.quad([x-.165,.222,v-.037],[x-.165,.222,v+.037],
          [x+.165,.222,v+.037],[x+.165,.222,v-.037]);
      }
    }
  }
}
