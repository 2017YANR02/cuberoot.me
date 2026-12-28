import * as THREE from 'three';
import { arch, both, edge, hallHeight as h, pi, threshold, type Ritz } from './space-shanghai-ritz-lobby-kit';
import { seats } from './space-shanghai-ritz-lobby-seats';

export const lobbyColumns = [-5.87, 1.16, 8.19];
export const columnLine = 12.56;

export function reception(k: Ritz) {
  const { m, box, frame, border, pin, place } = k;
  const { north, south, rear } = edge;
  const s = seats(k);
  const mid = (rear+threshold)/2;
  const w = north-south, c = (south+north)/2;
  // Brass inlays outline the walking surface. Only the lift landing has a rug.
  for (const [setback, trim] of [[.604,.062],[.747,.021]]) {
    border(m.bronze, c, .002, mid, w-2*setback, rear-threshold-2*setback, trim, .004);
  }
  border(m.shell, c, h-.127, mid, w-.391, rear-threshold-.391, .38, .26);
  border(m.glow, c, h-.041, mid, w-.853, rear-threshold-.853, .047, .083);
  border(m.bronze, c, h-.017, mid, w-1.06, rear-threshold-1.06, .026, .037);
  for (const x of [-8.52, -4.45, -.16, 3.33, 6.07, 10.31, 13.67]) {
    for (const z of [9.57, 14.79]) pin(x,h,z);
  }
  for (const x of lobbyColumns) place(x, 0, columnLine, 0, () => onyxColumn(k));

  // Three portals align with the bar service aisle, tea lounge and the lift.
  const piers = [[south,-9.21],[-5.33,.68],[4.54,8.2],[12.04,north]];
  for (const [a,b] of piers) {
    const width = b-a, x = (a+b)/2;
    box(m.wenge, x, 1.6, threshold, width, 3.2, .314, .58);
    for (const side of both) {
      const post = x+side*(width/2-.12);
      box(m.jade, post, 1.602, threshold, .235, 3.204, .447);
      for (const y of [.18,1.18,2.19,3.16]) box(m.bronze, post, y, threshold, .248,.022,.472);
    }
    if (a === 4.54) continue;
    place(x, 0, threshold+.165, 0, () => {
      box(m.maple, 0, 1.699, 0, width-.69, 2.894, .055);
      frame(m.gold, 0, 1.69, .034, width-.592, 2.94, .018);
      frame(m.wenge, 0, 1.691, .045, width-.904, 2.603);
      if (a === -5.33) {
        s.settee(0, .571, 0, 2.438);
        s.martini(-.042, 1.532);
        s.tub(1.185, 1.535, 2.184, m.cabernet);
      } else {
        box(m.wenge, 0, .41, .226, width-.934, .82, .413);
        box(m.shale, 0, .842, .224, width-.821, .062, .494);
        s.lilies(.04, .873, .22, a === 12.04);
      }
    });
  }
  for (const x of arch) {
    box(m.wenge, x, 3.71, threshold+.161, 3.793, .868, .173);
    frame(m.bronze, x, 3.7, threshold+.262, 3.567, .698, .037);
    box(m.glow, x, 3.181, threshold, 3.49, .021, .055);
  }
  k.logo('AURA', arch[1], 3.719, threshold+.247, .307, 1.627);
  place(6.37, 0, threshold+.171, 0, () => niche(k, 3.49));
  place(5.645, 0, rear-.04, pi, () => niche(k, 3.77));

  // Brass-backed silk and dark travertine wrap the two perpendicular desks.
  place(-1.46, 0, rear-.01, pi, () => {
    metalwork(k, 9.1);
    place(0, 0, 1.765, 0, () => counter(k, 6.19, true));
  });
  place(south+.004, 0, 13.07, -pi/2, () => {
    metalwork(k, 7.38);
    place(0, 0, 1.594, 0, () => counter(k, 3.91, false));
  });
  for (const x of [-8.081, 3.225, 8.243]) {
    box(m.wenge, x, h/2-.12, rear-.071, 1.182, h-.24, .138);
    for (const y of [1.14,2.38,3.62,4.81]) box(m.bronze, x, y, rear-.151, 1.179, .021, .025);
  }
  // The chamfered grooves on the east wall echo the cabinet doors.
  place(north-.01, 0, mid, pi/2, () => {
    box(m.wenge, 0, h/2-.146, 0, 8.79, h-.292, .086);
    for (const x of [-3.2,0,3.2]) {
      box(m.jade, x, 2.361, .066, .854, 4.71, .082);
      frame(m.gold, x, 2.31, .123, .712, 4.264);
    }
    for (const x of [-1.61,1.61]) {
      frame(m.gold, x, 2.341, .068, 2.01, 3.79);
      frame(m.bronze, x, 2.341, .071, 1.818, 3.53);
      // Paired fan grilles at the end of the long sight line. Use fluted
      // brass ribs and inset silk instead of a flat picture on the wall.
      box(m.maple, x, 2.34, .058, 1.708, 3.419, .025, .49);
      for (let n = -9; n <= 9; n++) {
        const a = .14*n;
        const z = .083 + .004*Math.abs(n);
        k.rod(n%2 ? m.bronze : m.gold, [x+.122*Math.sin(a),1.44+.139*Math.cos(a),z],
          [x+.802*Math.sin(a),1.42+1.969*Math.cos(a),z], .018, .016, false);
      }
      for (const y of [1.216, 1.397, 1.446]) box(m.gold,x,y,.104,1.639,.029,.032);
      for (const step of [.74,.789]) k.strip(m.gold, 22, (t,high) => {
        const a = (t-.5)*2.73;
        return [x+step*Math.sin(a),1.408+step*2.592*Math.cos(a)+(high ? .019 : 0),.132];
      });
      box(m.glow, x, 3.788, .112, 1.402, .051, .055);
    }
  });
  elevators(k);
}

function onyxColumn(k: Ritz) {
  const { m, add, place, box } = k;
  const drum = (mat: THREE.Material, r: number, y: number, depth: number) => {
    const stone = new THREE.CylinderGeometry(r,r,depth,8,Math.ceil(depth/.43),true,pi/8).toNonIndexed();
    stone.computeVertexNormals();
    add(mat,stone,0,y,0);
  };
  drum(m.jade,.703,h/2,h);
  drum(m.shell,.738,.173,.346);
  drum(m.bronze,.746,.032,.047);
  for (const y of [.341,1.421,2.563,3.745,4.964]) drum(m.bronze,y < .36 ? .742 : .717,y,.025);
  for (let i = 0; i < 8; i++) place(0, 0, 0, pi*i/4, () => {
    for (const x of [-.219,.219]) box(m.bronze, x, 2.657, .652, .012, 4.626, .011);
  });
  drum(m.wenge,.764,h-.137,.268);
  drum(m.glow,.796,h-.227,.062);
  for (const [a,b,y,mat] of [[.738,.935,h-.181,m.shell],[.93,.976,h-.185,m.bronze],
    [.972,1.201,h-.151,m.plaster],[1.196,1.242,h-.154,m.bronze]] as const) {
    add(mat, new THREE.RingGeometry(a,b,8,1,pi/8).rotateX(pi/2), 0, y, 0);
  }
  drum(m.bronze,1.241,h-.076,.152);
}

function niche(k: Ritz, width: number) {
  const { m, box, frame, lamp } = k;
  const s = seats(k);
  box(m.jade, 0, h/2-.132, .028, width, h-.264, .194, .81);
  frame(m.bronze, 0, h/2-.106, .131, width-.113, h-.422);
  for (const x of [-width/6,width/6]) box(m.gold, x, 2.436, .132, .017, 4.791, .025);
  for (const y of [1.121,2.36,3.542]) box(m.bronze, 0, y, .144, width, .019, .025);
  box(m.cabernet, 0, 1.353, .175, width-.812, 2.706, .087, .431);
  box(m.glow, 0, 2.68, .245, width-.931, .027, .038);
  frame(m.gold, 0, 1.376, .228, width-.834, 2.707, .044);
  for (const side of both) box(m.jade, side*(width/2-.192), 1.372, .258, .385, 2.744, .287);
  s.settee(-.193, .642, 0, 2.061);
  box(m.wenge, 1.09, .328, .551, .382, .656, .452);
  lamp(1.09,.656,.55);
  s.martini(-.135, 1.481);
  s.tub(-1.195, 1.578, -2.175, m.cabernet);
}

function metalwork(k: Ritz, width: number) {
  const { m, box, frame, strip } = k;
  box(m.maple, 0, 2.493, .033, width, 4.986, .064);
  frame(m.bronze, 0, 2.519, .084, width-.179, 4.787, .056, .063);
  // Raised, interlocking fan motifs cast a thin relief on the silk backing.
  const n = Math.floor((width-2.15)/.394);
  for (let i = 0; i < n; i++) {
    const x = (i-(n-1)/2)*.394;
    for (const side of both) strip(side === 1 ? m.bronze : m.gold, 32, (t, high) => {
      const y = .198+4.655*t;
      const offset = .067 + .097*(.5+.5*Math.cos(8*pi*t+i*pi));
      return [x+side*offset+(high ? -.008 : .008), y, .075];
    });
  }
  for (const side of both) {
    const x = side*(width/2-.506);
    box(m.jade, x, 2.461, .113, .783, 4.922, .215);
    frame(m.bronze, x, 2.45, .235, .694, 4.689);
    for (const y of [1.119,2.37,3.58]) box(m.gold, x, y, .226, .791, .022, .039);
  }
}

function counter(k: Ritz, w: number, main: boolean) {
  const { m, box, place, lamp, disc, strip } = k;
  box(m.glow, 0, .071, 0, w-.159, .142, .68);
  box(m.gold, 0, .204, 0, w-.082, .131, .746);
  box(m.shale, 0, .633, 0, w, .737, .773, .392);
  box(m.piano, 0, 1.022, 0, w+.067, .057, .813);
  box(m.bronze, 0, .973, .39, w, .013, .014);
  // Two inlaid amber strata run across the lower part of the stone.
  // Intermittent veins reach further up into its dark cap.
  for (const side of both) {
    strip(side === 1 ? m.gold : m.bronze, Math.round(w*44), (u, high) => {
      const x = (u-.5)*(w-.028);
      const fleck = Math.sin(141*x + .79*Math.cos(71*x));
      const wave = Math.sin(9*x+.61*Math.cos(19*x));
      const vein = .328+.023*wave+.016*Math.sin(43*x)+.017*fleck;
      const tip = .092+.056*Math.cos(4.3*x)+.039*wave+.027*Math.cos(39*x);
      const y = side === 1 ? (high ? vein : .267) : (high ? vein+.045+Math.abs(tip) : vein-.012);
      return [x, y, side === 1 ? .389 : .3877];
    });
  }
  for (const side of both) lamp(side*(w/2-.314),1.051,.016);
  for (const x of main ? [-1.588,0,1.588] : [0]) {
    box(m.piano, x, 1.057, -.094, .61, .012, .365);
    box(m.shell, x-.113, 1.065, -.095, .217, .005, .286);
    box(m.wenge, x+.179, 1.078, .021, .121, .043, .072);
    box(m.gold, x+.179, 1.102, .021, .105, .012, .067);
    k.rod(m.bronze, [x+.179,1.11,.021], [x+.207,1.257,-.017], .009);
  }
  if (!main) return;
  for (let i = 0; i < 7; i++) {
    const bottom = [2.872,2.514,2.97,2.728,2.99,2.53,2.887][i];
    place((i-3)*.674, 0, -.231+.113*(i%2), 0, () => {
      disc(m.cabernet, 0, (bottom+h)/2, 0, .017, h-bottom, .017, 1, 7);
      disc(m.glow, 0, bottom+.341, 0, .139, .682, .139, 1, 10);
      for (const y of [bottom, bottom+.141, bottom+.54, bottom+.676]) {
        disc(m.gold, 0, y, 0, .156, .018, .156, 1, 10);
      }
      for (let j = 0; j < 10; j++) place(0, 0, 0, j*pi/5, () => {
        box(m.crystal, 0, bottom+.265, .149, .045, .798, .032);
      });
    });
  }
}

function elevators(k: Ritz) {
  const { m, box, frame, place, border, pin } = k;
  // Two shuttle lift portals. Only the north car is at the landing.
  for (const x of [10.086,13.36]) place(x, 0, edge.rear, pi, () => {
    for (const side of both) {
      box(m.wenge, side*1.108, 2.337, .081, .562, 4.674, .162);
      box(m.gold, side*.918, 1.33, .183, .132, 2.66, .181);
      box(m.bronze, side*.848, 1.296, .049, .045, 2.592, .373);
    }
    box(m.wenge, 0, 3.631, .083, 1.688, 2.06, .175);
    box(m.gold, 0, 2.677, .199, 1.96, .136, .166);
    box(m.piano, 0, 2.956, .186, .642, .255, .038);
    if (x === 13.36) k.logo('52', 0, 2.964, .21, .158, .399);
    else for (const sign of both) {
      box(m.bronze, sign*.412, 1.298, .091, .814, 2.59, .071);
      frame(m.gold, sign*.412, 1.301, .134, .671, 2.411, .016, .013);
      for (const distance of [.104,.182,.243]) {
        box(m.gold, sign*distance, 1.309, .133, .011, 2.374, .009);
      }
    }
    box(m.jade, 0, 3.963, .177, 2.182, .976, .044);
    frame(m.bronze, 0, 3.963, .209, 2.063, .868);
    for (const side of both) box(m.gold, side*.327, 3.963, .207, .018, .954, .019);
    box(m.gold, 1.121, 1.154, .18, .16, .34, .037);
    for (const y of [1.09,1.222]) box(m.glow, 1.121, y, .211, .074, .061, .031);
  });
  place(13.36, 0, edge.rear, pi, () => {
    box(m.shell, 0, -.075, -1.145, 2.215, .15, 2.29, .54);
    box(m.wenge, 0, 1.32, -2.303, 2.23, 2.64, .047, .561);
    box(m.wenge, 0, 2.661, -1.14, 2.22, .073, 2.28);
    box(m.jade, 0, 2.612, -1.14, 1.69, .034, 1.844);
    border(m.gold, 0, 2.589, -1.14, 1.662, 1.811, .032);
    frame(m.gold, 0, 1.363, -2.267, 1.839, 2.253);
    box(m.maple, 0, 1.363, -2.257, 1.749, 2.154, .038);
    box(m.gold, 0, .909, -2.193, 1.982, .048, .115);
    for (const side of both) {
      box(m.wenge, side*1.113, 1.303, -1.14, .042, 2.606, 2.28);
      box(m.gold, side*1.077, 1.31, -.448, .048, 2.62, .388);
      for (let i = 0; i < 6; i++) box(m.piano, side*1.044, 1.032+.083*i, -.476, .033, .045, .126);
      pin(side*.538, 2.588, -1.649);
    }
  });
  box(m.ochre, 11.722, .009, 16.414, 5.724, .018, 2.073, .371);
  border(m.gold, 11.722, .019, 16.414, 5.513, 1.88, .024, .003);
}
