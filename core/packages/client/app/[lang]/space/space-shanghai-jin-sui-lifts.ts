import { localFace } from './space-shanghai-block';
import { pi, signs, type Kit } from './space-shanghai-jin-sui-kit';

// Five passenger cars and a service car in two facing banks. The lobby
// and the upper suite share the same threshold and landing coordinates.
export function lifts(k: Kit, floor: number, upper: boolean) {
  const {m,box,light,mark} = k;
  const h=upper ? 2.44 : 2.907;
  const back=-2.147, front=7.401;
  box(m.floor,0,floor+h*.5,back,4.147,h,.246);
  box(m.jade,0,floor+.093,back+.141,3.994,.186,.069);
  box(m.white,0,floor+h+.068,2.649,4.26,.14,9.883);
  box(m.dark,0,floor+h-.025,2.654,1.452,.062,9.429);
  for (let i=0;i<9;i++) box(m.lamp,0,floor+h-.064,-1.453+1.033*i,1.227,.044,1.022);
  for (const s of signs) {
    const f = localFace(s*1.914,0,s*pi/2);
    const stone = upper ? m.pale : m.jade;
    box(m.floor,0,floor+h/2,-.18,front-back,h,.294,localFace(s*1.914,2.627,s*pi/2));
    box(stone,s*2.65,floor+.081,.016,9.436,.162,.114,f);
    box(m.steel,s*2.65,floor+h-.051,.023,9.464,.074,.117,f);
    for (let j=0;j<3;j++) {
      const u=s*(.128+2.585*j), ch=upper ? 2.113 : 2.266;
      box(stone,u,floor+ch/2+.064,.011,1.671,ch+.162,.101,f);
      box(m.ink,u,floor+ch/2,.069,1.385,ch,.083,f);
      for (const t of signs) {
        box(m.steel,u+t*.334,floor+ch/2,.121,.654,ch-.028,.048,f);
        box(m.dark,u+t*.594,floor+ch/2,.148,.017,ch-.07,.009,f);
      }
      box(m.steel,u,floor+.019,.135,1.412,.039,.131,f);
      box(m.ink,u,floor+ch+.074,.098,.441,.099,.042,f);
      box(m.strip,u,floor+ch+.076,.123,.166,.036,.015,f);
      box(m.bronze,u+.963,floor+1.217,.039,.149,.442,.081,f);
      for (const t of signs) box(m.strip,u+.963,floor+1.211+t*.088,.092,.054,.05,.036,f);
      light(1.512*s,floor+h,Math.abs(u),.058);
    }
    for (let j=0;j<5;j++) {
      const z=-1.88+j*1.938;
      const a=s*1.85;
      m.jade.triangle([a,floor+.006,z+.918-.917*s],[s*1.233,floor+.006,z+.918],[a,floor+.006,z+.918+.917*s]);
    }
    box(m.jade,s*1.796,floor+.006,2.645,.136,.014,9.269);
    box(m.steel,s*1.328,floor+h-.024,2.499,.035,.056,9.033);
  }
  for (let j=0; j<6; j++) {
    const z=-1.735+j*1.729;
    m.jade.quad([-.116,floor+.008,z],[0,floor+.008,z+.116],[.116,floor+.008,z],[0,floor+.008,z-.116]);
  }
  box(m.dark,0,floor+1.435,back+.167,2.522,1.451,.118);
  box(m.bronze,0,floor+1.431,back+.239,2.374,1.305,.047);
  mark(m.white,localFace(0,back+.269,0),upper ? '27F' : '1F',[0,floor+1.467,0],upper ? 1.245 : .829,.536,.04);
}
