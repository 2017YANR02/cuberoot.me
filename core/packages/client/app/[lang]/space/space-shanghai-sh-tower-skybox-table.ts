import type { Vec3 } from './space-state';
import { tau } from './space-shanghai-tower-layout';
import { upper as base, lift, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';

const center = 2.127, top = base + .762, edge = .465;

// The folds deepen below the table edge and gather further at each of
// the four corners. The hem hangs free of both the chairs and the floor.
function cloth(k: SkyKit) {
  const { box, m, lathe, pen, net } = k;
  box([2.174, .046, .902], [center, top - .039, 0], m.stone);
  for (const s of [-1, 1]) {
    const x = center + .682*s;
    box([.486, .023, .528], [x, base + .011, 0], m.iron);
    lathe([x, base, 0], [[.126,.018], [.127,.028], [.063,.067], [.058,.621], [.117,.688], [.123,.715]], m.frame, 16);
  }
  const point = (a: number, v: number): Vec3 => {
    const n = Math.floor(a * 4) % 4, t = 2 * (a * 4 % 1) - 1;
    const u = [1,-t,-1,t][n], r = [-t,-1,t,1][n];
    const corner = Math.pow(Math.abs(u*r), 6);
    const drop = 1-v;
    const wave = .0065 * Math.sin(a * tau * 31) + .0039 * Math.sin(a * tau * 19);
    const pleat = (.014 + .049 * corner + wave * (1 + corner) + .013 * Math.sin(tau*7*a)) * drop ** 1.46;
    const depth = drop * (.521 + .118 * corner + .028*Math.sin(10*tau*a) + wave * 1.8);
    return [center + u * (1.113 + pleat), top - depth, r * (edge + pleat)];
  };
  for (let i = 0; i < 96; i++)
    pen(m.linen).triangle([center, top, 0], point(i / 96, 1), point((i + 1) / 96, 1));
  net(m.linen, 96, 6, point);
  pen(m.linen).chain(Array.from({ length: 96 }, (_, i) => point(i / 96, 0)), .005, 4, true);
}

// One continuous bent seat shell, with a rounded upper return, dipped
// seat pan, turned lip and a separate back plate above four splayed legs.
function chair(k: SkyKit, x: number, s: number) {
  const { m, net, pen } = k;
  const p = (u: number, y: number, z: number): Vec3 => [x + s * u, base + y, s * z];
  const shell = (u: number, t: number, back: boolean) => {
    const v = 2*u - 1, a = Math.PI * t / 2;
    const y = back ? .608 + .203 * Math.sin(a) - .026 * v ** 6 * t : .448 + .019 * v * v - .019 * Math.cos(tau * t);
    const d = back ? .917 + .025 * t - .017*v*v : .713 + .218 * Math.cos(Math.PI * (1-t));
    return p(v * (.222 - .028 * (2*t-1) ** 8), y, d);
  };
  for (const back of [true, false]) {
    const skin = (u: number, v: number): Vec3 => shell(u, v, back);
    const outer = (u: number, v: number): Vec3 => {
      const [a,b,c] = skin(u,v);
      return [a,b - (back ? .004 : .032),c + (back ? .028 * s : 0)];
    };
    net(m.chair, 8, 8, (u, v) => skin(1 - u, v));
    net(m.chair, 8, 8, outer);
    for (const a of [0, 1]) for (let i = 0; i < 8; i++) {
      const b = i/8, c = (i+1)/8;
      const close = (u: number, v: number, r: number, t: number) =>
        pen(m.chair).quad(skin(u,v), outer(u,v), outer(r,t), skin(r,t));
      if (a === 0) { close(0, b, 0, c); close(c, 0, b, 0); }
      else { close(1, c, 1, b); close(b, 1, c, 1); }
    }
  }
  for (const sign of [-1, 1]) {
    const u = sign * .177;
    for (const d of [.552, .883]) {
      const foot = p(sign * .197, .018, d + (d > .7 ? .038 : -.031));
      pen(m.iron).strut(foot, p(u, .427, d), .03, 6);
      pen(m.soot).strut(lift(foot, -.019), lift(foot, .011), .037, 6);
    }
    pen(m.chair).chain([p(u, .412, .529), p(u, .404, .876), p(u, .433, .927), p(u, .68, .939)], .039);
  }
}

function place(k: SkyKit, x: number, s: number) {
  const { lathe, m, pen, net } = k;
  const p = (u: number, y: number, z: number): Vec3 => [x + s * u, top + y, s * (.265 + z)];
  const c = p(0, 0, 0);
  lathe(c, [[0,.001], [.119,.001], [.166,.018], [.169,.023], [.146,.021], [.107,.009], [0,.008]], m.gold, 30);
  // Fluting is radial on the outer charger. Alternate narrow grooves
  // and satin facets instead of repeating the whole plate profile.
  for (let i = 0; i < 48; i++) {
    const t = i * tau / 48;
    const at = (r: number, h: number, a: number) => p(r * Math.cos(a),h,r * Math.sin(a));
    pen(m.linen).quad(at(.134,.018,t), at(.135,.018,t+.029), at(.166,.0237,t+.054), at(.166,.0238,t+.031));
  }
  lathe(c, [[0,.009], [.074,.009], [.081,.013], [.123,.023], [.128,.028],
    [.124,.031], [.101,.024], [.075,.019], [0,.019]], m.pearl, 24);
  lathe(c, [[.123,.031], [.125,.0316], [.127,.0305]], m.gold, 24);
  // A set of pinched folds rises above a short folded band.
  for (let j = 0; j < 4; j++) {
    const a = j * tau/4 + .36, h = [.146,.198,.138,.094][j];
    const pt = (u: number, v: number, inset: number) => {
      const t = a + (u - .5) * 2.084, crease = Math.abs(u - .5);
      const r = .036 + .064 * (1 - v) + .019 * Math.sin(1.4*Math.PI*v) + .014 * crease - inset;
      return p(Math.cos(t)*r, .024 + v * (h - .095 * crease) + .023 * Math.sin(Math.PI*v), Math.sin(t)*r);
    };
    net(m.linen, 4, 4, (u, v) => pt(1-u,v,0));
    net(m.linen, 4, 4, (u, v) => pt(u,v,.002));
    for (let i = 0; i < 4; i++)
      pen(m.linen).strut(pt(i/4, 1, 0), pt((i+1)/4, 1, 0), .0031);
  }
  lathe(c, [[.061,.021], [.081,.028], [.082,.043], [.069,.054]], m.linen, 12, .88);

  // Four tines, knife and small spoon laid either side of each plate.
  for (const u of [-.205, .204, .242]) {
    const metal = pen(m.silver), z = u === .242 ? .076 : .113;
    metal.strut(p(u,.006,z), p(u,.007,-.021), .013, 6, .006);
    metal.strut(p(u,.006,z-.034), p(u,.006,z), .017, 6, .0065);
    if (u < 0) {
      metal.strut(p(u,.007,-.018), p(u,.011,-.042), .024, 4, .006);
      for (let j = 0; j < 4; j++) {
        const a = u + .0068 * (j - 1.5);
        metal.chain([p(a,.012,-.041), p(a,.009,-.06), p(a,.013,-.092)], .0031);
      }
    } else if (u === .204) {
      metal.strut(p(u-.005,.007,-.017),p(u-.005,.006,-.118), .021, 4, .005);
      metal.strut(p(u-.004,.006,-.117),p(u,.006,-.129), .012, 4, .004);
    } else {
      lathe(p(u,.008,-.049), [[0,-.005], [.018,.001], [.019,.003], [.015,.002], [0,-.003]], m.silver, 10, 1.57);
    }
  }
  // Clear, open stemware. Omit the unused back wall of each glass.
  const stem = p(.204,0,-.187);
  lathe(stem, [[0,.002], [.032,.002], [.033,.004], [.006,.01], [.003,.02], [.003,.084],
    [.011,.091], [.029,.101], [.036,.126], [.037,.151], [.032,.18], [.027,.2]], m.glass, 16);
  lathe(stem, [[.0269,.199], [.0278,.2], [.027,.201]], m.silver, 16);
  lathe(stem, [[.0028,.011], [.0032,.091]], m.silver, 7);
}

function bouquet(k: SkyKit) {
  const { m, pen, lathe, net } = k;
  const vase: Vec3 = [center, top + .0005, 0];
  lathe(vase, [[0,.001], [.044,.001], [.046,.007], [.038,.113], [.029,.197], [.031,.217]], m.glass, 20);
  lathe(vase, [[.029,.216], [.031,.217], [.029,.218]], m.silver, 16);
  const tips: Vec3[] = [[-.048,.368,-.033],[.041,.341,.032],[.008,.406,.009]];
  for (let j = 0; j < tips.length; j++) {
    const [x,y,z] = tips[j], bud: Vec3 = [center+x,top+y,z];
    pen(m.leaf).chain([[center-.25*x,top+.006,-.32*z], [center+.29*x,top+.192,.28*z], bud], .006, 5);
    for (let i = 0; i < 4; i++) {
      const a = j*2 + i*2.1, h = .191 + i * .027;
      const point = (u: number, v: number): Vec3 => {
        const r = .068*v, d = .001 + .015*Math.sin(v*Math.PI), w = (u-.5)*2;
        return [center+x*.38 + r*Math.cos(a) + w*d*Math.sin(a), top+h+.019*Math.sin(v*Math.PI)+.018*v-.008*w*w,
          z*.38+r*Math.sin(a)-w*d*Math.cos(a)];
      };
      net(m.leaf,2,4,(u,v) => point(1-u,v));
    }
    for (let i = 0; i < 17; i++) {
      const start = i * 2.4 + j * .43, t = i / 17;
      const point = (u: number, v: number, inset: number): Vec3 => {
        const a = start + .931*(u - .5) + v*.47;
        const r = .004 + (.016 + .034*t) * Math.sin(1.94*v) + .003 * Math.sin(12*u) * v - inset;
        return [bud[0] + r * Math.cos(a), bud[1] + (.056 - .039 * t) * v + .008*Math.sin(u*Math.PI) * v,
          bud[2] - r * Math.sin(a)];
      };
      const tone = i < 6 ? m.crimson : m.pink;
      net(tone, 4, 3, (u,v) => point(u,v,0));
      net(tone, 4, 3, (u,v) => point(1-u,v,.0006));
    }
  }
}

export function privateDining(k: SkyKit) {
  cloth(k);
  for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
    const x = center + i * .72;
    chair(k, x, s);
    place(k, x, s);
  }
  bouquet(k);
}
