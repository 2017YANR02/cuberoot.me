import { block, front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Dongfang Road 8. The name on way/198407280 describes the former Athens
// Palace. The new hotel kept the giant order, replacing the gold dome with
// a shallow bowed central cornice. Facing south, the steps lead to the car park.
// https://hotels.ctrip.com/hotels/2302358.html
// https://dimg04.c-ctrip.com/images/200c160000010h8xwF6BC_W_1280_853_R5_Q70.jpg
// https://www.pdblgc.cn/images/0loupantu/1.jpg (before conversion)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214200/439112
const hotel = 198407280;
type Paint = Record<'stone'|'shade'|'brass'|'frame'|'blue'|'window'|'room'|'line'|'white', Members>;

// Acanthus crown, narrow throat, taper and torus at the foot of each column.
function column(m: Paint, f: Face, x: number, d: number) {
  box(m.shade, x, 1.23, d, 1.29, 1.19, 1.29, f);
  box(m.stone, x, 1.86, d, 1.42, .18, 1.42, f);
  const rings = [[1.93,.643],[2.12,.632],[2.27,.52],[14.07,.423],[14.23,.535],[14.35,.445],[15.06,.764]];
  const point = (i: number, row: number) => {
    const angle = i * Math.PI / 7, [h,r] = rings[row];
    const radius = r - (i % 2 && row === 6 ? .137 : 0);
    return f(x + radius * Math.cos(angle), h, d + radius * Math.sin(angle));
  };
  for (let i = 0; i < 14; i++) for (let j = 0; j < rings.length - 1; j++) {
    const mat = j === 5 && i % 2 === 0 ? m.brass : j === 3 ? m.shade : m.stone;
    mat.quad(point(i,j), point(i,j+1), point(i+1,j+1), point(i+1,j));
  }
  box(m.stone, x, 15.13, d, 1.61, .205, 1.61, f);
  // Reeded front faces. The low lamp is recessed into the plinth.
  for (let i = 1; i < 7; i++) {
    const a = i * Math.PI / 7;
    const edge = (r: number, h: number, offset: number) =>
      f(x + r * Math.cos(a+offset), h, d + r * Math.sin(a+offset));
    m.shade.quad(edge(.511,2.27,.056), edge(.524,2.27,-.056),
      edge(.427,14.07,-.056), edge(.415,14.07,.056));
  }
  box(m.line, x, 1.98, d+.583, .45, .094, .188, f);
}

// The local subset font is missing 桔. Lay out the six metal letters on
// the curve directly, each stroke anchored in the stone fascia.
function hotelLetters(m: Members, f: Face, base: number, scale: number, bow: (x: number) => number) {
  const glyphs: number[][][] = [
    [[0,8,4,8],[2,11,2,.5],[2,8,0,3.5],[2,7.5,4,5],[4.2,9,11,9],[7.5,11.1,7.5,6.8],
      [4.5,6.6,10.5,6.6],[5,1,5,4.6,10.4,4.6,10.4,.6],[5,1,10.4,1]],
    [[1,10,9.4,10,5.6,6.8,5.6,1.1,3,.8],[.2,5.4,11,5.4]],
    [[5.6,11.2,5.6,1,3.2,.7],[0,7.6,3.8,7.6,2.9,4.4,.3,1.6],[5.6,8,8.4,3.5,11,1.6],[10.5,9.2,7.3,6.3]],
    [[2.4,6.6,2.4,11,8.9,11,8.9,6.6,2.4,6.6],[2.4,8.8,8.9,8.8],
      [.3,.6,.3,5,4.6,5,4.6,.6,.3,.6],[.3,2.9,4.6,2.9],[6.4,.6,6.4,5,10.7,5,10.7,.6,6.4,.6],[6.4,2.9,10.7,2.9]],
    [[.3,10.6,2.5,9.2],[.3,7.4,2.5,6.1],[.5,.7,2.5,4.3],[3.2,10.6,11.2,10.6],
      [3.6,.6,3.6,8.4,10.8,8.4,10.8,.6,3.6,.6],[6,10.5,6,6.4,4.1,4.8],[8,10.5,8,5.5,10.8,5.5],[3.6,3.1,10.8,3.1]],
    [[5.1,11.2,6.6,9.6],[11,9.5,1.8,9.5,1.8,4.2,.2,.7],[6.4,8.6,6.4,4.4],[6.4,6.7,11,6.7],
      [3.7,.5,3.7,4.3,10,4.3,10,.5,3.7,.5]],
  ];
  glyphs.forEach((parts, i) => {
    for (const path of parts) for (let k = 2; k < path.length; k += 2) {
      const point = (j: number): Point => [(15.3 * (i - 2.5) + path[j] - 5.5) * scale, base + path[j+1] * scale];
      const a = point(k-2), b = point(k), t = .66 * scale / length(a,b);
      const u = t * (b[1] - a[1]), v = t * (a[0] - b[0]);
      m.quad(f(a[0]+u, a[1]+v, bow(a[0]+u)-.008), f(b[0]+u, b[1]+v, bow(b[0]+u)-.008),
        f(b[0]-u, b[1]-v, bow(b[0]-u)+.042), f(a[0]-u, a[1]-v, bow(a[0]-u)+.042));
    }
  });
}

// Section of the raised portico, including the two narrow lit fillets.
// The centre projects as a segmented circular bow beyond the paired shafts.
function crown(m: Paint, f: Face) {
  const span = 7.07;
  const depth = (x: number) => 5.48 + 1.06 * (1 - (x / span) ** 2);
  const section: [number, number, Members][] = [
    [15.16,-.12,m.stone],[15.51,.08,m.stone],[15.59,.11,m.line],[15.68,0,m.brass],
    [16.97,0,m.stone],[17.12,.32,m.shade],[17.38,.32,m.stone],[17.55,.10,m.shade],
    [17.83,.58,m.stone],[17.94,.58,m.line],[18.04,.62,m.stone],
  ];
  const line: Plan = [[-span,-.28]];
  for (let i = 0; i <= 14; i++) {
    const x = i - 7;
    line.push([x,depth(x)]);
  }
  line.push([span,-.28]);
  for (let i = 0; i < line.length - 1; i++) {
    const [x0,d0] = line[i], [x1,d1] = line[i+1];
    const p = (x: number, d: number, j: number) => f(x, section[j][0], d + section[j][1]);
    for (let j = 1; j < section.length; j++)
      section[j][2].quad(p(x0,d0,j-1), p(x1,d1,j-1), p(x1,d1,j), p(x0,d0,j));
    if (!i || i === line.length - 2) continue;
    const top = section.length - 1;
    m.shade.quad(p(x0,d0,top), p(x1,d1,top), f(x1,18.04,-.28), f(x0,18.04,-.28));
    m.stone.quad(f(x0,15.16,-.28), f(x1,15.16,-.28), p(x1,d1,0), p(x0,d0,0));
  }
  hotelLetters(m.white, f, 15.815, .087, x => {
    const l = Math.floor(x);
    return depth(l) + (depth(l + 1) - depth(l)) * (x - l);
  });
}

function entrance(m: Paint, f: Face) {
  // A bronze reveal, revolving vestibule and shallow illuminated canopy.
  box(m.brass, 0, 4, .064, 17.79, 8.12, .176, f);
  box(m.frame, 0, 2.22, .156, 6.94, 3.19, .22, f);
  box(m.room, 0, 2.19, .267, 6.65, 2.91, .07, f);
  for (const x of [-3.29,-2.22,-1.31,1.31,2.22,3.29]) box(m.brass, x, 2.2, .31, .105, 3.04, .11, f);
  box(m.brass, 0, 3.81, .976, 8.29, .196, 2.016, f);
  box(m.line, 0, 3.725, 1.98, 8.29, .071, .078, f);
  hotelLetters(m.white, f, 4.15, .057, () => .152);
  for (let i = 0; i <= 10; i++) {
    const angle = i * Math.PI / 10;
    const vertex = (a: number, y: number) => f(1.49 * Math.cos(a), y, .267 + 1.49 * Math.sin(a));
    const a = vertex(angle, .72), b = vertex(angle, 3.75);
    m.brass.strut(a, b, .083);
    if (i === 10) continue;
    const c = vertex(angle + Math.PI / 10, 3.75), d = vertex(angle + Math.PI / 10, .72);
    m.brass.strut(b,c,.13);
    if (i < 3 || i > 6) m.window.quad(d,a,b,c);
  }
  box(m.shade, 0, .14, 2.45, 28.21, 1.237, 5.14, f);
  for (let i = 0; i < 8; i++) {
    const h = .754 - i * .139, d = 5.17 + .387 * i;
    const width = 7.26 + .032*i;
    box(m.stone, 0, (h-.45)*.5, d, width, h+.45, .394, f);
    box(m.line, 0, h-.043, d+.194, width, .046, .026, f);
  }
  const l = -5.61, r = -3.83;
  m.shade.quad(f(l,.753,4.97), f(l,-.369,10.46), f(r,-.369,10.46), f(r,.753,4.97));
  for (const x of [l,r]) {
    const a = f(x,.75,4.98), b = f(x,-.369,10.46), c = f(x,-.432,10.46), d = f(x,-.432,4.98);
    if (x === l) m.shade.quad(a,d,c,b); else m.shade.quad(b,c,d,a);
    for (let j = 0; j <= 4; j++) {
      const h = .75 - .27975*j, z = 4.98 + 1.37*j;
      m.brass.strut(f(x,h-.025,z),f(x,h+.92,z),.042);
    }
    for (const h of [.47,.91]) m.brass.strut(f(x,h+.75,4.98), f(x,h-.369,10.46), .045);
  }
}

function opening(m: Paint, f: Face, x: number, y: number, w: number, h: number, d: number, seed: number) {
  const l = x-w*.5, r = x+w*.5, b = y-h*.5, t = y+h*.5;
  const a = f(l,b,d+.078), c = f(r,b,d+.078), e = f(r,t,d+.078), j = f(l,t,d+.078);
  const A = f(l-.099,b-.099,d-.015), C = f(r+.099,b-.099,d-.015);
  const E = f(r+.099,t+.099,d-.015), J = f(l-.099,t+.099,d-.015);
  m.frame.quad(A,C,c,a);
  m.frame.quad(C,E,e,c);
  m.frame.quad(E,J,j,e);
  m.frame.quad(J,A,a,j);
  const u = 3 * seed, v = Math.floor(y/3);
  const illuminated = Math.abs(Math.sin(seed * 44.291 + v * 138.51) * 673.43) % 1 < .234;
  (illuminated ? m.room : m.window).quad(c,e,j,a,u+1,v,u,v+1);
  if (w > 1.14) m.frame.quad(f(x-.02,b,d+.066),f(x+.072,b,d+.097),f(x+.072,t,d+.097),f(x-.02,t,d+.066));
}

// Four brass characters on the narrow strip to the right of the south windows.
function officeLetters(m: Members, f: Face) {
  const glyphs = [
    [[5,11,6,10],[2,7.5,9.4,7.5],[2,5.4,9.4,5.4,9.4,9.3,2,9.3,2,.6,5.3,2],
      [10.8,5.4,7.4,3.1],[5,5.2,7.4,3.1,10.8,.4]],
    [[1.2,9.1,10,9.1],[1.9,6.4,9.5,6.4],[.5,3.6,10.6,3.6],[5.6,11.1,5.6,.2]],
    [[.4,7.2,10.8,7.2],[5.7,11.1,5.4,6.6,4.2,3.6,.4,.5],[5.6,6.8,7.3,3.5,10.7,.5]],
    [[11,10.7,1.5,10.7,1.5,4.6,.1,.5],[3.1,9.2,10.8,9.2],[6.9,9.3,6.3,8.2],
      [3.9,8.2,9.8,8.2,9.8,4.6,3.9,4.6,3.9,8.2],[3.9,7,9.8,7],[3.9,5.8,9.8,5.8],
      [5.5,4.6,2.7,2.8],[4.6,3.5,10,3.5,7.1,1.5,2.7,.4],[4.4,3.4,7.1,1.5,11.1,.4]],
  ];
  glyphs.forEach((glyph,i) => {
    for (const path of glyph) for (let j = 2; j < path.length; j += 2) {
      const xy = (k: number): Point => [6.97 + .109*path[k], 81.52 - 3.89*i + .109*path[k+1]];
      const a = xy(j-2), b = xy(j), f0 = .064 / length(a,b);
      const u = f0*(b[1]-a[1]), v = f0*(a[0]-b[0]);
      m.quad(f(a[0]+u,a[1]+v,.348),f(b[0]+u,b[1]+v,.348),
        f(b[0]-u,b[1]-v,.436),f(a[0]-u,a[1]-v,.436));
    }
  });
}

// Curved blue corner glazing wraps through the shallow scallop above the
// masonry. The arc of each little balcony stands proud of the central slot.
// https://www.workplace.sh.cn/product-detail/LiangfengBuilding (29 storeys)
// https://www.liangfengdasha.cn/images/0loupantu/1.jpg
function office(m: Paint, site: ReturnType<typeof block>, footprint: Plan) {
  const { g } = site;
  const f = front(footprint[2],footprint[4]);
  const width = length(footprint[2],footprint[4]), depth = length(footprint[0],footprint[4]);
  const axis: Face = (x,y,d=0) => f(x,y,d-depth*.5);
  const pitch = 3.27, parapet = 5 + pitch * 28, radius = 3.03;
  const rounded: Plan = [];
  for (let i = 0; i < 4; i++) {
    const u = (i === 0 || i === 3 ? 1 : -1) * (width*.5-radius);
    const v = (i < 2 ? 1 : -1) * (depth*.5-radius);
    for (let j = 0; j <= 5; j++) {
      const a = i*Math.PI*.5 + j*Math.PI*.1;
      rounded.push(planPoint(axis,u+radius*Math.cos(a),v+radius*Math.sin(a)));
    }
  }
  g.extrude({ points: rounded }, -.48, parapet+.48, m.blue.material);
  for (let side = 0; side < 4; side++) {
    const i = 6*side + 5, j = (i+1)%rounded.length;
    const face = front(rounded[i],rounded[j]), w = length(rounded[i],rounded[j]);
    if (side === 0) officeLetters(m.brass, face);
    const bottom = side === 0 || side === 3 ? 16.6 : -.418;
    const start = 5 + 4*pitch, top = start + 21*pitch;
    const width = (w - 3.35)*.5;
    for (const sign of [-1,1]) {
      box(m.stone, sign*(1.57+width/2), (bottom+top)*.5, .135, width, top-bottom, .442, face);
      box(m.shade, sign*1.593, (bottom+top)*.5, .265, .169, top-bottom, .356, face);
    }
    box(m.frame,0,(bottom+top)*.5,.06,3.17,top-bottom,.24,face);
    for (let k = bottom < 0 ? -4 : 0; k < 21; k++) {
      const y = start + k*pitch;
      for (const x of [-5.85,-3.29,3.29,5.85]) {
        opening(m,face,x,y+1.685,1.39,1.56,.356,side*13+Math.round(x));
      }
      // Fan-shaped balcony floor, curved solid apron and dark stair to its rear.
      const centre = face(0,y+.96,.13);
      const point = (n: number, h: number) => {
        const a = n*Math.PI/5;
        return face(-1.569*Math.cos(a), y+h, .143+1.27*Math.sin(a));
      };
      for (let n = 0; n < 5; n++) {
        const a = point(n, .96), b = point(n+1, .96);
        m.stone.quad(point(n,.046),point(n+1,.046),b,a);
        m.stone.triangle(a,b,centre);
        m.frame.triangle(point(n+1,.046),point(n,.046),face(0,y+.046,.13));
      }
      m.brass.quad(face(-1.47,y+.64,.132),face(1.47,y+2.33,.134),
        face(1.47,y+2.55,.284),face(-1.47,y+.86,.286));
    }
    // A broad upward sweep leaves the top three floors in blue glass.
    const high = (x: number) => top + .08 + 5.24 * (1 - Math.sqrt(Math.max(0,1-(x/(w*.5))**2)));
    const lip = (x: number, d: number) => face(x,high(x),d);
    for (let i = 0; i < 20; i++) {
      const a = w*(i/20-.5), b = w*((i+1)/20-.5);
      m.stone.quad(face(a,top-.08,.365),face(b,top-.08,.365),lip(b,.365),lip(a,.365));
      m.shade.quad(lip(a,.365),lip(b,.365),lip(b,-.03),lip(a,-.03));
    }
    // The soffit over the stone crescent and the visible office crown.
    for (const x of [-6.54,-3.27,0,3.27,6.54]) {
      const a = high(x);
      box(m.frame, x, (a+parapet)*.5, .015, .089, parapet-a+.031, .132, face);
    }
    for (let j = 0; j <= 2; j++) {
      const h = parapet - j*pitch - .52;
      box(m.frame,0,h,.007,w,.104,.112,face);
    }
    // The projecting corner fins are narrow and much darker than the stone.
    for (const sign of [-1,1]) box(m.frame, sign*(w*.5-.057), (top+bottom)*.5, .08, .141, top-bottom, .288, face);
    if (bottom < 0) {
      box(m.shade, 0, 2.03, .34, w, 4.93, .368, face);
      for (const x of [-5.55,-2.8,0,2.8,5.55]) opening(m,face,x,2.03,2.19,3.39,.525,side*7+x);
      box(m.frame,0,4.41,.65,w+.12,.28,1.55,face);
    }
    box(m.frame, 0, parapet+.15, -.89, w+.29, .32, 1.94, face);
    for (let k = -3; k <= 3; k++) box(m.brass, k*2.28, parapet+5.66, -3.82, .097, 3.57, .097, face);
    for (const h of [4.15,7.35]) box(m.frame,0,parapet+h,-3.82,14.49,.111,.114,face);
  }
  box(m.blue,0,parapet+2.08,0,width-7.35,4.35,depth-7.35,axis);
  box(m.frame,0,parapet+4.25,0,width-7.16,.19,depth-7.16,axis);
  box(m.shade,0,parapet+4.86,0,6.3,1.39,6.21,axis);
}

export const bankAE05: ShanghaiSite = {
  key: 'bankAE05',
  ways: [hotel, 198407281],
  build(lots, material) {
    const site = block('bankAE05 Liangfeng and Crystal Orange', [1469.65,945.9], lots, material);
    const { g, finish, outline, group } = site;
    const m: Paint = {
      stone: new Members(g, exteriorFinish(finish('pale ashlar',0xdcd1bd,.051,.79,.041),'ashlar')),
      shade: new Members(g, finish('shadow mouldings',0x998979,.122,.61,.03)),
      brass: new Members(g, finish('antique brass',0x775338,.42,.437,.079)),
      frame: new Members(g, finish('dark bronze frame',0x383835,.36,.62,.015)),
      blue: new Members(g, curtain(finish('bent blue glazing',0x346b8a,.34,.231,.039),'home')),
      window: new Members(g, curtain(finish('bronze glazing',0x43505a,.31,.22,.022),'apartment')),
      room: new Members(g, curtain(finish('lamplit suites',0xdcad77,.16,.34,.834),'apartment')),
      line: new Members(g, finish('gold cornice lights',0xffbf62,.21,.42,2.17)),
      white: new Members(g, finish('cool opal letters',0xeafafa,.19,.24,2.25)),
    };
    const h = outline(hotel), tower = outline(198407281);
    if (h.length !== 10 || tower.length !== 5 || length(h[9],tower[2]) > .01 || length(h[0],tower[1]) > .01)
      throw Error('Check the junction of Liangfeng and its hotel podium');
    office(m,site,tower);
    const south = front(h[2],h[3]), east = front(h[1],h[2]);
    g.extrude({points:h},-.483,16.703,m.stone.material);
    entrance(m,south);
    crown(m,south);
    for (const sign of [-1,1]) {
      column(m,south,3.83*sign,3.94);
      column(m,south,5.73*sign,3.78);
      column(m,south,7.92*sign,2.24);
      column(m,south,12.48*sign,2.21);
      box(m.stone,14.04*sign,7.39,.28,1.17,15.64,1.08,south);
      box(m.line,14.04*sign,8.64,.813,.085,11.33,.062,south);
    }
    for (const [i,y] of [7.02,11.42].entries()) {
      for (const x of [-12.16,-10.54,-7.55,-6.19,-.9,.85,6.13,7.65,10.45,12.07])
        opening(m,south,x,y,1.02,1.434,i===0 && Math.abs(x)<8.87 ? .152 : 0, i*17 + x);
    }
    for (const y of [1.31,2.26,3.23,4.18,5.13,6.07,7.97,8.93,9.89,10.47,12.37,13.35,14.33]) {
      for (const sign of [-1,1]) {
        const start = y<8.06 ? 8.91 : .01;
        box(m.shade,(start+14.31)*sign*.5,y,.008,14.31-start,.024,.044,south);
      }
    }
    // Projecting side bays and the short north return beside the office.
    for (const x of [-23.8,-20.78,-7.3,-4.12,5.23,8.51,22.59,25.82]) {
      box(m.shade,x,7.49,.42,1.12,15.91,1.04,east);
      box(m.stone,x,7.64,.92,.918,14.82,.269,east);
      box(m.stone,x,.643,.62,1.47,2.184,1.34,east);
      box(m.stone,x,14.706,.61,1.62,.852,1.37,east);
    }
    for (const [i,y] of [3.3,7.05,11.47].entries()) {
      for (const x of [-18.39,-16.52,-13.21,-10.7,-1.78,.72,3.07,10.81,13.02,16.32,18.46,20.22])
        opening(m,east,x,y,1.07,1.57,0,39+i+x);
      for (const index of [0,3,5,7]) {
        const a = h[index], b = h[index+1], face = front(a,b);
        for (const x of (length(a,b)>8 ? [-3.71,-.84,2.12] : [-1.41,1.1]))
          opening(m,face,x,y,1.21,1.63,0,index*2+x);
      }
    }
    for (const [f,w,proj] of [[south,29.729,3.37],[east,54.68,1.73]] as const) {
      box(m.stone,0,15.71,(proj-.24)/2,w,1.12,proj+.24,f);
      box(m.shade,0,16.29,(proj-.22)/2,w+.38,.17,proj+.59,f);
      box(m.line,0,16.403,(proj-.22)/2,w+.42,.082,proj+.623,f);
      box(m.stone,0,16.62,(proj-.22)/2,w+.61,.37,proj+.85,f);
      box(m.shade,0,15.14,proj*.5,w,.19,proj+.254,f);
      for (let x = -w*.5 + .42; x < w*.5; x+=.87) box(m.stone,x,15.09,proj+.12,.26,.284,.339,f);
    }
    // The square roof edge returns behind the pediment on the north.
    const north = front(h[0],h[1]);
    box(m.shade,0,16.356,.003,length(h[0],h[1]),.584,.314,north);
    // Flat roof and perimeter parapet in the aerial. Equipment set well back
    // from the high central canopy, leaving the eastern wing unobstructed.
    for (let i = 3; i <= 7; i++) {
      const a = h[i], b = h[i+1];
      box(m.shade,0,16.33,-.015,length(a,b)+.05,.66,.31,front(a,b));
    }
    for (const x of [-9.55,-2.41,5.25]) {
      box(m.shade,x,16.83,-12.7,4.19,1.37,5.56,south);
      box(m.frame,x,17.59,-12.7,4.32,.257,5.67,south);
      for (const u of [-.88,.88]) box(m.frame,x+u,16.88,-9.92,1.34,.88,.097,south);
    }
    for (const value of Object.values(m)) value.flush();
    return group();
  },
};
