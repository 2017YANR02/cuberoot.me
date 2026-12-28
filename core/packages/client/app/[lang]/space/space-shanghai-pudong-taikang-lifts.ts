import type { Point } from './space-shanghai-block';
import { coreU, coreV, halves, pi, type Kit } from './space-shanghai-pudong-taikang-kit';

type Direction = -1|1;
const width=1.781;

// Paired three-car banks. Keep the gap between the jambs free, with
// the car doors set behind steel reveals and transom indicators.
function liftBank(k:Kit, centre:number, side:Direction, y:number, height:number) {
  const {box,m,bar} = k;
  for(const s of halves) {
    const x=(setback:number)=>centre+s*(width-setback);
    for(const v of [2.031,4.757,7.483]) {
      const z=v*side;
      box(m.frame,[x(.014),y+1.319,z],[.044,2.638,1.693]);
      box(m.steel,[x(.036),y+1.216,z],[.023,2.403,1.41]);
      box(m.black,[x(.049),y+1.208,z],[.006,2.415,.019]);
      for (const hand of halves) {
        box(m.steel,[x(.088),y+1.241,z+hand*.768],[.162,2.502,.103]);
      }
      box(m.bronze,[x(.087),y+2.467,z],[.179,.081,1.601]);
      box(m.amber,[x(.072),y+2.569,z],[.038,.031,.289]);
      box(m.black,[x(.04),y+1.246,z+side*.971],[.086,.439,.177]);
      bar(m.celadon,[x(.087),y+1.351,z+side*.971-.054],[x(.087),y+1.351,z+side*.971+.054],.032);
    }
    box(m.bronze,[x(.026),y+.063,side*4.878],[.079,.118,9.387]);
  }
  box(m.frame,[centre,y+height-.04,side*4.87],[.41,.103,9.452]);
  for(let i=0;i<7;i++) box(m.light,[centre,y+height-.107,side*(1.001+i*1.333)],[.177,.05,.215]);
}

function gates(k:Kit, u:number, side:Direction, y:number) {
  const {m,box,wall,bar} = k;
  const z=side*(coreV+.934);
  for (let i=-2;i<=2;i++) {
    const x=u+i*.961;
    box(m.steel,[x,y+.471,z],[.17,.942,1.26]);
    box(m.black,[x,y+.962,z],[.181,.047,1.282]);
    box(m.frame,[x,y+1.024,z+.398*side],[.171,.103,.244]);
    box(m.celadon,[x,y+1.074,z+.401*side],[.138,.018,.162]);
    box(m.light,[x,y+.914,z+.631*side],[.109,.045,.018]);
    if (i!==2) {
      wall(m.clear,[x+.131,z-.531*side],[x+.131,z+.05*side],y+.157,y+.926);
      bar(m.steel,[x+.131,y+.924,z-.528*side],[x+.131,y+.924,z+.052*side],.024);
    }
  }
  for (const s of halves) {
    const x=u+2.89*s;
    wall(m.clear,[u+2.041*s,z+.267*side],[x,z+.267*side],y+.071,y+1.132);
    box(m.steel,[x,y+.579,z+.267*side],[.061,1.163,.064]);
  }
}

// Narrow non-backlit lift-range numerals mounted beside each opening.
function numerals(k:Kit, text:string, u:number, y:number, side:Direction) {
  const glyphs:Record<string,string>={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','8':'abcdefg','9':'abcdfg'};
  const p:Record<string,[Point,Point]>={
    a:[[0,2],[1,2]],b:[[1,2],[1,1]],c:[[1,1],[1,0]],d:[[1,0],[0,0]],
    e:[[0,0],[0,1]],f:[[0,1],[0,2]],g:[[0,1],[1,1]],
  };
  for(const [i,digit] of [...text].entries()) {
    for(const part of glyphs[digit]) {
      const [a,b]=p[part],w=.166;
      k.bar(k.m.frame,[u+side*(i*.234+a[0]*w),y+a[1]*w,(coreV+.083)*side],
        [u+side*(i*.234+b[0]*w),y+b[1]*w,(coreV+.083)*side],.031,.031);
    }
  }
}

// The west bank is accessed from both lobbies. The high zone has
// a dedicated six-car hall on the east, as shown in the letting plan.
export function lifts(k:Kit, y:number, side:Direction, height:number, lobby=false) {
  const {span,m,box} = k;
  const doors = side===1?[0]:[-6.15,6.15];
  const ceiling = lobby?Math.min(6.81,height-.074):height-.087;
  let left=-coreU;
  for(const u of doors) {
    span(m.travertine,left,u-width,y,y+height,side*.012,side*coreV);
    span(m.travertine,u-width,u+width,y+ceiling,y+height-.016,side*.013,side*(coreV-.009));
    span(m.travertine,u-width-.057,u+width+.057,y,y+ceiling,side*.012,side*.304);
    left=u+width;
    liftBank(k,u,side,y,ceiling);
    if(lobby) {
      gates(k,u,side,y);
      const range = side===1?['41','31']:u<0?['30','19']:['18','3'];
      for(let i=0;i<2;i++) numerals(k,range[i],u-side*2.306,y+ceiling-.421-i*.53,side);
      box(m.bronze,[u,y+ceiling-.034,side*(coreV-.085)],[2*width+.01,.081,.249]);
    } else {
      box(m.steel,[u,y+ceiling-.091,side*(coreV-.075)],[2*width+.004,.179,.208]);
      const floor=y>100?'40':'9';
      k.mark(m.frame,floor,[u-side*2.239,y+1.61,side*(coreV+.006)],floor==='9'?.219:.384,.238,side===1?0:pi,.018);
    }
  }
  span(m.travertine,left,coreU,y,y+height,side*.012,side*coreV);
  if (y===0 && side===1) span(m.travertine,-coreU,coreU,0,14.21,-.013,.013);
}
