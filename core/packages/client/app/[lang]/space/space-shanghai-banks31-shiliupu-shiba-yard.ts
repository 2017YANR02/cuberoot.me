import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { basketball } from './space-shanghai-banks31-shiliupu-shiba-court';
import { gates } from './space-shanghai-banks31-shiliupu-shiba-gate';
import { axis, pin, site, way } from './space-shanghai-banks31-shiliupu-shiba-kit';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function grove(k: Street) {
  k.island([[-8.467, -35.336], [48.689, -36.316], [55.551, -30.488], [59.138, -9.079],
    [63.215, 35.206], [57.331, 47.822], [6.354, 54.542], [-8.863, 52.522]]);
  const { f, hedge, pier, paving } = k;
  for (const x of [5.491, 12.669, 20.183, 28.629, 37.191, 45.145]) {
    const d = 39.373 + 1.271 * Math.sin(x);
    k.tree(x, d, 6.319, 8.823, 8.937 + 1.787 * Math.sin(x), -.11);
  }
  for (const [u, d] of [[3.342, -30.986], [16.704, -31.483], [31.31, -30.831], [53.251, -14.311],
    [53.619, -4.332], [60.141, 22.872], [56.342, 39.712], [-1.144, 16.557]]) {
    k.tree(u, d, 2.077, 2.851, 5.436 + .708 * Math.cos(u));
  }
  k.pavingBlock(f, pier, 22.073, .465, 30.783, 42.181, 2.057);
  box(f, hedge, 22.073, .733, 30.783, 41.811, .734, 1.859);
  for (const u of [53.252, 55.433, 57.614, 59.795]) {
    box(f, k.roof, u, foot + .009, 11.331, .036, .023, 10.275);
  }
  k.pavingBlock(f, paving, 46.353, .199, 11.667, 18.623, 3.465);
  k.lamp(57.776, -9.169, -1.516);
  k.lamp(54.849, 29.044, -1.531);
}

export const shibaYard = street(site, 'shiliupuShibaYard', [way], pin, k => {
  const white = k.add(k.finish('White paint', 0xe9e6dc, .043, .672, .121));
  const rust = k.add(exteriorFinish(k.finish('Dark brick', 0x642f2c, .113, .452, .048), 'cladding'));
  grove(k);
  basketball(k, white, rust);
  gates(k, white, rust);
}, axis);
