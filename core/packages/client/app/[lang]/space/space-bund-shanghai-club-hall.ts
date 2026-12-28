import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { arc, arch, hallFloor, landing, pair, pi, rect, seq, shift, street, type Club } from './space-bund-shanghai-club-kit';

const first = -10.83, interval = 5.212, last = first-interval*3;
const centre = (first+last)/2, span = first-last, depth = span+5.981;
const half = 3.521, balcony = 8.298;
const floor = (y: number): Face => (u,v,h=0) => [u,y+h,-v];

// The carpet rises on a second, separate flight *inside* the street doors.
// Only the axial hall seen from the entrance is included, not the tower lobby.
function staircase(k: Club) {
  const { m, box, beam } = k;
  const count = 15, tread = .312, step = (hallFloor-landing)/count;
  const start = -3.461, end = start-tread*count;
  for (const i of seq(count)) {
    const y = landing+(i+1)*step, z = start-tread*i;
    box(street,0,y-step*.504,z-.161,3.502,step*1.11,.339,m.marble);
    box(street,0,y-step*.495+.019,z-.142,2.192,step*1.107,.337,m.ruby);
    box(street,0,y+.033,z-.277,2.266,.022,.021,m.gilt);
    for (const s of pair) {
      k.skin(floor(y+.038),rect(s*.968,.059,-z-.021,-z+.284),0,m.gilt);
      k.gem(street,s*.826,y-.059,z+.031,.112,.085,.024,m.gilt);
    }
  }
  box(street,0,.625,-2.973,3.504,.756,1.042,m.marble);
  for (const s of pair) {
    const x = s*1.561;
    box(street,s*2.081,4.089,-5.671,.649,7.557,6.456,m.marble);
    box(street,x,1.447,start-.124,.279,.919,.314,m.marble);
    box(street,x,1.945,start-.124,.331,.109,.358,m.plaster);
    k.gem(street,x,2.101,start-.124,.194,.217,.194,m.gilt);
    beam(street,[x,landing+.992,start],[x,hallFloor+.992,end],.084,m.oak,.108);
    for (const i of seq(count)) {
      const y = landing+(i+.5)*step, z = start-(i+.5)*tread;
      box(street,x,y+.523,z,.045,.946,.044,m.bronze);
      box(street,x,y+.458,z,.082,.202,.079,m.gilt);
    }
    for (const [z,centre] of [[-4.387,-4.062],[-6.91,-7.296]]) {
      const sconces = localFace(s*1.724,centre,s*pi/2);
      const u = s*(z-centre), y = 3.478+(start-z)*step/tread;
      k.skin(sconces,rect(0,3.234,.31,7.365),0,m.marble,[],{ x:u,y,span:.94,reach:-.784 });
      box(sconces,u,y,.017,.264,.663,.116,m.bronze);
      box(sconces,u,y,.164,.196,.439,.212,m.light);
      for (const d of pair) box(sconces,u,y+d*.221,.142,.249,.046,.301,m.bronze);
    }
    box(street,s*1.609,4.091,-2.6,.209,6.344,.323,m.oak);
    beam(street,[1.689*s,1.265,start],[1.689*s,3.725,end],.082,m.plaster);
  }
  box(street,0,7.472,-5.624,4.436,.332,6.612,m.plaster);
  box(street,0,3.311,-8.808,4.481,.304,1.684,m.marble);
  const fanlight = localFace(0,-2.61,pi);
  const light = arch(0,1.511,3.561,4.098,1.511,22);
  k.skin(fanlight,rect(0,3.691,3.504,7.335),0,m.plaster,[light]);
  k.skin(fanlight,light,-.02,m.opal);
  for (const i of [-1,0,1]) {
    const x=i*.753, top=4.098+Math.sqrt(1.511**2-x*x);
    k.strip(fanlight,x,(top+3.544)/2,.048,.091,top-3.544,.066,m.oak,true);
  }
  k.strip(fanlight,0,4.574,.052,2.868,.079,.069,m.oak,false);
  const vestibule = shift(street,0,-8.772);
  k.slab(vestibule,rect(0,13.712,3.09,14.277),0,-.221,m.plaster,[arch(0,1.886,3.422,5.717,1.41)]);
  const upper = localFace(0,-8.993,pi);
  k.fillet(upper,arc(0,5.717,1.961,1.491),.121,.176,.189,m.marble);
  box(upper,0,11.236,.061,7.119,.116,.221,m.marble);
  for (const s of pair) {
    k.skin(upper,rect(s*1.887,.678,11.301,13.971),.024,m.base);
    k.skin(upper,rect(s*1.887,.543,11.319,13.937),.032,m.marble);
    for (const i of seq(4)) k.gem(upper,s*1.887,11.613+i*.638,.067,.203,.426,.121,m.base);
    k.skin(upper,rect(s*2.411,2.06,8.237,11.179),.015,m.plaster,[],
      { x:s*2.468,y:9.892,span:1.128,reach:-.613 });
    box(upper,s*2.468,9.857,.129,.184,.374,.231,m.bronze);
    box(upper,s*2.468,10.041,.22,.198,.247,.193,m.light);
  }
}

// Eight pairs carry the two-storey hall. Turn the four end pairs across
// the nave to receive the shorter gallery at either end of the barrel.
// https://www.thepaper.cn/newsDetail_forward_27736433
function tuscanPair(k: Club, side: number, i: number) {
  const { m, box, turn, skin } = k;
  const end = i===0 || i===3, gap=.451, y=hallFloor, z=first-interval*i;
  const at = localFace(side*(end ? half-gap:half),z,end ? 0:pi/2);
  box(at,0,y+.108,0,2.026,.236,1.144,m.tile);
  box(at,0,y+.752,0,1.932,1.092,1.053,m.marble);
  box(at,0,y+1.313,0,2.04,.142,1.14,m.plaster);
  box(at,0,11.241,0,1.931,.145,1.069,m.marble);
  box(at,0,11.392,0,2.044,.182,1.211,m.plaster);
  for (const s of pair) {
    const broad: Face = (x,y,d=0) => at(s*x,y,s*(.5265+d));
    const narrow: Face = (x,y,d=0) => at(s*(.966+d),y,-s*x);
    for (const f of [broad,narrow]) {
      const w = f===broad ? 1.673:.822;
      skin(f,rect(0,w,3.793,4.623),.014,m.plaster);
      skin(f,rect(0,w-.119,3.861,4.556),.03,m.marble);
    }
    const x = s*gap;
    turn(at,x,0,[[.444,4.824],[.409,4.924],[.351,5.031],[.323,5.128],
      [.274,10.644],[.347,10.717],[.396,11.089],[.442,11.182]],m.marble,10);
    k.round(at,x,0,4.928,5.025,.421,m.gilt,.372,10);
  }
}

// Inward bow of each iron gallery and its projecting stone fascia use one
// analytical face. The oval guards follow that curve into the end posts.
function gallery(k: Club, face: Face, width: number, side: boolean) {
  const { m, box, fillet } = k;
  const y = balcony, r = width/2, railWidth=width-(side ? 1.22:2.102);
  const f: Face = (x,y,z=0) => face(x,y,z+.578*(1-(x*2/railWidth)**2)-.074);
  for (const [h,lo,hi,z] of [[1.972,y-.349,y-.082,.038],[.341,y-.094,y+.04,.073],
    [.104,y+.126,y+.187,.027],[.112,y+.991,y+1.068,.028]]) {
    const mat = lo>y ? m.iron:m.marble;
    const row = (v:number,d:number) => seq(8).map(i=>f(railWidth*(i/7-.5),v,d));
    ribbon(k.g,row(hi,z),row(lo,z),mat);
    ribbon(k.g,row(hi,z-h),row(hi,z),mat);
    ribbon(k.g,row(lo,z),row(lo,z-h),mat);
  }
  const n = side ? 6:7;
  for (const i of seq(n)) {
    const u = ((i+.5)/n-.5)*railWidth;
    fillet(f,arc(u,y+.581,railWidth/n*.403,.402,12,0,2*pi),.02,.037,0,m.iron);
    if (i===0) continue;
    const x = railWidth*(i/n-.5);
    box(f,x,y+.536,.01,.036,1.046,.041,m.iron);
    k.gem(f,x,y+.604,.046,.094,.159,.079,m.gilt);
  }
  const h = 11.469, rise = side ? 1.896:2.273, radius = r-(side ? .762:1.179);
  const curve = arc(0,h,radius,rise,14);
  const spandrel: Plan = [...curve,[-r,h],[-r,14.048],[r,14.048],[r,h]];
  k.slab(face,spandrel,.147,-.269,m.plaster);
  fillet(face,arc(0,h,radius+.103,rise+.09,14),.234,.141,.178,m.marble);
  fillet(face,arc(0,h,radius+.174,rise+.173,14),.158,.051,0,m.marble);
  box(face,0,14.153,.061,width,.21,.348,m.marble);
  box(face,0,14.294,.093,width,.072,.382,m.plaster);
}

function chandelier(k: Club, z: number) {
  const { m, beam, gem, turn, round } = k;
  const f = shift(street,0,z);
  round(f,0,0,10.112,15.496,.036,m.gilt);
  turn(f,0,0,[[.075,9.893],[.26,10.014],[.323,10.144],[.172,10.264],
    [.11,10.795],[.238,11.084],[.182,11.336],[.049,11.817]],m.gilt,12);
  for (const i of seq(12)) {
    const a = i*pi/6, x = Math.cos(a), d = Math.sin(a);
    for (const t of [1,.632]) {
      const y = 10.057+(1-t)*2.102;
      beam(f,[0,y,0],[x*t*.785,y+.157,d*t*.785],.027,m.gilt);
      beam(f,[x*t*.785,y+.157,d*t*.785],[x*t,y+.552,d*t],.026,m.gilt);
      gem(f,x*t,y+.673,d*t,.094,.272,.094,m.light);
      gem(f,x*t*.766,y-.034,d*t*.766,.115,.397,.115,m.opal);
      gem(f,x*t*.481,y-.018,d*t*.481,.093,.259,.093,m.light);
      gem(f,x*t*.877,y+.239,d*t*.877,.109,.386,.109,m.opal);
      const next = a+pi/6;
      beam(f,[x*t,y+.55,d*t],[Math.cos(next)*t,y+.55,Math.sin(next)*t],.016,m.gilt);
      gem(f,Math.cos(a+pi/12)*t*.967,y+.377,Math.sin(a+pi/12)*t*.967,.102,.359,.102,m.light);
    }
  }
  gem(f,0,9.824,0,.204,.276,.204,m.light);
}

function ceiling(k: Club) {
  const { m, g } = k;
  const curve = arc(0,13.789,half-.108,1.668,18);
  const shell = (z:number) => curve.map(([x,y])=>street(x,y,z));
  ribbon(g,shell(last-.015),shell(first+.015),m.opal);
  for (const i of seq(11)) {
    const z=first-i*span/10, rib=i%5===0;
    k.fillet(shift(street,0,z),curve,rib?.107:.032,rib?.214:.067,rib?.214:0,m.plaster);
  }
  for (const [x,y] of curve) g.beam([x,y-.027,first-.185],[x,y-.027,last+.185],.052,m.marble);
  for (const s of pair) {
    k.box(street,5.04*s,14.223,centre,3.343,.319,depth,m.plaster);
    k.box(street,0,14.225,centre+s*(span/2+1.231),7.317,.307,2.898,m.marble);
  }
  for (const z of [first,last]) {
    const f = localFace(0,z,z===first ? pi:0);
    k.skin(f,arc(0,13.996,half,1.54,18),.002,m.plaster);
    k.fillet(f,arc(0,14.073,half-.227,1.28,18),.136,.147,.174,m.marble);
  }
  for (const z of [first-span/4,last+span/4]) chandelier(k,z);
}

function palm(k: Club, x: number) {
  const { m, g } = k;
  const z=-9.704, y=hallFloor;
  k.turn(street,x,z,[[.219,y],[.244,y+.098],[.322,y+.641],[.344,y+.67],[.31,y+.701]],m.bronze,9);
  k.round(street,x,z,y+.659,y+2.149,.068,m.oak,.039,7);
  k.round(street,x,z,y+.676,y+.688,.307,m.tile,.308,9);
  // Curved blades radiate above the risers. Keep the floor clear between
  // the pots and the paired marble plinths on either side of the door.
  for (const i of seq(29)) {
    const a=i*2.399963+x, reach=.219+.584*i/28, lift=1.113-reach*1.737;
    const tip=(t:number,d:number)=>street(x+Math.cos(a)*d+Math.sin(a)*t*reach,
      y+2.114+t*lift+1.311*t*(1-t),z+Math.cos(a)*t*reach-Math.sin(a)*d);
    const row=(s:number)=>[tip(0,s*.016),tip(.57,s*.097),tip(1,s*.005)];
    ribbon(g,row(-1),row(1),m.leaf);
  }
}

function furnishings(k: Club) {
  const { m, g, box, gem } = k;
  const f = shift(street,0,centre);
  const y = hallFloor;
  k.round(f,0,0,y+.876,y+.965,.91,m.oak,.91,24);
  k.round(f,0,0,y+.847,y+.897,.894,m.gilt,.894,24);
  k.turn(f,0,0,[[.222,y-.004],[.141,y+.214],[.119,y+.643],[.211,y+.838],[.356,y+.884]],m.oak,10);
  for (const i of seq(4)) {
    const a = i*pi/2+.785, x=Math.cos(a), d=Math.sin(a);
    k.beam(f,[x*.532,y+.02,d*.532],[x*.071,y+.618,d*.071],.083,m.oak);
  }
  k.turn(f,0,0,[[.251,y+.962],[.254,y+.994],[.162,y+1.091],[.292,y+1.22],
    [.344,y+1.369],[.328,y+1.464]],m.bronze,14);
  k.round(f,0,0,y+1.42,y+1.459,.353,m.gilt,.35,12);
  for (const i of seq(17)) {
    const a=i*2.4, r=.417*Math.sqrt(i/17), h=y+2.664-1.547*r+.145*Math.cos(a*3);
    const x=r*Math.cos(a), z=r*Math.sin(a);
    g.beam(f(.43*x,y+1.392,.43*z),f(x,h,z),.022,m.leaf);
    gem(f,x*.93,h-.071,z*.93,.113,.319,.107,i%4 ? m.ruby:m.marble);
    gem(f,.271*Math.cos(a),y+1.54+.111*Math.sin(a*2),.271*Math.sin(a),.239,.409,.237,m.leaf);
  }
  for (const sign of pair) {
    palm(k,sign*2.856);
    for (const dz of [-interval,interval]) {
      const chair = localFace(sign*3.41,centre+dz,sign*1.256);
      box(chair,0,y+.104,0,.777,.214,.76,m.oak);
      box(chair,0,y+.286,0,.887,.269,.863,m.reveal);
      box(chair,0,y+.449,.096,.741,.139,.695,m.base);
      box(chair,0,y+.809,-.318,.837,.826,.19,m.reveal);
      box(chair,0,y+.859,-.22,.719,.609,.132,m.base);
      for (const s of pair) {
        box(chair,s*.389,y+.536,0,.17,.308,.872,m.reveal);
        box(chair,s*.389,y+.676,.047,.19,.063,.813,m.marble);
      }
      box(chair,0,y+.022,.361,1.466,.041,2.168,m.ruby);
      box(chair,0,y+.051,.361,1.293,.019,1.991,m.base);
      const lamp = shift(street,sign*3.809,centre+dz+Math.sign(dz)*.807);
      k.turn(lamp,0,0,[[.197,y],[.187,y+.048],[.031,y+.131],[.018,y+1.414]],m.bronze,7);
      k.round(lamp,0,0,y+1.16,y+1.432,.232,m.light,.163,9);
    }
  }
}

export function lobby(k: Club) {
  const { m, box, skin } = k;
  staircase(k);
  box(street,0,hallFloor-.127,centre-.356,13.382,.254,depth,m.marble);
  const stone = floor(hallFloor+.008);
  for (const i of seq(23)) {
    for (const s of pair) {
      if (i<15) skin(stone,rect(s*2.295,.449,9.2+i*1.338,9.651+i*1.338),0,m.tile);
      for (let j=0; j<3; j++) {
        const x=s*(4.44+.893*j), y=8.989+i*.893;
        skin(stone,[[x+.442,y],[x,y+.442],[x-.442,y],[x,y-.442]],.002,m.tile);
      }
    }
  }
  for (const d of [-first+1.27,-last-1.27]) {
    skin(stone,rect(0,.512,d-.256,d+.256),.006,m.tile);
    for (const s of pair) {
      skin(stone,rect(0,5.895,d+s*1.207-.092,d+s*1.207+.092),.006,m.tile);
      for (const p of pair) skin(stone,rect(.489*s,.428,d+p*.497-.214,d+p*.497+.214),.006,m.tile);
    }
  }
  for (const s of pair) {
    for (const x of [3.061,3.32,3.923]) skin(stone,rect(s*x,.118,8.533,3.005-last),.006,m.tile);
    for (const i of seq(4)) tuscanPair(k,s,i);
    const side = localFace(s*6.576,centre,s*pi/2);
    // Open the middle pair to the Long Bar and the north-east pair to
    // the lift lobby. Keep the original arches, stone stops and lights.
    const passage = s < 0 ? 0:interval;
    const edge = (depth+.043)/2, left = passage-1.045, right = passage+1.045;
    k.slab(side,[[-edge,2.985],[left,2.985],[left,6.106],[right,6.106],
      [right,2.985],[edge,2.985],[edge,14.723],[-edge,14.723]],.1235,-.1235,m.plaster);
    for (const [a,b] of [[-depth/2,left],[right,depth/2]]) {
      box(side,(a+b)/2,4.013,.142,b-a,1.061,.185,m.oak);
      box(side,(a+b)/2,4.571,.152,b-a,.096,.269,m.bronze);
    }
    box(side,0,11.109,.171,depth,.147,.269,m.marble);
    box(side,0,8.062,1.431,depth,.302,2.911,m.marble);
    for (const dz of [-interval,0,interval]) {
      const z = centre+dz, f = localFace(s*half,z,s*pi/2);
      gallery(k,f,interval,true);
      const door = shift(side,dz);
      if (dz===passage) skin(door,arc(0,6.106,1.132,1.01),.266,m.oak);
      else {
        skin(door,arch(0,1.132,hallFloor,6.106,1.01),.266,m.oak);
        for (const d of pair) box(door,d*.501,5.009,.289,.876,2.827,.055,m.tile);
      }
      box(door,0,6.195,.298,2.29,.128,.118,m.gilt);
      k.fillet(door,arc(0,6.106,1.178,1.059),.317,.116,.198,m.marble);
      for (const d of pair) {
        const spot = d*1.614;
        skin(door,rect(d*1.811,1.506,4.609,7.799),.149,m.plaster,[],
          { x:spot,y:6.243,span:.944,reach:-.639 });
        k.strip(door,d*1.173,4.8,.312,.122,2.689,.162,m.marble,true);
        box(door,spot,5.997,.262,.169,.368,.285,m.bronze);
        box(door,spot,6.287,.334,.193,.299,.177,m.light);
      }
    }
  }
  const rear = shift(street,0,last-3.024);
  // Western gallery to Peacock Alley, through the northern leaf.
  k.slab(rear,[[-6.6705,3.225],[1.087,3.225],[1.087,6.298],[3.017,6.298],
    [3.017,3.225],[6.6705,3.225],[6.6705,14.749],[-6.6705,14.749]],.011,-.235,m.plaster);
  for (const s of pair) {
    const door = shift(rear,s*2.052);
    if (s>0) {
      skin(door,arc(0,6.298,1.079,.799),.026,m.oak);
      box(door,0,6.294,.077,2.096,.096,.159,m.oak);
    } else {
      skin(door,arch(0,1.079,hallFloor,6.298,.799),.026,m.oak);
      box(door,0,4.899,.064,1.866,2.72,.069,m.lit);
      box(door,0,4.891,.113,.084,2.664,.109,m.oak);
      for (const y of [4.212,5.791]) box(door,0,y,.221,1.864,.072,.086,m.oak);
    }
    box(door,0,9.615,.056,1.684,2.701,.182,m.oak);
    box(door,0,9.692,.163,1.536,2.426,.082,m.pane);
    for (const y of [9.034,10.365]) box(door,0,y,.221,1.541,.072,.086,m.oak);
    box(door,0,9.659,.224,.097,2.502,.113,m.oak);
    box(door,0,11.039,.147,2.035,.178,.249,m.marble);
    for (const d of pair) k.strip(door,d*1.164,5.338,.184,.183,3.686,.179,m.marble,true);
    skin(rear,rect(s*.47,.933,hallFloor,7.696),.026,m.plaster,[],
      { x:s*.467, y:6.469, span:.773, reach:-1.05 });
    box(rear,s*.467,6.454,.235,.208,.491,.373,m.bronze);
    box(rear,s*.467,6.612,.446,.263,.46,.165,m.light);
  }
  box(street,0,8.041,last-1.569,13.252,.347,3.152,m.marble);
  box(street,0,8.046,-9.888,13.186,.339,1.947,m.marble);
  gallery(k,shift(street,0,last),half*2,false);
  gallery(k,localFace(0,first,pi),half*2,false);
  ceiling(k);
  furnishings(k);
}
