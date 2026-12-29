import { ExtrudeGeometry, Shape, type Material } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import {
  block, front, localFace, onFace, panel, planPoint, sides, wordmark, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';

// Crystal Orange Shanghai North Bund, 1191 East Daming Road.
// https://www.openstreetmap.org/way/334828221 (name:en and tourism=hotel)
// https://hotels.ctrip.com/hotels/1298584.html
// https://dimg04.c-ctrip.com/images/0202g120008v69dvj5E82.jpg
// https://pavo.elongstatic.com/i/tHotel800_600/nw_12jIf1BDNTO.jpg
// https://pavo.elongstatic.com/i/tHotel800_600/nw_000eyvW1.jpg
// https://www.trip.com/hotels/shanghai-north-bund-tourist-resort-hotel-detail-1298584/crystal-orange-shanghai-north-bund-hotel/
// The earlier daylight view shows seven pairs of window rows, including
// the two behind the new entrance frame. The booking inventory lists a
// duplex on 17-18. Storey pitch, setbacks, flanks and roof plant are
// estimates. The map's 12 m is a fallback for the complete footprint.
export const bankC02: ShanghaiSite = {
  key: 'bankC02',
  ways: [334828221],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Crystal Orange Shanghai North Bund', [677.9,-65], lots, material);
    const plot = outline(334828221);
    const west = plot[3], east = plot[5];
    const heading = Math.atan2(east[1]-west[1],east[0]-west[0]);
    const street = localFace(0,0,heading);
    const stone = exteriorFinish(finish('Sandstone cassettes',0xb89d88,.16,.54,.135),'cladding');
    const silk = finish('Pearl inserts',0xe0cbb9,.23,.44,.177);
    const bronze = finish('Dark bronze portal',0x654d45,.45,.39,.179);
    const slate = exteriorFinish(finish('Recessed grilles',0x39393d,.35,.49,.057),'louvre');
    const room = curtain(finish('Guestroom casements',0x395065,.28,.24,.036),'room');
    const pane = architecturalGlass(finish('Entrance glazing',0xb1cbd3,.21,.12,.017));
    const amber = finish('Lobby lanterns',0xffcf8c,.13,.39,1.65);
    const opal = finish('Channel letters and reveals',0xf7f4ff,.19,.31,2.07);
    const oak = finish('Backlit lobby screens',0xe2a563,.17,.55,1.21);
    const batches = new Map<Material, Members>();
    function part(m: Material) {
      let batch = batches.get(m);
      if (!batch) {
        batch = new Members(g,m);
        batches.set(m,batch);
      }
      return batch;
    }
    function face(f: Face, m: Material, a: number, b: number, y: number, h: number,
      d: number, u = 0, v = 0, n = 1) {
      part(m).quad(f(b,y,d),f(b,h,d),f(a,h,d),f(a,y,d),u+n,v,u,v+1);
    }
    function box(f: Face, m: Material, x: number, y: number, d: number, w: number, h: number, depth: number) {
      panel(g,f,[w,h,depth],[x,y,d],m);
    }
    const hands = [-1,1] as const;
    // A common back plane and four perpendicular returns keep the window
    // open through the whole depth of its surround. UVs address one room.
    function opening(f: Face, a: number, b: number, y: number, h: number,
      outer: number, inner: number, u: number, v: number) {
      face(f,room,a,b,y,h,inner,u,v);
      const side = part(bronze);
      side.quad(f(a,y,outer),f(a,y,inner),f(a,h,inner),f(a,h,outer));
      side.quad(f(b,h,outer),f(b,h,inner),f(b,y,inner),f(b,y,outer));
      side.quad(f(a,h,inner),f(b,h,inner),f(b,h,outer),f(a,h,outer));
      part(silk).quad(f(a,y,outer),f(b,y,outer),f(b,y,inner),f(a,y,inner));
      face(f,bronze,a,b,h-.53,h-.462,inner+.019);
      face(f,bronze,(a+b)/2-.034,(a+b)/2+.034,y,h-.53,inner+.019);
    }

    // The official sign subset lacks 桔. The left radical is a single
    // cut channel with a tapered leg, paired with the existing 吉 glyph.
    function sign(f: Face, x: number, y: number, d: number, size: number, vertical: boolean) {
      const glyph = (s: string, u: number, v: number, w: number, h: number) =>
        wordmark(g,f,font,s,[u,v,d-.018],w,h,opal,{depth:.102,weight:0,curveSegments:2});
      [...'桔子水晶酒店'].forEach((s,i) => {
        const step = (i-2.5)*size*1.23;
        const u = x + (vertical ? 0 : step), v = y - (vertical ? step : 0);
        if (i !== 0) {
          glyph(s,u,v,size*1.06,size);
          return;
        }
        glyph('吉',u+.203*size,v,.639*size,size*.949);
        const wood: Plan = [
          [-.357,.5],[-.274,.5],[-.274,.292],[-.125,.292],[-.125,.214],[-.274,.214],
          [-.274,.143],[-.093,-.057],[-.153,-.125],[-.274,.028],[-.274,-.5],
          [-.357,-.5],[-.357,.007],[-.481,-.206],[-.534,-.123],[-.367,.214],
          [-.506,.214],[-.506,.292],[-.357,.292],
        ];
        const outline = new Shape();
        outline.moveTo(...wood[0]);
        for (const [a,b] of wood.slice(1)) outline.lineTo(a,b);
        outline.closePath();
        const stroke = new ExtrudeGeometry(outline,{depth:.102,bevelEnabled:false});
        onFace(g,f,stroke.scale(size,size,1).translate(u,v,d-.018),opal);
      });
    }

    // Preserve the stepped, surveyed podium and let the recessed lobby
    // occupy the front of its narrow southern arm.
    const sill = .431, base = 10.91, pitch = 3.11, roof = base + 14*pitch;
    g.extrude({points:plot},-.352,sill+.352,bronze);
    const podium: Plan = [...plot.slice(0,3),planPoint(street,-7.85,-6.48),
      planPoint(street,7.82,-6.48),...plot.slice(6)];
    g.extrude({points:podium},sill-.024,base-sill+.024,stone);
    sides(podium,(p,q,i,w) => {
      const f = front(p,q);
      if (w<3 || (p===podium[4] && q===podium[3])) return;
      const n = Math.max(1,Math.floor((w-.47)/2.97));
      const span = w-1.03, bay = span/n;
      const outside = Math.max(p[0],q[0])>16;
      for (let j=0;j<3;j++) {
        const y = 1.49+j*3.17;
        face(f,room,-span/2,span/2,y,y+1.53,.037,80+i*9,j,n);
        for (const side of hands) box(f,bronze,side*span/2,y+.765,.073,.15,1.59,.159);
        box(f,silk,0,y-.07,.125,span+.36,.16,.33);
        box(f,bronze,0,y+1.58,.083,span+.22,.17,.21);
        for (let k=1;k<n;k++) box(f,stone,k*bay-span/2,y+.763,.081,.327,1.56,.183);
        if (outside && j===1) {
          for (let k=0;k<8;k++) box(f,bronze,0,y+.12*k,.307,span+.189,.067,.116);
          for (const side of hands) box(f,slate,side*(span/2-.025),y+.43,.199,.09,.985,.32);
        }
      }
      box(f,silk,0,base-.117,.106,w,.162,.276);
    });

    // The newer three-bay entrance has its glass doors on the right.
    // Keep both lounge windows set behind the deep piers.
    const bay = 4.87;
    const glazing = -1.425;
    box(street,bronze,0,10.755,-3.198,15.71,.331,6.649);
    box(street,bronze,0,11.286,-.28,15.73,1.071,.751);
    box(street,bronze,0,11.85,-.297,15.79,.123,.984);
    box(street,bronze,0,7.439,-3.937,15.721,1.002,5.236);
    box(street,bronze,0,6.86,-3.762,15.722,.191,5.589);
    box(street,stone,0,9.257,-4.759,14.808,2.726,3.512);
    for (const side of hands) {
      box(street,stone,7.592*side,5.571,-4.065,.522,10.32,4.963);
      box(street,bronze,7.409*side,5.594,-.808,.867,10.383,1.823);
      box(street,bronze,bay/2*side,5.578,-.628,1.065,10.374,1.501);
      for (const s of hands) {
        box(street,amber,bay/2*side+s*.537,5.451,.039,.106,9.952,.081);
      }
      box(street,amber,6.989*side,3.521,-1.149,.063,6.18,.081);
    }
    for (const i of [-1,0,1]) {
      const c = i*bay;
      const w = i===0 ? 3.895 : 4.1;
      face(street,pane,c-w/2,c+w/2,sill,6.809,glazing);
      for (const x of [-w/2,0,w/2]) box(street,bronze,c+x,3.6,glazing,.103,6.371,.159);
      for (const y of [.486,2.773,3.513,6.757]) box(street,bronze,c,y,glazing+.018,w+.114,.099,.169);
      box(street,amber,c,6.746,-1.126,1.298,.073,.182);
      // Paired third-storey windows are visible through the tall frame.
      for (const s of hands) {
        const x = c+1.12*s;
        opening(street,x-.43,x+.43,7.994,9.701,-2.829,-2.995,17+i*4+s,2);
        for (const j of hands) box(street,bronze,x+.439*j,8.832,-2.937,.061,1.797,.242);
        box(street,bronze,x,9.732,-2.937,.934,.077,.236);
      }
      box(street,bronze,c,7.991,-2.927,bay-.02,.138,.221);
    }
    // The glazed hall has warm end walls, a suspended pair of tripods,
    // the illuminated horizontal shelves and a short row of lounge seats.
    for (const i of [-1,0,1]) {
      box(street,oak,bay*i,3.631,-6.418,4.823,6.39,.184);
      box(street,amber,bay*i,6.392,-6.287,4.675,.069,.176);
      box(street,bronze,bay*i+2.373,3.562,-4.571,.148,6.344,3.918);
      for (const s of hands) {
        box(street,amber,bay*i+1.932*s,3.449,-6.302,.087,5.811,.137);
        box(street,oak,bay*i+2.107*s,3.492,-4.164,.123,6.212,4.574);
      }
      for (let k=1;k<=4;k++) {
        box(street,bronze,bay*i,.421+k*1.165,-6.317,4.201,.048,.058);
      }
    }
    for (const x of [-1.33,1.33]) {
      box(street,bronze,x,2.032,-6.238,1.309,3.223,.299);
      for (let i=0;i<9;i++) box(street,amber,x,.796+i*.347,-6.085,1.119,.046,.174);
    }
    for (const c of [-bay,0]) {
      for (const s of hands) {
        const x = c+s*.895;
        part(amber).strut(street(x,6.807,-3.142),street(x,3.945,-3.142),.104,8);
        for (const a of [-1,0,1]) {
          part(amber).strut(street(x,4.02,-3.142),street(x+a*.333,3.005,-3.456+Math.abs(a)*.469),.038);
        }
        box(street,bronze,x,.669,-3.815,.932,.513,.831);
        box(street,silk,x,.926,-3.837,.962,.146,.834);
        box(street,bronze,x,1.089,-4.243,.953,.651,.128);
      }
    }
    for (const s of hands) {
      box(street,amber,bay+s*.142,1.644,glazing+.117,.038,.678,.043);
      for (const y of [1.383,1.905]) box(street,bronze,bay+s*.142,y,glazing+.049,.059,.042,.149);
    }
    for (let i=0;i<5;i++) {
      const top = sill-(sill+.352)*i/5;
      box(street,stone,bay,(-.352+top)/2,.155+i*.33,3.137,top+.352,.33);
    }
    // The short incline follows the right edge of the stair in the
    // entrance photograph. Its top lands on the surveyed south plinth.
    const apron = part(stone);
    const slope = (x: number) => street(x,sill,-.012);
    const toe = (x: number) => street(x,-.352,2.529);
    const l = 6.443, r = 7.41;
    apron.quad(slope(l),toe(l),toe(r),slope(r));
    apron.triangle(slope(l),street(l,-.352,-.012),toe(l));
    apron.triangle(slope(r),toe(r),street(r,-.352,-.012));
    box(street,bronze,2.852,.072,.839,.858,.848,1.756);
    box(street,silk,2.852,.502,.839,.871,.045,1.781);
    sign(street,4.049,11.273,.095,.803,false);

    // Seven double-height groups occupy just the left side of the end
    // wall. Their deep loggias exchange places every two floors.
    const width = 15.38, half = width/2, frontZ = -4.226, rearZ = -34.965;
    const slab: Plan = [
      planPoint(street,-half,rearZ),planPoint(street,half,rearZ),
      planPoint(street,half,frontZ),planPoint(street,-half,frontZ),
    ];
    const end = front(slab[2],slab[3]);
    const module = 2.34, edge = -half+module*3;
    for (let j=0;j<7;j++) {
      const lo = base+2*j*pitch;
      for (let i=0;i<3;i++) {
        const x = -half+(i+.5)*module;
        const open = (j+i)%2===0;
        const out = open ? 0 : -.208;
        const left = x-module/2, right = x+module/2;
        const w = open ? 1.315 : 1.594;
        const m = open ? stone : bronze;
        for (const k of [0,1]) {
          const y = lo+pitch*k;
          const a = x-w/2, b = x+w/2;
          face(end,m,left,right,y,y+.615,out);
          face(end,m,left,right,y+2.364,y+pitch,out);
          face(end,m,left,a,y+.615,y+2.364,out);
          face(end,m,b,right,y+.615,y+2.364,out);
          opening(end,a,b,y+.615,y+2.364,out,open ? -.742 : -.337,4+i,3+j*2+k);
          if (!open) box(end,silk,x,y+.564,-.167,w+.102,.11,.158);
        }
        if (!open) {
          const h = lo+2*pitch;
          for (const s of hands) {
            box(end,bronze,x+s*(module/2-.047),lo+pitch,-.079,.11,2*pitch+.018,.402);
            box(end,opal,x+s*(module/2-.102),lo+pitch,.118,.041,2*pitch-.107,.044);
          }
          for (const y of [lo+.061,h-.062]) box(end,bronze,x,y,-.073,module,.142,.395);
          box(end,j>=1 && j<=3 ? opal : amber,x,h-.134,.046,module-.172,.093,.181);
        }
      }
    }

    // Narrow pearl strips stagger by half a panel on the blank core.
    // Each folded panel returns to the continuous backing in the shadow gap.
    face(end,bronze,edge,half,base,roof+.865,-.055);
    function cassette(m: Material, a: number, b: number, y: number, h: number, d: number) {
      face(end,m,a,b,y,h,d);
      part(m).quad(end(a,h,d),end(b,h,d),end(b,h,-.056),end(a,h,-.056));
    }
    for (let j=0;j<19;j++) {
      const step = (roof+.865-base)/19;
      const y = base+step*j;
      const dx = (half-edge)/4;
      for (let i=0;i<4;i++) {
        const a = edge+dx*i, b = a+dx;
        const u = a+(j%2 ? .47 : 1.203);
        cassette(stone,a+.012,u-.012,y+.015,y+step-.015,0);
        cassette(silk,u,u+.431,y+.015,y+step-.015,.011);
        cassette(stone,u+.445,b-.009,y+.015,y+step-.015,0);
      }
    }
    sign(end,5.811,46.298,.002,1.224,true);

    // Side bays extend back from the photographed end wall. Keep the
    // two return walls continuous, including the corner above the lobby.
    for (const i of [0,1,3]) {
      const p = slab[i], q = slab[(i+1)%4], f = front(p,q);
      const w = Math.hypot(q[0]-p[0],q[1]-p[1]);
      const n = i===0 ? 4 : 7;
      const span = (w-1.251)/n;
      for (let row=0;row<14;row++) {
        const y = base+row*pitch;
        face(f,stone,-w/2,w/2,y,y+.697,0);
        face(f,stone,-w/2,w/2,y+2.494,y+pitch,0);
        let cursor = -w/2;
        for (let k=0;k<n;k++) {
          const x = (k+.5-n/2)*span, a = x-span*.321, b = x+span*.321;
          face(f,stone,cursor,a,y+.697,y+2.494,0);
          opening(f,a,b,y+.697,y+2.494,0,-.249,21+i*14+k,row+3);
          cursor = b;
        }
        face(f,stone,cursor,w/2,y+.697,y+2.494,0);
      }
      for (let k=1;k<n;k+=2) {
        box(f,bronze,(k-n/2)*span,(base+roof)/2,.068,.127,roof-base,.195);
      }
      face(f,stone,-w/2,w/2,roof,roof+.798,0);
    }

    // A split crown: a raised left pier, short rail and four roof stacks.
    g.extrude({points:slab},roof+.742,.124,bronze);
    face(end,stone,-half,edge,roof,roof+.856,0);
    box(end,stone,-half+module,roof+1.225,-1.273,2*module,2.516,2.599);
    box(end,opal,-half+module,roof+2.493,-.046,2*module+.024,.134,.217);
    for (const y of [roof+1.01,roof+1.416]) box(end,bronze,-.616,y,-.561,9.397,.071,.068);
    for (let i=0;i<8;i++) box(end,bronze,-2.975+i*.981,roof+1.135,-.561,.067,.638,.072);
    box(end,slate,.578,roof+2.112,-9.871,8.634,2.545,10.133);
    box(end,silk,.578,roof+3.426,-9.871,8.834,.157,10.328);
    for (let k=0;k<4;k++) {
      const x = -2.212+k*1.488;
      part(silk).strut(end(x,roof+3.45,-7.13),end(x,roof+4.302,-7.13),.242,8);
    }
    for (const side of hands) {
      box(end,slate,side*2.732,roof+1.451,-22.216,4.065,1.234,7.21);
      for (let k=0;k<5;k++) box(end,silk,side*2.732,roof+2.073,-25.112+k*1.442,4.12,.112,.094);
    }
    for (const batch of batches.values()) batch.flush();
    return group();
  },
};
