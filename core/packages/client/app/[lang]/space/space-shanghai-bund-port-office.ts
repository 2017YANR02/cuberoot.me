import { front, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { boardroomFrame } from './space-shanghai-bund-port-envelope';
import { meeting as floor, pairs, roomClear, seq, softRect, type Port } from './space-shanghai-bund-port-kit';
import { ficus } from './space-shanghai-bund-port-sculpture';

const corridor = -7.21;
const rear = -9.76;
const high = floor + roomClear;

function rooms(port: Port) {
  const { m,box,slab } = port;
  const {face:f,openings,roomPlan} = boardroomFrame(port);
  const half = openings[0][0];
  const floorPlan: Plan = [...roomPlan,planPoint(f,-half,rear),planPoint(f,half,rear)];
  // A continuous floor follows the inside of the second skin. The meeting
  // room and the two adjoining spaces have separate open doors to the hall.
  slab(floorPlan,floor-.217,floor,m.carpet);
  slab(floorPlan,high,high+.22,m.plaster);
  box(m.plaster,[0,floor+roomClear/2,rear],[2*half+.191,roomClear,.218],f);
  for (const k of pairs) {
    box(m.plaster,[half*k,floor+roomClear/2,rear/2],[.195,roomClear,-rear],f);
    box(m.dark,[k*half,floor+.056,rear/2],[.243,.108,-rear],f);
    box(m.oak,[k*6.6,floor+1.536,rear+.132],[3.57,3.07,.082],f);
    for (const j of seq(13)) box(m.bronze,[k*(4.99+j*.27),floor+1.538,rear+.174],[.024,3.076,.027],f);
    box(m.edge,[k*half*.94,floor+1.52,rear+.131],[1.23,3.05,.09],f);
    box(m.dark,[k*half*.94,floor+1.47,rear+.19],[.03,2.86,.075],f);
    box(m.warm,[k*half*.94,floor+2.826,rear+.221],[.18,.069,.038],f);
  }
  for (const j of seq(roomPlan.length)) {
    const a=roomPlan[j];
    const [x,d]=openings[j];
    box(m.edge,[x,floor+roomClear/2,d-.026],[.081,roomClear,.126],f);
    if (!j) continue;
    const b=roomPlan[j-1], w=length(a,b), pane=front(b,a);
    box(m.slate,[0,floor+.111,-.093],[w+.014,.241,.16],pane);
    box(m.silver,[0,floor+.249,-.127],[w+.015,.049,.237],pane);
    box(m.edge,[0,high-.083,-.071],[w+.01,.168,.12],pane);
    const drop=[.51,.57,.62,.73,.58,.35,.219,.241,.202,.214,.241,.202,.19,.224,.261,.67,.779,.991,.921,.791][j-1];
    box(m.white,[0,high-drop/2,-.18],[w-.046,drop,.022],pane);
    box(m.satin,[0,high-drop,-.185],[w-.034,.041,.042],pane);
  }
  for (const i of [6,14]) {
    const [x,z]=openings[i];
    const paneWidth=(z-corridor)/5;
    m.lowIron.quad(f(x,floor,corridor),f(x,high,corridor),f(x,high,z),f(x,floor,z));
    for (const j of seq(5)) box(m.silver,[x,floor+roomClear/2,corridor+j*paneWidth],[.071,roomClear,.047],f);
    for (const y of [.064,1.006,1.141,3.04]) {
      box(y===1.006 || y===1.141 ? m.white : m.edge,[x,floor+y,(z+corridor)/2],
        [.07,y>2 || y<.1 ? .121 : .028,z-corridor],f);
    }
  }
  for (const [a,b] of [[-half,-8.17],[-6.32,-.938],[.938,6.32],[8.17,half]]) {
    const w=b-a, x=(a+b)/2;
    m.lowIron.quad(f(a,floor,corridor),f(a,high,corridor),f(b,high,corridor),f(b,floor,corridor));
    for (const j of seq(4)) box(m.silver,[a+w*j/3,floor+roomClear/2,corridor],[.061,roomClear,.077],f);
    for (const y of [.057,1.006,1.14]) box(m.white,[x,floor+y,corridor],[w,y<.1 ? .111 : .031,.061],f);
  }
  for (const x of [-7.245,0,7.245]) {
    box(m.slate,[x,high-.287,corridor],[1.882,.574,.134],f);
    box(m.lamp,[x,high-.581,corridor],[1.447,.022,.027],f);
  }
  // Grille and lighting strips stop at the curved wall.
  for (const n of seq(22)) {
    box(m.satin,[n*1.168-12.264,high-.011,-4.782],[.018,.026,9.562],f);
  }
  for (const n of seq(8)) {
    box(m.satin,[0,high-.012,-.02-1.189*n],[25.72,.031,.016],f);
  }
  for (const x of [-9.471,-3.559,0,3.559,9.471]) {
    for (const z of [-1.837,-5.112,-8.481]) {
      box(m.edge,[x,high-.044,z],[2.104,.088,.317],f);
      box(m.lamp,[x,high-.091,z],[2.009,.016,.23],f);
    }
  }
  for (const z of [-1.207,-5.929]) {
    for (let i=0;i<4;i++) box(m.dark,[0,high-.042,z-.035*i],[7.12,.042,.018],f);
  }
  return f;
}

function chair({ m, slab, box, drum }: Port, f: Face, x: number, z: number, angle: number) {
  const local=localFace(x,z,angle);
  const at: Face=(a,h,b=0)=>f(...local(a,floor+h,b));
  const seat=softRect(at,0,0,.55,.516,.071,2);
  slab(seat,floor+.426,floor+.513,m.textile);
  drum(m.silver,at(0,.267),.042,.331,.042,8);
  drum(m.dark,at(0,.153),.062,.162,.062,8);
  // The curved back leans away from the table. Arms line up with the
  // upper shell and five spokes radiate from the chair's gas lift.
  for (const i of seq(5)) {
    const a=2*Math.PI*i/5, tip=at(.307*Math.cos(a),.065,.307*Math.sin(a));
    m.dark.strut(at(0,.126),tip,.037);
    const end=at(.307*Math.cos(a),.037,.307*Math.sin(a));
    drum(m.dark,end,.036,.074,.037,6);
  }
  const back=(i: number,h: number,d: number) => at((i-2)*.125,h,.249+.137*(h-.454)-.014*(i-2)**2+d);
  for (const j of seq(4)) {
    m.textile.quad(back(j,.444,.037),back(j+1,.444,.037),back(j+1,1.012,.037),back(j,1.012,.037));
    m.textile.quad(back(j,.444,0),back(j,1.012,0),back(j+1,1.012,0),back(j+1,.444,0));
    m.dark.strut(back(j,1.012,.017),back(j+1,1.012,.017),.045);
  }
  for (const k of pairs) {
    const j=k<0 ? 0 : 4;
    m.dark.strut(back(j,.456,.016),back(j,1.012,.016),.043);
    box(m.dark,[k*.273,.601,-.029],[.031,.241,.043],at);
    box(m.dark,[k*.275,.703,.024],[.062,.044,.349],at);
  }
}

function table(port: Port,f: Face) {
  const { m,box,drum,slab }=port;
  const z=-3.45;
  slab(softRect(f,0,z,5.89,1.84,.313,5),floor+.683,floor+.769,m.oak);
  slab(softRect(f,0,z,5.852,1.803,.301,5),floor+.769,floor+.785,m.white);
  for (const k of pairs) {
    box(m.bronze,[k*1.89,floor+.347,z],[.182,.694,1.244],f);
    box(m.dark,[k*1.89,floor+.037,z],[.624,.074,1.497],f);
    for (const j of seq(5)) {
      const x=(j-2)*1.087;
      chair(port,f,x,z+k*1.327,k>0 ? 0 : Math.PI);
      box(m.slate,[x-.12*k,floor+.795,z+.576*k],[.296,.019,.4],f);
      box(m.plaster,[x-.12*k,floor+.807,z+.576*k],[.273,.007,.373],f);
      box(m.silver,[x+.069*k,floor+.806,z+.59*k],[.014,.022,.198],f);
      drum(m.warm,f(x+.231*k,floor+.786,z+.534*k),.076,.012,.076,10);
      drum(m.white,f(x+.231*k,floor+.866,z+.534*k),.045,.148,.052,10);
      drum(m.bronze,f(x+.231*k,floor+.942,z+.534*k),.04,.005,.04,10);
    }
  }
  for (const i of [-1,0,1]) {
    box(m.edge,[i*1.453,floor+.793,z],[.593,.02,.187],f);
    box(m.shadow,[i*1.453,floor+.806,z],[.376,.012,.082],f);
    box(m.dark,[i*1.453,floor+.84,z],[.184,.067,.11],f);
  }
  for (const j of seq(2)) {
    const z=-1.934-j*2.986;
    for (const k of pairs) m.silver.strut(f(k*1.755,high,z),f(k*1.755,high-.417,z),.012);
    box(m.dark,[0,high-.461,z],[3.872,.089,.087],f);
    box(m.warm,[0,high-.505,z],[3.731,.015,.061],f);
  }
  // A thin freestanding monitor faces down the length of the table.
  box(m.dark,[-4.514,floor+.087,z],[.659,.161,1.351],f);
  box(m.silver,[-4.514,floor+.762,z],[.074,1.521,.117],f);
  box(m.shadow,[-4.507,floor+1.724,z],[.097,1.217,2.131],f);
  box(m.slate,[-4.452,floor+1.724,z],[.021,1.148,2.068],f);
  box(m.cyan,[-4.438,floor+1.129,z-.94],[.008,.011,.028],f);
}

// A small cargo ship model sits on the display cabinet. Its box-like
// containers and aft wheelhouse are visible in the meeting room approach.
function ship({ m,box }:Port, f:Face) {
  const z=rear+.458, y=floor+1.013;
  box(m.dark,[0,y+.026,z],[2.84,.058,.461],f);
  box(m.bronze,[0,y+.165,z],[2.253,.164,.317],f);
  box(m.slate,[0,y+.239,z],[2.369,.096,.359],f);
  for (const k of pairs) {
    m.slate.quad(f(1.18,y+.191,z+k*.18),f(1.418,y+.265,z),f(1.442,y+.318,z),f(1.18,y+.287,z+k*.18));
    for (const j of seq(9)) {
      for (const tier of seq(j%3===0 ? 2 : 3)) {
        box([m.oak,m.blue,m.bronze,m.white][(j+tier+(k>0 ? 1 : 0))%4],
          [-.638+j*.204,y+.326+tier*.079,z+k*.084],[.195,.074,.158],f);
      }
    }
  }
  m.slate.triangle(f(1.18,y+.287,z-.18),f(1.18,y+.287,z+.18),f(1.442,y+.318,z));
  box(m.white,[-.922,y+.477,z],[.263,.381,.286],f);
  box(m.slate,[-.922,y+.658,z],[.294,.055,.39],f);
  box(m.white,[-.922,y+.69,z],[.355,.031,.414],f);
  m.silver.strut(f(-.922,y+.69,z),f(-.922,y+.89,z),.014);
  m.silver.strut(f(-1.021,y+.794,z),f(-.827,y+.794,z),.012);
  box(m.bronze,[-1.109,y+.408,z],[.073,.314,.127],f);
  box(m.dark,[-1.109,y+.561,z],[.081,.042,.138],f);
  for (const k of pairs) {
    box(m.slate,[-.922,y+.601,z+.144*k],[.257,.033,.009],f);
    for (const i of seq(4)) {
      box(m.slate,[-1.011+.057*i,y+.504,z+.144*k],[.037,.021,.008],f);
    }
    m.silver.strut(f(-1.151,y+.353,z+.179*k),f(1.157,y+.353,z+.179*k),.009);
    for (const i of seq(6)) {
      const x=-1.151+.4616*i;
      m.silver.strut(f(x,y+.283,z+.179*k),f(x,y+.353,z+.179*k),.009);
    }
  }
  box(m.oak,[0,floor+.508,z],[4.255,1.016,.647],f);
  for (const x of [-1.076,0,1.076]) box(m.bronze,[x,floor+.561,z+.324],[.017,.844,.023],f);
}

function workspace(port: Port,f: Face) {
  const { m,slab,box,drum }=port;
  const z=-3.512;
  box(m.oak,[9.12,floor+.732,z],[3.87,.079,1.637],f);
  for (const k of pairs) {
    box(m.silver,[9.12+k*1.844,floor+.351,z],[.062,.702,1.547],f);
    box(m.textile,[9.12+k*.936,floor+.95,z],[1.83,.417,.054],f);
    for (const j of pairs) {
      const x=9.12+j*.863;
      chair(port,f,x,z+k*1.212,k>0 ? 0 : Math.PI);
      box(m.satin,[x,floor+.887,z+k*.268],[.11,.24,.084],f);
      box(m.dark,[x,floor+1.251,z+k*.268],[.792,.498,.074],f);
      box(m.slate,[x,floor+1.251,z+k*.315],[.744,.434,.022],f);
      box(m.silver,[x,floor+.793,z+k*.604],[.487,.036,.172],f);
      const y=floor+.812;
      for (const row of seq(4)) {
        for (const col of seq(12)) {
          const u=x-.226+col*.038, d=z+k*.604-.072+row*.038;
          m.dark.quad(f(u,y,d),f(u,y,d+.029),f(u+.032,y,d+.029),f(u+.032,y,d));
        }
      }
      const u=x-k*.347;
      port.ball(m.dark,f(u,floor+.783,z+k*.611),[.037,.028,.058],0,6);
      m.dark.chain([f(u,floor+.784,z+k*.558),f(u-.046*k,floor+.777,z+k*.451),f(x,floor+.78,z+k*.264)],.006);
      box(m.cyan,[x+.328,floor+1.018,z+k*.316],[.022,.008,.027],f);
    }
  }
  // Storage tucked against the return wall leaves both window aisles free.
  box(m.oak,[12.532,floor+.419,z],[.582,.838,3.65],f);
  box(m.satin,[12.521,floor+.852,z],[.631,.035,3.687],f);
  for (const i of seq(5)) {
    const d=z+(i-2)*.721;
    box(m.plaster,[12.224,floor+.43,d],[.043,.744,.71],f);
    box(m.edge,[12.18,floor+.648,d-.271],[.049,.17,.043],f);
  }
  box(m.silver,[12.801,floor+1.893,z],[.118,1.371,2.376],f);
  box(m.white,[12.724,floor+1.899,z],[.043,1.306,2.312],f);
  box(m.satin,[12.649,floor+1.244,z],[.15,.032,2.319],f);
  for (const k of pairs) m.blue.strut(f(12.658,floor+1.269,z+.059*k),f(12.658,floor+1.269,z+.208*k),.016,6);
  ficus(port,f(11.787,floor,-.537),.967);
  const west=localFace(-12.007,-3.523,-Math.PI/2);
  const at: Face = (x,y,z=0) => f(...west(x,y,z));
  // A low lounge faces a second window bay.
  slab(softRect(at,0,0,3.562,1.057,.149),floor,floor+.387,m.bronze);
  box(m.textile,[0,floor+.667,-.432],[3.572,.657,.218],at);
  for (const i of [-1,0,1]) {
    slab(softRect(at,1.156*i,.067,1.123,.868,.15),floor+.371,floor+.514,m.textile);
    box(m.textile,[i*1.156,floor+.811,-.262],[1.117,.563,.274],at);
  }
  for (const k of pairs) {
    box(m.satin,[1.777*k,floor+.563,0],[.171,.445,1.014],at);
    drum(m.dark,f(-8.383,floor+.224,z+1.056*k),.369,.448,.422,12);
    drum(m.oak,f(-8.383,floor+.479,z+1.056*k),.443,.085,.443,16);
  }
  drum(m.bronze,f(-10.279,floor+.224,z),.342,.448,.196,12);
  drum(m.marble,f(-10.279,floor+.476,z),.687,.077,.687,24);
  ficus(port,f(-11.71,floor,-.811),.891);
}

export function riverOffice(port: Port) {
  const f=rooms(port);
  table(port,f);
  ship(port,f);
  workspace(port,f);
}
