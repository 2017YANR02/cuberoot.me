import { IcosahedronGeometry } from 'three';
import { front, length, localFace, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import {
  at, box, facing, library, lobby, north, pane, pi, platform, range, signs, type Jiayu,
} from './space-shanghai-bund-marina-centre-kit';

function forecourt(k: Jiayu) {
  const {map, m, slab, g} = k;
  // The adjoining B15, B13 and marina use exactly the same four junctions.
  // Keep the deck fascia 5 mm back from the stone quay rather than piling
  // another waterfront wall, another railing or more paving over it.
  const apron = [[520,58.2,66],[536,54.11,64],[559,49.92,64],[572,52.59,65],
    [579,57.49,68],[583,60,70]];
  const dry = apron.map(([x,,z])=>map(x,z));
  const edge: Plan = [...dry,map(578-.005,112),map(566-.005,137.2771),
    map(561.5169,136.4028),map(557.64,126.4955),map(526.196,130.5117),map(523.6658,113.4124)];
  slab(m.pavers,edge,.079,platform);
  for (let i=0;i<apron.length-1;i++) {
    const [x,z] = apron[i], [x1,z1] = apron[i+1];
    const a = at(map(x,z),.21), b = at(map(x1,z1),.21);
    const c = at(dry[i],platform), d = at(dry[i+1],platform);
    m.pavers.quad(a,c,d,b);
    m.granite.quad(a,b,at(map(x1,z1),.063),at(map(x,z),.063));
    const rim = (t: number) => at(map(x+t*(x1-x),z+t*(z1-z)),.195);
    m.granite.strut(rim(i===0 ? .013 : 0),rim(i===apron.length-2 ? .962 : 1),.224,4,.051);
  }
  for (const [x,z,angle] of [[-15.24,10.65,.064],[10.25,5.557,-.227],[-25.18,-7.68,.989]]) {
    const f = localFace(x,z,angle);
    const short = z<0, w = short ? 3.17 : 4.315, d = short ? 1.202 : 2.177;
    const rim = roundedPlan(f,w,d,2.85,22);
    slab(m.granite,rim,platform-.055,platform+.431);
    slab(m.hedge,roundedPlan(f,w-.207,d-.176,2.85,22),platform+.427,platform+.671);
    for (const i of range(rim.length)) {
      const a = rim[i], b = rim[(i+1)%rim.length];
      const face = front(a,b), width = length(a,b);
      box(m.walnut,0,platform+.413,.206,width+.026,.127,.515,face);
      if (i%2===0) box(m.lamp,0,platform+.227,.006,width*.63,.028,.026,face);
    }
    for (const [j,s] of [-1,1].entries()) {
      if (short && j) continue;
      const u = short ? 0 : 1.695*s;
      const h = platform+3.716+j*.622;
      m.mahogany.strut(f(u,platform+.59),f(u+.18,h),.164,7);
      for (let i=0;i<7;i++) {
        const a = i*2.395+j*.634;
        const t = u+1.155*Math.sin(a), v = .899*Math.cos(a);
        const y = h+.991-.128*i;
        m.mahogany.strut(f(u+.116,h-1.169),f(t,y,v),.073,5);
        const geo = new IcosahedronGeometry(1,0).scale(1.238,.985+.157*(i%3),1.25).rotateY(a);
        g.add(geo,(i%3===0?m.pine:m.hedge).material,f(t,y+.392,v));
      }
    }
  }
  // Recessed lights and joints lead from the glass break to the columns.
  for (const s of signs) {
    box(m.granite,3.35*s,platform+.004,6,.159,.014,18.68);
    for (const j of range(5)) {
      const z = 1.21+j*3.28;
      box(m.steel,s*3.35,platform+.016,z,.18,.017,.293);
      box(m.lamp,s*3.35,platform+.028,z,.094,.014,.202);
    }
  }
}

// A glazed wall with one genuine opening. Door leaves slide behind the
// sidelights. The lintel and panels above remain continuous across it.
function entry(k: Jiayu, f: Face, a: number, b: number, opening: number, shop = false) {
  const {m} = k;
  const head = lobby+(shop ? 2.582 : 3.563), top = library-.341;
  const r = opening/2;
  for (const [l,h] of [[a,-r],[r,b]]) {
    pane(m.glass,f,l,h,lobby,top);
    const n = Math.max(1,Math.round((h-l)/1.64));
    for (const i of range(n+1)) {
      const x = l+(h-l)*i/n;
      m.steel.strut(f(x,lobby,.017),f(x,top,.017),.078,4,.111);
    }
    box(m.steel,(l+h)/2,lobby+.067,0,h-l,.134,.118,f);
  }
  pane(m.glass,f,-r,r,head,top);
  for (const y of [head,lobby+5.82]) box(m.steel,(a+b)/2,y,0,b-a,.093,.125,f);
  for (const s of signs) {
    const x = s*(r+.457);
    pane(m.glass,f,x-.401,x+.401,lobby+.013,head-.049,.14);
    box(m.silver,s*(r+.052),(lobby+head)/2,.138,.069,head-lobby,.111,f);
    box(m.silver,s*(r+.224),lobby+1.255,.311,.036,1.531,.047,f);
    for (const y of [.565,1.928]) box(m.silver,s*(r+.224),lobby+y,.233,.044,.042,.16,f);
  }
  box(m.frame,0,head+.116,.033,2*r+.683,.211,.453,f);
  box(m.lamp,0,head+.013,.255,2*r+.137,.044,.039,f);
}

function bookstoreSign(k: Jiayu, f: Face) {
  const {m,name} = k;
  const x = -4.713, y = lobby+6.789;
  box(m.frame,x,y-1.664,.034,1.209,4.892,.094,f);
  for (const [i,c] of ['建','投','书','局'].entries()) {
    const y0 = y-i*.994;
    if (c!=='书') name(f,c,[x,y0,.093],.954,.781,.043);
    else {
      // The city font lacks this one character. Fabricate its strokes as
      // metal channels, keeping the original four-character vertical sign.
      box(m.sign,x-.025,y0+.194,.113,.495,.054,.046,f);
      box(m.sign,x+.196,y0+.096,.113,.054,.211,.045,f);
      box(m.sign,x,y0-.015,.113,.737,.054,.046,f);
      box(m.sign,x+.342,y0-.159,.113,.055,.301,.046,f);
      m.sign.strut(f(x+.345,y0-.30,.113),f(x+.243,y0-.271,.113),.05);
      box(m.sign,x-.065,y0,.119,.057,.762,.047,f);
      m.sign.strut(f(x+.117,y0+.385,.113),f(x+.24,y0+.289,.113),.052);
    }
  }
  box(m.crimson,x,lobby+3.052,.1,.485,.491,.057,f);
  for (const s of [-1,0,1]) box(m.white,x+s*.123,lobby+3.063,.131,.061,.317,.029,f);
  const east = localFace(k.shell[10][0],north+1.219,-pi/2);
  box(m.frame,0,y-1.619,.059,.602,3.837,.109,east);
  for (const [i,c] of [...'JICBOOKS'].entries()) {
    name(east,c,[0,y+.021-.441*i-(i>=3 ? .211 : 0),.132],.311,.327,.034);
  }
}

function arcade(k: Jiayu) {
  const {shell, m, slab, cylinder} = k;
  const base: Plan = [[-17.85,-3.96],[14.91,-3.96],...shell.slice(6)];
  slab(m.marble,base,platform-.084,lobby);
  const face = localFace(0,-3.96,0);
  entry(k,face,-17.85,14.91,3.33);
  const n = localFace(0,north,pi), door = localFace(17.637,north,pi);
  entry(k,n,-10.7,15.68,3.541);
  entry(k,door,17.637-shell[10][0],4.191,2.011,true);
  bookstoreSign(k,door);
  const cap = library-.326;
  for (const [x,w] of [[11.987,2.755],[-19.02,6.718]]) {
    box(m.granite,x,(lobby+cap)/2,north+.134,w,cap-lobby,.314);
    for (let j=0;j<Math.round(w/.554);j++) {
      const t = x-w/2+.313+j*.548;
      box(m.steel,t,(lobby+cap)/2,north-.043,.034,cap-lobby,.074);
    }
  }
  // Only the bays with a shop or a public interior use transparent glass.
  for (const [i,a] of base.entries()) {
    if (i===0 || i===6) continue;
    const b = base[(i+1)%base.length], f = front(b,a), w = length(a,b);
    const count = Math.max(1,Math.round(w/1.624));
    const inset = i===2 || i===4 || i===9 || i===11;
    pane(inset?m.granite:m.glass,f,-w/2,w/2,lobby,cap,0,i*19,i*19+count,0,2);
    for (const j of range(count)) {
      const u = w*(j/count-.5);
      m.steel.strut(f(u,lobby,.037),f(u,cap,.037),.085,4,.149);
    }
    for (const y of [lobby+.122,lobby+2.65,lobby+5.82,cap-.037])
      box(m.steel,0,y,.024,w,.096,.142,f);
  }

  for (const [x,z] of [[-16.7,-1.31],[-5.94,-1.31],[5.727,-2.21],[13.79,-2.26],
    [-16.94,-12.921],[-20.115,-22.171],[-22.482,-32.02],[11.771,-32.132]]) {
    cylinder(m.granite,x,(cap+platform)/2,z,.594,cap-platform,.594,16);
    for (const y of [lobby+.117,lobby+2.633,cap-.101]) cylinder(m.steel,x,y,z,.611,.075,.612,16);
  }
  box(m.steel,-5.27,cap-.062,-1.541,27.48,.139,4.246);
  box(m.frame,-5.26,cap-.148,.562,27.477,.128,.223);
  box(m.lamp,-5.26,cap-.176,.675,27.484,.048,.034);
  for (let j=0;j<14;j++) {
    box(m.lamp,-17.5+j*1.884,cap-.148,-1.528,.232,.044,.226);
  }
  for (const s of signs) {
    box(m.steel,s*4.365,cap-.984,north-1.188,.144,.198,2.739);
    m.steel.strut([s*4.365,cap-.92,north-2.447],[s*4.365,cap-.158,north],.061);
  }
  box(m.glass,0,cap-.904,north-1.255,9.718,.045,2.695);
  box(m.frame,0,cap-1.01,north-2.607,9.764,.199,.117);
}

function lifts(k: Jiayu) {
  const {m,name} = k;
  const cap = library-.34;
  for (const s of signs) {
    const f = localFace(3.165*s,-23.15,s*pi/2);
    box(m.marble,0,(cap+lobby)/2,-3.207,12.868,cap-lobby,6.409,f);
    box(m.granite,0,lobby+.175,.026,12.887,.345,.072,f);
    box(m.walnut,0,lobby+4.8,.019,12.868,1.305,.097,f);
    for (const y of [4.05,5.542]) box(m.lamp,0,lobby+y,.033,12.866,.053,.128,f);
    for (const j of [-1,0,1]) {
      const u = j*3.605;
      box(m.frame,u,lobby+1.413,.11,2.406,2.87,.239,f);
      for (const d of signs) box(m.steel,u+d*.55,lobby+1.391,.233,1.079,2.744,.055,f);
      box(m.dark,u,lobby+3.133,.098,.648,.332,.068,f);
      m.brass.strut(f(u-.114,lobby+3.087,.139),f(u,lobby+3.208,.139),.033);
      m.brass.strut(f(u+.114,lobby+3.087,.139),f(u,lobby+3.208,.139),.033);
      box(m.granite,u+1.325,lobby+1.297,.102,.151,.367,.066,f);
      box(m.lamp,u+1.325,lobby+1.316,.149,.066,.066,.028,f);
    }
    for (const t of [1.42,2.519]) {
      box(m.granite,s*t,lobby+.004,-23.36,.082,.012,17.349);
      box(m.lamp,s*t,cap-.031,-23.36,.075,.063,16.288);
    }
  }
  // The office desk and armchairs frame an unobstructed axial crossing.
  box(m.granite,-6.418,lobby+.499,-12.69,6.499,.991,1.26);
  box(m.brass,-6.418,lobby+.17,-12.062,6.484,.106,.061);
  box(m.marble,-6.418,lobby+1.02,-12.69,6.688,.119,1.361);
  for (const x of [-8.104,-4.896]) {
    box(m.dark,x,lobby+1.337,-12.685,.721,.471,.063);
    box(m.steel,x,lobby+1.167,-12.685,.067,.255,.074);
  }
  name(facing,'JIC',[-6.41,lobby+3.588,-16.624],2.745,1.06,.104,m.brass);
  for (const s of signs) {
    const x = 7.943+s*1.993;
    box(m.walnut,x,lobby+.201,-10.227,1.402,.34,2.502);
    box(m.cloth,x,lobby+.469,-10.227,1.357,.193,2.477);
    box(m.cloth,x+s*.562,lobby+.734,-10.227,.311,.582,2.511);
    for (const t of signs) box(m.cloth,x,lobby+.623,-10.227+t*1.148,1.31,.419,.212);
  }
  box(m.brass,7.943,lobby+.285,-10.227,.901,.429,1.382);
  box(m.marble,7.943,lobby+.553,-10.227,1.318,.093,1.824);
  for (const z of [-9.77,-32.441]) {
    for (let i=0;i<3;i++) {
      const x = (i-1)*2.236;
      const y = cap-.726-i*.388;
      m.brass.strut([x,y,z],[x,cap,z],.036);
      for (const s of signs) {
        box(m.brass,x+s*.758,y,z,.036,.096,2.994);
        box(m.lamp,x,y,z+s*1.459,1.494,.067,.067);
        box(m.lamp,x+s*.735,y-.05,z,.041,.059,2.906);
      }
    }
  }
}

// The stone lift surrounds double as a backdrop to the two seating bays.
// Keep the reception counter off the arrival axis and the clear cross-aisle.
function lounge(k: Jiayu) {
  const {m, cylinder} = k;
  for (const s of signs) {
    const x = 6.373*s;
    box(m.granite,x,lobby+.168,-16.682,6.421,.342,.099);
    for (const d of signs) {
      box(m.brass,x+d*3.037,lobby+4.095,-16.668,.041,8.201,.106);
      box(m.lamp,x+d*3.066,lobby+3.639,-16.618,.024,6.716,.031);
    }
    box(m.steel,s*1.778,lobby+2.316,-3.775,.116,4.624,.176);
    box(m.lamp,s*1.775,lobby+2.332,-3.657,.049,4.646,.079);
  }
  box(m.steel,0,lobby+4.612,-3.772,3.665,.155,.186);
  box(m.lamp,0,lobby+4.654,-3.661,3.599,.053,.083);
  // Brass ribs vary in length over an inset panel, continuing the
  // anodised fins of the entrance without introducing an extra sign.
  box(m.granite,6.372,lobby+3.665,-16.622,4.214,4.475,.171);
  for (const j of range(29)) {
    const a = (j-14)/14;
    const h = 1.944+Math.cos(2.64*a)*.872+.486*Math.sin(6.4*a);
    const centre = lobby+3.654+.253*Math.sin(8.53*a);
    const mat = j%4===1 ? m.steel : m.brass;
    mat.strut([6.373+a*1.739,centre-h/2,-16.496],[6.373+a*1.739,centre+h/2,-16.496],.066);
  }
  for (const t of signs) {
    box(m.lamp,6.373,lobby+3.655+t*2.223,-16.508,4.163,.033,.069);
    box(m.brass,6.373+t*2.089,lobby+3.655,-16.525,.038,4.458,.039);
    const x = -14.17+t*1.339;
    box(m.walnut,x,lobby+.212,-8.25,1.154,.337,2.379);
    box(m.cloth,x,lobby+.445,-8.25,1.176,.175,2.403);
    box(m.hide,x+.47*t,lobby+.723,-8.25,.264,.561,2.39);
    for (const d of signs) box(m.hide,x,lobby+.624,-8.25+d*1.136,1.16,.385,.189);
  }
  box(m.granite,-14.17,lobby+.241,-8.25,.796,.478,1.048);
  box(m.marble,-14.17,lobby+.472,-8.25,1.078,.067,1.307);
  for (const [x,z] of [[-11.002,-13.385],[-16.024,-5.619],[9.442,-15.574],[10.582,-31.428]]) {
    cylinder(m.granite,x,lobby+.351,z,.297,.702,.462,11);
    cylinder(m.brass,x,lobby+.674,z,.451,.052,.473,11);
    cylinder(m.dark,x,lobby+.702,z,.412,.021,.409,11);
    for (const i of range(16)) {
      const a = i*2.399, u = Math.cos(a), v = Math.sin(a);
      const h = lobby+1.11+.086*(i%7), r = .584-.21*Math.cos(i*.728);
      const d = .126+.021*(i%3);
      const leaf = i%4===0 ? m.pine : m.hedge;
      leaf.quad([x+.19*u,lobby+.698,z+.19*v],[x+.5*r*u+d*v,h,z+.5*r*v-d*u],
        [x+r*u,h+.229,z+r*v],[x+.5*r*u-d*v,h,z+.5*r*v+d*u]);
    }
  }
}

export function arrival(k: Jiayu) {
  forecourt(k);
  arcade(k);
  lifts(k);
  lounge(k);
}
