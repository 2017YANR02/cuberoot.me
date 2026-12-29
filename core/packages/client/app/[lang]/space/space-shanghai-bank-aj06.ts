import { between, block, localFace } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { box } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// IMP Shanghai. Photos 01–04 show the alternating grey flags, lawn strips,
// triple bracing on the young trees and curved steps at the south-east turn.
// https://vanshidc.com/loupan/shang-hai-huan-qiu-du-hui-plaza.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214325/439043
// Preserve G06's plinth and the separate tower entrance across the drive.
// Walk widths, planting heights, rear edge and night lighting are estimated.
const way = 1269024698;
export const bankAJ06: ShanghaiSite = {
  key: 'bankAJ06', ways: [], requires: [way],
  build(lots,material) {
    const [nw,ne,se] = lots.get('way/'+way)!.points;
    const {g,finish,group} = block('IMP riverside shop gardens',between(nw,se,.5),lots,material);
    const frame = localFace(0,0,Math.atan2(ne[1]-nw[1],ne[0]-nw[0]));
    const stone = new Members(g,exteriorFinish(finish('Silver grey flags',0xb8b3a5,.047,.78,.069),'court'));
    const grey = new Members(g,exteriorFinish(finish('Inlaid granite',0x777c7c,.06,.73,.058),'promenade'));
    const white = new Members(g,finish('Pale nosing',0xd7d4c9,.06,.68,.105));
    const steel = new Members(g,finish('Painted posts and grates',0x414e53,.32,.48,.04));
    const wood = new Members(g,finish('Stems and props',0x715238,.03,.87,.04));
    const grass = new Members(g,bedding(finish('Green swards',0x809550,.01,.92,.04)));
    const hedge = new Members(g,bedding(finish('Clipped edging',0x476332,.01,.93,.035)));
    const leaves = new Members(g,plantMaterial(finish('Young trees',0xb3cc89,.01,.88,.035)));
    const light = new Members(g,finish('Low garden lights',0xffda9d,.06,.36,1.92));
    const grade = -.16;
    const tile = (m: Members,x: number,z: number,w: number,d: number,y: number) =>
      m.quad(frame(x,y,z),frame(x,y,z+d),frame(x+w,y,z+d),frame(x+w,y,z));
    // Keep the base out of the original building rectangle. The west edge
    // follows Yaojiang Road (1213514665), with a clear roadside margin.
    function west(z: number) {
      return z<18.04 ? -50.58+(z-18.04)*9.56/67.39+5.2 : -50.58+(z-18.04)*3.83/63.75+5.2;
    }
    for (const [a,b] of [[-43,-31],[ -31,18.04],[18.04,31],[31,58]]) {
      stone.quad(frame(west(a),grade,a),frame(west(b),grade,b),frame(-27.55,grade,b),frame(-27.55,grade,a));
      grey.quad(frame(west(a),-.54,a),frame(west(b),-.54,b),frame(west(b),grade,b),frame(west(a),grade,a));
    }
    tile(stone,-27.55,-43,67.55,12,grade);
    tile(stone,27.55,-31,12.45,62,grade);
    tile(stone,-27.55,31,67.55,27,grade);
    // G06 rounds off this corner. Fill only the small recess below grade.
    tile(stone,15,24,12.55,7,grade);
    for (const [x,z,w,d] of [[6.2,-43,67.6,.18],[39.91,7.5,.18,100.8],[-1.55,57.92,83.1,.16]]) {
      box(grey,frame,x,-.33,z,w,.35,d);
    }

    // The linear paving pattern runs parallel to the shop front. Individual
    // stones change length and value. No materials are added per stone.
    let seed = 1269024698;
    const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for (let i=0;i<16;i++) {
      const z = 31.16+i*.42;
      for (let x=-36.4;x<38;) {
        const width = Math.min(38-x,1.2+.43*Math.floor(rand()*4));
        if (width>.14 && rand()<.39) tile(rand()<.62 ? grey : white,x,z,width-.02,.396,grade+.012);
        x+=width;
      }
    }
    for (const [x,z,w,d] of [[-31.95,-42,.46,98],[-34.65,-42,.16,98],
      [-41,-34.6,80,.41],[31.9,-42,.36,65],[35.2,-42,.15,65],[-36,38.1,54,.33]]) {
      tile(grey,x,z,w,d,grade+.022);
    }
    // Two risers at each shop entrance. Existing finished floor is +.21.
    for (const [x,z,a] of [[-6.29,31,0],[-4.3,-31,Math.PI],[-27.65,4,Math.PI/2],[27.65,-6.2,-Math.PI/2]]) {
      const [u,,v] = frame(x,0,z);
      const step = localFace(u,v,Math.atan2(ne[1]-nw[1],ne[0]-nw[0])+a);
      box(stone,step,0,-.054,.51,6.6,.158,.91);
      box(white,step,0,.035,.51,6.72,.061,.97);
      box(stone,step,0,.118,.194,6.45,.102,.42);
      box(white,step,0,.187,.194,6.52,.046,.46);
      box(light,step,0,.087,.414,6.22,.035,.027);
    }
    // Concentric stone lip on the turning forecourt, away from the doors.
    const arc = (r: number,h: number,t: number) => frame(16.1+r*Math.cos(t),h,44.3+r*Math.sin(t));
    for (let i=0;i<22;i++) {
      const a = -Math.PI*.7+i*.109, b = a+.109;
      for (const [r,y,h] of [[7.12,grade,.024],[6.6,.024,.208],[6.08,.208,.35]]) {
        white.quad(arc(r,y,a),arc(r,h,a),arc(r,h,b),arc(r,y,b));
        stone.quad(arc(r,h,a),arc(r-.52,h,a),arc(r-.52,h,b),arc(r,h,b));
      }
      grass.triangle(arc(0,.35,a),arc(5.56,.35,b),arc(5.56,.35,a));
    }
    for (const t of [-Math.PI*.7,-Math.PI*.7+22*.109]) {
      const sign = t< -1 ? 1 : -1;
      for (const [a,b,y] of [[0,5.56,.35],[5.56,6.08,.35],[6.08,6.6,.208],[6.6,7.12,.024]]) {
        const u = sign>0 ? a : b, v = sign>0 ? b : a;
        grey.quad(arc(u,grade,t),arc(u,y,t),arc(v,y,t),arc(v,grade,t));
      }
    }

    function lawn(x: number,z: number,w: number,d: number) {
      box(grey,frame,x,-.113,z,w,.118,d);
      box(grass,frame,x,-.056,z,w-.28,.076,d-.28);
    }
    for (const x of [-33.2,-23.3,-13.4,-3.5,6.4]) lawn(x,48.15,8.1,17.5);
    for (const [x,z,w,d] of [[-40.2,-23,6.3,29],[-39.52,15,5.4,28],[-19.3,-39,21,4.6],
      [17.3,-39,27.3,4.6],[36.7,-22,3.7,21],[35.8,14,4.4,16],[29.1,50.2,9.6,12.5]]) lawn(x,z,w,d);
    function hedgeRow(x: number,z: number,n: number,vertical=false) {
      for (let j=0;j<n;j++) {
        const h = .37+rand()*.2;
        const u = x+(vertical ? 0 : j*.83), v = z+(vertical ? j*.83 : 0);
        box(hedge,frame,u,h/2-.06,v,.87,h,.88);
        tile(grass,u-.376,v-.376,.752,.752,h-.057);
      }
    }
    hedgeRow(-26.5,40.29,8);
    hedgeRow(-6.66,40.36,8);
    hedgeRow(-39.6,5.1,18,true);
    hedgeRow(26,45.26,9);
    hedgeRow(36.7,-29,17,true);
    hedgeRow(-25.4,-39.27,13);

    // Keep the branch scaffold visible, as in the winter photographs.
    // The low forks are secured with individual braces and a steel collar.
    function tree(x: number,z: number,grate=false) {
      const h = 5.6+rand()*2.75, phase = rand()*6.28;
      const p = (r: number,a: number,y: number): Vec3 => frame(x+r*Math.cos(a),y,z+r*Math.sin(a));
      if (grate) {
        box(steel,frame,x,-.137,z,1.76,.092,1.76);
        for (let k=-3;k<=3;k++) box(grey,frame,x+k*.217,-.081,z,.126,.026,1.72);
      }
      drum(wood,frame,x,z,-.17,h*.61,.108,.054,6);
      drum(steel,frame,x,z,2.08,2.24,.159,.159,7);
      for (let i=0;i<3;i++) {
        const t = phase+i*Math.PI*2/3;
        wood.strut(p(grate ? .78 : 1.15,t,-.114),p(.114,t,2.19),.075,4);
      }
      for (let i=0;i<6;i++) {
        const t = phase+2.4*i, base = h*(.39+.036*i), r = 1.03+rand()*.98;
        const mid = p(r*.48,t,base+.16*h);
        const tip = p(r,t,h*(.79+rand()*.21));
        wood.strut(p(.01,t,base),mid,.062,3);
        wood.strut(mid,tip,.036,3);
        wood.strut(mid,p(1.16*r,t+.46,base+.28*h),.032,3);
        for (let j=0;j<6;j++) {
          const s = t+(j-2.5)*.283;
          const bottom = base+.83+rand()*.62, top = bottom+1.5+rand()*.7;
          leaves.quad(p(r*.43,s-.33,bottom),p(r*1.12,s-.31,top),p(r*1.12,s+.31,top),p(r*.43,s+.33,bottom),.002,.995,.445,.005);
        }
      }
    }
    for (const x of [-33.2,-23.3,-13.4,-3.5,6.4]) tree(x,43.55+rand()*.94);
    for (const [x,z] of [[-40.2,-32],[-40.2,-20],[-40.2,-12],[-39.6,22],[-39.7,27],
      [9.1,-39],[18.5,-39],[28.1,-39],[36.6,-14],[35.8,16],[27.1,51.2]]) tree(x,z);
    for (const [x,z] of [[-23.1,34.58],[-13.5,34.58],[6.5,34.58],[-31.6,-14],[-31.6,22]]) tree(x,z,true);
    // Shallow dark bowls under the glass awning, and the lighter kerb of
    // the curved drop-off seen looking across the south-east corner.
    for (const [x,z] of [[-10.6,32.6],[-2.1,32.6],[24.8,34.1],[30.9,24.4]]) {
      drum(steel,frame,x,z,grade,.32,.39,.677,9);
      drum(hedge,frame,x,z,.32,.56,.61,.624,9,false,false);
      drum(hedge,frame,x,z,.56,.84,.624,.285,9);
    }
    const curb = (a: number,r: number,h: number) => frame(40-Math.cos(a)*r,h,38-Math.sin(a)*r);
    for (let i=0;i<22;i++) {
      const a = i*Math.PI/44, b = (i+1)*Math.PI/44;
      grey.triangle(curb(a,8.86,-.124),curb(a,0,-.124),curb(b,8.86,-.124));
      white.quad(curb(a,9.09,-.105),curb(a,8.86,-.105),curb(b,8.86,-.105),curb(b,9.09,-.105));
    }
    for (const [x,z] of [[-34.2,30],[-34.2,-24],[29.8,34.2],[34.8,-33.4]]) {
      steel.strut(frame(x,grade,z),frame(x,5.37,z),.106);
      steel.chain([frame(x,5.31,z),frame(x-.83,5.57,z),frame(x-1.83,5.57,z)],.103);
      box(light,frame,x-1.31,5.511,z,.96,.049,.131);
    }
    for (const [x,z] of [[-29.5,40],[-19.7,40],[-9.92,40],[.11,40],[24.65,45],[-36,9],[-36,-16],[32,19]]) {
      box(steel,frame,x,.205,z,.247,.75,.23);
      box(light,frame,x,.56,z,.258,.113,.247);
      box(steel,frame,x,.665,z,.276,.102,.26);
    }
    for (const batch of [stone,grey,white,steel,wood,grass,hedge,leaves,light]) batch.flush();
    return group();
  },
};
