import { localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { box, facing, level, nave, office, officeRow, pane, pi, range, signs, type Jiayu } from './space-shanghai-bund-marina-centre-kit';
import { chair } from './space-shanghai-bund-marina-centre-furniture';

// An illustrative office behind the uppermost triple bay. The two facades
// use the true splayed western survey edge and the same clear curtain as
// the library. No copy of the skyline is baked into the boardroom window.
export function upperOffice(k: Jiayu) {
  const {shell,m,slab} = k, y = office, top = level(officeRow+1)-.495;
  const plan: Plan = [shell[0],shell[1],[-nave,-5.297],[2.327,-5.297],[2.327,-18.816],
    [-21.488,-18.816],[-21.488,shell[16][1]],shell[16]];
  slab(m.carpet,plan,y-.173,y);
  slab(m.white,plan,top,top+.235);
  const wall = (x: number,z: number,w: number,d: number) => box(m.marble,x,(y+top)/2,z,w,top-y,d);
  wall(-9.56,-18.716,23.805,.2);
  wall(2.242,-11.996,.179,13.578);
  wall(-21.386,-15.019,.222,7.566);
  wall(-1.361,-5.434,7.365,.266);
  wall(-5.154,-2.72,.202,5.379);
  const lift = localFace(2.115,-12.28,pi/2);
  for (const s of signs) {
    const u = s*2.068;
    box(m.frame,u,y+1.334,.02,2.244,2.67,.145,lift);
    for (const d of signs) box(m.steel,u+d*.491,y+1.262,.096,.973,2.538,.077,lift);
    box(m.dark,u,y+2.817,.023,.413,.189,.054,lift);
    box(m.lamp,u,y+2.829,.056,.109,.049,.021,lift);
  }
  box(m.walnut,-1.233,y+.438,-6.607,3.641,.856,1.197);
  box(m.cloth,-1.235,y+.831,-6.592,3.606,.168,1.118);
  const glass = (x0: number,x1: number,z: number) => {
    pane(m.glass,facing,x0,x1,y+.049,top-.063,z);
    for (const h of [y+.044,y+1.244,top-.058]) box(m.steel,(x0+x1)/2,h,z,x1-x0,.048,.075);
    for (const x of [x0,x1]) box(m.frame,x,(y+top)/2,z,.073,top-y,.083);
  };
  glass(-22.974,-9.497,-8.884);
  glass(-7.188,-4.901,-8.884);
  const partition = localFace(-4.882,-7.09,pi/2);
  pane(m.glass,partition,-1.79,1.79,y,top);
  for (const i of [-1,0,1]) box(m.steel,-4.882,(y+top)/2,-7.09+i*1.786,.077,top-y,.091);

  const table = localFace(-13.688,-4.579,0);
  slab(m.walnut,roundedPlan(table,3.467,1.043,3.357,22),y+.722,y+.811);
  slab(m.mahogany,roundedPlan(table,3.12,.834,3.109,20),y+.636,y+.728);
  for (const s of signs) {
    box(m.frame,-13.688+s*2.271,y+.324,-4.579,.229,.65,1.453);
    for (const j of range(4)) {
      const x = -15.934+j*1.494;
      chair(k,x,y,-4.579+s*1.467,s>0?pi:0,true);
      box(m.dark,x,y+.826,-4.579+s*.652,.534,.023,.332);
      box(m.white,x+.017,y+.843,-4.579+s*.651,.432,.012,.296);
    }
  }
  box(m.dark,-5.366,y+1.828,-2.824,.246,1.879,3.259);
  box(m.marine,-5.493,y+1.828,-2.824,.031,1.761,3.167);
  for (let i=0;i<14;i++) {
    const h = .293+.059*i+.183*Math.cos(i*1.72);
    box(m.white,-5.511,y+1.136+h/2,-4.159+i*.204,.022,h,.107);
  }
  for (const x of [-16.943,-10.086]) {
    box(m.walnut,x,y+.756,-13.798,4.564,.103,1.601);
    for (const s of signs) {
      box(m.frame,x+s*2.117,y+.369,-13.798,.105,.742,1.524);
      for (const d of signs) {
        const u = x+d*1.087;
        chair(k,u,y,-13.798+s*1.134,s>0?pi:0,true);
        box(m.steel,u,y+.946,-13.798+s*.198,.066,.299,.131);
        box(m.dark,u,y+1.218,-13.798+s*.254,.787,.489,.063);
        box(m.marine,u,y+1.225,-13.798+s*.289,.729,.419,.016);
        box(m.frame,u,y+.819,-13.798+s*.571,.537,.036,.194);
      }
    }
  }
  for (const x of [-17.872,-13.047,-8.224]) {
    box(m.walnut,x,y+.451,-18.175,4.702,.923,.62);
    for (const i of range(5)) {
      const u = x+(i-2)*.913;
      box(m.white,u,y+.46,-17.851,.892,.826,.068);
      box(m.frame,u,y+.716,-17.807,.266,.022,.038);
    }
  }
  for (const x of [-18.963,-12.019,-10.258]) {
    box(m.dark,x,y+1.101,-18.173,.847,.386,.435);
    for (const j of range(9)) {
      const h = .188+.139*Math.sin(j*1.096)**2;
      box([m.white,m.marine,m.dark][j%3],x-.367+j*.09,y+.912+h/2,-17.943,.082,h,.035);
    }
  }
  for (const z of [-2.021,-4.568,-7.13,-10.991,-13.834,-16.812]) {
    const w = z<-8 ? 15.103 : 11.227;
    box(m.steel,-12.286,top-.026,z,w,.057,.191);
    box(m.lamp,-12.286,top-.061,z,w-.133,.024,.145);
  }
}
