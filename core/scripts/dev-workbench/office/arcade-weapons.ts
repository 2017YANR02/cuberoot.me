import { box, circle, gradient, light, line, place, type Pen } from './drawing.ts';

export type Gun = 'pistol' | 'laser';
/** Emission points in the 360 × 250 first-person illustration, before viewport scaling. */
export const muzzle = { pistol: { x: 50, y: 57 }, laser: { x: 28, y: 61 } } as const;

const ink = '#0c1928';
const frost = '#e6f7f8';
const cyan = '#60faff';
const amber = '#ffbc54';
const milk = '#fff6de';
type Paint = string | CanvasGradient;

// Static silhouettes are shared across frames. The receiver below is projected
// separately so its moving parts foreshorten as they travel along their rails.
const outlines = new Map<string, Path2D>();
function shape(c: Pen, data: string, fill: Paint | null, stroke: Paint = ink, width = 1.6) {
  let path = outlines.get(data);
  if (!path) {
    path = new Path2D(data);
    outlines.set(data, path);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(path);
  }
}

function wash(c: Pen, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function arc(c: Pen, x: number, y: number, radius: number, start: number, end: number, color: Paint, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, radius, start, end);
  c.stroke();
}

function icon(c: Pen, laser: boolean, kick: number, service: number) {
  // The gap around the hooked trigger remains open on light and dark HUDs.
  shape(c, 'M-8 -4L-6 3Q-5 5 -3 5H1Q3 5 4 3L5 -3', null, ink, 2.5);
  shape(c, 'M-8 -4L-6 3Q-5 5 -3 5H1Q3 5 4 3L5 -3', null, '#96a9af', 0.9);
  shape(c, 'M-2 -2Q-3 1 -1.5 2', null, laser ? '#159794' : '#c15b23', 1.7);
  place(c, -service, 2 * service, () => {
    shape(c, 'M-13 -3L-6 -2L-9 9L-8 10L-9 11H-17L-18 9Z', '#2b3c4b', ink, 1.3);
    shape(c, 'M-12 0H-8L-11 8H-15Z', laser ? '#80c9ba' : '#ad5b3b', ink, 0.8);
    for (let j = 0; j < 3; j++) line(c, -12 - j * 0.65, 2 + j * 1.7, -10 - j * 0.65, 2 + j * 1.7, '#613c34', 0.6);
    line(c, -16, 9.5, -10, 9.5, laser ? cyan : '#ecae76', 1);
  });
  if (laser) {
    box(c, -16, -6, 35, 6, ink, 1.4);
    box(c, 14, -8, 5, 7, '#395861', 1, ink, 1);
    box(c, 16, -7, 1.5, 5, cyan, 0.3);
    box(c, -10, -12, 8, 4, '#36535e', 1, ink, 0.8);
    box(c, -8, -11, 5, 1.5, cyan, 0.4);
    shape(c, 'M-17 -7L-14 -10H6L11 -9L14 -10V-1L11 1L5 0L3 -2H-15Z', milk, ink, 1.25);
    shape(c, 'M-13 -9H-6L-8 -4H-16V-6Z', '#257773', ink, 0.7);
    box(c, -5 - kick, -8.5, 15, 6.3, '#143a4d', 1.3);
    box(c, -4 - kick, -7, 13, 3.2, '#29cadf', 1);
    box(c, -4 - kick, -6.5, 13 * (1 - service), 1.4, '#d4ffff', 0.6);
    for (const x of [-1, 3, 7]) line(c, x, -8, x - 1, -2.7, '#307578', 1);
  } else {
    box(c, -14, -6.8, 27, 6.8, '#8e4935', 1, ink, 1);
    box(c, 9, -9, 9.5, 5, '#526b7d', 1, ink, 1.25);
    place(c, -1.7 * kick, 0, () => {
      box(c, -13, -12, 4.5, 3, ink, 0.6);
      box(c, 11, -12, 3, 3, ink, 0.5);
      shape(c, 'M-16 -7L-13 -10H15L16 -9V-3H-16Z', gradient(c, -10, 7, '#aac0cc', '#4c6578', '#1e303f'), ink, 1.2);
      line(c, -12, -8.7, 14, -8.7, frost, 0.8);
      for (const x of [-11, -8.5, -6]) line(c, x, -8, x - 1.4, -4.6, '#162232', 1.35);
      box(c, -2, -9, 7, 3.5, ink, 0.6);
      box(c, -1, -8.4, 4.5, 2.1, amber, 0.4);
    });
    line(c, -12, -1.6, 10, -1.6, '#eba15d', 0.9);
  }
}

function top(c: Pen, laser: boolean, kick: number, service: number) {
  // The open end at x = -7 joins the visitor's sleeve. The bore stays on +X.
  const metal = laser ? '#edead8' : '#597187';
  const trim = laser ? '#3ec6b4' : '#bd6b43';
  const pulse = laser ? cyan : amber;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    place(c, side > 0 ? -5 * service : 0, 0, () => {
      shape(c, 'M-6 3L4 2L11 6L8 12L-6 14Z', '#244e53', ink, 1);
      shape(c, 'M-6 5L3 4L6 6L-1 7L-6 11Z', '#508b83', ink, 0);
      shape(c, 'M3 2L8 2L10 10L6 12Z', '#85968f', ink, 1);
      shape(c, 'M7 3L11 0L18 1Q22 3 21 6L16 9L10 10Z', '#293747', ink, 1);
      shape(c, 'M10 5L16 5L18 7L12 9Z', '#58677a', ink, 0.65);
      line(c, 11, 7, 14, 6, trim, 1);
    });
    c.restore();
  }
  box(c, 16, -3.1, 23.5, 6.2, '#243a4b', 0.8, ink, 1);
  box(c, 37, -3, 1, 6, pulse, 0.4);
  place(c, -(laser ? 1 : 3) * kick, 0, () => {
    shape(c, 'M6 -4L11 -6H29L35 -4V4L29 6H11L6 4Z', metal, ink, 1.1);
    shape(c, 'M8 -3L12 -4H30L33 -3V3L30 4H12L8 3Z', '#233946', ink, 0.75);
    for (const side of [-1, 1]) line(c, 13, 4.8 * side, 28, 4.8 * side, side < 0 ? frost : trim, 0.8);
    box(c, 9, -3.7, 5, 7.4, '#546773', 1, ink, 0.75);
    for (const y of [-2.5, 2.5]) circle(c, 10, y, 1, pulse);
    if (laser) {
      box(c, 15, -2.7, 15, 5.4, '#167786', 1);
      box(c, 16, -1.4, 13 * (1 - service), 2.8, cyan, 0.5);
      for (const x of [18, 23, 28]) line(c, x, -3.5, x + 1, 3.5, '#277272', 1.1);
      box(c, 30, -5, 4, 10, '#eaf6df', 1, ink, 0.85);
    } else {
      box(c, 14, -3, 18, 6, gradient(c, -3, 6, '#c7d6d6', '#536e81', '#203242'), 0.8);
      box(c, 17, -2.9, 6, 4, '#1a2530', 0.7);
      box(c, 18, -2.6, 4, 2.7, '#e88b47', 0.5);
      for (const x of [14, 16, 26, 28]) line(c, x, 1, x + 0.4, 2.7, ink, 0.6);
    }
    circle(c, 32, 0, 1, pulse);
  });
}

type XY = [number, number];
type Plane = (x: number, y: number) => XY;
type Model = ReturnType<typeof model>;
type Alloy = readonly [top: string, edge: string, light: string, mid: string, shade: string, rear: string];
const steel: Alloy = ['#8aa4b8', '#d1e2ec', '#536e87', '#405669', '#203043', '#2e4156'];
const blued: Alloy = ['#435b70', '#869ca9', '#30475a', '#253447', '#101b2b', '#182734'];
const copper: Alloy = ['#f4af73', '#ffe3ab', '#c26945', '#91412c', '#592e2b', '#7f402c'];
const enamel: Alloy = ['#fffced', '#ffffff', '#f9eed8', '#d8ddce', '#9dabaa', '#c6d6d5'];
const teal: Alloy = ['#57bfae', '#adfff1', '#369488', '#216966', '#143e48', '#1d5259'];

function model(x: number, y: number) {
  // u increases along the bore towards the camera. Side, top and end plates
  // share a vanishing point and a common depth scale.
  const at = (u: number, v: number, z: number): XY => {
    const s = 1 / (1 - 0.00315 * u);
    return [x + 12 + (0.82 * u + 0.84 * v + 0.11 * z) * s, y - 6 + (0.36 * u - 0.5 * v + z) * s];
  };
  return {
    at,
    side:
      (v: number): Plane =>
      (u, z) =>
        at(u, v, z),
    top:
      (z: number): Plane =>
      (u, v) =>
        at(u, v, z),
    end:
      (u: number): Plane =>
      (v, z) =>
        at(u, v, z),
  };
}

function poly(c: Pen, points: XY[], fill: Paint, stroke: Paint = ink, width = 1.35) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (width) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}

function plate(
  c: Pen,
  p: Plane,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
  fill: Paint,
  edge: Paint = ink,
  width = 0.95
) {
  poly(
    c,
    [
      p(x + cut, y),
      p(x + w - cut, y),
      p(x + w, y + cut),
      p(x + w, y + h - cut),
      p(x + w - cut, y + h),
      p(x + cut, y + h),
      p(x, y + h - cut),
      p(x, y + cut),
    ],
    fill,
    edge,
    width
  );
}

function rule(c: Pen, p: Plane, x: number, y: number, a: number, b: number, color: string, w = 1) {
  line(c, ...p(x, y), ...p(a, b), color, w);
}

function bolt(c: Pen, [x, y]: XY, r: number) {
  circle(c, x, y, r, '#869ba7', ink, 1);
  circle(c, x, y, 0.62 * r, '#253546');
  line(c, x - r * 0.4, y + r * 0.28, x + r * 0.4, y - r * 0.28, '#738d98', 0.7);
}

function hull(
  c: Pen,
  m: Model,
  a: number,
  b: number,
  r: number,
  roof: number,
  floor: number,
  bevel: number,
  alloy: Alloy
) {
  const [top, edge, lit, middle, dark, rear] = alloy;
  const p = m.at;
  const f = roof + bevel,
    h = floor - bevel,
    v = r - bevel;
  const [gx, gy] = p(b, -r, f);
  const body = wash(c, gx, gy, -12, (floor - roof) * 1.2, lit, middle, dark);
  poly(c, [p(a, -r, f), p(b, -r, f), p(b, -r, h), p(a, -r, h)], body);
  poly(c, [p(a, -r, h), p(b, -r, h), p(b, -v, floor), p(a, -v, floor)], dark);
  poly(c, [p(a, -v, roof), p(b, -v, roof), p(b, v, roof), p(a, v, roof)], top);
  poly(c, [p(a, -r, f), p(a, -v, roof), p(b, -v, roof), p(b, -r, f)], edge, dark, 0.85);
  rule(c, m.top(roof), a, v, b, v, edge, 1.3);
  plate(c, m.end(b), -r, roof, 2 * r, floor - roof, bevel, rear, ink, 1.45);
  rule(c, m.end(b), -v, roof + 0.5, v, roof + 0.5, edge, 1.2);
  rule(c, m.end(b), -r + 0.4, f, -r + 0.4, h, lit, 1.15);
}

function rightHand(c: Pen, laser: boolean) {
  // Elbow-side folds, a double-seamed cuff, then the padded back of the glove.
  const trim = laser ? '#77e5cd' : '#eaa36a';
  const cloth = wash(c, 285, 203, -27, 47, '#518886', '#25565b', '#153744', '#173244');
  shape(c, 'M209 229L246 170L280 170L301 185L302 192L322 199L333 214L352 223L376 251L389 299H228Z', cloth, ink, 2.7);
  shape(
    c,
    'M286 187L304 194L321 211L308 206L292 200L302 214L276 195ZM315 219L337 218L363 242L340 230Z',
    '#80b4a376',
    ink,
    0
  );
  shape(c, 'M248 212Q302 216 325 264L288 237L307 272L260 259Z', '#091a2b72', ink, 0);
  shape(c, 'M299 215L321 238M323 224L357 244M315 208L293 201', null, '#c5e9d680', 1.4);
  shape(
    c,
    'M199 220L248 161L278 165L294 190L278 220L247 248L225 252L210 244Z',
    wash(c, 270, 178, -45, 61, '#536878', '#283b4a', '#162631', '#101e2b'),
    ink,
    2.2
  );
  shape(c, 'M235 230L266 202L280 177L288 188L275 213L246 240L229 246Z', laser ? '#22736f' : '#864031', ink, 1.5);
  shape(c, 'M237 232L270 203L282 181', null, trim, 2.2);
  shape(c, 'M246 239L274 214L287 189', null, '#0e1a26', 2.6);
  for (let i = 0; i < 7; i++) line(c, 244 + i * 4.3, 232 - i * 3.9, 247 + i * 4.3, 235 - i * 3.9, '#d7e3df97', 0.9);
  shape(
    c,
    'M169 135Q174 114 198 115L246 122Q274 139 278 164L264 185L252 202L233 220L214 227L175 210L156 176Z',
    wash(c, 222, 129, -29, 89, '#88929a', '#455461', '#283746', '#192433'),
    ink,
    2.6
  );
  shape(c, 'M222 146L257 144L269 160L252 184L229 186L211 173Z', '#21303f', ink, 1.4);
  shape(c, 'M224 149L252 145L262 158L251 176L235 181L219 169Z', '#586979', '#718898', 1.2);
  shape(c, 'M211 182L232 189L251 185L240 200L221 206L207 197Z', '#263645', ink, 1.4);
  shape(c, 'M217 185L231 190L248 186M209 202L218 207L227 206', null, '#8ca2af', 1.1);
  for (let j = 0; j < 4; j++) line(c, 228 + 5 * j, 154, 224 + 5 * j, 164, '#192b39', 1.7);
  for (let j = 0; j < 6; j++) line(c, 224 + 3.9 * j, 217 - 3.7 * j, 226 + 3.9 * j, 215 - 3.7 * j, '#afbfbd', 1.05);
}

function grip(c: Pen, laser: boolean) {
  const trim = laser ? '#2e918a' : '#a55a40';
  // Open guard and a curved trigger, tucked beneath the receiver.
  shape(c, 'M118 105Q121 125 134 142L164 159Q171 161 182 150L191 132', null, ink, 8);
  shape(c, 'M118 105Q121 125 134 142L164 159Q171 161 182 150L191 132', null, '#526678', 4.2);
  shape(c, 'M125 119L135 140L161 155', null, '#b1bbc0', 1.1);
  shape(c, 'M155 125Q145 134 154 144Q146 142 145 137Q142 128 147 121Z', trim, ink, 1.5);
  shape(
    c,
    'M167 117L221 124L248 157L241 166Q224 160 210 167L230 205L222 216L185 225L172 184Q168 167 154 154L174 143Z',
    wash(c, 171, 162, 50, -20, '#344857', '#172533', '#415260'),
    ink,
    2.1
  );
  shape(c, 'M175 151L198 160L219 208L195 216L189 201L176 168Z', '#182732', '#536674', 1.45);
  for (let i = 0; i < 8; i++) line(c, 181 + 2 * i, 168 + 6 * i, 198 + 2 * i, 165 + 6 * i, '#496170', 1.5);
  shape(c, 'M184 216L220 204L228 210L226 217L190 229L183 224Z', '#33414c', ink, 1.9);
  line(c, 186, 218, 219, 207, trim, 2);
}

function support(c: Pen, laser: boolean, service: number) {
  // The support wrist leaves the grip with the cartridge during a reload.
  const trim = laser ? '#51d9c7' : '#d87845';
  const glove = wash(c, 150, 142, 18, 64, '#7d8b91', '#4f6470', '#2d424e', '#152433');
  place(c, -28 * service, 44 * service, () => {
    c.translate(149, 182);
    c.rotate(-0.13 * service);
    c.translate(-149, -182);
    shape(
      c,
      'M29 285L48 244L69 229L78 213L104 200L153 232L162 280Z',
      wash(c, 78, 216, 44, 42, '#669894', '#37736c', '#123847', '#0e2535'),
      ink,
      2.5
    );
    shape(c, 'M54 245L85 233L97 212L75 222L72 232ZM83 248L102 223L106 234L94 241Z', '#9dc8ad70', ink, 0);
    shape(
      c,
      'M68 231L84 209L105 193L153 201L171 242L150 264L97 239Z',
      wash(c, 97, 209, 47, 24, '#819293', '#364f59', '#192939'),
      ink,
      2.2
    );
    shape(c, 'M81 227L108 232L146 253', null, '#182537', 10);
    shape(c, 'M81 225L108 230L146 251', null, trim, 4);
    shape(c, 'M82 222L109 227L146 248', null, '#f1efeaae', 1.4);
    for (let j = 0; j < 5; j++) line(c, 87 + j * 4, 219 + j, 89 + j * 4, 220 + j, '#b9ceca', 1);
    if (laser) {
      shape(c, 'M94 107L124 112L148 192L136 204L112 195L101 165Z', '#1d414d', ink, 2);
      shape(c, 'M101 118L120 122L138 190L117 185Z', '#36dccb', '#144c5a', 2);
      line(c, 106, 124, 117, 179, '#d6ffff', 3);
      for (let j = 0; j < 7; j++) line(c, 103 + j * 2, 129 + j * 7, 123 + j * 2, 133 + j * 7, '#286a77', 2);
      shape(c, 'M94 107L124 112L126 120L96 115Z', '#c6e9df', ink, 1.3);
    }
    shape(
      c,
      'M87 207L92 183L109 167L124 164L140 154L166 157L185 180L191 214L165 239L147 243L126 224L103 218Z',
      glove,
      ink,
      2.3
    );
    shape(c, 'M87 207L95 187L109 173L122 175L133 194L120 215L103 214Z', '#435865', '#192b39', 1.7);
    shape(c, 'M92 202L100 187L110 178L120 179L127 190L121 198L103 207Z', '#627681', '#7b939a', 1.3);
    shape(c, 'M101 201L121 187M109 206L124 194', null, '#31424e', 2);
    shape(c, 'M151 221L188 219L210 226L189 237Q171 243 149 237Z', '#1e3040', ink, 1.6);
    // Unequal curled fingertips, raised seams, and joint patches.
    for (let i = 0; i < 3; i++) {
      place(
        c,
        130 + i * 5,
        164 + i * 18,
        () => {
          const span = 49 - i * 3;
          box(c, 0, 0, span, 17, gradient(c, 0, 17, '#85969c', '#536776', '#344756', '#1b2a39'), 7.5, ink, 1.8);
          box(c, 5, 2.3, 16, 11.5, '#344957', 3, '#182c3b', 1);
          line(c, 8, 4, 17, 4, '#87939d', 1.3);
          line(c, 24, 3, 25, 12, '#263743', 1.25);
          line(c, span - 6, 4, span - 4, 9, '#1e2b38', 1);
        },
        0.19 - i * 0.035
      );
    }
    shape(
      c,
      'M100 185Q99 173 109 164L132 142Q142 132 151 139Q162 146 154 158L134 185L118 193Z',
      wash(c, 120, 149, 20, 33, '#879499', '#4b626d', '#243746'),
      ink,
      2
    );
    shape(c, 'M109 166L129 147L140 153L123 175L109 175Z', '#526975', '#243947', 1.2);
    line(c, 116, 164, 130, 151, '#97a7a5', 1.8);
    shape(c, 'M132 144L149 154M107 176Q119 172 131 179', null, '#142536', 1.5);
    line(c, 112, 183, 118, 182, trim, 2.6);
  });
}

function magazine(c: Pen, service: number) {
  place(c, -27 * service, 41 * service, () => {
    c.translate(193, 199);
    c.rotate(0.19 * service);
    c.translate(-193, -199);
    shape(
      c,
      'M174 178L205 172L224 212L222 220L191 230L180 219Z',
      wash(c, 183, 191, 26, -9, '#354b58', '#798c9a', '#24303b'),
      ink,
      2
    );
    shape(c, 'M174 178L205 172L208 180L177 187Z', '#d5884d', ink, 1.2);
    line(c, 178, 179, 199, 175, '#fff0b4', 1.9);
    shape(c, 'M185 196L210 188L216 207L191 216Z', '#243642', ink, 1.5);
    for (let i = 0; i < 3; i++) line(c, 190 + 2 * i, 200 + 5 * i, 207 + 2 * i, 194 + 5 * i, '#b46a48', 2);
    shape(c, 'M186 220L223 209L230 215L229 222L192 233L184 228Z', '#142432', ink, 1.8);
    line(c, 191, 222, 220, 213, '#bfcfd4', 1.8);
  });
}

function thumb(c: Pen, laser: boolean) {
  shape(
    c,
    'M246 185Q232 178 214 171L182 142L166 131Q151 123 145 135Q141 145 154 158L177 178Q189 201 216 204L232 197Z',
    wash(c, 190, 145, -19, 43, '#7f929e', '#536672', '#354450', '#192a39'),
    ink,
    2.3
  );
  shape(c, 'M153 134Q158 130 166 136L182 148L176 161L154 148Z', '#253e50', '#172936', 1.4);
  shape(c, 'M155 136L163 135L179 148L176 154L159 144Z', '#708994', ink, 0);
  shape(c, 'M187 150L178 164M189 155L182 167M191 174Q210 175 222 192', null, '#122431', 1.7);
  shape(c, 'M198 181L218 181L230 191L218 198L207 196Z', '#213344', ink, 1.4);
  line(c, 205, 184, 216, 185, laser ? '#60c8b5' : '#de996b', 2);
}

function pistol(c: Pen, m: Model, kick: number, rack: number) {
  const d = kick * 9 + rack * 12;
  // The copper lower frame and guide stay put while the steel slide cycles.
  hull(c, m, 14, 112, 15, 7, 24, 3, blued);
  const base = m.side(-15);
  plate(c, base, 19, 12, 76, 8, 2, '#9c5035');
  rule(c, base, 21, 13, 90, 13, '#ffb96a', 1.4);
  for (let i = 0; i < 5; i++) rule(c, base, 26 + i * 6, 16, 24 + i * 6, 19, '#5f3028', 1.8);
  bolt(c, base(78, 17), 2.5);
  hull(c, m, 0, 27, 12, -9, 9, 3, blued);
  hull(c, m, -2, 1, 13, -10, 10, 3, blued);
  hull(c, m, 3, 7, 12.5, -9, 10, 3, copper);
  for (let i = 0; i < 3; i++) rule(c, m.side(-12), 9 + 3 * i, -4, 9 + 3 * i, 6, '#9baeb9', 1);
  hull(c, m, 8 + d, 124 + d, 18, -15, 13, 4, steel);
  const side = m.side(-18),
    roof = m.top(-15);
  plate(c, side, 12 + d, -9, 108, 16, 2, '#26394a', '#1d2c39', 1.2);
  plate(c, side, 14 + d, -8, 105, 13, 1.5, '#3e5366', '#708699', 0.65);
  rule(c, side, 15 + d, 6, 116 + d, 6, '#f0995f', 1.15);
  // Machined serrations and a vented dark bluing strip.
  for (let i = 0; i < 5; i++) {
    const x = 18 + 6.5 * i + d;
    plate(c, side, x, -6, 4, 8, 1.15, '#17212f', '#324556', 0.85);
    rule(c, side, x + 1, 2.2, x + 3, 2.2, '#8195a3', 0.8);
  }
  for (let i = 0; i < 5; i++) {
    const x = 98 + 4.3 * i + d;
    rule(c, side, x, -6, x - 4, 4, '#182533', 3.1);
    rule(c, side, x + 1, -6, x - 3, 4, '#95a9b1', 0.78);
  }
  for (const x of [53, 85]) bolt(c, side(x + d, -2), 2.5);
  for (let i = 0; i < 3; i++) {
    const x = 61 + i * 5 + d;
    poly(c, [side(x, -5), side(x + 3, -5), side(x, 1.5), side(x - 3, 1.5)], i === 0 ? '#e79a64' : '#879da7', ink, 0.62);
  }
  // The brushed top surface carries a darker sighting plane down its length.
  plate(c, roof, 13 + d, -9, 108, 18, 2, '#485f72', '#24364b', 1);
  rule(c, roof, 16 + d, -11, 120 + d, -11, frost, 1.2);
  for (const u of [29, 31, 52, 89, 90, 106]) rule(c, roof, u + d, -14, u + 4 + d, -12, '#e5f5feac', 0.68);
  rule(c, roof, 16 + d, 11, 120 + d, 11, '#334a60', 1.15);
  for (let i = 0; i < 8; i++) rule(c, roof, 25 + 4 * i + d, -7, 25 + 4 * i + d, 7, '#273c51', 0.85);
  plate(c, roof, 61 + d, -10, 29, 19, 2, '#14212d', ink, 1.4);
  const chamber = wash(c, ...roof(79 + d, -6), 9, -14, '#7c442c', '#f3ae69', '#ffe8ad', '#b56235', '#572e27');
  plate(c, roof, 64 + d, -8, 23 - rack * 8 - kick * 5, 14, 1.6, chamber);
  rule(c, roof, 69 + d, -7, 69 + d, 6, '#824933', 1.2);
  plate(c, roof, 93 + d, -7, 13, 14, 1.5, '#304358');
  for (const x of [96, 99, 102]) rule(c, roof, x + d, -5, x + d, 5, '#79909e', 0.84);

  const end = m.end(124 + d);
  plate(c, end, -14, -12, 28, 21.5, 3, '#152536', '#6a8194', 1.25);
  plate(c, end, -11, -9, 22, 16, 2, '#2d4357', '#0c1e2e', 1.3);
  for (const y of [-5, -1, 3]) rule(c, end, -7, y, 7, y, '#0e1f2c', 2.4);
  rule(c, end, -6, -6, 6, -6, '#9fabac', 0.9);
  // High-contrast, deliberately asymmetric sight beads.
  hull(c, m, 14 + d, 19 + d, 3.5, -22, -14, 1, blued);
  circle(c, ...m.at(19 + d, 0, -19), 1.65, amber);
  hull(c, m, 110 + d, 118 + d, 13.5, -20, -14, 1, blued);
  const sight = m.end(118 + d);
  for (const i of [-1, 1]) {
    plate(c, sight, i * 9 - 4.5, -26, 9, 9, 1.6, '#233646', ink, 1.55);
    circle(c, ...sight(i * 9, -22), 2.74, '#101926');
    circle(c, ...sight(i * 9, -22), 1.74, '#ffce83');
  }
  rule(c, sight, -4, -18, 4, -18, '#abcbcd', 1.3);
}

function laserGun(c: Pen, m: Model, time: number, kick: number, service: number) {
  const phase = (time * 0.86) % 1;
  const charge = 1 - service * 0.95;
  const rail = 3.5 * kick;
  hull(c, m, 15, 119, 16, 10, 25, 4, teal);
  hull(c, m, 0, 41, 13, -11, 12, 3, blued);
  hull(c, m, 3, 6, 14, -12, 13, 3, teal);
  for (const x of [7, 11, 15]) {
    rule(c, m.side(-13), x, -7, x, 7, cyan, 2);
    rule(c, m.top(-11), x, -9, x, 9, '#9dfff3', 1.6);
  }
  hull(c, m, 15 + rail, 34 + rail, 22, -15, 20, 5, enamel);
  const nose = m.side(-22);
  plate(c, nose, 18 + rail, -7, 12, 18, 2, '#1c4153');
  for (let j = 0; j < 3; j++) rule(c, nose, 21 + rail, -3 + j * 5, 27 + rail, -3 + j * 5, '#7addc6', 1.7);
  hull(c, m, 32, 110, 16, -10, 15, 3, blued);
  const tube = m.side(-16);
  const gas = wash(c, ...tube(68, -5), -8, 17, '#083e65', '#0cc5ea', '#b5ffff', '#09a7c4', '#146188');
  plate(c, tube, 34, -5, 59, 15, 2.4, '#0a273f', '#112d49', 1.3);
  plate(c, tube, 35, -4, 57, 13, 2, gas, '#28aece', 0.7);
  c.save();
  c.globalAlpha *= charge;
  rule(c, tube, 38, -2, 88, -2, '#abfffc', 1.5);
  rule(c, tube, 37, 4.3, 89, 4.3, '#54e4ff', 2);
  for (let i = 0; i < 3; i++) {
    const u = 37 + ((phase + i / 3) % 1) * 48;
    rule(c, tube, u, 7, u + 5, -3, '#eaffff', 1.6);
    rule(c, tube, u - 1.8, 7, u + 3.2, -3, '#6fffff', 1.2);
  }
  light(c, ...tube(60, 3), 43, 18, '#45edff65');
  c.restore();
  for (const x of [38, 60, 81]) {
    plate(c, tube, x, -7, 5, 19, 1.1, '#235463');
    rule(c, tube, x + 1.4, -6, x + 1.4, 11, '#9ecdc5', 1.15);
  }
  hull(c, m, 29, 111, 14, -17, -8, 2, teal);
  plate(c, m.top(-17), 35, -9, 56, 18, 2.3, '#335666', '#a3ecdc', 1.1);
  for (let i = 0; i < 6; i++) {
    const u = 39 + i * 8;
    plate(c, m.top(-17), u, -7, 5, 14, 1, (6 - i) / 6 <= charge ? '#89fff6' : '#172f43', '#174b5a', 0.8);
  }
  hull(c, m, 86 + rail, 130 + rail, 22, -18, 19, 5.5, enamel);
  const side = m.side(-22),
    roof = m.top(-18);
  plate(c, side, 89 + rail, -10, 35, 20, 3, '#318981', '#255c5c', 1.25);
  plate(c, side, 93 + rail, -8, 20, 16, 2, '#153749', ink, 1.25);
  for (let i = 0; i < 4; i++) {
    const u = 95 + rail + i * 4.6;
    rule(c, side, u, -4, u, 5, charge * 4 > i ? '#7ffff2' : '#256375', 2.7);
  }
  bolt(c, side(119 + rail, 0), 3);
  rule(c, side, 96 + rail, 12, 119 + rail, 12, '#fff9e5', 1.25);
  plate(c, roof, 90 + rail, -12, 35, 24, 3, '#285762');
  for (let i = 0; i < 3; i++) rule(c, roof, 115 + rail + 3 * i, -9, 115 + rail + 3 * i, 9, '#132d3c', 1.6);
  for (const v of [-15, 15]) rule(c, roof, 94 + rail, v, 124 + rail, v, '#679995', 1);
  const end = m.end(130 + rail);
  plate(c, end, -18, -15, 36, 29, 5, '#264652', ink, 1.5);
  plate(c, end, -15, -12, 30, 23, 4, '#0e2941', '#50808b', 1.2);
  const center = end(0, 0);
  place(
    c,
    ...center,
    () => {
      c.scale(0.9, 1.05);
      circle(c, 0, 0, 14, '#103247', '#447487', 1.6);
      arc(c, 0, 0, 11, -Math.PI * 0.8, Math.PI * 1.2, '#244f66', 3);
      arc(c, 0, 0, 11, -Math.PI * 0.8, -Math.PI * 0.8 + Math.PI * 1.88 * charge, cyan, 2.6);
      arc(c, 0, 0, 7, phase * 6.28, phase * 6.28 + 3.8, '#43a9df', 1.1);
      shape(c, 'M1 -5L-3 1H0L-1 5L4 -1H1Z', frost, '#9effff', 0.7);
      light(c, 0, 0, 26, 26, '#2dccff44');
    },
    -0.43
  );
  for (const i of [-1, 1]) bolt(c, end(i * 14, 0), 2.7);

  // Transparent, mint-tinted optic with paired light pipes and an etched reticle.
  hull(c, m, 101, 113, 16, -23, -17, 1.7, blued);
  const lens = m.end(110);
  plate(c, lens, -16, -47, 32, 25, 4, '#1552688a', '#101f30', 4.6);
  plate(c, lens, -16, -47, 32, 25, 4, '#62e7dc22', '#66a699', 1.7);
  poly(c, [lens(-14, -40), lens(-9, -45), lens(0, -45), lens(-14, -30)], '#caffff51', ink, 0);
  rule(c, lens, -12, -45, 11, -45, '#d4fffa', 1.2);
  rule(c, lens, -5, -33, 5, -33, cyan, 1.4);
  rule(c, lens, 0, -37, 0, -29, cyan, 1.4);
  circle(c, ...lens(0, -33), 2.2, '#cffffc');
  for (const v of [-13, 13]) rule(c, lens, v, -27, v, -23, '#35efff', 2.3);
}

function windowed(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export function drawGun(
  c: CanvasRenderingContext2D,
  gun: Gun,
  view: 'icon' | 'top' | 'fps',
  time: number,
  kick: number,
  reload: number
): void {
  const laser = gun === 'laser';
  const service = windowed(reload, 0.07, 0.38) * (1 - windowed(reload, 0.54, 0.83));
  const rack = windowed(reload, 0.65, 0.83) * (1 - windowed(reload, 0.83, 0.97));
  c.save();
  c.lineCap = c.lineJoin = 'round';
  if (view === 'icon') icon(c, laser, kick, service);
  else if (view === 'top') {
    c.beginPath();
    c.rect(-7, -15, 53, 31);
    c.clip();
    top(c, laser, kick, service);
  } else {
    const tip = muzzle[gun];
    const m = model(tip.x, tip.y);
    c.beginPath();
    c.rect(0, 0, 360, 250);
    c.clip();
    c.translate(tip.x, tip.y);
    c.rotate(0.047 * kick);
    c.scale(1 + 0.032 * kick, 1 + 0.02 * kick);
    c.translate(-tip.x, -tip.y);
    const roll = windowed(reload, 0, 0.31) * (1 - windowed(reload, 0.69, 1));
    c.translate(227 + roll * 7, 152 + roll * 2);
    c.rotate(0.105 * roll);
    c.translate(-227, -152);
    rightHand(c, laser);
    if (!laser) magazine(c, service);
    grip(c, laser);
    support(c, laser, service);
    if (laser) laserGun(c, m, time, kick, service);
    else pistol(c, m, kick, rack);
    thumb(c, laser);
  }
  c.restore();
}
