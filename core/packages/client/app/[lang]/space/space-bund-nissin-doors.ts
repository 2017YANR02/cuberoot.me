import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { across, at, grade, hands, rect, steps, type Nissin } from './space-bund-nissin-kit';

type Portal = 'open' | 'closed' | 'lobby' | 'window';

// The raised Latin bank mark on the entablature has hairline serifs.
// Draw its six brass profiles from the 2025 street photograph, including
// the two counters of the B. The small flat plaques use the sign font.
function bankMark(k: Nissin, f: Face) {
  const brass = (start: number,p: Plan,...holes: Plan[]) => {
    const profile = (loop: Plan): Plan => loop.map(([x,y])=>[-1.569+(start+x)*.00209,5.61+y*.00211]);
    k.relief(f,profile(p),.053,.057,k.m.gold,holes.map(profile));
  };
  brass(0,[[0,0],[40,0],[40,5],[29,8],[29,58],[77,58],[77,8],[66,5],[66,0],
    [106,0],[106,5],[94,8],[94,114],[106,117],[106,122],[66,122],[66,117],
    [77,114],[77,66],[29,66],[29,114],[40,117],[40,122],[0,122],[0,117],[11,114],[11,8],[0,5]]);
  brass(111,[[0,0],[43,0],[43,5],[29,8],[29,59],[57,59],[62,46],[67,46],[67,79],[62,79],
    [57,66],[29,66],[29,115],[67,115],[79,109],[83,97],[88,97],[87,122],[0,122],[0,117],[11,114],[11,8],[0,5]]);
  brass(217,[[0,0],[57,0],[74,3],[88,11],[95,23],[96,35],[93,46],[84,55],[65,63],[78,69],
    [87,78],[90,89],[89,100],[83,111],[72,118],[52,122],[0,122],[0,117],[11,114],[11,8],[0,5]],
    [[29,7],[29,59],[46,59],[61,56],[71,49],[76,38],[76,24],[72,15],[62,9],[52,7]],
    [[29,67],[29,115],[47,115],[60,112],[67,104],[70,93],[69,82],[64,74],[53,68],[45,67]]);
  brass(320,[[74,14],[78,10],[70,2],[62,-1],[55,2],[50,11],[39,3],[26,-1],[13,1],[5,7],[2,18],
    [5,30],[17,39],[34,45],[49,49],[49,62],[46,72],[39,77],[27,77],[20,72],[21,63],
    [17,57],[8,58],[5,64],[8,72],[18,80],[32,84],[48,83],[58,78],[64,67],[65,15],[69,11]],
    [[49,43],[33,39],[24,33],[19,25],[19,16],[25,10],[34,10],[43,14],[49,20]]);
  brass(402,[[0,0],[36,0],[36,4],[26,7],[26,63],[36,71],[47,74],[55,72],[59,64],[59,7],
    [50,4],[50,0],[85,0],[85,4],[75,7],[75,62],[72,75],[65,82],[54,84],[43,82],[32,75],[26,70],
    [26,84],[1,77],[1,73],[10,70],[10,7],[0,4]]);
  brass(492,[[0,0],[35,0],[35,4],[26,7],[26,39],[32,44],[59,8],[51,4],[51,0],[89,0],[89,4],
    [79,8],[43,55],[67,75],[80,78],[80,82],[47,82],[47,78],[56,75],[26,47],[26,126],
    [0,119],[0,115],[10,112],[10,7],[0,4]]);
}

function camera(k: Nissin,f: Face, side: number) {
  const {m,box,bar} = k;
  const x = side*2.181;
  const s = Math.sin(.928)*side, c = Math.cos(.928), d = Math.sin(.317), u = Math.cos(.317);
  const axis: Face = (a,b,z=0)=>f(x+a*c+s*(b*d+z*u),6.446+b*u-z*d,.363-a*s+c*(b*d+z*u));
  box(f,x,6.281,.265,.113,.047,.152,m.zinc);
  bar(f(x,6.292,.278),axis(0,-.036,-.01),.053,m.zinc);
  box(axis,0,0,0,.104,.102,.226,m.shaft);
  box(axis,0,.053,.023,.124,.023,.249,m.pale);
  box(axis,0,0,.123,.086,.085,.032,m.iron);
  bar(f(x,6.307,.273),f(side*2.443,6.196,.019),.014);
  bar(f(side*2.443,6.196,.019),f(side*2.876,6.103,.019),.014);
  bar(f(side*2.876,6.103,.019),f(side*3.228,6.135,.016),.014);
  bar(f(side*3.228,6.135,.016),f(side*3.728,6.154,.061),.014);
}

// Two mitred diamonds, one solid, one formed from six raised bars. The
// carved repeat in the fan panel above each door is much smaller.
function insignia(k: Nissin, f: Face, y: number, z: number, scale: number, m: THREE.Material) {
  const place = (p: Plan) =>
    k.relief(f,p.map(([u,v]) => [u*scale,y+v*scale]),z,scale*.04,m);
  place([[-.71,0],[-.197,-.521],[.055,-.254],[-.226,.036],[-.013,.269],[-.221,.521]]);
  for (const i of steps(6)) {
    const v = (i-3)*.177+.024, top = v+.134;
    const [start,end] = [[.176,.068],[.034,.11],[.072,-.047],[-.085,-.006],[.032,.108],[.118,.15]][i];
    const right = (y: number) => .707-Math.abs(y);
    place([[start,v],[right(v),v],[right(top),top],[end,top]]);
  }
}

function plates(k: Nissin, f: Face, lobby: boolean) {
  const {box,letters,m} = k;
  const x = lobby ? -2.26 : -2.59;
  box(f,x,2.567,.049,.278,.197,.065,m.copper);
  letters(f,lobby ? '20' : '5',[x,2.6,.086],lobby ? .117 : .055,.075,m.iron);
  letters(f,lobby ? '广东路' : '中山东一路',[x,2.52,.086],lobby ? .144 : .224,.045,m.iron);
  if (lobby) {
    for (const side of hands) {
      const u = side*2.57;
      box(f,u,1.968,.065,.793,.791,.108,m.bronze);
      box(f,u,1.968,.13,.752,.749,.023,m.copper);
      if (side>0) {
        for (const n of steps(12)) box(f,u,1.661+n*.054,.151,.62,.013,.016,m.bronze);
        box(f,u,1.97,.169,.45,.157,.031,m.bronze);
        letters(f,'外滩五号',[u,1.994,.19],.39,.081,m.pale);
        letters(f,'5 ON THE BUND',[u,1.932,.19],.34,.03,m.pale);
      } else {
        // Tenant list on the bronze pier. Resolve the floor indices only.
        for (const n of steps(7)) {
          const y = 1.677+n*.097;
          letters(f,(n+1)+'F',[u-.254,y,.149],.073,.046,m.pale);
          box(f,u-.021,y,.148,.148+.025*(n%3),.021,.01,m.linen);
          box(f,u+.174,y-.001,.148,n%2 ? .112 : .166,.016,.01,m.linen);
        }
      }
    }
    return;
  }
  box(f,x,2.11,.035,.56,.46,.041,m.pale);
  letters(f,'优秀历史建筑',[x,2.249,.062],.383,.045,m.iron);
  letters(f,'HERITAGE ARCHITECTURE',[x,2.199,.062],.395,.021,m.iron);
  letters(f,'日清大楼',[x,2.127,.062],.206,.041,m.iron);
  for (const n of steps(4)) box(f,x-.006,2.064-n*.041,.058,.423-(n%2)*.061,.007,.005,m.iron);

  box(f,2.405,2.503,.05,1.081,.834,.078,m.copper);
  box(f,2.405,2.503,.09,1.057,.81,.014,m.gold);
  letters(f,'HF Bank',[2.18,2.806,.104],.259,.059,m.iron);
  letters(f,'恒丰银行',[2.612,2.806,.104],.259,.059,m.iron);
  letters(f,'营业时间',[2.405,2.686,.104],.311,.061,m.iron);
  letters(f,'BUSINESS HOURS',[2.405,2.615,.104],.383,.033,m.iron);
  box(f,2.405,2.366,.101,.008,.385,.007,m.bronze);
  for (const side of hands) for (const n of steps(5))
    box(f,2.405+side*.234,2.526-n*.073,.102,n%2 ? .239 : .32,n%2 ? .008 : .017,.008,m.bronze);
  for (const side of hands) for (const end of hands)
    box(f,2.405+side*.492,2.503+end*.373,.104,.019,.019,.015,m.bronze);
}

function bronzeDoors(k: Nissin, f: Face, open: boolean) {
  const {m,box,g,sheet,letters} = k;
  const fan = (x: number, y: number, z: number, r: number, thick: number, arc = Math.PI*2) => {
    onFace(g,f,new THREE.TorusGeometry(r,thick,4,arc<Math.PI*2 ? 18 : 24,arc).translate(x,y,z),m.bronze);
  };
  box(f,0,4.317,-.794,2.242,1.822,.106,m.bronze);
  box(f,0,3.483,-.714,2.255,.115,.125,m.copper);
  for (const n of steps(17)) box(f,(n-8)*.13,3.454,-.641,.063,.072,.039,m.bronze);
  fan(0,4.095,-.717,.313,.021);
  fan(0,4.095,-.718,.361,.016);
  for (const r of [.517,.93,1.019]) fan(0,4.095,-.729,r,.021,Math.PI);
  for (const i of steps(5)) {
    const a = i*Math.PI/4;
    g.beam(f(.373*Math.cos(a),4.095+.373*Math.sin(a),-.716),
      f(.97*Math.cos(a),4.095+.97*Math.sin(a),-.716),.031,m.bronze);
  }
  const radial = (a: number,r: number): [number,number] => [r*Math.cos(a),4.095+r*Math.sin(a)];
  sheet(f,steps(24).map(i=>radial(i*Math.PI/12,.295)),-.733,m.jamb);
  for (const [i,c] of [...'恒丰银行'].entries()) {
    const a = Math.PI*(.875-i*.25), turn = a-Math.PI/2;
    const band = (r:number,d:number) => steps(6).map(j=>radial(a+(j-2.5)*d,r));
    sheet(f,[...band(.881,.133),...band(.569,-.128)],-.733,m.jamb);
    const [x,y] = radial(a,.738), u = Math.cos(turn), v = Math.sin(turn);
    const face: Face = (s,t,z) => f(x+s*u-t*v,y+s*v+t*u,z);
    letters(face,c,[0,0,-.734],.162,.162,m.iron,.027);
  }
  insignia(k,f,4.095,-.734,.268,m.iron);
  for (const side of hands) {
    box(f,side*1.078,2.881,-.764,.13,4.748,.184,m.bronze);
    for (const x of [.461,.82]) {
      const w = x>.5 ? .347 : .254;
      box(f,side*x,3.806,-.718,w,.436,.046,m.bronze);
      sheet(f,rect(side*x,w-.052,3.622,3.994),-.689,m.jamb);
    }
    // The open leaves swing into the lobby, staying behind the granite jambs.
    const hinge = side*1.003;
    const leaf = open ? across(f,[hinge-(side<0 ? 0 : .102),side<0 ? -.7 : -1.704],
      [hinge+(side<0 ? .102 : 0),side<0 ? -1.704 : -.7]) : at(f,side*.5,-.712);
    box(leaf,0,1.959,-.058,.996,2.847,.119,m.bronze);
    for (const h of [.787,2.974]) {
      box(leaf,0,h,.025,.86,.197,.05,m.copper);
      for (let i=-4;i<=4;i++) box(leaf,i*.093,h,.062,.033,.207,.036,m.bronze);
    }
    box(leaf,0,1.885,.026,.801,1.842,.065,m.bronze);
    onFace(g,leaf,new THREE.TorusGeometry(.311,.035,5,20).translate(0,1.731,.064),m.bronze);
    const u = -side*.398;
    for (const h of [1.243,2.031]) {
      box(leaf,u,h,.069,.088,.13,.054,m.copper);
      box(leaf,u,h,.119,.038,.043,.062,m.bronze);
    }
    box(leaf,u,1.637,.147,.038,.823,.045,m.copper);
  }
  if (!open) sheet(f,rect(0,2.31,.49,3.441),-.872,m.jamb);
}

// The public entrance is halfway down Guangdong Road, below a glass
// canopy. Do not project a retail fascia onto the riverside bank doors.
function canopy(k: Nissin, f: Face) {
  const {m,box,g,window,round} = k;
  window(f,2.294,3.069,5.216,-.788,m.glass[4],6,5);
  for (const side of hands) {
    box(f,side*1.139,2.914,-.682,.122,4.714,.136,m.bronze);
    box(f,side*1.049,4.602,-.649,.043,1.081,.048,m.gold);
    round(f(side*1.426,3.906,-.246),.281,.105,m.iron);
    round(f(side*1.426,3.693,-.246),.278,.09,m.iron);
    g.beam(f(side*1.383,3.668,-.26),f(side*1.072,3.86,.543),.082,m.iron);
    g.beam(f(side*1.127,3.666,-.204),f(-side*1.127,3.888,1.28),.051,m.iron);
    for (const x of [1.18,.652]) box(f,side*x,3.891,.52,.071,.13,1.74,m.iron);
    for (const y of [3.614,4.145,4.927]) box(f,side*.8,y,-.687,.45,.028,.08,m.bronze);
    box(f,side*1.09,3.62,1.049,.123,.133,.33,m.pale);
  }
  for (const z of [-.345,.369,1.374]) box(f,0,3.897,z,2.45,.132,.078,m.iron);
  const cover = new THREE.PlaneGeometry(2.341,1.657).rotateX(-Math.PI/2);
  onFace(g,f,cover.translate(0,3.901,.536),m.clear);
  box(f,0,5.078,-.694,2.083,.042,.073,m.gold);
  round(f(0,4.564,-.62),.247,.22,m.bronze);
  round(f(0,4.442,-.62),.182,.051,m.light);
  for (let i=-2; i<=2; i++) for (const side of hands) {
    const x = i*.407;
    g.beam(f(x,3.834,1.312),f(x+side*.166,3.627,1.312),.013,m.bronze);
    round(f(x+side*.166,3.617,1.312),.028,.06,m.light,6);
  }
}

export function portal(k: Nissin, f: Face, kind: Portal) {
  const {m,box,lathe,relief,letters,round,reveal,window} = k;
  const lobby = kind === 'lobby', bank = !lobby && kind !== 'window';
  const bottom = kind === 'window' ? 2.393 : grade;
  reveal(f,rect(0,3.57,bottom,5.409),-.849,0,m.jamb);
  for (const side of hands) {
    const x = side*1.423;
    box(f,x,5.351,-.178,.624,.115,.585,m.pale);
    const base = kind === 'window' ? bottom : 1.258;
    lathe(f(x,0,-.235),[[.271,base+.091],[.274,base+.141],[.248,base+.182],
      [.23,5.162],[.232,5.201],[.267,5.232],[.288,5.301]],m.shaft,20);
    lathe(f(x,base,-.235),[[.352,0],[.369,.051],[.349,.104],[.308,.112],
      [.307,.159],[.288,.19],[.268,.227],[.268,.251]],m.base,18);
    if (kind !== 'window') {
      box(f,x,.693,-.294,.733,1.126,.851,m.base);
      box(f,x,1.217,-.272,.763,.092,.837,m.base);
    }
  }
  relief(f,[[-1.798,5.39],[1.798,5.39],[2.203,6.082],[-2.203,6.082]],-.071,.126,m.court);
  box(f,0,6.13,.147,4.472,.136,.569,m.jamb);
  box(f,0,6.224,.194,4.627,.109,.679,m.pale);
  for (let i=-5;i<=5;i+=2) {
    box(f,i*.31,6.031,.219,.309,.111,.331,m.pale);
    if (lobby) box(f,i*.294,5.783,.066,.264,.361,.107,m.granite);
  }
  if (kind === 'window') {
    window(f,3.57,bottom,5.409,-.849,m.glass[1],8,6);
    box(f,0,bottom-.059,-.24,3.779,.156,.95,m.base);
    return;
  }
  // The shallow outer treads give onto a second flight behind the leaves.
  for (const side of hands) {
    box(f,side*1.426,3.31,-.892,.751,4.23,.119,m.bronze);
    box(f,side*1.168,2.954,-.742,.065,4.655,.233,m.bronze);
    for (const y of [.634,1.012]) box(f,side*1.426,y,.131,.709,.014,.012,m.granite);
    box(f,side*1.423,.712,-.758,.746,1.002,.184,m.base);
  }
  box(f,0,5.31,-.896,2.24,.216,.128,m.jamb);
  for (let i=0; i<3; i++) {
    const high = .3185+i*.115, low = i===0 ? -.26 : i*.035;
    box(f,0,(high+low)/2,.145-i*.298,2.15-i*.006,high-low,.31,m.jamb);
  }
  const open = lobby || kind === 'open';
  if (open) {
    for (const side of hands) box(f,side*1.157,2.591,-2.184,.109,4.932,2.832,m.jamb);
    box(f,0,3.704,-2.135,2.304,.197,2.724,m.jamb);
    for (const [i,z] of [-1.149,-1.406,-1.663,-1.92,-2.177,-2.434,-2.691,-2.948].entries()) {
      const y = .579+i*.136;
      box(f,0,y,z,2.228,.173,.276,lobby ? m.jamb : m.court);
      box(f,0,y+.067,z+.138,2.21,.026,.046,lobby ? m.bronze : m.jamb);
      if (!lobby && i%3===1) {
        box(f,.321,y-.012,z+.146,.231,.108,.011,m.iron);
        k.sheet(f,[[.221,y-.009],[.261,y-.042],[.261,y+.024]],z+.157,m.shaft);
        box(f,.338,y-.014,z+.155,.111,.014,.008,m.shaft);
      }
    }
    box(f,0,.483,-.89,2.118,.116,.575,m.base);
    if (!lobby) box(f,0,.547,-.801,1.537,.014,.396,m.red);
    box(f,0,1.497,-3.309,2.21,.206,.578,m.jamb);
    window(f,2.239,1.505,3.637,-3.511,lobby ? m.glass[4] : m.iron,2,2,0,m.bronze);
    for (const side of hands) box(f,side*.063,2.348,-3.422,.032,.648,.06,m.copper);
    box(f,0,3.586,-2.261,1.438,.048,.155,m.light);
  }
  if (bank) {
    bankMark(k,f);
    camera(k,f,open ? 1 : -1);
    insignia(k,f,5.743,.063,.4,m.gold);
    letters(f,'恒丰银行',[.97,5.746,.053],1.235,.258,m.gold,.053);
    for (const side of hands) for (const z of [-.157,-.663]) {
      round(f(side*.92,5.277,z),.082,.183,m.shaft,9,.103);
      round(f(side*.92,5.179,z),.06,.029,m.light,8);
    }
    bronzeDoors(k,f,open);
    if (open) plates(k,f,false);
  } else {
    plates(k,f,true);
    canopy(k,f);
  }
}
