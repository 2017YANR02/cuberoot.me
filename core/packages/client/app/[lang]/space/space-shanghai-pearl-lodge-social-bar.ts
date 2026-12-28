import * as THREE from 'three';
import { planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { first, frame, pair, tau, theatre, type SocialKit } from './space-shanghai-pearl-lodge-social-kit';
import { cinemaU } from './space-shanghai-pearl-lodge-social-seats';

const top = .983;
function basin(k: SocialKit, f: Face) {
  const { m, g, drum, beam, add, lathe } = k;
  const bowl = frame(f,.746,0,-.008);
  const hole: Plan = Array.from({length:24},(_,i) =>
    planPoint(bowl,.249*Math.cos(tau*i/24),.249*.714*Math.sin(tau*i/24)));
  // A real elliptical cut-out with a recessed steel bowl and drain.
  const worktop = roundedPlan(f,1.396,.32,8,48);
  g.extrude({points:worktop,holes:[hole]},first+top-.062,.062,m.stone);
  lathe(bowl,m.silver,[0,top,0],[
    [.266,-.007],[.267,.008],[.246,.012],[.235,-.044],[.19,-.117],[.04,-.145],
  ],24,.714);
  drum(m.nickel,bowl(0,top-.145),.042,.005,12);
  drum(m.black,bowl(0,top-.141),.024,.006,12);
  const tap = new THREE.CatmullRomCurve3([
    [.231,.044],[.231,.263],[.211,.32],[.148,.351],[.081,.323],[.061,.27],
  ].map(([v,y])=>new THREE.Vector3(0,y,v)));
  add(bowl,m.silver,[0,top,0],new THREE.TubeGeometry(tap,14,.014,8,false));
  drum(m.silver,bowl(0,top+.061,.231),.029,.127,12,.022);
  drum(m.nickel,bowl(0,top+.273,.061),.02,.039,12);
  drum(m.black,bowl(0,top+.253,.061),.015,.004,10);
  beam(m.nickel,bowl(0,top+.073,.23),bowl(.068,top+.087,.23),.034,10);
  beam(m.silver,bowl(.061,top+.087,.23),bowl(.076,top+.156,.217),.012,8);
}

function stemware(k: SocialKit, f: Face) {
  const { m, beam, box, drum, lathe } = k;
  // Two separate slots keep the wide foot above the rail and the bowl
  // inverted underneath. The narrow stems have a real gap to either side.
  const y = 2.222;
  for (const s of pair) {
    for (const d of pair) {
      const x = .832*s, v = .215*d;
      drum(m.silver,f(x,2.534,v),.035,.031,10);
      drum(m.nickel,f(x,2.383,v),.009,.322,8);
      box(f,m.silver,[1.649,.017,.014],[0,y,d*.108+s*.017]);
    }
    beam(m.nickel,f(.833*s,y,-.225),f(.833*s,y,.225),.014);
    beam(m.silver,f(-.837,y,.214*s),f(.837,y,.214*s),.013);
    for (let j=0;j<8;j++) {
      const x = -.721+j*.206, v=s*.108;
      const t = frame(f,x,y,v);
      drum(m.wineGlass,t(0,.017),.04,.01,12,.038);
      drum(m.silver,t(0,.012),.04,.003,12,.039);
      if ((j+(s===1?1:0))%3) {
        lathe(t,m.wineGlass,[0,0,0],[
          [.033,-.211],[.044,-.156],[.039,-.133],[.021,-.113],[.005,-.099],[.004,.017],
        ],10);
        k.strip(t,m.silver,[0,-.212,0],.033,.002,10,0,tau,true);
      } else {
        lathe(t,m.wineGlass,[0,0,0],[
          [.021,-.24],[.024,-.174],[.02,-.121],[.006,-.091],[.004,.017],
        ],10);
        k.strip(t,m.silver,[0,-.24,0],.021,.002,10,0,tau,true);
      }
    }
  }
}

function fridge(k: SocialKit) {
  const { m, box, beam, drum, shade } = k;
  const f = frame(theatre,.524,0,-3.587,.082);
  shade(f(0,0),.327,.349);
  for (const s of pair) for (const d of pair) drum(m.black,f(.246*s,.044,.243*d),.037,.085,8);
  box(f,m.black,[.562,.113,.539],[0,.112,0],.042);
  box(f,m.red,[.658,1.492,.597],[0,.875,-.034],.091);
  box(f,m.black,[.629,1.425,.048],[0,.882,.261],.021);
  for (const [h,height] of [[.662,1.048],[1.406,.419]]) {
    box(f,m.red,[.661,height,.148],[0,h,.305],.068);
    const a = h+height*.23;
    for (const s of pair) {
      beam(m.nickel,f(s*.095-.093,a,.377),f(s*.095-.093,a,.414),.018,8);
      box(f,m.silver,[.025,.033,.03],[.321,h+s*height*.291,.251],.011);
    }
    beam(m.silver,f(-.232,a,.415),f(.053,a,.415),.022,10);
  }
}

function espresso(k: SocialKit, f: Face) {
  const { m, box, beam, drum } = k;
  box(f,m.black,[.237,.035,.315],[0,.0175,0],.015);
  box(f,m.red,[.245,.283,.121],[0,.141,.094],.036);
  box(f,m.red,[.249,.105,.307],[0,.27,.008],.047);
  box(f,m.silver,[.224,.021,.172],[0,.039,-.067],.009);
  for (let j=0;j<6;j++) box(f,m.black,[.171,.005,.006],[0,.051,-.115+j*.019]);
  for (const s of pair) {
    drum(m.nickel,f(.043*s,.212,-.068),.035,.035,10,.026);
    drum(m.black,f(.043*s,.187,-.068),.009,.024,8);
    drum(m.frost,f(.043*s,.085,-.068),.031,.064,12,.038);
    drum(m.wine,f(.043*s,.118,-.068),.032,.004,12);
    beam(m.frost,f(.043*s,.109,-.068),f(.095*s,.094,-.068),.007,6);
    beam(m.frost,f(.095*s,.094,-.068),f(.069*s,.075,-.068),.007,6);
    box(f,m.silver,[.032,.028,.009],[.061*s,.274,-.148],.004);
  }
  beam(m.nickel,f(.125,.238,.002),f(.17,.218,-.058),.016,8);
  beam(m.silver,f(.17,.218,-.058),f(.194,.085,-.047),.009,8);
}

function service(k: SocialKit) {
  const { m, box, drum, lathe } = k;
  const f = frame(theatre,-.866,0,-3.917,-.167);
  box(f,m.black,[1.648,.821,.381],[0,.412,0],.031);
  for (const s of pair) {
    box(f,m.ink,[.808,.704,.027],[s*.408,.42,.199],.012);
    box(f,m.silver,[.139,.014,.022],[s*.14,.717,.222]);
  }
  box(f,m.stone,[1.703,.051,.441],[0,.842,0],.019);
  for (let i=0;i<5;i++) {
    const x = -.392-.083*i, h=.234+.028*(i%3);
    const t = frame(f,x,.867,-.05+(i%2)*.116);
    lathe(t,[m.leaf,m.wine,m.black][i%3],[0,0,0],[
      [.027,0],[.034,.009],[.034,h-.082],[.015,h-.054],[.013,h],
    ],10);
    drum(m.gilt,t(0,h),.015,.043,10);
    drum(m.cream,t(0,.074),.035,.054,10);
  }
  // Two unbranded microphones sit in the charging base, beside a remote.
  box(f,m.black,[.314,.066,.177],[.048,.897,.024],.026);
  for (const s of pair) {
    const t=frame(f,.044+s*.078,.924,.017);
    drum(m.nickel,t(0,.073),.018,.158,10,.021);
    drum(m.black,t(0,.153),.024,.025,10);
    k.orb(t,m.silver,[0,.182,0],[.031,.036,.031],10);
    drum(m.nickel,t(0,.184),.032,.008,10);
  }
  box(f,m.nickel,[.109,.023,.205],[.409,.879,.052],.01);
  for (let j=0;j<4;j++) box(f,m.black,[.072,.006,.016],[.409,.893,j*.035]);
}

export function waterBar(k: SocialKit) {
  const { m, box, drum, lathe, light, shade } = k;
  const f=frame(theatre,cinemaU,0,-2.51);
  shade(f(0,0),1.31,.285);
  box(f,m.black,[2.375,.112,.457],[0,.056,.026],.045);
  box(f,m.stone,[2.552,.814,.049],[0,.514,.267],.02);
  for (const x of [-.514,.324]) box(f,m.black,[.046,.814,.454],[x,.514,.012]);
  for (const s of pair) {
    box(f,m.black,[.066,.815,.492],[1.239*s,.518,0],.027);
    // Purple cut-glass table lights flank the sink and coffee machine.
    const t=frame(f,1.206*s,top,.051);
    drum(m.nickel,t(0,.018),.092,.033,12,.081);
    lathe(t,m.iris,[0,0,0],[[.072,.032],[.097,.086],[.076,.144],[.022,.185],[.004,.186]],8);
    for (let j=0;j<8;j++) {
      const a=j*tau/8;
      k.beam(m.lilac,t(.094*Math.cos(a),.086,.094*Math.sin(a)),
        t(.073*Math.cos(a),.147,.073*Math.sin(a)),.007);
    }
    light(t(0,.201));
  }
  box(f,m.iris,[2.391,.021,.024],[0,.149,.293]);
  basin(k,f);
  stemware(k,f);
  espresso(k,frame(f,-.793,top,-.018));
  fridge(k);
  service(k);
}
