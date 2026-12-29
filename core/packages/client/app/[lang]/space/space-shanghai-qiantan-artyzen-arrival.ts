import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { arc, back, count, entryX, entryZ, setback, floor, newBundHotel, pi, seam, sides, type Artyzen, type Frame } from './space-shanghai-qiantan-artyzen-kit';
import { Members } from './space-shanghai-tower-members';

const portalCenter = [8.22, 0, 7.037] as const;
const portalRadius = 4.23;
const portalWalls = [[-90, -32, 14], [-3, 90, 18]] as const;
const drum = { x: 9.2, z: 9.26, r: .812, sides: 28 };
const deskRoom = [17.6, 0, 7.24] as const;
const roomRadius = 3.527;
const deskWall = [-90, 32] as const;
const ribCount = (a: number, b: number) => Math.ceil((b-a)/1.14);
const ribAngle = (a: number, b: number, j: number) => (a+(b-a)*(j+.5)/ribCount(a,b))*pi/180;

// Three adjoining circles: the bronze portico, fluted concierge room and
// double-height lift hall. North is -Z in the ground-floor drawing.
export function arrival(k: Artyzen) {
  const { frame, m } = k;
  const apron=frame(0,floor,0);
  apron.fill(m.granite,-14.4,setback,-.31,0,-6.4,29.4);
  apron.fill(m.granite,setback,seam,-.31,0,-6.4,0);
  apron.fill(m.granite,setback,seam,-.31,0,back,29.4);
  apron.fill(m.stone,setback,seam,-.27,0,0,back);
  for (const z of [-4.17,25.53]) {
    apron.box(m.iron,-5.9,.041,z,13.85,.081,.31);
    for (const j of count(8)) {
      const x=-12.1+j*1.74;
      apron.disc(m.iron,x,.346,z,.073,.69,.09,12);
      apron.disc(m.opal,x,.666,z,.079,.094,.079,12);
    }
  }
  for (const z of [-3.79,25.45]) {
    apron.box(m.white,20.5,.24,z,27,.48,1.87);
    apron.box(m.shadow,20.5,.487,z,26.73,.05,1.64);
    for (const i of count(31)) apron.egg(m.shrub,7.8+.845*i,.71+.062*Math.sin(i),z,.69,.54,.772,8);
  }
  // A tiled undercroft with shallow recessed downlights and a bronze band.
  for (const z of count(8)) for (const x of count(5)) {
    apron.disc(m.shadow,1.15+x*2.104,5.09,1.47+z*2.55,.116,.043,.116,10);
    apron.disc(m.opal,1.15+x*2.104,5.066,1.47+z*2.55,.078,.016,.078,10);
  }
  for (const i of count(7)) apron.box(m.trim,.6+i*1.575,5.096,back/2,.013,.031,back-.3);
  for (const i of count(9)) apron.box(m.trim,setback/2,5.095,.6+i*2.47,setback-.111,.025,.014);
  const f=frame(entryX,floor,entryZ);
  const west=f.at(8.18,0,0,pi/2);
  for (const [a,b] of [[-entryZ,2.74],[11.39,back-entryZ]]) {
    west.fill(m.white,a,b,0,5.101,-.27,-.004);
    west.fill(m.shadow,a,b,.01,.066,-.02,.027);
  }
  west.fill(m.white,2.74,11.39,3.13,5.098,-.26,-.001);
  for (const i of count(203)) {
    const x=.07+i*.105-entryZ;
    const y=x<2.74 || x>11.39 ? .085 : 3.165;
    west.box(m.white,x,(5.1+y)/2,.014,.051,5.1-y,.047);
  }
  for (const z of [2.73,11.414]) west.box(m.brass,z,1.593,.051,.158,3.183,.201);
  west.box(m.brass,7.068,3.121,.093,8.717,.148,.195);
  west.sign('ARTYZEN',[15.08,1.781,.095],3.138,.39,m.bronze,.057);
  west.fill(m.bronze,2.787,11.335,3.025,3.126,-4.35,.041);
  const portal=f.at(...portalCenter);
  for (const [a,b,n] of portalWalls) portal.band(m.bronze,portalRadius,4.4,0,3.041,a,b,n);
  f.disc(m.bronze,drum.x,1.516,drum.z,drum.r,3.049,drum.r,drum.sides);
  f.fill(m.shadow,8.22,12.03,.001,.016,2.879,10.83);
  // Deep metal jambs and a clear door stack parked beside a 1.54 m opening.
  f.fill(m.bronze,11.65,15.41,0,3.21,4.48,4.738);
  f.fill(m.bronze,12.35,14.32,0,3.21,6.83,7.022);
  f.fill(m.bronze,11.79,15.21,2.83,3.26,4.698,6.848);
  for (const direction of sides) {
    const z=5.793+direction*.933;
    f.box(m.brass,13.035,1.445,z,.118,2.883,.086);
    f.box(m.brass,13.037,1.445,z+direction*.077,.126,2.883,.024);
    f.box(m.clear,13.085,1.393,z,.021,2.76,.242);
  }
  f.fill(m.white,16.01,16.18,0,3.84,.19-entryZ,4.26);
  f.fill(m.white,17.61,17.76,0,3.84,.19-entryZ,4.03);
  for (const s of sides) {
    f.box(m.bronze,16.9+s*.369,1.412,.292-entryZ,.727,2.81,.072);
    f.box(m.brass,16.9+s*.082,1.215,.366-entryZ,.029,.61,.081);
  }
  f.fill(m.white,16.153,17.63,2.814,3.97,.241-entryZ,.372-entryZ);
  concierge(k,f.at(...deskRoom));
  // A deliberately offset throat links the concierge and the lift lobby.
  f.fill(m.white,17.357,17.603,0,4.7,10.72,12.55);
  f.fill(m.white,20.563,20.862,0,4.7,9.11,12.54);
  f.fill(m.white,15.82,17.6,0,4.31,11.85,12.17);
  f.fill(m.white,20.593,27.641,0,4.26,11.84,12.18);
  f.fill(m.white,17.385,20.775,3.48,3.785,9.709,12.65);
  f.fill(m.stone,15.99,16.205,0,4.113,12.063,20.884);
  f.fill(m.stone,16.03,27.36,0,4.147,20.74,20.976);
  f.fill(m.stone,26.879,27.169,0,4.159,11.985,20.861);
  const lift=f.at(16.23,0,0,-pi/2);
  for (const z of [13.549,16.397,19.251]) liftDoors(k,lift,-z);
  for (const x of [23.24,26.02]) liftDoors(k,f.at(0,0,20.716,pi),-x);
  f.slab(m.white,[[15.877,11.925],[27.057,11.925],[27.057,20.855],[15.877,20.855]],3.741,3.965,
    [arc(21.6,16.27,3.967,0,360,48).slice(0,-1)]);
  rotunda(k,f.at(21.6,0,16.27));
}

export function liftDoors({m}: Artyzen, f: Frame, x: number) {
  f.box(m.shadow,x,1.367,.053,1.876,2.739,.111);
  for (const s of sides) {
    f.box(m.bronze,x+s*.373,1.26,.125,.727,2.521,.067);
    f.box(m.brass,x+s*.823,1.345,.153,.066,2.68,.169);
    f.box(m.iron,x+s*.756,1.26,.179,.02,2.52,.04);
  }
  f.box(m.trim,x,.022,.176,1.58,.044,.119);
  f.box(m.opal,x,2.616,.118,.134,.037,.027);
  f.box(m.shadow,x+1.023,1.23,.042,.094,.318,.06);
  f.box(m.brass,x+1.023,1.208,.084,.054,.043,.03);
}

function concierge({m}:Artyzen, f:Frame) {
  const r=roomRadius;
  f.disc(m.white,0,3.823,0,r+.26,.147,r+.26,48);
  // The three cuts correspond to the west entrance, north door and lift passage.
  for (const [a,b] of [deskWall,[90,186.6],[224.9,245.73]]) {
    const n=Math.ceil((b-a)/4);
    f.band(m.white,r,r+.25,0,3.693,a,b,n);
    f.band(m.amber,r-.019,r+.06,3.636,3.685,a,b,n);
    f.band(m.amber,r-.014,r+.021,.051,.076,a,b,n);
    for(const j of count(ribCount(a,b))){
      const angle=ribAngle(a,b,j);
      f.at(0,0,0,angle).box(m.white,r-.016,1.857,0,.037,3.452,.037);
    }
  }
  for (const [a,b] of [[32,90],[186.6,224.9],[245.73,270]]) f.band(m.white,r,r+.21,2.811,3.73,a,b,10);
  const desk=f.at(1.384,0,-1.626,.615);
  desk.box(m.shadow,0,.102,0,1.88,.177,.477,.05);
  desk.box(m.walnut,0,.561,0,2.283,.953,.689,.167);
  for (const i of count(29)) desk.box(m.walnut,-.957+i*.068,.563,.341,.025,.792,.025);
  desk.box(m.amber,0,.978,.333,2.174,.023,.047);
  desk.box(m.shadow,0,1.068,0,2.43,.086,.81,.039);
  desk.box(m.brass,0,.826,.37,.626,.017,.043);
  desk.disc(m.brass,.817,1.302,.134,.016,.397,.016,10);
  desk.egg(m.opal,.817,1.47,.134,.081,.133,.081);
  desk.box(m.iron,-.456,1.145,-.084,.41,.065,.228,.027);
  for(const [u,v] of [[-2.07,1.084],[-1.238,1.94]]) armchair({m},f.at(u,0,v,-2.17));
  f.disc(m.linen,-1.69,.014,1.33,1.292,.028,1.292,32);
  const vase=f.at(2.774,0,.258);
  vase.box(m.walnut,0,.444,0,.427,.888,.427);
  vase.egg(m.shadow,0,1.091,0,.266,.259,.266);
  vase.disc(m.bronze,0,1.298,0,.121,.131,.171);
  for (const i of count(11)) {
    const radius=.26+.42*(i%4)/3, a=i*2.39, x=radius*Math.cos(a), z=radius*Math.sin(a), y=1.86+.57*Math.sin(i*4.1)**2;
    vase.rod(m.walnut,[0,1.317,0],[x,y,z],.015);
    for (const j of [0,1,2]) {
      const pos=1-j*.154;
      vase.egg(m.shrub,x*pos,y-(y-1.3)*(1-pos),z*pos,.048,.063,.033,6);
    }
  }
  for(const x of [-1.5,1.5]) f.disc(m.opal,x,3.727,0,.063,.059,.063,12);
}

export function armchair({m}:Pick<Artyzen,'m'>, f:Frame) {
  for (const i of sides) {
    f.rod(m.walnut,[i*.355,.015,.331],[i*.339,.57,.284],.044);
    f.rod(m.walnut,[i*.355,.015,-.363],[i*.316,.703,-.248],.049);
    f.box(m.walnut,i*.345,.558,-.013,.066,.044,.69,.018);
    f.box(m.walnut,i*.349,.212,0,.046,.067,.628);
  }
  f.box(m.walnut,0,.287,0,.682,.042,.659);
  f.box(m.linen,0,.371,.02,.641,.157,.609,.063);
  f.add(m.linen,new THREE.BoxGeometry(.637,.451,.11).rotateX(-.141),0,.585,-.294);
  f.box(m.walnut,0,.652,-.346,.721,.092,.063,.027);
}

function rotunda({m}:Artyzen, f:Frame) {
  const r=3.895;
  // Folded bronze leaves, not a flat texture: alternate edge depth and
  // three lit horizontal registers around the hanging cage.
  for (const [low,hi] of [[0,3.12],[3.13,5.31],[5.32,7.21],[7.22,9.316]]) {
    const spans = low===0 ? [[-96,119]] : low<5 ? [[0,360]] : [[-237,57]];
    for (const [a,b] of spans) {
      const n=Math.ceil((b-a)/7.5);
      for(const i of count(n)) {
        const angle=(a+(i+.5)*(b-a)/n)*pi/180;
        const deg=angle*180/pi;
        if (low===0 && (deg>32&&deg<64 || deg< -34 && deg> -60)) continue;
        const panel=f.at(0,0,0,angle);
        const width=2*r*Math.tan((b-a)*pi/360/n);
        const lo=low===0?.829:low;
        panel.box(m.shadow,r+.019,(hi+lo)/2,0,.087,hi-lo,width+.014);
        panel.at(r-.082,(hi+lo)/2,0,.285).box(m.bronze,0,0,0,.046,hi-lo-.046,width+.008);
        panel.box(m.brass,r-.097,(hi+lo)/2,-width*.47,.19,hi-lo-.005,.037);
        if (low>0 || i%2===0) panel.box(m.amber,r-.196,(hi+lo)/2,-width*.464,.015,hi-lo-.055,.023);
        if(low===0) panel.box(m.stone,r+.008,.421,0,.122,.842,width+.013);
      }
      f.band(m.shadow,r-.232,r+.118,hi-.022,hi+.026,a,b,n);
    }
  }
  // Splayed sides of the south clerestory, above the closed wall.
  for(const s of sides) {
    const [x,z]=arc(0,0,r+.045,s<0?123:57,180,1)[0];
    const dx=s*2.369-x, dz=5.18-z-entryZ;
    f.at(x+dx/2,7.242,z+dz/2,Math.atan2(dz,dx)).box(m.white,0,0,0,Math.hypot(dx,dz),3.997,.112);
    f.box(m.trim,s*2.326,7.278,5.003-entryZ,.086,3.748,.147);
  }
  f.fill(m.white,-2.4,2.424,5.119,5.327,3.37,5.103-entryZ);
  f.disc(m.shadow,0,9.245,0,4.283,.122,4.283,48);
  for (const [a,b] of [[-21,25],[77,118]]) {
    f.band(m.stone,2.659,3.976,0,.415,a-5,b+5,17);
    f.band(m.navy,2.782,3.548,.413,.547,a,b,16);
    f.band(m.navy,3.384,3.58,.534,.86,a,b,16);
    const q=f.at(0,0,0,(a+b)*pi/360);
    armchair({m},q.at(1.647,0,.532,-pi/2));
    q.disc(m.walnut,2.126,.239,-.265,.117,.478,.137,14);
    q.disc(m.walnut,2.126,.496,-.265,.27,.049,.264,18);
    q.egg(m.shadow,2.126,.593,-.265,.069,.083,.069,8);
    for(const i of count(5)) q.egg(m.shrub,2.124+.067*Math.cos(2*i),.686,-.263+.08*Math.sin(2*i),.038,.064,.032,6);
  }
  // Restrained landscape in the frame above the seat.
  const art = f.at(3.441,1.973,.052,pi/2);
  art.box(m.walnut,0,0,0,2.418,1.027,.185);
  for(const [h,t,mat] of [[.252,.328,m.linen],[.005,.17,m.stone],[-.176,.195,m.teal],[-.342,.145,m.navy]] as const) {
    art.box(mat,0,h,.097,2.219,t,.017);
  }
  for (const i of count(13)) {
    const x=-1+i/6;
    art.rod(m.green,[x,.037*Math.sin(i*.73),.109],[x+.18,.045*Math.sin((i+1)*.73),.109],.017);
  }
  // Custom elongated oval lantern. The diffuser sits inside the ribs
  // and the lamp origin is below its southern pole, in free air.
  f.disc(m.shadow,0,8.476,0,.052,1.548,.052,12);
  f.disc(m.brass,0,7.657,0,.249,.269,.399,18);
  f.egg(m.opal,0,6.283,0,.717,1.372,.717,20);
  f.add(m.shadow,new THREE.SphereGeometry(1,20,7,0,2*pi,0,pi*.33).scale(.785,1.493,.785),0,6.283,0);
  for(const j of count(12)) {
    const angle=j*pi/6;
    const line=arc(0,0,1,-88,88,12).map(([x,y]):[number,number,number]=>[.764*x*Math.cos(angle),6.283+y*1.431,.764*x*Math.sin(angle)]);
    f.pipe(m.shadow,line,.014,14,5);
  }
  for(const h of [-.986,-.497,0,.497,.986]) {
    const radius=.765*Math.sqrt(1-(h/1.431)**2);
    f.add(m.shadow,new THREE.TorusGeometry(radius,.017,5,28).rotateX(pi/2),0,6.283+h,0);
  }
}

// L1 ground-floor mood shot in Artyzen's gallery. Both fittings sit on
// individual ribs of the concierge wall, clear of its upper and lower slots.
function deskFittings(room: Frame, brass: Members, patina: Members, glass: Members, opal: Members) {
  const onRib = (index: number) => room.at(0, 0, 0, ribAngle(...deskWall, index)).p;
  const mirror = onRib(34), light = onRib(46);
  const wall = roomRadius - .016 - .037 / 2;
  for (const y of [1.09, 2.44]) patina.strut(mirror(wall, y, 0), mirror(3.436, y, 0), .028, 4, .083);
  for (const y of [1.47, 2.19]) patina.strut(light(wall, y, 0), light(3.427, y, 0), .028, 4, .044);

  // Recess the smoky glass inside the folded brass rim. Reuse the hotel
  // mirror finish so this small fitting doesn't need a reflection pass.
  const rim = (d: number, r: number) => [
    ...arc(0, 1.04, r, 180, 360, 9), ...arc(0, 2.49, r, 0, 180, 9),
  ].map(([u, y]) => mirror(d, y, u));
  const back = rim(3.436, .231), edge = rim(3.4, .231);
  const lip = rim(3.387, .211), pane = rim(3.396, .201);
  for (const i of count(back.length)) {
    const j = (i + 1) % back.length;
    patina.triangle(mirror(3.436, 1.765, 0), back[j], back[i]);
    patina.quad(back[i], back[j], edge[j], edge[i]);
    brass.quad(edge[i], edge[j], lip[j], lip[i]);
    patina.quad(lip[i], lip[j], pane[j], pane[i]);
    glass.triangle(mirror(3.396, 1.765, 0), pane[i], pane[j]);
  }

  const section = (y: number) => arc(0, 0, .057, -90, 90, 8).map(([x, z]) => light(3.427 - x, y, z));
  const low = section(1.433), bottom = section(1.506), top = section(2.154), high = section(2.227);
  for (const i of count(8)) {
    const j = i + 1;
    brass.triangle(light(3.427, 1.433, 0), low[j], low[i]);
    brass.quad(low[i], low[j], bottom[j], bottom[i]);
    opal.quad(bottom[i], bottom[j], top[j], top[i]);
    brass.quad(top[i], top[j], high[j], high[i]);
    brass.triangle(light(3.427, 2.227, 0), high[i], high[j]);
  }
  patina.quad(low[8], low[0], high[0], high[8]);
}

// Form a shallow kick plate and ceiling return on the actual facets of
// each metal skin. The jambs interrupt the two arcs at different chords.
function portalMetal(f: Frame, brass: Members, patina: Members) {
  function returns(frame: Frame, r: number, a: number, b: number, n: number, from: number, to: number) {
    const points = arc(0, 0, 1, a, b, n);
    const outside = b < a;
    const section = (index: number, scale: number) => {
      const i = Math.min(n - 1, Math.floor(index)), t = index - i;
      const [x, z] = points[i], [u, v] = points[i + 1];
      const point = (offset: number, y: number) => {
        const d = r + (outside ? 1 : -1) * scale * offset;
        return frame.p((x + (u-x)*t)*d, y, (z + (v-z)*t)*d);
      };
      return [
        point(0, .026), point(.021, .041), point(.021, .105), point(0, .129),
        point(0, 2.923), point(.028, 2.945), point(.053, 2.982), point(.053, 3.025),
      ];
    };
    let atStart = !outside;
    let prev = section(from, outside ? 1 : 0);
    const extend = (index: number, scale = 1) => {
      const next = section(index, scale);
      for (const i of [0, 1, 2, 4, 5, 6]) {
        const finish = i === 2 || i === 5 ? brass : patina;
        // Use the raised corner for the diagonal of a taper. Otherwise
        // three vertices of one triangle would lie on the original wall.
        if (i === 2 ? atStart : !scale) finish.quad(next[i], next[i+1], prev[i+1], prev[i]);
        else finish.quad(prev[i], next[i], next[i+1], prev[i+1]);
      }
      prev = next;
      atStart = false;
    };
    if (!outside) extend(from + .1);
    for (let i = Math.floor(from) + 1; i < to; i++) extend(i);
    if (!outside) extend(to - .1);
    extend(to, outside ? 1 : 0);
  }
  const portal = f.at(...portalCenter);
  returns(portal, portalRadius, ...portalWalls[0], .04, 13);
  returns(portal, portalRadius, ...portalWalls[1], .57, 18);
  returns(f.at(drum.x, 0, drum.z), drum.r, 360, 0, drum.sides, 0, drum.sides);
}

export const qiantanArtyzenEntryDetails: ShanghaiSite = {
  key: 'qiantanArtyzenEntryDetails',
  ways: [],
  requires: [1203106016],
  build(lots, material, font) {
    const k = newBundHotel(lots, material, font, 'Artyzen New Bund 31 entry details');
    const p = k.g.group.position;
    p.set(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z));
    const brass = new Members(k.g, k.m.brass), patina = new Members(k.g, k.m.shadow);
    const glass = new Members(k.g, k.m.mirror), opal = new Members(k.g, k.m.opal);
    const f = k.frame(entryX, floor, entryZ);
    deskFittings(f.at(...deskRoom), brass, patina, glass, opal);
    portalMetal(f, brass, patina);
    for (const batch of [brass, patina, glass, opal]) batch.flush();
    return k.group();
  },
};
