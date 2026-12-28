import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import type { Vec3 } from './space-state';
import { carpet, magnolias, panelControls, patch, tablet, trim } from './space-shanghai-jhotel-suite-detail';

// Gold and silver woven wall canopy in the modern rooms. The veining follows
// the raised folds all the way around the turnover above the headboard.
function canopy(k: Studio) {
  const { m } = k;
  trim(k, m.bronze, 0, 1.452, .073, 2.61, 2.892, .032);
  const cover = (u: number, v: number, lift = 0): Vec3 => {
    const phase = 14*pi*u + .283*Math.sin(8*u + 5*v);
    const d = .054*Math.cos(phase) + .009*Math.cos(2*phase + 5*v);
    return [2.518 * (u - .5), 2.855 - v*1.713, .188+d+lift];
  };
  patch(k, m.linen, 84, 12, cover);
  for (let i = 0; i < 7; ++i) {
    for (let j = 1; j < 11; ++j) {
      const a = (i+j/11)/7;
      patch(k, j % 3 ? m.gold : m.silver, 1, 6,
        (u,v) => cover(a + .00126*u, v, .0038));
    }
    for (let j = 0; j < 7; ++j) {
      const y = j * .119 + .064;
      patch(k, (i+j)%3 ? m.silk : m.glow, 9, 1, (u,v) =>
        cover((i+.028+.944*u)/7, y+.035*Math.sin(pi*u)+.0025*v, .008));
    }
  }
  for (const s of both) {
    trim(k, m.silver, 1.285*s, 1.491, .147, .013, 2.797, .121);
    trim(k, m.glow, 1.255*s, 2.038, .121, .022, 1.621, .03);
  }
  trim(k, m.glow, 0, 1.344, .249, 2.53, .018, .027);
  trim(k, m.glow, 0, 2.783, .263, 2.542, .018, .026);
  k.box(m.boucle, 0, .669, .261, 2.336, 1.337, .178, .058);
  trim(k, m.silver, 0, 1.338, .267, 2.286, .007, .139);
  for (const s of both) {
    k.box(m.boucle, s*1.103, .629, .386, .145, 1.235, .217, .059);
    k.box(m.silk, s*.541, .962, .387, 1.041, .562, .189, .075, -.052);
  }
}

// A knife-edge cotton pillow has a thin seam and a full centre. Build both
// halves from the same seam curve so the dog-ears meet even as they crease.
function pillow(k: Studio, side: number, front: boolean) {
  const { m } = k;
  const w = front ? .448 : .491, h = front ? .239 : .307;
  const lean = front ? -.304 : -.263;
  const centre: Vec3 = [side*(front?.468:.493), front?.947:1.009, front?.904:.633];
  const roll = side*(front?.061:-.036);
  function folded(u: number, v: number, face: number): Vec3 {
    const r = Math.max(0, (1-u*u)*(1-v*v));
    const pinch = .023 * u * Math.sin(v*pi) + .009 * v * Math.sin(7*u);
    const x = w*u*(.97+.038*v*v) + pinch;
    const y = h*v*(.86+.155*u*u) + .014*Math.sin(u*4 + side)*v*v;
    const ridges = .019*Math.sin(u*26 + side + v*9) * Math.abs(v)**6 +
      .012*Math.sin(v*26 + side - u*5) * Math.abs(u)**5;
    const z = face * (front?.116:.141)*r**.49 + ridges;
    const vy = Math.cos(lean)*y - Math.sin(lean)*z;
    return [centre[0]+x*Math.cos(roll)-vy*Math.sin(roll),
      centre[1]+vy*Math.cos(roll)+x*Math.sin(roll),
      centre[2]+y*Math.sin(lean)+z*Math.cos(lean)];
  }
  for (const face of both) {
    patch(k, front ? m.silk : m.duvet, 20, 12, (u,v) => folded(face*(2*u-1),1-2*v,face));
  }
  const welt: Vec3[] = [];
  for (const side of both) {
    for (let i=0; i<12; ++i) welt.push(folded(side*(1-i/6),side,0));
    for (let i=0; i<8; ++i) welt.push(folded(-side,side*(1-i/4),0));
  }
  k.tube(front ? m.duvet : m.silk,welt,.0033,40,true);
}

function downBedding(k: Studio) {
  const { m } = k;
  k.box(m.walnut, 0, .118, 1.411, 1.887, .231, 1.951, .039);
  k.box(m.boucle, 0, .285, 1.401, 1.982, .229, 2.083, .082);
  k.box(m.duvet, 0, .501, 1.411, 1.979, .279, 2.059, .104);
  for (const s of both) {
    pillow(k,s,false);
    pillow(k,s,true);
  }
  // Folds grow as the cover slips down the two long sides. Round the
  // corners with a continuous quarter-turn before the hanging portion.
  function sheet(u: number, v: number, lip = 0): Vec3 {
    const end = Math.max(v - .778, 0) * 2.32;
    const across = 2*u - 1;
    const side = Math.max(Math.abs(across)-.657, 0) * 1.57;
    const a = Math.hypot(end, side), d = Math.max(.00001,a);
    const drop = Math.sqrt(.0081 + a*a) - .09;
    const edge = .132 * Math.tanh(a*8.33);
    const seam = .024*Math.sin(11*u) + .006*Math.sin(37*u+2*v);
    const corner = side*end/(d*d);
    const fullness = (edge + (lip+.01*Math.sin(61*u+17*v))*Math.tanh(a*6) + .183*corner*a);
    const folds = .009*Math.sin(23*u + v*7)*Math.sin(v*18+3*u) +
      .005*Math.sin(v*31-21*u) + .008*Math.sin(39*u+7*v)*Math.exp(-4*v);
    return [Math.sign(across) * (Math.min(.657, Math.abs(across))*1.405 + fullness*side/d),
      .729 + folds + .029*Math.exp(-Math.pow((v-.133)*17,2)) - drop*(.943-.293*corner) + lip*Math.exp(-a*6),
      .842 + seam*(1-v) + 1.918*Math.min(.778,v) + fullness*end/d];
  }
  patch(k, m.duvet, 44, 33, sheet);
  patch(k, m.silk, 44, 8, (u, v) => {
    const curl = pi * Math.max(0, v-.75)*4;
    return sheet(.009+.982*u, .012+.224*Math.min(v,.75)+.018*Math.sin(curl), .037+.021*Math.cos(curl));
  });
  for (const t of [.15,.159]) patch(k, m.linen, 44, 1, (u,v) =>
    sheet(.013+.974*u, t+.0028*v, .061));
}

function bedside(k: Studio) {
  const { m } = k;
  for (const s of both) {
    const x = 1.553*s;
    // Independent glass-topped drawers on steel legs.
    trim(k, m.silver, x, .404, .435, .619, .223, .603);
    k.box(m.linen, x, .404, .74, .58, .191, .022, .008);
    trim(k, m.smoke, x, .489, .758, .352, .014, .015);
    for (const q of both) {
      trim(k, m.silver, x+.29*q, .152, .449, .024, .301, .546);
      trim(k, m.silver, x+.29*q, .557, .425, .014, .082, .505);
    }
    trim(k, m.boucle, x, .57, .438, .602, .05, .575);
    k.pane(x, .599, .438, .628, .617, true);
    trim(k, m.aqua, x, .596, .746, .629, .009, .009);
    panelControls(k,x,.804,.071,0);
    trim(k, m.smoke, x, 1.209, .089, .19, .154, .073);
    trim(k, m.silver, x, 1.217, .232, .051, .051, .263);
    k.disc(m.silver, x, 1.291, .366, .018, .219);
    trim(k, m.silver, x, 1.402, .366, .521, .051, .088);
    trim(k, m.glow, x, 1.393, .369, .509, .034, .092);
    trim(k, m.wick, x, 1.372, .368, .478, .006, .071);
    k.rod(m.bronze, [x,1.224,.357], [x,1.083,.357], .012);
    if (s > 0) guestService(k).nightstand(x);
    else {
      tablet(k, x-.136, .6, .444, -.163);
      trim(k, m.silver, x+.121, .627, .496, .201, .058, .09);
      trim(k, m.smoke, x+.121, .628, .543, .183, .037, .009);
      for (let i = -4; i <= 4; ++i) trim(k, m.silver, x+.121+.018*i, .628, .55, .004, .031, .004);
    }
  }
}

function consoleLamp(k: Studio) {
  const { m, box } = k;
  box(m.linen, 3.274, .321, 3.679, 2.146, .576, .378, .024);
  trim(k, m.silver, 3.274, .615, 3.683, 2.165, .028, .393);
  trim(k, m.satin, 3.274, .632, 3.683, 2.156, .015, .394);
  for (let i=0; i<3; ++i) {
    const x = 2.578+.696*i;
    trim(k, m.silver, x, .335, 3.48, .683, .506, .019);
    trim(k, m.silk, x, .335, 3.468, .657, .484, .014);
    trim(k, m.silver, x, .414, 3.454, .019, .158, .029);
  }
  trim(k, m.smoke, 3.3, .66, 3.663, .646, .039, .2);
  trim(k, m.silver, 3.3, .72, 3.664, .184, .123, .076);
  trim(k, m.smoke, 3.3, 1.188, 3.667, 1.348, .792, .042);
  trim(k, m.smoke, 3.3, 1.19, 3.643, 1.319, .755, .011);
  k.place(4.149, .641, 3.661, 0, () => {
    trim(k, m.smoke, 0, .023, 0, .237, .044, .171);
    k.disc(m.silver,0,.264,0,.009,.443);
    // Chipped crystal beside the shaded table lamp.
    for (let i=0; i<7; ++i) {
      const a = i*2.4, h = .142+.134*Math.sin(i*1.7)**2;
      const geo = new THREE.DodecahedronGeometry(.052,0).scale(.953,h/.089,.85);
      k.add(m.crystal, geo.rotateZ(.163*Math.cos(a)), .067*Math.sin(a), .059+h/2, .043*Math.cos(a));
    }
    box(m.glow, 0, .456, 0, .363, .215, .237, .029);
    trim(k, m.silver, 0, .563, 0, .326, .008, .226);
    k.disc(m.smoke,0,.572,0,.017,.014);
  });
  magnolias(k, 2.431, .642, 3.669, .24, 2);
}

export function kingRoom(k: Studio) {
  carpet(k, 3.27, 1.496, 3.729, 2.434);
  k.place(3.27, 0, 0, 0, () => { canopy(k); downBedding(k); bedside(k); });
  consoleLamp(k);
  const f = furniture(k);
  f.armchair(5.623, .898, .681, k.m.boucle, 1.043, k.m.grey);
  f.pedestal(6.056, 1.614, .238, .561, k.m.shale, k.m.silver);
  magnolias(k, 6.056, .561, 1.614, .285);
}
