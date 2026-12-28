import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, localFace, type Lot } from './space-shanghai-block';
import { pairs, seq } from './space-shanghai-bund-port-kit';
import { boardroom, pi, type Hall } from './space-shanghai-sipg-hall-kit';
import { axis, back, head, jamb } from './space-shanghai-sipg-hall-survey';
import { windows } from './space-shanghai-sipg-hall-windows';
import { cup, table } from './space-shanghai-sipg-hall-table';
import { framedWorks } from './space-shanghai-sipg-hall-art';

// Level 29 is documented in SIPG's board notices. The room is based on
// the 2016 and 2023 visit photographs. The bay and foyer plan are inferred.
export function sipgHall(lots: Lot, material: MaterialFactory, font: Font) {
  const room = boardroom(lots, material, font);
  enclosure(room);
  windows(room);
  doors(room);
  ceiling(room);
  foyer(room);
  framedWorks(room);
  table(room);
  return room.build();
}

function enclosure({ m, box, patch, survey: { half, stations } }: Hall) {
  // The deck terminates on the twelve original window chords. No new
  // slab or ceiling extends into the outer glass cavity or plant deck.
  const station = (u: number) => {
    const t = 12*(1-u), a = Math.min(11, Math.floor(t));
    return between(stations[a], stations[a+1], t-a);
  };
  patch(m.carpet, 48, 26, (u,v) => {
    const [x,z] = station(u);
    return [x, 0, z + v*(jamb-z)];
  });
  patch(m.floor, 40, 9, (u,v) => [half*(2*u-1), 0, jamb+(back-jamb)*v]);
  box(m.black,[0,-.083,back/2],[2*half,.134,-back]);
  box(m.plaster,[0,head+.135,back/2],[2*half,.18,-back]);
  patch(m.plaster,24,1,(u,v) => {
    const [x,z] = station(u);
    return [x, head, v*z - .214*(1-v)];
  });
  for (const side of pairs) {
    const x = side*(half-.054);
    box(m.dark,[x,head/2,back/2],[.108,head,-back]);
    box(m.black,[side*(half-.119),.074,back/2],[.03,.148,-back]);
  }
  box(m.grey,[0,head/2,back+.046],[2*half-.23,head,.092]);
  box(m.dark,[0,.057,back+.111],[2*half-.23,.114,.045]);
  box(m.nickel,[0,.124,back+.12],[2*half-.23,.01,.038]);
  for (const i of seq(11)) {
    const x = (i-5)*1.372;
    box(m.dark,[x,1.808,back+.094],[.013,3.341,.014]);
  }
  // A single double-leaf opening, matching the handles visible on the
  // window-opposite wall. The two leaves are parked out in the foyer.
  for (const [a,b] of [[-half,4.12],[6.08,half]]) {
    const x = (a+b)/2;
    box(m.dark,[x,head/2,jamb],[b-a,head,.151]);
    box(m.black,[x,.067,jamb+.091],[b-a,.134,.043]);
    box(m.black,[x,.062,jamb-.088],[b-a,.124,.041]);
    box(m.elm,[x,1.842,jamb-.081],[b-a-.017,3.456,.025]);
  }
  box(m.elm,[5.1,3.061,jamb],[1.969,.978,.151]);
  const breaks = [-half+.104,-6.332,-4.691,-3.368,-1.659,1.659,3.311,4.12,6.08,half-.104];
  for (const i of seq(breaks.length-1)) {
    const a = breaks[i], b = breaks[i+1];
    if (i===7) continue;
    const mat = i<2 || i>5 ? m.elm : m.grey;
    for (const j of seq(6)) {
      const h = (head-.13)/6, y = .13 + h*(j+.5);
      patch(mat,6,2,(u,v) => [a+.014+u*(b-a-.028),y+(v-.5)*(h-.009),jamb+.105]);
    }
    if (i>0) box(m.nickel,[a,1.814,jamb+.097],[.033,3.338,.037]);
  }
  // Retracted display and a dark credenza opposite the slatted screen.
  const end = localFace(-half+.116,axis,-pi/2);
  for (const i of seq(8)) box(m.elm,[(i-3.5)*.88,1.765,.038],[.867,3.461,.071],end);
  box(m.black,[0,1.923,.117],[3.476,1.991,.104],end);
  box(m.blue,[0,1.923,.181],[3.352,1.873,.03],end);
  box(m.gilt,[0,.948,.173],[.123,.011,.027],end);
  box(m.dark,[0,.314,.271],[4.164,.574,.482],end);
  for (const i of seq(6)) {
    const x = (i-2.5)*.681;
    box(m.chestnut,[x,.33,.525],[.657,.464,.053],end);
    box(m.nickel,[x,.505,.558],[.197,.018,.018],end);
  }
  box(m.chestnut,[0,.641,.309],[4.257,.091,.552],end);
}

function doors({ m, box, text }: Hall) {
  const y = 2.542, hinge = 5.1;
  box(m.gilt,[hinge,.001,jamb],[1.964,.002,.193]);
  for (const side of pairs) {
    const x = hinge+side*.975;
    box(m.dark,[x,y/2,jamb],[.097,y,.214]);
    box(m.nickel,[x-side*.048,y/2,jamb],[.013,y,.194]);
    const leaf = localFace(x - side*.064,jamb - .102,pi/2);
    box(m.chestnut,[-.459,1.264,0],[.91,2.494,.064],leaf);
    for (const k of pairs) {
      box(m.elm,[-.462,1.272,k*.037],[.761,2.293,.013],leaf);
      for (const h of [.786,1.538]) {
        m.nickel.strut(leaf(-.791,h,k*.025),leaf(-.791,h,k*.119),.024,6);
      }
      m.nickel.strut(leaf(-.791,.701,k*.117),leaf(-.791,1.61,k*.117),.035,8);
    }
    for (const h of [.284,1.217,2.278]) box(m.gilt,[-.032,h,0],[.102,.127,.088],leaf);
  }
  box(m.dark,[hinge,2.533,jamb],[2.068,.111,.241]);
  box(m.diffuser,[hinge,2.473,jamb],[1.851,.015,.022]);
  const f = localFace(3.778,jamb+.122,0);
  box(m.plaster,[0,1.284,0],[.265,.153,.042],f);
  for (const n of [-1,0,1]) box(m.nickel,[n*.078,1.286,.026],[.058,.097,.017],f);
  // Mount the room plaque above the open leaves to keep it legible from the foyer.
  const outside = localFace(5.1,jamb-.077,pi);
  box(m.dark,[0,2.799,.02],[.94,.309,.042],outside);
  text(m.gilt,outside,'会议室',[0,2.799,.044],.608,.167);
}

function ceiling({ m, box, drum, patch, bounce, survey: { half } }: Hall) {
  patch(m.plaster, 40, 8, (u,v) => [half*(2*u-1),3.219,back+(jamb-back)*v]);
  patch(m.elm, 41, 21, (u,v) => [(half-.361)*(2*u-1),head-.075,jamb+.311+v*6.691]);
  for (const side of pairs) {
    const z = axis + side*3.416;
    box(m.plaster,[0,head-.014,z],[2*half,.117,.307]);
    box(m.diffuser,[0,head-.081,z-side*.106],[14.78,.014,.035]);
    box(m.nickel,[0,head-.082,z-side*.142],[14.77,.017,.02]);
    box(m.plaster,[side*(half-.212),head-.012,axis],[.418,.123,6.572]);
    for (const x of [-5.45,-1.85,1.85,5.45]) {
      const a = axis+side*1.619;
      box(m.nickel,[x,3.452,a],[.513,.048,.238]);
      box(m.dark,[x,3.421,a],[.466,.017,.194]);
      for (const dx of [-.125,.125]) {
        drum(m.nickel,[x+dx,3.401,a],.084,.029);
        drum(m.lamp,[x+dx,3.384,a],.066,.015);
        bounce([x+dx,3.353,a],.202);
      }
    }
    for (const x of [-6.364,-3.42,-.37,2.51,5.475]) {
      drum(m.nickel,[x,3.465,z],.075,.039);
      drum(m.lamp,[x,3.442,z],.054,.009);
      bounce([x,3.413,z],.258);
    }
  }
  // Retractable projector boxes suspended from slender transverse rails.
  for (const x of [-3.626, 3.626]) {
    box(m.nickel,[x,3.447,axis],[.054,.059,6.873]);
    box(m.elm,[x,3.391,axis],[.411,.168,3.985]);
    box(m.dark,[x,3.304,axis],[.359,.017,3.919]);
    for (const dz of [-1.772,0,1.772]) {
      const z = axis+dz;
      drum(m.nickel,[x,3.29,z],.064,.026);
      drum(m.lamp,[x,3.273,z],.052,.014);
      bounce([x,3.198,z],.184);
    }
  }
  // Pools on the fretwork and the writing surface use the existing UV
  // illumination channel, without allocating additional live light nodes.
  for (const sign of pairs) {
    const z = axis + sign*1.492;
    drum(m.nickel,[half-.528,3.439,z],.09,.074);
    drum(m.lamp,[half-.528,3.398,z],.067,.011);
    bounce([half-.723,2.606,z],.651);
    bounce([1.544,2.112,axis+sign*.591],.315);
    bounce([-1.528,2.123,axis+sign*.59],.316);
  }
  for (let i=-3; i<=3; i++) {
    const x = i*2.11;
    box(m.chestnut,[x,3.199,-8.964],[.234,.062,2.753]);
    box(m.diffuser,[x,3.161,-8.964],[.091,.024,2.442]);
    for (const step of [-1,0,1]) bounce([x,3.123,-8.964+step*.943],.173);
  }
}

function foyer(room: Hall) {
  const { m, box, text, drum, survey: { half } } = room;
  const lift = localFace(-half+.128,-8.964,-pi/2);
  box(m.dark,[0,1.574,.018],[2.718,3.146,.042],lift);
  box(m.pewter,[0,1.227,.054],[1.76,2.452,.084],lift);
  for (const s of pairs) {
    box(m.nickel,[s*.388,1.154,.108],[.762,2.308,.041],lift);
    box(m.gilt,[s*.883,1.235,.118],[.019,2.46,.055],lift);
  }
  box(m.black,[0,2.739,.059],[.562,.344,.048],lift);
  text(m.diffuser,lift,'29',[0,2.741,.088],.242,.19);
  box(m.nickel,[1.09,1.157,.066],[.152,.457,.067],lift);
  box(m.black,[1.09,1.177,.101],[.087,.221,.017],lift);
  box(m.diffuser,[1.09,1.157,.115],[.049,.01,.009],lift);
  // A narrow preparation counter leaves a continuous path behind both
  // door leaves and along the framed ship.
  const bar = localFace(1.368,back+.13,0);
  box(m.dark,[0,.411,.334],[2.635,.822,.653],bar);
  box(m.floor,[0,.866,.371],[2.744,.089,.716],bar);
  for (const s of [-1.5,-.5,.5,1.5]) {
    box(m.chestnut,[s*.642,.468,.668],[.625,.691,.051],bar);
    box(m.nickel,[s*.642,.703,.723],[.244,.019,.067],bar);
  }
  box(m.nickel,[.817,1.209,.334],[.527,.604,.548],bar);
  box(m.black,[.817,1.163,.621],[.441,.384,.039],bar);
  box(m.pewter,[.817,.957,.701],[.466,.053,.175],bar);
  box(m.dark,[.817,1.454,.611],[.216,.062,.032],bar);
  for (const k of pairs) {
    box(k===1 ? m.cinnabar:m.blue,[.817+k*.097,1.314,.663],[.081,.049,.06],bar);
    drum(m.nickel,bar(.817+k*.097,1.243,.681),.019,.103,8);
  }
  for (const x of [-.969,-.712,-.455]) cup(room,bar,x,.911,.399);
  box(m.black,[.071,.915,.369],[.445,.009,.422],bar);
  drum(m.china,bar(.081,1.057,.369),.087,.275,14,.068);
  drum(m.gilt,bar(.081,1.201,.369),.069,.019,14);
}
