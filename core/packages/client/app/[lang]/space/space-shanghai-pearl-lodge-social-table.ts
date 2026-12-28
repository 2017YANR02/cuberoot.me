import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { frame, pair, salon, tau, type SocialKit } from './space-shanghai-pearl-lodge-social-kit';

const table = frame(salon,.476,0,3.517);

function seat(k: SocialKit, f: Face) {
  const { m, add, box, beam, drum, quad, shade } = k;
  shade(f(0,0),.262);
  // Five small twin-wheel castors and a polished gas column support the
  // open-backed mesh chairs visible around the glass room's automatic table.
  for (let i=0;i<5;i++) {
    const t = frame(f,0,0,0,tau*i/5);
    beam(m.nickel,t(0,.103),t(.244,.07),.033,4,.039);
    drum(m.black,t(.244,.059),.017,.041,8);
    add(t,m.black,[.244,.026,0],new THREE.CylinderGeometry(.026,.026,.036,8).rotateX(Math.PI/2));
  }
  drum(m.black,f(0,.162),.044,.181,12,.036);
  drum(m.silver,f(0,.314),.029,.178,10);
  box(f,m.black,[.276,.061,.326],[0,.379,-.035],.025);
  box(f,m.frost,[.481,.063,.472],[0,.409,0],.028);
  box(f,m.ink,[.497,.081,.477],[0,.459,.013],.038,-.046);
  const at = (u: number,v: number,depth = 0) => {
    const z = -.229-.092*v+.039*Math.sin(tau*.53*v)+.039*u*u;
    return f(.236*u*(1-.08*Math.sin(Math.PI*v)),.498+.528*v,z+depth);
  };
  // Macro mesh as a slightly bowed back with a rounded waist and a
  // separate white load-bearing spline split in two at the shoulder.
  for (let j=0;j<7;j++) {
    const a=j/7,b=(j+1)/7;
    for (let i=0;i<5;i++) {
      const u=-1+.4*i,w=u+.4;
      quad(m.ink,at(u,a),at(w,a),at(w,b),at(u,b));
      const p = (x: number,y: number) => at(x,y,-.01);
      quad(m.black,p(w,a),p(u,a),p(u,b),p(w,b));
    }
    for (const s of pair) beam(m.frost,at(s,a),at(s,b),.032,6);
  }
  for (const h of [0,1]) for (let i=0;i<5;i++) {
    beam(m.frost,at(i*.4-1,h),at(i*.4-.6,h),.033,6);
  }
  for (const s of pair) {
    const a = new THREE.CatmullRomCurve3([
      [0,.384,-.21],[.05*s,.468,-.281],[.038*s,.698,-.339],
      [.062*s,.883,-.39],[.194*s,.983,-.33],
    ].map(([u,y,z])=>new THREE.Vector3(u,y,z)));
    add(f,m.frost,[0,0,0],new THREE.TubeGeometry(a,10,.023,5,false));
    beam(m.nickel,f(s*.211,.414,-.039),f(s*.269,.642,-.052),.019,6);
    box(f,m.black,[.059,.038,.244],[s*.262,.663,-.04],.018);
  }
  beam(m.nickel,f(0,.961,-.335),f(0,1.123,-.314),.032);
  box(f,m.frost,[.24,.135,.076],[0,1.132,-.322],.035,.133);
  box(f,m.ink,[.254,.154,.079],[0,1.126,-.284],.036,.133);
}

// The upper blue faces and off-white sides are separate parts of each
// tile, without internal faces where they meet. Keep all four walls closed.
function tiles(k: SocialKit, f: Face) {
  const { m, quad } = k;
  const x=.017, z=.023;
  for (let j=0;j<17;j++) for (let b=0;b<2;b++) {
    const y=.797+b*.024, centre=(j-8)*.0352;
    const p = (i: number, h: number, scale=1) => f(centre+scale*x*[-1,1,1,-1][i%4],y+h,.345+scale*z*[-1,-1,1,1][i%4]);
    for (let i=0;i<4;i++) {
      quad(m.frost,p(i,0),p(i,.019),p(i+1,.019),p(i+1,0));
      quad(m.blue,p(i,.019),p(i,.023,.95),p(i+1,.023,.95),p(i+1,.019));
    }
    quad(m.blue,p(0,.023,.95),p(3,.023,.95),p(2,.023,.95),p(1,.023,.95));
  }
}

export function gameTable(k: SocialKit) {
  const { m, box, strip, drum, lathe, shade } = k;
  shade(table(0,0),.376);
  // Polished single-pedestal automatic table, glass foot and service apron.
  drum(m.blue,table(0,.021),.302,.037,16,.321);
  drum(m.clear,table(0,.047),.329,.017,16);
  strip(table,m.nickel,[0,.056,0],.325,.011,16);
  lathe(table,m.silver,[0,.051,0],[
    [.194,0],[.158,.023],[.099,.075],[.082,.141],[.078,.415],[.103,.453],[.171,.492],
  ],20);
  drum(m.black,table(0,.562),.199,.043,16,.226);
  box(table,m.nickel,[.835,.132,.835],[0,.635,0],.061);
  box(table,m.frost,[.976,.118,.976],[0,.708,0],.052);
  box(table,m.black,[.984,.019,.984],[0,.748,0],.008);
  box(table,m.frost,[1.026,.057,1.026],[0,.767,0],.027);
  box(table,m.leaf,[.907,.013,.907],[0,.7905,0]);
  for (let i=0;i<4;i++) {
    const t = frame(table,0,0,0,tau*i/4);
    box(t,m.nickel,[.681,.003,.006],[0,.798,.398]);
    box(t,m.ink,[.084,.006,.027],[.234,.797,.477]);
    for (let j=0;j<3;j++) box(t,j===0?m.red:m.blue,[.013,.003,.011],[.216+.018*j,.801,.477]);
    box(t,m.silver,[.076,.012,.022],[.001,.691,.488],.005);
    box(t,m.black,[.039,.009,.015],[.001,.69,.5]);
    tiles(k,t);
    seat(k,frame(t,0,0,.896,Math.PI));
  }
  drum(m.nickel,table(0,.801),.097,.009,32);
  drum(m.black,table(0,.808),.084,.007,28);
  strip(table,m.frost,[0,.812,0],.076,.008,28);
  drum(m.silver,table(0,.815),.047,.009,20,.039);
  for (const s of pair) {
    const die = frame(table,.013*s,.822,0,s*.163);
    box(die,m.frost,[.018,.012,.018],[0,0,0]);
    for (let j=0;j<(s>0?1:3);j++) {
      const x = s>0 ? 0 : (j-1)*.0045;
      drum(s>0?m.red:m.black,die(x,.0064,x),.0018,.0008,5);
    }
  }
}

