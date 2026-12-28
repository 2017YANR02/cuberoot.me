import type { Material } from 'three';
import { between, block, counterclockwise, length, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Foreground of RGB's river elevation N1928 and aerial N1929 for KPF:
// https://www.kpf.com/project/qiantan-media-port
// Reverse view of the lower roof strip and the inland pitch:
// https://sghexport.shobserver.com/html/baijiahao/2024/04/18/1300088.html
// The footprint belongs to the long, bent building south of the plaza.
// Sill and ridge levels, door positions, internal bays and lights are estimates.
const way = 865188886;
const anchor: Point = [-2960.5, 10394.3];
const depth = 23.3, bend = 38.4, transition = 46.4, end = 88.4;

// Chainage runs south and depth runs inland. Both edges of each section
// interpolate the actual survey, retaining the short middle facet. The
// 10 cm jog stays in the plinth but is too short to carry a window return.
function survey(outline: Plan) {
  const ring = counterclockwise(outline).filter((a, i, all) =>
    length(a, all[(i + 1) % all.length]) > .15);
  const n = ring.reduce((k, p, i) => p[1] < ring[k][1] ? i : k, 0);
  const p = ring.slice(n).concat(ring.slice(0, n));
  const sections = [0, bend, transition, end];
  return (s: number, y: number, d: number): Vec3 => {
    const i = s < bend ? 0 : s < transition ? 1 : 2;
    const t = (s - sections[i]) / (sections[i + 1] - sections[i]);
    const [x, z] = between(between(p[(8-i)%8], p[7-i], t), between(p[1+i], p[2+i], t), d / depth);
    return [x, y, z];
  };
}

export const friendshipHall: ShanghaiSite = {
  key: 'qiantanFriendshipHall', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Qiantan Friendship Park hall', anchor, lots, material);
    const plan = outline(way), at = survey(plan);
    const batches: Members[] = [];
    const add = (mat: Material) => {
      const part = new Members(g, mat);
      batches.push(part);
      return part;
    };
    const roof = add(finish('Pale zinc', 0xbcc6ca, .39, .49, .052));
    const fold = add(finish('Rolled edges', 0xd6d9d5, .46, .32, .063));
    const white = add(finish('Powder coated frame', 0xe0dfd6, .17, .44, .092));
    const steel = add(finish('Dark supports', 0x344144, .46, .46, .036));
    const lining = add(exteriorFinish(finish('Soffit', 0x8e9189, .23, .6, .071), 'aluminium'));
    const stone = add(exteriorFinish(finish('Stone panels', 0xaba99e, .07, .67, .05), 'cladding'));
    const floor = add(exteriorFinish(finish('Granite', 0xa3a29a, .06, .72, .04), 'promenade'));
    const base = add(exteriorFinish(finish('Plinth', 0x6f6c65, .04, .74, .048), 'terrace'));
    const bronze = add(finish('Bronze anodised', 0x73604b, .49, .39, .054));
    const reveal = add(finish('Recesses', 0x232d2e, .21, .62, .01));
    const glass = add(regentGlass(finish('Hall glass', 0x87a7a8, .13, .16, .003)));
    const lightwell = add(architecturalGlass(finish('Roof glass', 0x77a1ab, .27, .21, .008)));
    const opaque = add(finish('Fritted rail', 0xc0cdc0, .19, .29, .085));
    const timber = add(exteriorFinish(finish('Oak battens', 0x986b48, .04, .62, .102), 'timber'));
    const plaster = add(finish('Interior wash', 0xd6c7ac, .03, .74, .13));
    const warm = add(finish('Indirect light', 0xeabe88, .05, .63, .45));
    const lamp = add(finish('Amber diffuser', 0xffd7a2, .06, .34, 1.44));
    const curtain = add(finish('Window shades', 0xc0b9a6, .02, .87, .071));
    const fabric = add(finish('Bench pads', 0x70807a, .01, .88, .066));
    const diffuser = add(finish('Translucent polycarbonate', 0xc2cdd1, .12, .41, .091));
    const level = .045, deck = 3.63;
    const low = (_s: number, d: number) => 7.46 + .083 * d;
    const high = (_s: number, d: number) => 11.72 - .256 * (d - 14);
    type Top = (s: number, d: number) => number;

    // The tilted sheets have a true underside and folded edge. Panels
    // crossing a bend share one section with no internal end faces.
    function sheet(mat: Members, a: number, b: number, w: number, e: number,
      top: Top, thickness: number, soffit = mat, edge = mat) {
      const breaks = [a, ...[bend, transition].filter(x => x > a && x < b), b];
      const v = (s: number, d: number, offset = 0) => at(s, top(s, d) - offset, d);
      for (let i = 1; i < breaks.length; i++) {
        const l = breaks[i - 1], r = breaks[i];
        const nw = v(l,w), ne = v(l,e), sw = v(r,w), se = v(r,e);
        const a0 = v(l,w,thickness), b0 = v(l,e,thickness);
        const c0 = v(r,w,thickness), d0 = v(r,e,thickness);
        mat.quad(nw, sw, se, ne, w, l, e, r);
        soffit.quad(a0, b0, d0, c0, l, w, r, e);
        edge.quad(a0, c0, sw, nw);
        edge.quad(d0, b0, ne, se);
        if (i === 1) edge.quad(a0, nw, ne, b0);
        if (i === breaks.length - 1) edge.quad(c0, d0, se, sw);
      }
    }
    const box = (m: Members, a: number, b: number, w: number, e: number, y: number, h: number) =>
      sheet(m, a, b, w, e, () => h, h - y);
    const post = (m: Members, s: number, d: number, y: number, h: number, size: number, width = size) =>
      box(m, s-size/2, s+size/2, d-width/2, d+width/2, y, h);
    const bar = (m: Members, s: number, w: number, e: number, top: Top, lift: number, width: number, height: number) =>
      sheet(m, s-width/2, s+width/2, w, e, (u, d) => top(u,d) + lift, height);
    const screen = (m: Members, a: number, b: number, d: number, y: number, h: number) =>
      m.quad(at(a,y,d), at(b,y,d), at(b,h,d), at(a,h,d), y, a, h, b);

    g.extrude({ points: plan }, -.4, .4 + level, floor.material);
    box(base, .32, end-.32, .42, 22.86, level, .21);
    box(reveal, .6, end-.6, .6, 22.69, 3.23, 3.32);
    box(floor, .12, end-.12, .06, 22.96, 3.32, deck);
    box(fold, .1, end-.1, -.025, .24, 3.42, 3.655);
    box(steel, .12, end-.12, .036, .19, 3.345, 3.41);

    // Full-height glazing sits behind the gallery. A second rank of
    // columns and independent shades give the windows depth at walking height.
    const grid = [1.6, 8.96, 16.32, 23.68, 31.04, bend, transition, 54.48, 62.56, 70.64, 78.72, 86.8];
    const first = grid[0], lastBay = grid[grid.length-1];
    box(steel,first,lastBay,.21,.27,deck+.045,deck+.112);
    box(bronze,first,lastBay,.184,.287,deck+1,deck+1.055);
    box(steel,first,lastBay,2.91,3.44,7.22,7.54);
    box(steel,first,lastBay,21.76,22.28,9.11,9.51);
    box(fold,first,lastBay,13.95,14.29,8.44,8.72);
    box(white,first,lastBay,13.92,14.32,11.32,11.59);
    const glazing = [[3.14,deck,7.55,bronze], [22.14,deck,9.47,steel], [14.02,8.54,11.51,white]] as const;
    for (const [d,y,h,metal] of glazing) {
      const runs = d === 14.02 ? [[grid[1],grid[6]], [grid[7],lastBay]] : [[first,lastBay]];
      for (const [a,b] of runs) {
        for (const z of [y+.06,h-.08,h-.7])
          box(metal,a,b,d-.057,d+.068,z-.035,z+.035);
        post(metal,b,d,y,h,.116,.15);
      }
    }
    for (const [i,s] of grid.entries()) {
      for (const d of [.59, 14.15, 22.45]) {
        const top = d === .59 ? low : high;
        post(white, s, d, level, top(s,d)-.15, .215, .25);
        post(steel, s, d, level, .24, .306, .34);
        post(fold, s, d, 3.04, 3.25, .28, .31);
      }
      bar(white,s,-.07,14.35,low,-.155,.155,.26);
      bar(white,s,13.56,23.27,high,-.165,.15,.25);
      for (const d of [3.36, 10.72, 20.92]) {
        post(steel,s,d,deck,(d > 14 ? high : low)(s,d)-.39,.14);
      }
      if (i === grid.length-1) continue;
      const b = grid[i+1], span = b-s;
      // Set the gaskets behind the weather caps. Keep the central high
      // bay and north tip dark as in the view across the river.
      for (const [d,y,h,metal] of glazing) {
        const gap = d === 14.02 && (i === 0 || i === 6);
        if (gap) {
          box(reveal,s,b,d+.8,d+.94,y,h-.19);
          for (let row=0; row<12; row++)
            box(steel,s,b,d+.51,d+.82,y+.15+row*.21,y+.214+row*.21);
          continue;
        }
        screen(glass,s,b,d,y,h);
        const count = i < 6 ? 5 : 6;
        for (let j=0; j<count; j++) {
          const u = s + span*j/count;
          post(metal,u,d,y,h,j ? .058 : .115,.145);
          post(reveal,u,d+.035,y,h,.081,.044);
        }
        if (d === 14.02) {
          // The roof structure is visible through the high windows. Keep
          // the ridge dark between the short, suspended interior fixtures.
          if (i%3!==2) {
            const u=s+1.3, v=b-1.42;
            for (const x of [u+.13,v-.13])
              steel.strut(at(x,9.56,16.35),at(x,high(x,16.35)-.15,16.35),.026);
            box(bronze,u,v,16.26,16.44,9.53,9.66);
            box(lamp,u+.035,v-.035,16.251,16.445,9.477,9.53);
          }
          continue;
        }
        const side = d > 14 ? -1 : 1;
        const shade = (i*7 + (side===1 ? 4 : 1)) % 9;
        const back = d + side*.4;
        if (shade < 7) {
          const hem = h-.32-shade*.31;
          for (let k=0;k<3;k++) {
            const x = s+.16 + k*(span-.32)/3;
            const bottom = hem-(k===1 && i%2 ? .29 : 0);
            box(curtain,x,x+(span-.32)/3-.018,back-.03,back+.03,bottom,h-.16);
            box(bronze,x,x+(span-.32)/3-.018,back-.037,back+.037,bottom-.031,bottom);
          }
        }
        if (shade < 3) {
          for (let j=0; j<12; j++)
            post(timber,s+.26+j*.175,back+.11*side,y+.04,h-.12,.062,.12);
        }
      }

      const slots = 7;
      for (let j=0; j<slots; j++) {
        const l = s+j*span/slots, r = l+span/slots;
        box(opaque,l+.018,r-.018,.218,.251,deck+.09,deck+.98);
        post(steel,l,.25,deck,deck+1.04,.041,.09);
      }
      for (const d of [6.3,16.7]) {
        const y = d < 10 ? 6.65 : 8.08;
        const left = s+1.21+(i%3)*.32, right = b-1.27;
        for (const u of [left+.18,right-.18])
          steel.strut(at(u,y,d),at(u,(d<10 ? low : high)(u,d)-.12,d),.024);
        box(steel,left,right,d-.095,d+.095,y-.01,y+.11);
        box(i%4 === 1 ? plaster : lamp,left+.04,right-.04,d-.073,d+.073,y-.052,y-.012);
      }
    }

    // Solid returns alternate with recessed openings at the lower level.
    // Keep the doors closed. The OSM boundary remains the collision wall.
    function vestibule(a: number, b: number, d: number, inward: number) {
      const mid = (a+b)/2, line = d+inward*1.22;
      const front = line-inward*.46, back = line+inward*3.36;
      for (const s of [a,b])
        box(stone,s-.07,s+.07,Math.min(d,back),Math.max(d,back),.2,3.25);
      box(plaster,a,b,back-.08,back+.08,.2,3.238);
      for (let i=0; i<12; i++)
        post(timber,a+.18+i*(b-a-.36)/11,back-inward*.12,.21,3.22,.082,.115);
      box(warm,a+.08,b-.08,back-.043-inward*.11,back+.043-inward*.11,2.62,3.15);
      box(lining,a,b,Math.min(d,line)-.07,Math.max(d,line)+.07,2.99,3.27);
      box(bronze,a-.035,b+.035,front-.19,front+.19,2.82,3.018);
      box(lamp,a+.18,b-.18,front-.046,front+.046,2.796,2.828);
      screen(glass,a,b,line,.21,3.06);
      for (const s of [a,(a+mid-1.23)/2,mid-1.23,mid,mid+1.23,(b+mid+1.23)/2,b])
        post(bronze,s,line,.2,3.07,.078,.164);
      for (const y of [.27,2.56,2.955])
        box(bronze,a,b,line-.081,line+.081,y-.054,y+.054);
      for (const s of [mid-.16,mid+.16]) {
        const handle = line-inward*.17;
        bronze.strut(at(s,.8,handle),at(s,1.78,handle),.043,8);
        for (const y of [.85,1.73])
          bronze.strut(at(s,y,line),at(s,y,handle),.034,6);
      }
      const seat = back-inward*1.03;
      for (const s of [a+.83,mid-.59,b-1.26]) {
        const h = s > mid ? 2.2 : 2.45;
        const z = line+inward*1.46;
        steel.strut(at(s,3.235,z),at(s,h,z),.021);
        post(bronze,s,z,h-.06,h+.04,.21);
        post(lamp,s,z,h-.215,h-.065,.178);
        post(bronze,s,z,h-.238,h-.212,.185);
      }
      // The foliage and sky can reflect on the outer pane. A darker
      // threshold and recessed timber surround remain visible behind it.
      box(reveal,mid-1.25,mid+1.25,line-.49,line+.49,.21,.219);
      box(warm,a+.18,mid-.86,back-.042-inward*.258,back+.042-inward*.258,.53,2.45);
      box(timber,mid+.38,b-.35,seat-.31,seat+.31,.312,.624);
      box(fabric,mid+.41,b-.38,seat-.286,seat+.286,.624,.711);
      for (const s of [mid+.69,b-.65]) post(steel,s,seat,.21,.314,.33,.43);
      const sill = line-inward*.089;
      for (const u of [mid-.61,mid+.61]) {
        box(fold,u-.51,u+.51,sill-.008,sill+.008,1.33,1.353);
        box(steel,u-.106,u+.106,sill-.01,sill+.01,2.399,2.489);
      }
      // A separate metal threshold and the strip drains meet the lawn at grade.
      const edge = inward>0 ? -.6 : depth+.52;
      box(floor,a-.16,b+.16,Math.min(edge,d),Math.max(edge,d),-.22,.12);
      box(steel,mid-1.97,mid+1.97,edge-.1,edge+.1,.106,.125);
      for (let i=0; i<51; i++)
        box(fold,mid-1.94+i*.077,mid-1.912+i*.077,edge-.088,edge+.088,.125,.134);
      box(bronze,mid-1.21,mid+1.21,line-.24,line+.24,.207,.226);
    }
    for (const [d,sign] of [[.82,1],[22.29,-1]]) {
      const entrance = sign<0 ? 2 : 1;
      const w = d+sign*.62;
      for (const [a,b] of [[first,grid[entrance]],[grid[entrance+1],grid[6]],[grid[7],lastBay]]) {
        box(base,a,b,d-.1,d+.1,.2,.47);
        box(stone,a,b,d-.125,d+.125,2.91,3.24);
        box(reveal,a,b,w-.06,w+.06,.4,2.97);
      }
      for (let i = 0; i+1 < grid.length; i++) {
        if (i === 6 || i === entrance) {
          vestibule(grid[i],grid[i+1],d,sign);
          continue;
        }
        const s = grid[i]+.025, b = grid[i+1]-.025;
        post(steel,grid[i],d,.43,2.93,.056,.155);
        const blind = sign>0 ? i===0 || i===3 || i===8 : i===4 || i===9 || i===10;
        if (blind) {
          box(stone,s,b,d-.14,d+.14,.46,2.29);
          for (let j=0;j<7;j++)
            box(steel,s,b,d-.07,d+.07,2.31+j*.086,2.349+j*.086);
        } else {
          const glazed = sign>0 ? i === 5 || i === 7 : i === 1 || i === 5;
          if (glazed) {
            box(i===5 ? warm : plaster,s+.1,b-.1,w-.17,w+.17,.59,2.79);
            for (const u of [s+.33,b-.78]) {
              for (let j=0;j<5;j++)
                post(timber,u+j*.107,w-sign*.24,.54,2.85,.057,.134);
            }
            box(bronze,s+.1,b-.1,w-sign*.26-.08,w-sign*.26+.08,.46,.565);
            screen(glass,s,b,d,.46,2.93);
          } else {
            box(stone,s,b,d-.1,d+.1,.46,2.905);
          }
          for (let j=0; j<5; j++)
            post(glazed ? bronze : lining,s+(b-s)*j/5,d-sign*.08,.45,2.92,glazed ? .07 : .025,.095);
          if (glazed) box(bronze,s,b,d-.079,d+.079,2.45,2.5);
        }
        if (i%2===0) {
          const u=s+.39, out=d-sign*.218;
          post(steel,u,out,1.85,2.45,.21,.162);
          post(lamp,u,out-sign*.085,2.01,2.34,.13,.047);
        }
      }
    }

    // End elevations turn into the terrace and follow the two opposing pitches.
    for (const [s,inward] of [[1.6,1],[86.8,-1]]) {
      const side = s + inward*.14;
      box(stone,side-.18,side+.18,.75,22.31,.2,3.25);
      for (let j=0;j<13;j++) {
        const d = 1.61+j*1.59;
        post(lining,side-inward*.19,d,.28,3.21,.04,.028);
      }
      for (const [w,e,slope,count] of [[3.14,14.02,low,7], [14.02,22.14,high,5]] as const) {
        const h = (d: number) => slope(s,d)-.235;
        glass.quad(at(s,deck,w),at(s,h(w),w),at(s,h(e),e),at(s,deck,e));
        for (let j=0;j<=count;j++) {
          const d=w+j*(e-w)/count;
          if (w===14.02 && j===0)
            post(white,s,d,low(s,d)-.44,h(d),.13,.17);
          else post(bronze,s,d,deck,h(d),.119,.068);
        }
        box(bronze,s-.05,s+.05,w,e,6.31,6.385);
        bar(steel,s,w,e,slope,-.22,.19,.19);
      }
      box(steel,s-.044,s+.044,.22,3.17,deck+.95,deck+1.05);
      box(opaque,s-.014,s+.014,.22,3.17,deck+.1,deck+.95);
    }

    // Low, free-standing partitions and slatted benches can be seen through
    // the upper glazing. Leave clear sight lines all the way up to the lanterns.
    for (const [i,s] of [5.4,13.3,25.2,34.6,43.3,59.7,70.2,81.8].entries()) {
      const d = i%3===0 ? 8.86 : 10.26;
      box(i%3===1 ? warm : plaster,s-2.42,s+2.42,d,d+.27,deck,6.18);
      box(timber,s-2.45,s+2.45,d-.04,d+.3,6.18,6.23);
      box(steel,s-2.38,s+2.38,d-.08,d+.27,deck,deck+.13);
      for (let j=0;j<9;j++) post(timber,s-2.33+j*.15,d-.061,deck+.13,6.17,.057,.15);
      for (const foot of [s-.89,s+.89])
        box(steel,foot-.052,foot+.052,4.37,4.84,deck,deck+.38);
      for (let k=0;k<5;k++)
        box(timber,s-1.32,s+1.32,4.32+k*.118,4.413+k*.118,deck+.38,deck+.448);
      const z = i%2===0 ? 18.54 : 17.13;
      box(fabric,s-1.29,s+1.29,z-.36,z+.36,deck+.16,deck+.51);
      box(fabric,s-1.31,s+1.31,z+.27,z+.465,deck+.49,deck+.91);
      for (const offset of [-1.13,1.13])
        box(steel,s+offset-.058,s+offset+.058,z-.32,z+.405,deck,deck+.162);
    }
    for (const s of [8.96,31.04,54.48,70.64]) {
      for (const d of [.28,22.76]) {
        const eave = (d<1 ? low : high)(s,d);
        const x = s+.184;
        steel.strut(at(x,.221,d),at(x,eave-.13,d),.098,8);
        for (const y of [.43,2.67,4.81,6.54])
          post(fold,x,d,y,y+.041,.135,.128);
        steel.strut(at(x,eave-.24,d),at(x,eave-.24,d<1 ? -.35 : 23.45),.098,8);
      }
    }

    // The raised inland mono-pitch stops above a continuous strip of clerestory.
    // The river canopy below it is cut around two different rooflight systems.
    const left = -.28, right = end+.28;
    sheet(roof,left,right,13.36,23.6,high,.168,lining,fold);
    sheet(fold,left,right,13.319,13.49,(_s,d) => high(0,d)+.038,.26);
    sheet(steel,left,right,23.46,23.67,(_s,d) => high(0,d)-.113,.16);
    const north = { start:4.7, stop:37.9, w:5.06, e:8.37 };
    const south = { start:47, stop:86.6, w:5.27, e:13.53 };
    let last = left;
    const canopy = (a:number,b:number,w:number,e:number) =>
      sheet(roof,a,b,w,e,low,.155,lining,fold);
    for (const opening of [north,south]) {
      const {start,stop,w,e}=opening;
      canopy(last,start,-.34,14.2);
      canopy(start,stop,-.34,w);
      canopy(start,stop,e,14.2);
      last=stop;
      for (const d of [w,e])
        sheet(steel,start,stop,d-.071,d+.071,(_s,z)=>low(0,z)+.19,.38);
      for (const s of [start,stop]) bar(steel,s,w,e,low,.19,.14,.38);
    }
    canopy(last,right,-.34,14.2);
    sheet(steel,left,right,-.48,-.24,(_s,d) => low(0,d)-.097,.148);
    sheet(fold,left,right,-.49,-.425,(_s,d) => low(0,d)+.021,.203);
    for (let s=.33; s<end; s+=.72) {
      bar(fold,s,13.48,23.47,high,.03,.027,.035);
      const opening = [north,south].find(o => s>o.start && s<o.stop);
      bar(fold,s,-.35,opening?.w ?? 14,low,.03,.026,.036);
      if (opening) bar(fold,s,opening.e,14,low,.03,.026,.036);
    }

    const rooflight = (_s:number,d:number) => low(0,d)+.63;
    const {start,stop,w,e} = north;
    for (const d of [w,e]) {
      screen(lightwell,start,stop,d,low(0,d)+.18,rooflight(0,d));
      box(fold,start,stop,d-.05,d+.05,rooflight(0,d)-.08,rooflight(0,d)+.042);
    }
    for (const s of [start,stop])
      lightwell.quad(at(s,low(0,w)+.16,w),at(s,low(0,e)+.16,e),at(s,rooflight(0,e),e),at(s,rooflight(0,w),w));
    for (let i=0; i<=23; i++) {
      const s = start+(stop-start)*i/23;
      bar(fold,s,w,e,rooflight,.038,.07,.12);
      for (const d of [w,e]) post(steel,s,d,low(s,d)+.18,rooflight(s,d),.063,.081);
    }
    lightwell.quad(at(start,rooflight(0,w),w),at(stop,rooflight(0,w),w),at(stop,rooflight(0,e),e),at(start,rooflight(0,e),e));
    bar(white,start,w,e,low,-.18,.12,.22);
    const pitch = (south.stop-south.start)/5;
    for (let i=0; i<5; i++) {
      const a = south.start+i*pitch, b = a+pitch, mid=(a+b)/2;
      const {w,e}=south;
      const rise = (s:number,d:number) => low(s,d)+.18+1.035*(1-Math.abs(s-mid)*2/pitch);
      const v = (s:number,d:number):Vec3 => at(s,rise(s,d),d);
      for (const [l,r] of [[a,mid],[mid,b]]) {
        lightwell.quad(v(l,w),v(r,w),v(r,e),v(l,e));
        for (let j=0;j<3;j++) {
          const s = l + (r-l)*j/3;
          bar(j ? fold : white,s,w,e,rise,.043,j ? .056 : .115,j ? .08 : .18);
        }
      }
      for (const d of [w,e]) {
        if (d===w) diffuser.triangle(v(b,d),v(mid,d),v(a,d));
        else diffuser.triangle(v(a,d),v(mid,d),v(b,d));
        white.chain([v(a,d),v(mid,d),v(b,d)],.126);
        for (let j=1;j<6;j++) {
          const s=a+j*pitch/6;
          post(fold,s,d,low(s,d)+.16,rise(s,d),.056,.083);
        }
      }
      for (let j=1;j<4;j++) {
        const d=w+(e-w)*j/4;
        steel.chain([v(a,d),v(mid,d),v(b,d)],.064);
      }
      const y = (d:number) => low(a,d)-.46;
      white.strut(at(a,y(w),w),at(a,y(e),e),.114);
      for (let j=0;j<8;j++) {
        const z=w+(e-w)*j/8, z1=z+(e-w)/8;
        steel.strut(at(a,y(z)+(j%2)*.56,z),at(a,y(z1)+(1-j%2)*.56,z1),.057);
      }
    }
    bar(white,south.stop,south.w,south.e,low,.215,.125,.25);

    // Grilles set into the inland roof plane in the reverse aerial.
    for (const s of [6.1, 71.8]) {
      const a = s-2.21, b = s+2.21;
      sheet(lining,a,b,16.94,20.67,(_u,d)=>high(0,d)+.109,.13);
      for (let j=0; j<21; j++) {
        const d=17.04+j*.173;
        sheet(roof,a+.13,b-.13,d,d+.117,(_u,z)=>high(0,z)+.168,.07);
      }
    }
    for (const m of batches) m.flush();
    return group();
  },
};
