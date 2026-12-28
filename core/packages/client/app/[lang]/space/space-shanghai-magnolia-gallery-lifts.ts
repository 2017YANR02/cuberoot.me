import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { localFace, panel, type Face } from './space-shanghai-block';
import { arrival, both, car, east, end, far, neck, soffit, transfer, type Stage } from './space-shanghai-magnolia-gallery-kit';

// Opposing light boxes in the red express car have a central air return.
// The final blue lift has ten columns, with two banks of five rows. Recess
// successively dimmer rings into the mirrored cavities for the depth effect.
function infinityCeiling({ g, m, triangles }: Stage, f: Face, blue: boolean) {
  const levels = blue ? [m.led, m.blue, m.indigo] : [m.crimson, m.red, m.soffit];
  const colours: number[][] = levels.map(() => []);
  panel(g, f, [2.296, .083, 2.173], [0, 2.586, -1.342], blue ? m.midnight : m.shadow);
  for (const s of both) {
    panel(g, f, [.142, .195, 2.104], [1.058 * s, 2.519, -1.342], m.shadow);
    panel(g, f, [2.01, .19, .077], [0, 2.517, -1.342 + 1.02 * s], m.shadow);
    panel(g, f, [.031, .027, 2.05], [.96 * s, 2.45, -1.342], blue ? m.led : m.crimson);
  }
  panel(g, f, [1.994, .126, .061], [0, 2.48, -1.342], m.shadow);
  if (!blue) {
    panel(g, f, [.194, .085, 1.993], [0, 2.466, -1.342], m.mirror);
    for (let i = -4; i <= 4; i++) panel(g, f, [.012, .02, 1.978], [i * .021, 2.422, -1.342], m.shadow);
  }
  const edge = [
    [-.73,-1], [.73,-1], [.78,-.78], [1,-.73], [1,.73], [.78,.78],
    [.73,1], [-.73,1], [-.78,.78], [-1,.73], [-1,-.73], [-.78,-.78],
  ];
  for (const sx of both) for (const sz of both) {
    const cols = blue ? 5 : 4;
    for (let i = 0; i < cols; i++) for (let j = 0; j < 5; j++) {
      const x = sx * ((i + .5) * .182 + (blue ? 0 : .114));
      const z = -1.342 + sz * ((j + .5) * .181 + .049);
      for (let k = 0; k < levels.length; k++) {
        const verts = colours[k];
        const rim = (r: number) => edge.map(([a,b]) => f(x + a * r, 2.436 + k * .037, z + b * r));
        const outer = rim(.086 - .014 * k), inner = rim(.078 - .013 * k);
        for (let q = 0; q < inner.length; q++) {
          const t = (q + 1) % inner.length;
          verts.push(...inner[q], ...outer[q], ...inner[t], ...inner[t], ...outer[q], ...outer[t]);
        }
      }
    }
  }
  colours.forEach((coords, i) => triangles(coords, levels[i]));
}

function arrows(stage: Stage, f: Face, at: Vec3, scale: number, colour: Material) {
  const [x,y,z] = at;
  for (const s of both) {
    stage.g.beam(f(x, y + .288*scale, z), f(x + s*.443*scale, y - .154*scale, z), .105*scale, colour);
  }
}

function rail({ line, disc, m }: Stage, f: Face, length: number) {
  for (const s of both) {
    const x = (length / 2 - .041) * s;
    disc(f, [x,.934,.009], .038, .021, m.nickel);
    line(f(x,.934,.014), f(x,.934,.082), .021, m.nickel);
  }
  line(f(-length/2,.934,.082), f(length/2,.934,.082), .039, m.nickel);
}

function cabin(stage: Stage, f: Face, blue: boolean) {
  const { g, m, sign, disc } = stage;
  const facing = blue ? m.blue : m.red;
  const wall = blue ? m.midnight : m.mirror;
  const tube = blue ? m.led : m.crimson;
  const dial = blue ? m.ice : m.strip;
  panel(g, f, [2.284,.096,2.176], [0,-.021,-1.347], blue ? m.night : m.stone);
  panel(g, f, [2.218,.005,2.094], [0,.027,-1.344], wall);
  for (const s of both) {
    panel(g, f, [2.12,.008,.013], [0,.028,-1.34 + s*.96], facing);
    panel(g, f, [.013,.008,1.91], [s*1.05,.028,-1.34], facing);
    panel(g, f, [.077,2.528,2.184], [s*1.153,1.284,-1.346], m.shadow);
    panel(g, f, [.374,2.452,.103], [s*.942,1.235,-.299], wall);
    panel(g, f, [.026,2.424,.12], [s*.747,1.238,-.294], m.nickel);
    panel(g, f, [.119,2.39,.019], [s*.82,1.222,-.361], facing);
    const side: Face = (u, y, out = 0) => f((1.117 - out) * s, y, -1.337 + s * u);
    for (let i = -1; i <= 1; i++) {
      panel(g, side, [.657, 2.296, .024], [.661 * i, 1.266, .014], wall);
    }
    for (const u of [-.972, .972]) panel(g, side, [.013,2.268,.036], [u,1.266,.024], tube);
    panel(g, side, [1.951,.071,.059], [0,.081,.031], facing);
    panel(g, side, [1.932,.014,.016], [0,.115,.065], tube);
    const trim: Face = (u, h, d = 0) => side(u, h, d + .024);
    rail(stage, trim, 1.244);
    const u = .79 * s;
    panel(g, side, [.231,1.417,.047], [u,1.182,.046], m.shadow);
    panel(g, side, [.206,1.396,.026], [u,1.182,.068], facing);
    panel(g, side, [.169,.253,.014], [u,1.71,.083], wall);
    arrows(stage, side, [u,1.763,.104], .071, dial);
    sign(side, blue ? '320' : '301', [u,1.658,.099], .109,.058, dial);
    for (const h of [1.187,1.345]) {
      disc(side, [u,h,.083], .049, .012, m.nickel);
      disc(side, [u,h,.093], .043, .011, m.shadow);
      disc(side, [u,h,.098], .035, .009, h > 1.3 ? dial : wall);
      for (const d of both) {
        const gap = h > 1.3 ? .022 : .008;
        const a = side(u + d * gap, h, .106);
        const b = side(u + d * (.03-gap), h + .012, .106);
        const c = side(u + d * (.03-gap), h - .012, .106);
        const mat = h > 1.3 ? wall : dial;
        g.beam(a, b, .003, mat);
        g.beam(a, c, .003, mat);
      }
    }
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) {
      panel(g, side, [.005,.005,.003], [u + .019 * i,1.479 + .018 * j,.082], m.shadow);
    }
    panel(g, side, [.122,.071,.012], [u,.787,.083], m.shadow);
  }
  const rear: Face = (u, y, out = 0) => f(u, y, -2.403 + out);
  panel(g, rear, [2.279,2.561,.067], [0,1.276,-.033], wall);
  panel(g, rear, [2.246,.103,.043], [0,.072,.017], facing);
  for (const s of both) {
    panel(g, rear, [.034,2.329,.037], [s*.996,1.261,.01], facing);
    panel(g, rear, [.007,2.31,.029], [s*.979,1.261,.021], tube);
    panel(g, rear, [1.917,.018,.039], [0,1.261 + s*1.114,.022], tube);
  }
  rail(stage, rear, 1.854);
  panel(g, f, [1.599,.162,.183], [0,2.447,-.316], facing);
  infinityCeiling(stage, f, blue);
}

function landing(stage: Stage, f: Face, left: number, right: number, open: boolean, blue: boolean) {
  const { g, m, sign, disc, rod } = stage;
  const metal = blue ? m.blue : m.red;
  const mirror = blue ? m.midnight : m.mirror;
  const led = blue ? m.ice : m.strip;
  const edge = blue ? m.led : m.crimson;
  const w = .765;
  panel(g, f, [1.564,.074,.394], [0,-.015,-.144], m.nickel);
  for (let i = 0; i < 4; i++) panel(g, f, [1.521,.009,.011], [0,.021,-.029-i*.058], m.shadow);
  for (const s of both) {
    const extent = s < 0 ? left : right;
    const centre = s * (extent + w) / 2;
    panel(g, f, [extent - w,soffit+.012,.248], [centre,soffit/2,-.124], metal);
    panel(g, f, [extent-w-.032,1.43,.038], [centre,.735,.016], mirror);
    panel(g, f, [extent-w-.031,.113,.049], [centre,.06,.029], m.shadow);
    panel(g, f, [extent-w-.022,.012,.031], [centre,1.454,.018], edge);
    panel(g, f, [.048,2.402,.308], [s*(w+.02),1.205,-.107], m.shadow);
    panel(g, f, [.032,2.409,.283], [s*(w+.014),1.208,-.091], metal);
    panel(g, f, [.025,2.376,.029], [s*(w+.058),1.21,.046], edge);
    panel(g, f, [.022,2.378,.033], [s*(w-.013),1.21,-.235], m.nickel);
    if (!open) {
      panel(g,f,[.761,2.369,.058],[s*.385,1.203,-.185], mirror);
      panel(g,f,[.017,2.35,.031],[s*.016,1.207,-.148], metal);
      panel(g,f,[.704,.014,.025],[s*.385,2.311,-.149], edge);
    }
  }
  panel(g, f, [2*w,soffit-2.38,.251], [0,(soffit+2.38)/2,-.117], metal);
  panel(g, f, [1.637,.053,.323], [0,2.389,-.111], m.shadow);
  panel(g, f, [1.564,.017,.04], [0,2.364,-.084], edge);
  panel(g, f, [1.683,.033,.038], [0,2.424,.034], edge);
  panel(g, f, [.437,.177,.021], [0,2.634,.018], mirror);
  arrows(stage, f, [-.131,2.642,.044], .083, led);
  sign(f, blue ? '320' : '301', [.049,2.638,.034], .181,.092, led);
  panel(g, f, [.121,.267,.027], [.974,1.142,.049], m.shadow);
  disc(f, [.974,1.108,.063], .037,.013,m.nickel);
  disc(f, [.974,1.108,.073], .029,.011,edge);
  arrows(stage, f, [.974,1.213,.069], .044, led);
  // Lamps sit inside the portal lintels and shine over the threshold.
  panel(g, f, [1.717,.056,.162], [0,soffit-.028,.127], mirror);
  for (const u of [-.59,0,.59]) rod(f(u,soffit-.061,.135), .054, .018, led);
  if (open) cabin(stage, f, blue);
  else panel(g,f,[1.554,2.402,.067],[0,1.201,-.263],m.shadow);
}

export function stageLifts(stage: Stage) {
  const front = arrival - far, back = end - arrival;
  // The two express shafts continue those in the sky lobby. The turn to
  // the short roof shuttle stays inside the mechanical core under the deck.
  landing(stage, localFace(-neck,arrival,-Math.PI/2), back, front, true, false);
  landing(stage, localFace(neck,arrival,Math.PI/2), front, back, false, false);
  landing(stage, localFace(car,transfer,0), east-car, east-car, true, true);
}
