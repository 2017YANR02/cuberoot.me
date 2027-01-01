import { front, scaled, sides, type Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { arch, entrance, hotelName } from './space-shanghai-banks31-shiliupu-huiguan-door';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

const podium = 15.824, shoulder = podium + 2 * 3.468, pitch = 3.178;
const guest = 15, crown = shoulder + guest * pitch;

function lobbyFront(k: Office, f: Face, w: number, bays: number, door: boolean) {
  const { pier, dark, frame, glass, warm } = k;
  const interval = w / bays;
  for (let j = 0; j <= bays; j++) {
    const x = (j - bays / 2) * interval;
    box(f, pier, x, podium / 2, .232, .787, podium, .584);
    box(f, pier, x, .674, .323, .956, .837, .785);
    box(f, warm, x, .291, .773, .598, .168, .154);
    if (j === bays) break;
    const u = x + interval / 2, clear = interval - .774;
    arch(k, f, u, .416, clear, 4.289, door && Math.abs(u) < interval * 1.5);
    sheet(glass, f, 6.316, 10.384, u - clear / 2, u + clear / 2, .066, 0, 0, 3, 1);
    for (const s of [-1, 1])
      box(f, dark, u + s * clear / 6, 8.35, .138, .088, 4.139, .161);
    box(f, dark, u, 9.277, .149, clear, .076, .187);
    arch(k, f, u, 10.817, clear, 4.216);
    box(f, frame, u, 6.174, .187, clear, .259, .398);
  }
  box(f, pier, 0, podium - .337, .112, w + .774, .665, .879);
  box(f, warm, 0, podium - .062, .582, w + .878, .078, .147);
  if (door) entrance(k, f, interval);
}

function windows(k: Office, f: Face, w: number, lit: boolean) {
  const { pier, dark, frame, glass, warm } = k;
  const interval = w / 11;
  for (let i = 0; i <= 11; i++) {
    const u = (i - 5.5) * interval;
    box(f, pier, u, (crown + podium) / 2, .178, .478, crown - podium, .498);
    box(f, frame, u, crown - .836, .297, .624, .557, .573);
    if (lit) {
      box(f, warm, u, podium + .307, .532, .571, .234, .232);
      box(f, warm, u, crown - .978, .483, .209, .712, .135);
    }
    if (i === 11) break;
    const x = u + interval / 2;
    cap(f, dark, x, (crown + shoulder) / 2, .039, 2.284, crown - shoulder, .144);
    for (let j = 0; j < guest; j++) {
      const y = shoulder + j * pitch;
      sheet(glass, f, y + .414, y + 2.837, x - .994, x + .994, .121, 0, 0, 2, 1);
      box(f, pier, x, y + .117, .103, 2.393, .639, .368);
      sheet(frame, f, y + 2.199, y + 2.272, x - 1.013, x + 1.013, .178);
    }
    for (let j = 0; j < 2; j++) {
      const y = podium + 1.091 + j * 3.468;
      sheet(glass, f, y, y + 1.274, x - .726, x + .726, .087, 0, 0, 2, 1);
      cap(f, frame, x, y - .052, .112, 1.532, .107, .224);
    }
  }
}

function blade(k: Office, f: Face, w: number, river: boolean) {
  const { pier, frame, plant, dark, warm, glass } = k;
  const high = crown + 2.613, mid = (high + shoulder) / 2;
  box(f, pier, 0, mid, .762, 4.629, high - shoulder, 1.649);
  box(f, plant, 0, high + .094, .758, 4.838, .224, 1.769);
  for (const s of [-1, 1]) {
    const u = 3.193 * s;
    box(f, dark, u, mid - 1.09, .049, 1.776, high - shoulder - 2.094, .182);
    for (let j = 0; j <= guest; j++)
      box(f, pier, u, shoulder + j * pitch, .421, 1.861, .331, .915);
    for (let j = 0; j < guest; j++) {
      const y = shoulder + j * pitch;
      sheet(glass, f, y + .412, y + 2.763, u - .726, u + .726, .151, 0, 0, 2, 1);
    }
    for (const dx of [4.234, w / 2 - .334])
      cap(f, frame, s * dx, mid - 1.116, .195, .126, high - shoulder - 2.36, .396);
    for (let j = 0; j < guest; j++) {
      const y = shoulder + j * pitch + .053;
      sheet(plant, f, y, y + .068, s * 6.773 - 2.61, s * 6.773 + 2.61, .081);
    }
    for (let j = 0; j < 2; j++) sheet(dark, f, podium + 1.148 + 3.468 * j,
      podium + 2.398 + 3.468 * j, s * 2.307 - .694, s * 2.307 + .694, .036);
  }
  if (river) {
    hotelName(k, f, dark, .081, crown - 15.144, 1.604, 2.619, 3.421, true);
    hotelName(k, f, warm, 0, crown - 15.013, 1.648, 2.619, 3.421, true);
  }
}

function mechanical(k: Office, f: Face) {
  const { pier, roof, frame, dark, plant } = k;
  const y = crown + .377;
  box(f, pier, -13.126, y + 2.42, -9.79, 10.92, 4.857, 14.103);
  box(f, roof, -13.172, y + 4.87, -9.876, 11.364, .268, 14.577);
  for (const d of [-2.662, -16.926]) {
    box(f, plant, -13.192, y + 2.681, d, 8.631, 2.207, .277);
    for (let i = -5; i <= 5; i++) box(f, frame, -13.192 + .776 * i, y + 2.657, d, .073, 2.294, .432);
  }
  for (const u of [-15.771, -11.328]) {
    box(f, plant, u, y + 5.704, -9.411, 3.825, 1.442, 5.495);
    box(f, dark, u, y + 6.424, -9.411, 3.355, .153, 4.887);
    for (const t of [-1, 0, 1]) box(f, frame, u, y + 6.509, -9.411 + 1.546 * t, 3.719, .102, .124);
  }
  k.cooling(f, 3.176, -6.268, y, 4, 3.437);
  box(f, roof, 12.429, y + .805, -13.353, 8.592, 1.628, 6.295);
  box(f, pier, 12.429, y + 1.672, -13.353, 9.037, .253, 6.682);
  frame.chain([f(-15.278, y + 5.016, -4.944), f(-15.363, y + 8.419, -4.859),
    f(-15.441, y + 11.477, -4.861)], .128, 6);
}

export const riverviewHotel: ShanghaiSite = {
  key: 'shiliupuRiverview', ways: [447024807],
  build(lots, material, font) {
    const k = office('Bund Riverview Hotel', [-379.95, 3020.65], lots, material, font, 0xc8b08d, 0x314956);
    const plan = k.outline(447024807);
    k.foundation(plan, crown + .086, k.pier);
    k.slab(scaled(plan, 1.069), crown - .211, .417, k.pier);
    k.slab(scaled(plan, 1.041), crown + .193, .324, k.roof);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b);
      lobbyFront(k, f, w, w > 30 ? 7 : 3, i === 1);
      if (w > 30) windows(k, f, w, i === 3);
      else blade(k, f, w, i === 2);
      box(f, k.pier, 0, crown + .74, -.052, w + .336, 1.219, .387);
      box(f, k.warm, 0, crown - .248, .574, w + .739, .154, .366);
      box(f, k.frame, 0, crown + 1.317, -.087, w + .452, .176, .583);
    });
    mechanical(k, front(plan[3], plan[0]));
    return k.complete();
  },
};
