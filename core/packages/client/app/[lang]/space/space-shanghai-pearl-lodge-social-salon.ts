import { planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { clear, frame, pair, salon as f, tau, third, type SocialKit } from './space-shanghai-pearl-lodge-social-kit';
import { loungeChair } from './space-shanghai-pearl-lodge-social-seats';
import { gameTable } from './space-shanghai-pearl-lodge-social-table';

const west = -1.3, north = 1.7;
const shaft = 9.1, sleeve = 4.58;
const southZ = shaft*Math.sin(tau/3);
const east = shaft - Math.sqrt(sleeve**2-north**2);
const south = southZ - Math.sqrt(sleeve**2-(west+shaft/2)**2);
const height = clear-.056;

// Only two inside partitions enclose this room. Both meet the sleeves on
// the original concrete tubes. The outer glazed globe belongs to the tower.
function screens(k: SocialKit) {
  const { m, quad, box, drum, beam } = k;
  const pane = (t: Face, w: number, pink=false) => {
    const x = w/2;
    quad(pink ? m.blush : m.clear,t(-x,.059),t(x,.059),t(x,height-.071),t(-x,height-.071));
    box(t,m.nickel,[w,.061,.062],[0,.0305,0]);
    box(t,m.black,[w,.084,.068],[0,height-.042,0]);
    box(t,pink ? m.lilac : m.cool,[w,.009,.009],[0,height-.066,.036]);
  };
  const near=1.29, far=2.5;
  pane(frame(f,(west+near)/2,0,north),near-west);
  pane(frame(f,(east+far)/2,0,north),east-far+.007);
  for (const u of [west+.011,-.077,near-.058,far+.054]) {
    drum(m.black,f(u,height/2,north),.039,height,14);
    for (const y of [.058,height-.058]) drum(m.nickel,f(u,y,north),.04,.033,14);
  }
  for (const u of [near-.017,far+.017]) {
    box(f,m.silver,[.034,2.119,.067],[u,1.0595,north]);
    box(f,m.cool,[.009,2.061,.008],[u,1.045,north+.033]);
  }
  const lintel = frame(f,(near+far)/2,0,north);
  box(lintel,m.black,[far-near+.056,.073,.064],[0,2.1165,0]);
  box(lintel,m.nickel,[far-near+.062,.092,.07],[0,height-.046,0]);
  quad(m.clear,lintel(-.606,2.15),lintel(.606,2.15),lintel(.606,height-.09),lintel(-.606,height-.09));
  const t=frame(f,west,0,(south+north)/2,-tau/4);
  pane(t,south-north+.006,true);
  // Warm pink glazing with its circular applied pull, metal discs and
  // short frosted bands. This is the closed side return, not the entrance.
  const radius=.572;
  const p=(a: number,r: number,h: number)=>t(r*Math.cos(a),1.295+r*Math.sin(a),h);
  for (let j=0;j<40;j++) {
    const a=j*tau/40,b=(j+1)*tau/40;
    beam(m.gilt,p(a,radius,.018),p(b,radius,.018),.013,6);
    k.batch(m.blush).triangle(t(0,1.295,.015),p(a,radius,.015),p(b,radius,.015));
  }
  for (const s of pair) {
    box(t,m.gilt,[.108,.026,.036],[0,1.295+s*radius,.027],.01);
    k.orb(t,m.gilt,[s*.08,1.295,.045],[.054,.054,.043],10);
    box(t,m.wine,[.018,height,.051],[s*.868,height/2,.007]);
    box(t,m.lilac,[.012,height-.099,.012],[s*.878,height/2,.026]);
  }
}

function drinks(k: SocialKit) {
  const { m, drum } = k;
  // Two burgundy trays in narrow gilt frames beside the pink partition.
  for (const [x,z,h] of [[-1.034,2.11,.52],[-1.035,4.052,.486]]) {
    const t = frame(f,x,0,z);
    k.shade(t(0,0),.201);
    drum(m.gilt,t(0,.017),.193,.034,24);
    k.strip(t,m.wine,[0,.035,0],.179,.169,24);
    drum(m.gilt,t(0,h-.018),.214,.035,24);
    drum(m.wine,t(0,h+.005),.207,.013,24);
    for (let i=0;i<3;i++) {
      const a=tau*i/3+.348;
      drum(m.gilt,t(.188*Math.cos(a),h/2,.188*Math.sin(a)),.009,h-.054,8);
    }
  }
  // A small metal bin and contrasting rim.
  drum(m.nickel,f(-.581,.17,2.028),.126,.338,16,.133);
  drum(m.black,f(-.581,.341,2.028),.126,.009,16);
  k.strip(f,m.silver,[-.581,.347,2.028],.134,.011,16);

  // Set one swivel chair and its drink stand back from the southern glass.
  const seat=frame(f,3.043,0,3.902,-.717);
  loungeChair(k,seat);
  const a=frame(seat,.709,0,.121);
  k.shade(a(0,0),.218);
  drum(m.nickel,a(0,.017),.172,.034,18,.163);
  drum(m.gilt,a(0,.251),.022,.451,10);
  drum(m.gilt,a(0,.481),.234,.031,24);
  drum(m.wine,a(0,.498),.227,.009,24);
  k.lathe(a,m.wineGlass,[0,.504,0],[[.032,0],[.036,.01],[.037,.107],[.033,.106],[.031,.012]],12);
  k.strip(a,m.silver,[0,.611,0],.037,.003,12);
}

function vitrine(k: SocialKit) {
  const { m, drum, box, quad, lathe } = k;
  const t = frame(f,3.391,0,1.989);
  box(t,m.nickel,[1.06,.113,.451],[0,.0565,0],.027);
  box(t,m.gilt,[1.072,2.296,.052],[0,1.256,-.211],.023);
  box(t,m.cream,[1.001,2.19,.019],[0,1.253,-.182]);
  for (const s of pair) {
    box(t,m.gilt,[.025,2.325,.451],[s*.523,1.26,.002]);
    box(t,m.warm,[.015,2.264,.014],[s*.496,1.264,-.159]);
    box(t,m.nickel,[.016,2.342,.029],[s*.505,1.261,.214]);
    box(t,m.gilt,[.01,2.272,.014],[s*.009,1.262,.223]);
    box(t,m.gilt,[.011,.217,.021],[s*.034,1.21,.235]);
  }
  box(t,m.nickel,[1.067,.08,.46],[0,2.417,.003],.022);
  quad(m.clear,t(-.508,.109,.22),t(.508,.109,.22),t(.508,2.395,.22),t(-.508,2.395,.22));
  for (let i=0;i<=5;i++) {
    const y=.126+i*.449;
    box(t,m.silver,[1.029,.026,.402],[0,y,.01]);
    box(t,m.warm,[.978,.02,.054],[0,y-.012,-.116]);
    if (i===5) break;
    if (i%2) {
      for (let j=0;j<4;j++) {
        const p=frame(t,-.342+j*.228,y+.013,-.016);
        drum(m.gilt,p(0,.008),.059,.014,12,.047);
        lathe(p,m.wineGlass,[0,0,0],[
          [.046,.006],[.011,.026],[.007,.095],[.043,.124],[.066,.167],[.058,.251],
        ],12);
        k.strip(p,m.silver,[0,.251,0],.058,.002,12);
      }
    } else {
      for (let j=0;j<3;j++) {
        const p=frame(t,-.258+j*.251,y+.013,-.009);
        const h=.249+.061*((i+j)%2);
        lathe(p,[m.wine,m.velvet,m.leaf][j],[0,0,0],[
          [.041,0],[.047,.018],[.044,h-.105],[.034,h-.085],[.017,h-.071],[.015,h],
        ],12);
        drum(m.gilt,p(0,h),.02,.036,10);
        drum(m.cream,p(0,.093),.047,.064,12);
      }
    }
  }
  k.light(t(0,1.879,.073));
}

// The window edge is circular around the tower. The boundary changes
// curvature twice at the pier sleeves, so never bridge across a shaft.
function ceiling(k: SocialKit) {
  const { m, g, drum, light } = k;
  const R=6.495, rs=sleeve+.008;
  const alpha=Math.acos((shaft**2+R**2-rs**2)/(2*shaft*R));
  const a0=Math.PI-Math.asin(north/rs), a1=Math.atan2(R*Math.sin(alpha),R*Math.cos(alpha)-shaft);
  const a2=Math.atan2(R*Math.sin(tau/3-alpha)-southZ,R*Math.cos(tau/3-alpha)+shaft/2);
  const a3=-Math.acos((west+shaft/2)/rs);
  const path: Plan = [planPoint(f,west,north)];
  const arc = ([x,z]: Point, r: number,start: number,end: number,n: number,first: number) => {
    for (let i=first;i<=n;i++) {
      const a=start+(end-start)*i/n;
      path.push(planPoint(f,x+r*Math.cos(a),z+r*Math.sin(a)));
    }
  };
  arc([shaft,0],rs,a0,a1,10,0);
  arc([0,0],R,alpha,tau/3-alpha,24,1);
  arc([-shaft/2,southZ],rs,a2,a3,12,1);
  g.extrude({points:path},third+height,.04,m.soffit);
  k.strip(f,m.cool,[0,height-.005,0],R-.115,.024,24,alpha,tau/3-alpha,true);
  for (const [u,v] of [[.476,3.517],[-.683,2.307],[1.917,2.281],[2.116,4.535],[3.235,3.42],[.655,5.684]]) {
    drum(m.silver,f(u,height-.012,v),.081,.031,14,.086);
    drum(m.cool,f(u,height-.029,v),.056,.012,14);
    light(f(u,height-.051,v));
  }
  drum(m.frost,f(.272,height-.023,2.419),.078,.046,12);
  drum(m.nickel,f(.272,height-.047,2.419),.048,.024,12);
  drum(m.frost,f(.272,height-.062,2.419),.032,.017,12,.045);
}

export function glassSalon(k: SocialKit) {
  screens(k);
  ceiling(k);
  gameTable(k);
  drinks(k);
  vitrine(k);
}
