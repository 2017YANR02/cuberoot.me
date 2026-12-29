import { block, front, length, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Yaohua Jingyao, the shorter pair in the middle row of parcel 11-3.
// Shanghai Housing Administration, site plan and aerial, 4# and 5# both 25F:
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://cdn.shanghai.nyu.edu/sites/default/files/media/p-residential-life-2-2_0.jpg
// The west ends are visible above the low pavilion in Fig. 2-5:
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=73
// https://fgj.sh.gov.cn/tpxw/20230209/435fe56dfdfe4d83a66923edf5c5e2cf.html
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// https://cdn.shanghai.nyu.edu/sites/default/files/media/nyu00280_1.jpg (T5 gate)
// Floor pitch, loggia depths, roof screens and interior lighting are estimates.
const ways = [1269024706, 1315337020];
const grade = .77, first = grade+4.05, pitch = 3, rows = 24;
const roof = first+pitch*rows;

// Dimension the end elevations from north to south, mirrored across each
// building. Keep the pane winding outward on both sides of the block.
function face(a: Point, b: Point, mirror = false) {
  const f = front(a,b), w = length(a,b);
  const x = (u: number) => (u-w/2)*(mirror ? -1 : 1);
  const pt = (u: number, y: number, d: number) => f(x(u),y,d);
  function box(m: Members, l: number, r: number, lo: number, hi: number, back: number, out: number) {
    solid(m,f,[x((l+r)/2),(lo+hi)/2,(back+out)/2],[r-l,hi-lo,out-back]);
  }
  function pane(m: Members, l: number, r: number, lo: number, hi: number,
    d: number, u = 0, cols = 1, v = 0, floors = 1) {
    const left = mirror ? r : l, right = mirror ? l : r;
    m.quad(pt(right,lo,d),pt(right,hi,d),pt(left,hi,d),pt(left,lo,d),u+cols,v,u,v+floors);
  }
  function reveals(m: Members, l: number, r: number, lo: number, hi: number, back: number, out: number) {
    const left = mirror ? r : l, right = mirror ? l : r;
    m.quad(pt(left,lo,back),pt(left,hi,back),pt(left,hi,out),pt(left,lo,out));
    m.quad(pt(right,lo,out),pt(right,hi,out),pt(right,hi,back),pt(right,lo,back));
  }
  return { w, pt, box, pane, reveals };
}
type Elevation = ReturnType<typeof face>;

export const bankS08: ShanghaiSite = {
  key: 'bankS08', ways,
  build(lots,material) {
    const {g,outline,finish,group} = block('Yaohua Jingyao 4 and 5',[-2415,9227],lots,material);
    const wall = new Members(g,exteriorFinish(finish('Warm grey wall panels',0xccc6b9,.046,.71,.037),'cladding'));
    const ivory = new Members(g,finish('Projecting slab bands',0xddd7ca,.054,.59,.061));
    const glass = new Members(g,curtain(finish('Apartment glass',0x40566a,.297,.223,.004),'apartment'));
    const rail = new Members(g,architecturalGlass(finish('Glass guards',0x91a5af,.13,.18,.004)));
    const frame = new Members(g,finish('Window frame',0x272a30,.36,.36,.016));
    const zinc = new Members(g,exteriorFinish(finish('Recess cladding',0x42474d,.273,.46,.028),'louvre'));
    const stone = new Members(g,exteriorFinish(finish('Entry limestone',0xd5cfc4,.05,.68,.052),'cladding'));
    const steel = new Members(g,finish('Brushed aluminium',0x929da2,.54,.31,.04));
    const warm = new Members(g,finish('Warm room light',0xffd59c,.026,.47,.59));
    const cool = new Members(g,finish('Cool room light',0xcfdee9,.021,.52,.42));

    // Break the repetitive facade at apartment boundaries. The blue glass
    // uses the shared day/night shader. Occasional recessed lit openings
    // also retain their colour in baked distance views.
    function windows(e: Elevation, l: number, r: number, depth: number, seed: number, cols: number) {
      const dx = (r-l)/cols;
      e.pane(glass,l,r,first,roof,depth,seed,cols,1,rows);
      for (let j = 1; j < cols; j++) {
        const u = l+j*dx;
        e.box(frame,u-.031,u+.031,first,roof,depth-.02,depth+.053);
      }
      for (let i = 0; i < rows; i++) {
        const n = Math.imul(seed+i*419, 0x45d9f3b);
        const h = Math.imul(n^(n>>>16), 0x45d9f3b)>>>0;
        const u = l+(Math.floor(h/19)%cols)*dx;
        const y = first+i*pitch;
        e.pane(frame,l,r,y+1.143,y+1.205,depth+.042);
        if (h%19 > 2) {
          if (h%19 < 8) {
            const under = y+1.68-.175*(h%6);
            e.pane(h%2 ? steel : zinc,u+.05,u+dx-.05,under,y+2.58,depth+.019);
            e.pane(frame,u+.05,u+dx-.05,under,under+.071,depth+.028);
          }
          continue;
        }
        const lo = y+.49+.123*(h%4);
        const curtainWidth = dx*(.075+.058*(h%5));
        e.pane(h%7 < 2 ? cool : warm,u+curtainWidth,u+dx-.064,lo,y+2.55,depth+.017);
        e.pane(zinc,u+.044,u+curtainWidth,y+.45,y+2.56,depth+.023);
      }
    }

    // Full-height balcony stacks. The doors stand behind the outer rail,
    // the dark return and the narrow strip of condenser grilles.
    function loggia(e: Elevation, l: number, r: number, seed: number, end: boolean) {
      const split = r-(end ? .89 : 1.01);
      e.reveals(zinc,l,r,first,roof,-.98,.025);
      windows(e,l,split,-.94,seed,2);
      e.pane(frame,split,r,first,roof,-.72);
      e.box(zinc,split-.064,split+.064,first,roof,-.96,-.035);
      for (let i = 0; i < rows; i++) {
        const y = first+i*pitch;
        const mid = (l+split)*.5;
        e.pane(rail,l+.036,split-.052,y+.18,y+1.18,-.091);
        e.pane(end ? wall : zinc,l,split,y+.226,y+(end ? .69 : .57),-.053);
        e.pane(steel,mid-.032,mid+.032,y+.24,y+1.211,-.048);
        frame.strut(e.pt(l,y+1.213,-.093),e.pt(split,y+1.213,-.093),.064);
        e.box(steel,split+.074,r-.075,y+.735,y+1.388,-.725,-.395);
        e.pane(zinc,split+.138,r-.14,y+.812,y+1.302,-.387);
        for (const h of [.934,1.097]) {
          e.pane(steel,split+.134,r-.136,y+h,y+h+.044,-.373);
        }
        if (end) e.box(ivory,l,r,y-.195,y+.24,-1.015,.19);
      }
    }

    // The south face has a broad, pale rectangular surround and a narrower
    // glazed stack outside it at the east end. The bands stop at the pier.
    function south(e: Elevation, seed: number) {
      const { w, box, pane } = e;
      const l = 1.08, r = w-5.6, dx = (r-l)/4;
      box(ivory,0,l,first-.06,roof+1.22,-.54,.39);
      box(ivory,r,r+.94,first-.06,roof+1.22,-.41,.39);
      for (let j = 0; j < 4; j++) {
        const a = l+j*dx, b = a+dx;
        windows(e,a,b-3.37,-.051,seed+j*10,4);
        loggia(e,b-3.37,b,seed+j*10+5,false);
        box(frame,b-3.429,b-3.36,first,roof,-.13,.074);
      }
      windows(e,r+.94,w,-.094,seed+40,4);
      box(zinc,w-1.68,w-1.44,first,roof,-.13,.021);
      for (let i = 0; i <= rows; i++) {
        const y = first+i*pitch;
        box(ivory,l,r,y-.34,y+(i === rows ? 1.22 : .484),-1.028,.364);
        box(zinc,r+.94,w,y-.28,y+.24,-.19,.078);
      }
      pane(zinc,r+.94,w,roof+.24,roof+.87,-.06);
      box(zinc,0,w,grade,first,-.74,-.34);
      pane(glass,1,w-1,grade+.17,first-.28,-.287,seed+46,18);
      for (let j = 0; j < 7; j++) {
        const u = .54+(w-1.08)*j/6;
        box(stone,u-.37,u+.37,grade,first,-.44,.143);
      }
      box(stone,0,w,first-.46,first,-.58,.18);
    }

    // Across the river the paired west ends are more prominent than the
    // long fronts. Model the narrow open bay, dark service strip, full-height
    // pale return and deeply cut slit as separate planes.
    function endWall(e: Elevation, seed: number) {
      const {box,pane,w} = e;
      box(wall,0,.64,grade,roof+.86,-.52,.14);
      loggia(e,.64,3.97,seed,true);
      windows(e,3.97,5.48,-.113,seed+4,2);
      box(ivory,5.48,6.04,grade,roof+.86,-.43,.178);
      box(zinc,6.04,9.74,grade,roof+.54,-.65,-.09);
      // The slot stops below the parapet. Return its two jambs to the
      // deeper graphite lining, so the joint remains legible across the river.
      const left = 11.18, right = 11.72;
      box(wall,9.74,left,grade,roof+1.04,-.57,.176);
      box(frame,left,right,first,roof-1.53,-.51,-.095);
      box(wall,left,right,grade,first,-.52,.167);
      box(wall,left,right,roof-1.53,roof+1.04,-.52,.167);
      box(wall,right,w,grade,roof+1.04,-.63,.193);
      box(frame,9.39,9.74,grade,roof+.61,-.11,.083);
      box(steel,6.04,6.14,first,roof+.61,-.11,.078);
      for (const u of [6.62,8.31,9.33,w-2.16]) {
        const d = u>10 ? .197 : -.086;
        pane(u>10 ? steel : frame,u-.018,u+.018,grade,roof+.49,d);
      }
      for (let i = 0; i < rows; i++) {
        const y = first+i*pitch;
        box(zinc,3.97,5.48,y-.34,y+.29,-.25,.06);
        pane(frame,6.92,7.85,y+.67,y+2.22,-.058);
        pane(glass,7.035,7.74,y+.82,y+2.04,-.047,seed+7,1,i+1);
        pane(zinc,7.035,7.74,y+1.22,y+1.32,-.036);
        pane(steel,6.99,7.78,y+.756,y+.83,-.031);
        pane(zinc,left,right,y+.21,y+.65,-.071);
        if (i%5 === 0) pane(steel,right,w,y-.053,y+.02,.218);
        if (i%3 === 1) {
          for (let k = 0; k < 4; k++) pane(zinc,4.09,5.37,y+2.14+k*.122,y+2.216+k*.122,.026);
        }
      }
      box(ivory,.64,5.48,roof-.12,roof+.86,-1.03,.17);
      pane(glass,.64,5.48,grade,first,-.13,seed+9,3);
      box(stone,.64,5.48,grade,grade+.41,-.22,.1);
    }

    function northWing(e: Elevation, seed: number) {
      const {box,pane,w} = e;
      const shaft = w*.53;
      box(wall,0,.81,grade,roof+.92,-.54,.171);
      windows(e,.81,shaft,-.14,seed,6);
      box(zinc,shaft,shaft+2.84,grade,roof+.84,-.47,.053);
      windows(e,shaft+2.84,w-.91,-.21,seed+10,3);
      box(wall,w-.91,w,grade,roof+.92,-.49,.132);
      for (let i = 0; i < rows; i++) {
        const y = first+i*pitch;
        box(ivory,.81,shaft,y-.35,y+.411,-.28,.202);
        box(zinc,shaft+2.84,w-.91,y-.37,y+.32,-.31,.078);
        pane(glass,shaft+.84,shaft+1.69,y+.76,y+2.116,.071,seed+15,1,i+1);
      }
      box(wall,0,w,roof-.39,roof+.96,-.55,.15);
      pane(glass,.81,w-.91,grade,first,-.22,seed+19,7);
      box(stone,.81,w-.91,grade,grade+.42,-.29,.095);
    }

    // The northern notch is retained at each level. T5 has a glazed
    // entrance booth under its metal-framed canopy in NYU's move-in photo.
    function entrance(e: Elevation, student: boolean, seed: number) {
      const {w,pt,box,pane} = e;
      const mid = w/2;
      windows(e,0,w,-.082,seed,4);
      for (let i = 0; i < rows; i++) {
        const y = first+i*pitch;
        box(zinc,0,w,y-.27,y+.28,-.16,.095);
        frame.strut(pt(0,y+1.18,.175),pt(w,y+1.18,.175),.078);
      }
      box(stone,0,w,roof-.12,roof+.43,-.24,.15);
      pane(glass,0,w,grade,first,-.07,seed+5,4);
      box(frame,mid-.062,mid+.062,grade,first,-.12,.036);
      box(steel,0,w,grade+2.78,grade+2.91,-.1,.17);
      box(stone,-.56,w+.56,-.49,grade+.039,0,5.95);
      const h = grade+3.63;
      box(rail,-.47,w+.47,h,h+.094,.09,5.56);
      for (let j = 0; j <= 4; j++) {
        const u = -.47+j*(w+.94)/4;
        box(steel,u-.063,u+.063,h-.152,h+.098,.08,5.62);
        if (j%2) box(warm,u-.055,u+.055,h-.174,h-.13,.46,4.89);
      }
      for (const u of [-.47,w+.47]) {
        box(steel,u-.075,u+.075,grade,h,5.36,5.51);
        steel.strut(pt(u,grade+2.77,5.38),pt(u,h,4.58),.097);
      }
      box(steel,-.56,w+.56,h-.24,h+.124,5.5,5.69);
      if (student) {
        box(steel,mid-.19,mid+1.61,grade,grade+1.13,2.99,5.013);
        box(steel,mid-.22,mid+1.64,grade+2.46,grade+2.63,2.95,5.049);
        for (const u of [mid-.16,mid+1.58]) {
          box(steel,u-.05,u+.05,grade+1.13,grade+2.46,4.91,5.004);
        }
        pane(rail,mid-.12,mid+1.53,grade+1.13,grade+2.46,4.97);
        for (const u of [mid-.157,mid+1.57]) {
          box(rail,u-.02,u+.02,grade+1.13,grade+2.46,3.042,4.91);
          for (const v of [3.038,3.98]) box(steel,u-.05,u+.05,grade+1.13,grade+2.46,v,v+.063);
        }
        pane(rail,mid+1.62,w+.36,grade,grade+1.56,5.018);
        for (let j = 0; j < 4; j++) {
          const u = -.13+.765*j;
          box(steel,u-.067,u+.067,grade,grade+1.01,3.52,4.73);
          box(frame,u-.073,u+.073,grade+1.01,grade+1.053,3.52,4.73);
          if (j<3) pane(rail,u+.067,u+.42,grade+.19,grade+.986,4.36);
        }
      }
    }

    ways.forEach((way,k) => {
      const plan = outline(way);
      const [sw,se,ne,r,innerR,innerL,l,nw] = plan;
      const seed = k*316+20;
      g.extrude({points:plan},-.61,grade+.61,stone.material);
      g.extrude({points:plan},roof-.18,.24,wall.material);
      south(face(se,sw),seed);
      endWall(face(sw,nw),seed+63);
      endWall(face(ne,se,true),seed+89);
      northWing(face(nw,l),seed+112);
      northWing(face(r,ne,true),seed+147);
      for (const side of [face(l,innerL),face(innerR,r)]) {
        side.box(zinc,0,side.w,grade,roof+.45,-.22,0);
        side.box(stone,0,side.w,grade,first,-.1,.19);
      }
      entrance(face(innerL,innerR),k === 1,seed+186);

      // Screen frames above the two opposite corners stay open to the sky.
      // Two headhouses flank the service notch seen in the orthophoto.
      const top = face(se,sw);
      for (const u of [5.89,top.w-6.48]) {
        top.box(wall,u-3.62,u+3.62,roof,roof+2.72,-13.77,-8.21);
        top.box(zinc,u-3.74,u+3.74,roof+2.68,roof+2.88,-13.9,-8.072);
        for (let j = 0; j < 6; j++) {
          const h = roof+.45+j*.348;
          top.box(steel,u-2.89,u+2.89,h,h+.127,-8.27,-8.06);
        }
      }
      for (const u of [.39,top.w-8.02]) {
        for (const d of [-15.68,-9.36]) {
          top.box(zinc,u,u+7.61,roof+3.14,roof+3.47,d-.1,d+.1);
          for (const v of [u+.12,u+3.82,u+7.49]) {
            top.box(zinc,v-.103,v+.103,roof+.05,roof+3.18,d-.096,d+.096);
          }
        }
        for (let j = 0; j <= 10; j++) {
          const v = u+.115+j*.738;
          top.box(zinc,v-.077,v+.077,roof+3.17,roof+3.385,-15.61,-9.413);
        }
        for (let j = 0; j < 8; j++) {
          const h = roof+.98+j*.27;
          top.box(zinc,u+.19,u+7.42,h,h+.128,-15.79,-15.62);
        }
      }
      top.box(zinc,10.94,27.05,roof,roof+.42,-7.91,-4.56);
      for (let j = 0; j < 5; j++) {
        const x = 11.23+j*3.14;
        top.box(steel,x,x+2.63,roof+.42,roof+1.45,-7.55,-4.79);
        top.box(frame,x+.2,x+2.43,roof+1.45,roof+1.52,-7.32,-5.02);
      }
    });
    for (const batch of [wall,ivory,glass,rail,frame,zinc,stone,steel,warm,cool]) batch.flush();
    return group();
  },
};
