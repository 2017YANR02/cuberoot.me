import { Mesh } from 'three';
import { block, front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// 东航滨江中心 1 号楼, on the south side of the internal drive.
// Parcel https://www.openstreetmap.org/way/1431488263 and footprint
// https://www.openstreetmap.org/way/745536109 (the 12 m city fallback is not a survey).
// https://kaigai.starts.co.jp/shanghai/detail/30872  T1 plan, 21 levels, 1478.15 m².
// https://www.biwuke.com/Public/Home/images/upload/image/20230623/1687523596368953.jpg
// North entrance, pale podium panels, top-hung vents and the ribbed crown.
// https://www.donghangbinjiangzhongxin.cn/  4.2 m office pitch, double-height lobby.
// Esri World Imagery at 121.452119 E, 31.166390 N locates the two roof cores and
// the low tapered service wing. Setbacks, vertical zoning and lighting are estimated.
const way = 745536109;
const grade = .77, pitch = 4.2, canopy = grade + 4.65;
const podium = grade + 9 + 3 * pitch, crown = podium + 14 * pitch, roof = crown + 2 * pitch;
const flat = localFace(0, 0, 0);

// One UV unit is one pane by one floor. Continue the horizontal index around
// the corners so the curtain shader does not repeat the same occupied rooms.
function sheet(m: Members, f: Face, a: number, b: number, y: number, top: number,
  d = 0, u = 0, panes = 1, row = 0, rows = 1) {
  m.quad(f(b,y,d), f(b,top,d), f(a,top,d), f(a,y,d), u+panes, row, u, row+rows);
}

export const bankI08: ShanghaiSite = {
  key: 'bankI08', ways: [way],
  build(lots, material) {
    const origin = lots.get('way/' + way)!.points[1];
    const { g, finish, outline, group } = block('CEA West Bund Center T1', origin, lots, material);
    const survey = outline(way);
    // The 105 m west wall sets the grid. Work from its north end, with
    // positive x across the short facade and positive z towards Longqi Road.
    const angle = Math.atan2(survey[2][0], survey[2][1]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const base: Plan = survey.map(([x,z]) => [c*x-s*z, s*x+c*z]);
    const [ne,nw,sw,tip,slant,elbow,recess,shoulder] = base;
    const wide: Plan = [nw,ne,shoulder,recess,[elbow[0],61.8],[0,61.8]];
    const lower: Plan = [wide[5],wide[4],elbow,slant,tip,sw];
    const glass = new Members(g, curtain(finish('Blue office glass', 0x36566d, .38, .19, .003), 'bluecap'));
    const clear = new Members(g, architecturalGlass(finish('Entry glass', 0xabbfca, .11, .15, .002)));
    const band = new Members(g, finish('Spandrel enamel', 0x344958, .35, .26, .012));
    const frame = new Members(g, finish('Graphite', 0x243441, .38, .37, .018));
    const stone = new Members(g, finish('Pale cladding', 0xc5cbd0, .21, .48, .038));
    const trim = new Members(g, finish('Aluminium', 0xb8c3c5, .59, .28, .04));
    const lining = new Members(g, finish('Lobby stone', 0x998272, .08, .46, .125));
    const warm = new Members(g, finish('Recessed luminaires', 0xffda9e, .04, .39, 1.53));
    const milk = new Members(g, finish('Ceiling panels', 0xf4f2e6, .03, .58, .47));
    g.extrude({points:base}, -.56, grade+.56, stone.material);

    // The published typical floor shows a notch between the continuous
    // vertical glass pier and the wider horizontal ribbons. The upper plate
    // cantilevers over the inset east wall of the shops below.
    const width = 24.37, notch = 2.6, inset = 1.35;
    const long = (1478.15 + notch*inset)/width;
    const x0 = .21, x1 = x0+width, z0 = .33, z1 = z0+long, cut = shoulder[1];
    const plate: Plan = [[x0,z0],[x1,z0],[x1,cut],[x1-inset,cut],
      [x1-inset,cut+notch],[x1,cut+notch],[x1,z1],[x0,z1]];
    g.extrude({points:wide}, podium-.29, .29, frame.material);
    g.extrude({points:plate}, podium, .36, trim.material);
    g.extrude({points:plate}, roof-.31, .31, stone.material);

    let start = 19;
    sides(plate, (a,b,i,w) => {
      const f = front(a,b), l = -w/2, r = w/2;
      if (w < 3) {
        sheet(frame,f,l,r,podium+.36,roof);
        for (let j = 1; j < 16; j++) {
          solid(band,f,[0,podium+j*pitch,.04],[w,.14,.09]);
        }
        return;
      }
      const n = Math.round(w/1.46), bay = w/n;
      const vertical = i === 5, west = i === 7;
      const stop = west ? l + Math.round((cut-z0)/bay)*bay : r;
      sheet(glass,f,l,r,podium+.36,roof,0,start,n,5+.36/pitch,16-.36/pitch);
      start += n;
      for (let j = 0; j <= n; j++) {
        const u = l+j*bay, blade = vertical || (west && u >= stop-.01);
        const y = blade ? podium+.38 : crown;
        // Continuous joints stand proud of the skin. On the south end
        // the crown fins descend to the podium on both long elevations.
        if (!blade) solid(frame,f,[u,(podium+crown)/2,.026],[.049,crown-podium,.062]);
        solid(j%2 ? frame : trim,f,[u,(y+roof)/2,.133],[.108,roof-y,.304]);
      }
      if (!vertical) for (let k = 0; k < 14; k++) {
        const y = podium+k*pitch, top = y+pitch;
        sheet(band,f,l,stop,top-.61,top+.28,.017);
        solid(trim,f,[(l+stop)/2,top,.18],[stop-l,.119,.378]);
        // Some sash bottoms stand away from the wall. Dark tapered
        // cheeks close their sides and the lower edge catches the sky.
        for (let j = 2+i%3; j < n; j += 5) {
          const u = l+(j+.5)*bay;
          if (u > stop || (k*7+j*3+i)%11 < 4) continue;
          const d = .084+.057*((k+j+i*3)%5), h = y+1.07;
          const p = f(u-.43,h,d), q = f(u+.43,h,d);
          const t = f(u-.43,h+1.18,.038), v = f(u+.43,h+1.18,.038);
          band.quad(p,q,v,t);
          frame.triangle(t,f(u-.43,h,.022),p);
          frame.triangle(v,q,f(u+.43,h,.022));
          trim.strut(p,q,.044);
        }
      }
      solid(trim,f,[0,roof+.113,0],[w+.09,.24,.58]);
      solid(frame,f,[0,roof+.39,-.11],[w,.34,.14]);
    });

    // A deep glazed north entry opens onto a double-height lobby. Behind
    // the glass are the fluted return walls, the desk and inset light slots.
    const entry = front(nw,ne), opening = 2.05;
    solid(stone,entry,[0,grade-.65,1.08],[ne[0],1.3,2.16]);
    solid(band,entry,[0,grade+.007,.94],[4.86,.014,1.83]);
    solid(lining,entry,[0,grade+4.5,-7.56],[23.9,9,.36]);
    solid(stone,entry,[0,grade+8.93,-3.65],[24,.14,7.42]);
    for (const side of [-1,1]) {
      solid(frame,entry,[side*10.17,grade+4.48,-3.65],[.57,9,7.36]);
      for (let j = 0; j < 8; j++) {
        solid(trim,entry,[side*(2.3+j*.87),grade+4.49,-7.31],[.063,8.94,.14]);
      }
      solid(warm,entry,[side*8.91,grade+8.825,-3.64],[.078,.08,6.88]);
    }
    solid(band,entry,[0,grade+.54,-5.68],[5.7,1.08,1.16]);
    solid(stone,entry,[0,grade+1.114,-5.68],[5.92,.081,1.23]);
    solid(warm,entry,[0,grade+.18,-5.08],[5.44,.073,.05]);
    for (let j = -2; j <= 2; j++) {
      solid(milk,entry,[j*2.79,grade+8.84,-3.3],[1.42,.072,2.25]);
    }
    for (const side of [-1,1]) {
      const x = side*opening;
      solid(frame,entry,[x,grade+1.81,-.4],[.15,3.62,.85]);
      sheet(clear,entry,Math.min(x,side*ne[0]/2),Math.max(x,side*ne[0]/2),grade,canopy,-.22);
    }
    sheet(clear,entry,-opening,opening,grade+3.43,canopy,-.21);
    sheet(clear,entry,-ne[0]/2,ne[0]/2,canopy,grade+9,-.21);
    solid(trim,entry,[0,grade+3.47,-.15],[4.13,.18,1.17]);
    for (let i = 0; i < 24; i++) {
      const pos = (k: number, y: number) =>
        entry(1.89*Math.cos(k*Math.PI/12),grade+y,-.66+1.89*Math.sin(k*Math.PI/12));
      if (Math.abs(Math.cos((i+.5)*Math.PI/12))>.63) {
        clear.quad(pos(i,0),pos(i,3.29),pos(i+1,3.29),pos(i+1,0));
        trim.strut(pos(i,.08),pos(i+1,.08),.069);
      }
      trim.strut(pos(i,3.33),pos(i+1,3.33),.17);
      if (i%8 === 0) {
        clear.quad(entry(0,grade,-.66),pos(i,0),pos(i,3.24),entry(0,grade+3.24,-.66));
        trim.strut(pos(i,.08),pos(i,3.29),.062);
      }
    }
    solid(trim,entry,[0,grade+1.66,-.66],[.131,3.32,.131]);

    // Stone leaves occupy only part of the curtain wall. The tall panes
    // wrap the corner uninterrupted above the canopy.
    sides(wide,(a,b,i,w) => {
      const f = front(a,b), l = -w/2, r = w/2, n = Math.max(2,Math.round(w/1.83));
      const north = i === 0, west = i === 5;
      const lo = north ? grade+9 : grade;
      sheet(glass,f,l,r,lo,podium-.29,0,start,n,north ? 2 : 0,north ? 3 : 5);
      start += n;
      for (let j = 0; j <= n; j++) {
        const u = l+w*j/n;
        if (north && Math.abs(u) < opening) continue;
        solid(j%4 ? frame : trim,f,[u,(grade+podium)/2,.012],[j%4 ? .084 : .16,podium-grade,north ? .49 : .22]);
      }
      for (let k = 0; k < 4; k++) {
        const y = k ? grade+9+(k-1)*pitch : canopy;
        solid(trim,f,[0,y,.074],[w,.102,.24]);
      }
      const cladding = north ? .45 : i === 1 ? .52 : west ? .53 : 0;
      if (cladding) {
        const count = Math.round(n*cladding), dx = w/n;
        const from = north ? -count*dx/2 : west ? r-count*dx-2*dx : l+dx;
        const h = (podium-canopy-4.68)/4;
        solid(frame,f,[from+count*dx/2,canopy+2*h,.101],[count*dx,4*h,.219]);
        for (let j = 0; j < count; j++) for (let k = 0; k < 4; k++) {
          const x = from+(j+.5)*dx, y = canopy+(k+.5)*h;
          solid(stone,f,[x,y,.285],[dx-.032,h-.035,.18]);
        }
      }
      if (north || i === 1) {
        const span = north ? w+4.8 : w;
        solid(trim,f,[0,canopy,1.275],[span,.345,2.55]);
        for (let j = 0; j < n; j++) {
          const x = l+w*(j+.5)/n;
          solid(frame,f,[x,canopy-.224,1.13],[.118,.14,2.85]);
          if (j%2 === 0) solid(warm,f,[x+.43,canopy-.197,1.67],[.26,.062,.26]);
        }
      }
    });

    // Keep the clipped southern end at service-wing height. The roof
    // breaks at the elbow rather than carrying a tall slab to the corner.
    const low = grade+5.06, step = low+4.16;
    g.extrude({points:lower},grade,low-grade,band.material);
    g.extrude({points:[wide[5],wide[4],elbow,[0,elbow[1]]]},low,step-low,stone.material);
    sides(lower,(a,b,i,w) => {
      if (!i) return;
      const f = front(a,b), n = Math.ceil(w/2.1);
      solid(trim,f,[0,low+.055,0],[w,.19,.32]);
      for (let j = 0; j < n; j++) {
        const u = ((j+.5)/n-.5)*w;
        solid(j%5 ? stone : frame,f,[u,grade+1.89,.073],[w/n-.03,3.77,.16]);
      }
      for (let j = 0; j < 4; j++) solid(trim,f,[0,low-.29-j*.237,.115],[w,.076,.21]);
    });
    solid(stone,flat,[7.3,low+.69,97],[8.7,1.38,12.5]);
    for (let i = 0; i < 8; i++) solid(trim,flat,[7.3,low+1.48,91.4+i*1.58],[8.71,.21,.096]);

    // Two separate lift cores and a condenser bank leave the middle of
    // the long roof open. The ventilation slots follow the long wall.
    for (const z of [13.5,46.6]) {
      solid(stone,flat,[10.1,roof+1.41,z],[11.8,2.82,11.1]);
      solid(trim,flat,[10.1,roof+2.88,z],[12.12,.19,11.42]);
      for (let k = 0; k < 9; k++) {
        solid(frame,flat,[16.06,roof+.37+k*.234,z],[.148,.134,8.93]);
      }
      solid(band,flat,[10.1,roof+3.25,z],[5.4,.59,4.87]);
    }
    for (let j = 0; j < 10; j++) {
      const z = 7+j*5.13;
      solid(frame,flat,[20,roof+.15,z],[3.3,.29,3.71]);
      solid(stone,flat,[20,roof+.77,z],[3.09,1.09,3.54]);
      const y = roof+1.33;
      for (let i = 0; i < 12; i++) {
        const rim = (k: number) => flat(20+1.22*Math.sin(k*Math.PI/6),y,z+1.22*Math.cos(k*Math.PI/6));
        frame.triangle([20,y,z],rim(i),rim(i+1));
        if (i%3 === 0) trim.strut([20,y+.04,z],rim(i),.051);
      }
    }
    for (const batch of [glass, clear, band, frame, stone, trim, lining, warm, milk]) batch.flush();
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.geometry.rotateY(angle);
    return result;
  },
};
