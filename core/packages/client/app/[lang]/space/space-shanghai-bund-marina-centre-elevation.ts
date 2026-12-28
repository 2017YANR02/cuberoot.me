import { corners, front, length, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  box, facing, glassLine, level, library, nave, officeRow, pane, peak, pi, platform,
  range, roof, signs, type Jiayu,
} from './space-shanghai-bund-marina-centre-kit';

// The sunshades wrap just the western corner. Narrow operable vents stay
// between the structural mullions. Each projecting tray has a fine light
// on both lips and bracket returns back to the edge of the slab.
function shade({m}: Jiayu, f: Face, start: number, end: number, h: number, flat: boolean) {
  const w = end-start, u = (end+start)/2, d = flat ? 1.16 : .96;
  box(m.frame,u,h-.057,d/2,w,.183,d,f);
  box(m.steel,u,h+.041,d-.035,w+.018,.071,.099,f);
  for (const s of signs) pane(m.line,f,start,end,h-.086+s*.115,h+.036+s*.115,d+.041);
  const count = Math.max(1,Math.round(w/2.63));
  for (const j of range(count)) {
    const x = start+(j+.5)*w/count;
    m.steel.strut(f(x,h-.13,d-.08),f(x,h-.38,.03),.065,4,.087);
  }
}

function officeWall(k: Jiayu, a: Point, b: Point, i: number) {
  const {m} = k;
  const f = front(b,a), w = length(a,b), left = -w/2, right = w/2;
  const count = Math.max(1,Math.round(w/1.48));
  const west = i===0 || i===16, behindSteel = i===3;
  const east = i>=5 && i<=9;
  const side = i===6 || i===8 || i===12 || i===14;
  const offset = 37*i;
  for (let j=0;j<=count;j++) {
    const x = left+j*w/count;
    const post = j===0 || j===count;
    const z = post ? .075 : .053;
    m.frame.strut(f(x,library,z),f(x,roof,z),post ? .161 : .071,4,post ? .157 : .095);
    if (j%3===0 && !post) m.steel.strut(f(x,library,.113),f(x,roof,.113),.047);
  }
  for (const row of range(18)) {
    const low = level(row), high = level(row+1);
    const open = (west && (row===officeRow || row===0)) || (behindSteel && row===0);
    const skin = open ? m.glass : side || behindSteel ? m.enamel : m.panes;
    pane(skin,f,left,right,low,high,0,offset,offset+count,row,row+1);
    const band = east || i===10 || i===11;
    const belt = band ? .74 : row%3===0 ? .36 : .23;
    box(band ? m.granite : m.frame,0,low-.024,.027,w,belt,.187,f);
    const lip = low+belt/2;
    pane(m.steel,f,left,right,lip-.033,lip+.033,.156);
    if (band && !side) {
      for (const t of [.57,.71]) pane(m.frame,f,left,right,low+t-.034,low+t+.035,.231);
      m.frame.strut(f(left,low+.85,.146),f(right,low+.85,.146),.172,4,.069);
    } else if (!side) {
      const y = high-.94;
      pane(m.frame,f,left,right,y-.032,y+.032,.151);
      if (behindSteel) m.steel.strut(f(left,y+.099,.074),f(right,y+.099,.074),.11,4,.045);
    }
    if (west) {
      const wide = row%3===0;
      const start = i===0 ? left-.021 : left+.072, end = i===0 && !wide ? left+w*.739 : right-.06;
      if (row>0) shade(k,f,start,end,low,wide);
    }
    if (open || side || count < 4) continue;
    // Narrow casements tilted about their upper hinge. Vary them by bay
    // and by floor without changing the authored geometry on each export.
    for (let j=1;j<count;j+=3) {
      if ((7*j+17*row+11*i)%13>2) continue;
      const mid = left+(j+.5)*w/count;
      const y = low+.91, cap = high-1.03, dx = .375;
      const p = f(mid+dx,y,.294), q = f(mid+dx,cap,.067);
      const r = f(mid-dx,cap,.067), s = f(mid-dx,y,.294);
      m.frame.quad(p,q,r,s);
      m.steel.chain([r,s,p,q],.048);
    }
  }
  box(m.steel,0,roof-.089,.036,w,.32,.234,f);
}

// The triple-height reveals are recessed from the wing on the west. The
// first is the actual library window. No opaque shader crosses it.
function winterGardens({m}: Jiayu) {
  for (let j=0;j<6;j++) {
    const low = level(j*3), high = level(j*3+3);
    const z = j===5 ? -.088 : glassLine;
    pane(m.glass,facing,-nave,nave,low,high,z);
    const rows = j===0 ? 7 : 6;
    for (let i=1;i<rows;i++) {
      const y = low+(high-low)*i/rows;
      m.frame.strut([-nave,y,z],[nave,y,z],j===0 ? .05 : .079);
    }
    for (let i=0;i<=7;i++) {
      const x = -nave+i*2*nave/7;
      m.frame.strut([x,low,z-.014],[x,high,z-.014],j===0 ? .054 : .081);
      if (i===0 || i===7 || j!==0) continue;
      // Paired stainless tension cables and spiders on the structural wall.
      m.steel.strut([x,low,z-.24],[x,high,z-.24],.039);
      for (let n=1;n<rows;n++) {
        const y = low+(high-low)*n/rows;
        m.steel.strut([x,y,z-.295],[x,y,z],.078);
        for (const s of signs) m.steel.strut([x,y,z-.263],[x+s*.237,y+.192,z],.021);
      }
    }
    const shelf = j===0 ? .38 : .12;
    box(m.silver,0,low-.198,-1.09,2*nave+.03,.399,2.18+2*shelf);
    box(m.frame,0,low-.165,shelf+.017,2*nave+.06,.217,.043);
    pane(m.line,facing,-nave,nave,low-.093,low-.022,shelf+.046);
    if (j>0) {
      if (j!==5) {
        pane(m.glass,facing,-nave,nave,low+.012,low+1.021,.037);
        m.steel.strut([-nave,low+1.034,.037],[nave,low+1.034,.037],.068);
        for (const i of range(8)) {
          const x = -nave+i*2*nave/7;
          m.steel.strut([x,low,.028],[x,low+.326,.028],.063);
        }
      }
      // Lit edges below a deep overhang, solid back of the three-storey
      // recess and a short internal bridge on the upper office levels.
      const back = -4.16;
      pane(m.enamel,facing,-nave,nave,low,high,back,5,12,3*j,3*j+3);
      box(m.granite,0,high-.347,(back+z)/2,2*nave,.58,z-back);
      if (j===1) for (const s of signs) box(m.frame,s*(nave-.064),(low+roof)/2,back/2,.134,roof-low,-back);
      for (let i=1;i<3;i++) {
        const y = level(j*3+i);
        box(m.steel,0,y-.087,back+.557,2*nave,.195,1.124);
        m.steel.strut([-nave,y+.985,back+1.097],[nave,y+.985,back+1.097],.052);
      }
      box(m.lamp,0,high-.663,z-.69,8.64,.044,.072);
    }
  }
}

function exoskeleton({m}: Jiayu) {
  const x0 = 5.675, x1 = 14.09, frontZ = 1.427;
  const heights = [platform-.08,library,...range(6).map(i=>level(3*(i+1))),peak-.175];
  for (const x of [x0,x1]) {
    box(m.silver,x,(peak+platform)/2,.46,1.245,peak-platform+.058,1.934);
    for (const s of signs) {
      m.frame.strut([x+s*.532,platform,frontZ+.011],[x+s*.532,peak,frontZ+.011],.042);
    }
    pane(m.wash,facing,x-.496,x+.496,platform,peak,frontZ+.036);
    for (const y of heights.slice(1,-1)) {
      box(m.steel,x,y,frontZ+.006,1.24,.032,.032);
      box(m.silver,x,y-.18,-1.112,1.24,.795,1.657);
    }
  }
  for (const [i,lo] of heights.slice(0,-1).entries()) {
    const hi = heights[i+1], left = i%2===1;
    const a = left ? x0 : x1, b = left ? x1 : x0;
    const dx = b-a, dy = hi-lo;
    const v: Vec3[] = [[a,lo,.56],[a+dx*.17,lo+dy*.229,.56],
      [a+dx*.83,lo+dy*.771,.56],[b,hi,.56]];
    // Use one mitred section at each knee so the edges of the silver
    // casings, the inset seam and the narrow light ribbon all match.
    const normals = v.slice(1).map(([x,y],j) => {
      const dx = x-v[j][0], dy = y-v[j][1], len = Math.hypot(dx,dy);
      return [dy/len,-dx/len];
    });
    const edge = (j: number,w: number,z: number): Vec3 => {
      const [x,y] = v[j];
      const [u,t] = normals[Math.max(0,j-1)], [a,b] = normals[Math.min(2,j)];
      const d = w/(1+u*a+t*b);
      return [x+(u+a)*d,y+(t+b)*d,z];
    };
    const r = i===0 ? .4 : .47;
    for (let j=0;j<3;j++) {
      const front = (w: number,z = 1.283) => edge(j,w,z);
      const next = (w: number,z = 1.283) => edge(j+1,w,z);
      m.silver.quad(front(-r),front(r),next(r),next(-r));
      m.silver.quad(front(r,-.163),front(-r,-.163),next(-r,-.163),next(r,-.163));
      for (const s of signs) {
        const edgeOffset = r*s, offset = s*(r-.045);
        const a = s<0 ? -.163 : 1.283, b = s>0 ? -.163 : 1.283;
        m.silver.quad(front(edgeOffset,a),front(edgeOffset,b),next(edgeOffset,b),next(edgeOffset,a));
        const l = offset-.024, h = offset+.024;
        m.frame.quad(front(l,1.296),front(h,1.296),next(h,1.296),next(l,1.296));
      }
      m.wash.quad(front(-.376,1.319),front(.376,1.319),next(.376,1.319),next(-.376,1.319));
    }
    if (i>0) {
      box(m.silver,(x0+x1)/2,lo-.196,-.498,x1-x0,.472,2.696);
      box(m.frame,(x0+x1)/2,lo-.453,-.581,x1-x0,.091,2.53);
      pane(m.wash,facing,x0+.6,x1-.6,lo-.368,lo+.025,.871);
    }
  }
  // A fine secondary frame wraps the narrow return beside the brace.
  for (const x of [14.937,16.046,17.155]) {
    m.steel.strut([x,library,.081],[x,roof+.515,.081],.104,4,.14);
  }
  for (const j of range(19)) {
    const y = level(j);
    for (const v of [-.289,.19]) {
      m.steel.strut([14.639,y+v,.081],[17.265,y+v,.081],.197,4,.078);
      m.steel.strut([17.151,y+v,-2.077],[17.151,y+v,.168],.115,4,.089);
    }
    m.steel.strut([16.054,y,.081],[16.054,y,-1.336],.109);
    if (j===18) break;
    m.frame.strut([14.734,y+2.847,.078],[17.154,y+2.847,.078],.113,4,.065);
  }
  // The open eighth panel rises above the roof. Louvres and steel
  // returns can be seen through the front diagonal.
  box(m.silver,(x0+x1)/2,peak-.36,-1.663,8.883,.492,5.354);
  for (const x of [x0,x1]) {
    box(m.frame,x,(roof+peak)/2,-5.64,.385,peak-roof,1.13);
    for (const t of [roof+2.4,roof+6.8,peak-.514]) box(m.steel,x,t,-2.78,.326,.39,5.816);
  }
  for (let i=0;i<=10;i++) {
    const x = x0+i*(x1-x0)/10;
    m.frame.strut([x,roof,-4.31],[x,peak-.587,-4.31],.103);
  }
  for (const i of range(15)) {
    const y = roof+.465+i*.792;
    box(m.steel,(x0+x1)/2,y,-4.93,x1-x0,.128,1.243);
  }
  for (const y of [roof+1.55,roof+5.52,roof+9.46]) {
    box(m.frame,(x0+x1)/2,y,-3.85,x1-x0,.398,1.038);
  }
}

function crown(k: Jiayu) {
  const {shell,m,slab,name,cylinder} = k;
  slab(m.granite,corners(shell),roof-.46,roof+.034);
  // Rooftop name racks are separate from the tall eastern structural frame.
  const centre = -11.84;
  box(m.enamel,centre,roof+1.89,-2.24,13.17,3.74,3.78);
  for (const y of [roof+.76,roof+3.32]) box(m.frame,centre,y,.102,13.414,.155,.241);
  for (const i of range(9)) {
    const x = centre+(i-4)*1.581;
    box(m.steel,x,roof+2,-.233,.088,3.98,.229);
    m.frame.strut([x,roof+.111,-4.86],[x,roof+3.36,-.112],.096);
  }
  name(facing,'中国建投',[centre,roof+2.176,.24],13.2,2.739,.28);
  const west = front(shell[0],shell[16]);
  for (const h of [.721,2.037,3.381]) box(m.frame,0,roof+h,-.201,12.233,.154,.207,west);
  for (const i of range(8)) {
    const u = (i-3.5)*1.68;
    box(m.steel,u,roof+1.936,-.234,.139,3.879,.152,west);
    m.frame.strut(west(u,roof+.095,-2.39),west(u,roof+3.285,-.266),.113);
  }
  name(west,'JIC',[0,roof+2.073,-.069],8.02,2.527,.213);

  // Inferred plant layout inside the screened green roof.
  box(m.steel,-1.157,roof+2.071,-23.35,15.68,4.14,11.1);
  box(m.silver,-1.157,roof+4.23,-23.35,16.04,.204,11.34);
  for (const z of [-20.35,-24.73]) {
    box(m.frame,.39,roof+4.812,z,10.431,1.063,2.561);
    for (let i=0;i<14;i++) box(m.steel,-4.537+i*.759,roof+5.401,z,.245,.16,2.543);
  }
  for (const s of signs) {
    const x = 14.414*s;
    for (let j=0;j<3;j++) {
      const z = -32.414+j*5.763;
      box(m.steel,x,roof+1.216,z,4.465,2.326,4.876);
      for (const i of range(5)) box(m.frame,x+s*2.241,roof+.579+i*.336,z,.094,.116,4.764);
      for (const q of signs) {
        const t = z+q*1.12;
        cylinder(m.frame,x,roof+2.425,t,.958,.174,.967,12);
        for (const a of [0,pi/3,pi*2/3]) {
          const dx = Math.cos(a)*.894, dz = Math.sin(a)*.894;
          m.steel.strut([x-dx,roof+2.529,t-dz],[x+dx,roof+2.529,t+dz],.052);
        }
      }
    }
    box(m.hedge,9*s,roof+.303,-36.114,15.382,.567,3.802);
    box(m.hedge,-9+s*3.6,roof+.308,-10.612,6.466,.566,7.23);
  }
  for (const [i,a] of shell.entries()) {
    if (i<5) continue;
    const b = shell[(i+1)%shell.length], f = front(b,a), w = length(a,b);
    box(m.steel,0,roof+.29,-.113,w,.636,.213,f);
    m.frame.strut(f(-w/2,roof+1.084),f(w/2,roof+1.084),.067);
    const count = Math.ceil(w/2.37);
    for (let j=0;j<count;j++) {
      const x = w*(j/count-.5);
      m.frame.strut(f(x,roof+.342),f(x,roof+1.084),.056);
    }
  }
}

export function elevation(k: Jiayu) {
  for (const [i,a] of k.shell.entries()) {
    if (i===2) continue;
    officeWall(k,a,k.shell[(i+1)%k.shell.length],i);
  }
  winterGardens(k);
  exoskeleton(k);
  crown(k);
}
