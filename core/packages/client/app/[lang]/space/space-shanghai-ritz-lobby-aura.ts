import { furniture } from './space-bund-regent-interiors-furniture';
import { salon } from './space-bund-regent-interiors-salon';
import { both, edge, loungeHeight as ceiling, pi, type Ritz } from './space-shanghai-ritz-lobby-kit';
import { seats } from './space-shanghai-ritz-lobby-seats';
import { afternoonTea, champagne } from './space-shanghai-ritz-lobby-tea';

export function aura(k: Ritz) {
  const { m, box, place, frame, border, pin } = k;
  const f = seats(k);

  // The three ceiling bays are open on the room side. Their stepped rim
  // lights the cornice, leaving the river windows darker and unobstructed.
  for (const x of [-7.412, .225, 7.863]) {
    border(m.wenge, x, ceiling-.14, 4.149, 7.479, 7.098, .143, .28);
    border(m.glow, x, ceiling-.103, 4.149, 7.286, 6.909, .059, .108);
    border(m.gold, x, ceiling-.041, 4.149, 6.867, 6.497, .037, .087);
    border(m.maple, x, ceiling-.025, 4.149, 6.582, 6.195, .124, .052);
    for (const sign of both) {
      pin(x+sign*1.91, ceiling, 1.746);
      pin(x+sign*1.91, ceiling, 6.881);
    }
    place(x, 0, 3.744, 0, () => decoPendant(k));
  }

  // Low private tables on the west wall and the chamfer facing the Pearl.
  champagne(k, -9.039, 1.688);
  champagne(k, -3.746, 1.688, -.093, true);
  champagne(k, .468, 1.688);
  afternoonTea(k);
  champagne(k, 9.695, 1.688, .064, true);
  champagne(k, 13.04, 3.497, .71);

  place(-2.336, 0, 8.029, pi, () => backBar(k));
  place(edge.south+.085, 0, 5.411, -pi/2, () => {
    for (const x of [-1.851, 0, 1.851]) {
      box(m.maple, x, 1.836, .016, 1.643, 3.469, .113);
      frame(m.gold, x, 1.829, .077, 1.528, 3.341);
      for (const side of both) box(m.glow, x+side*.691, 1.872, .083, .038, 2.996, .018);
    }
  });
  // The shared grand includes a propped lid, keys, strings, pedal lyre
  // and a bench. The pianist's aisle remains clear beside the south portal.
  place(-9.335, .049, 5.814, -.466, () => {
    box(m.wenge, 0, -.024, .055, 2.449, .05, 3.105, .472);
    border(m.bronze, 0, .001, .055, 2.406, 3.054, .017, .004);
    salon(k.raw, furniture(k.raw)).grandPiano(false);
    k.disc(m.piano, 1.091, .023, .331, .113, .046, .113, 1, 10);
    k.rod(m.silver, [1.091,.046,.331], [1.091,1.421,.331], .019);
    k.rod(m.silver, [.809,1.534,.362], [1.245,1.359,.314], .014);
    k.rod(m.piano, [.812,1.533,.36], [.692,1.576,.372], .029);
    k.ball(m.silver, .676,1.583,.374,.038,.034,.034,8);
  });

  // Two ensembles to the right of the tea aisle. Form a deep lounge seat
  // beneath the opal panel and leave a clear gap to the northeast corner.
  place(6.379, 0, 6.366, pi, () => {
    box(m.ochre, 0, .007, 0, 4.118, .014, 3.19, .487);
    box(m.maple, 0, 1.596, -1.6, 3.029, 3.192, .104, .58);
    frame(m.gold, 0, 1.803, -1.542, 2.811, 2.468);
    place(0, .014, 0, 0, () => {
      f.settee(0, -1.034, 0, 2.734, m.boucle);
      f.martini(0, .043);
      for (const side of both) {
        f.tub(1.299*side, .722, side*2.066, m.aqua);
        box(m.shale, side*1.654, .332, -1.016, .427, .664, .474);
        k.lamp(side*1.654,.664,-1.016);
      }
    });
  });
  place(edge.north-.023, 0, 5.741, pi/2, () => {
    box(m.maple, 0, 1.842, .016, 2.943, 3.346, .053, .61);
    frame(m.bronze, 0, 1.85, .053, 2.803, 3.197);
    for (const s of both) {
      const x = .923*s;
      box(m.wenge, x, 1.963, .085, .16, 1.895, .036);
      box(m.glow, x, 1.983, .152, .125, 1.138, .125);
      for (const y of [1.385,2.572]) box(m.gold, x, y, .151, .19, .062, .188);
    }
  });
  place(13.889, 0, 6.698, pi, () => {
    box(m.walnut, 0, .439, -.935, 3.262, .878, .679);
    box(m.shale, 0, .899, -.935, 3.326, .056, .738);
    f.lilies(0,.927,-.933,false);
    for (const s of both) {
      k.lamp(1.242*s,.927,-.955);
      box(m.jade, 1.451*s, 1.548, -1.298, .229, 3.096, .149);
    }
    pin(0,ceiling,0);
  });
}

function decoPendant(k: Ritz) {
  const { m, disc, place, box } = k;
  disc(m.wenge, 0, ceiling-.04, 0, .224, .08, .224, 1, 12);
  disc(m.gold, 0, 3.508, 0, .027, .551, .027, 1, 8);
  for (const [r,y] of [[.186,2.87],[.327,3.009],[.491,3.15]]) {
    disc(m.glow, 0, y, 0, r-.054, .143, r-.054, 1, 16);
    disc(m.gold, 0, y+.067, 0, r+.014, .037, r+.014, 1, 16);
    for (let j = 0; j < 16; j++) place(0, 0, 0, j*pi/8, () => {
      box(m.crystal, 0, y-.012, r-.015, r*.284, .164, .029);
    });
  }
  k.ball(m.glow, 0, 2.804, 0, .104, .091, .104, 8);
}

function backBar(k: Ritz) {
  const { m, place, box, disc, frame, turn, lamp } = k;
  // Reeded amber glass behind a brass grid, liquor on three levels,
  // two mirrored rails, a stone top and low backlit stool plinths.
  box(m.jade, 0, 1.677, .089, 5.401, 3.038, .172, .531);
  frame(m.wenge, 0, 1.67, .188, 5.346, 3.021, .117, .102);
  for (let i = -6; i <= 6; i++) box(m.bronze, i*.413, 1.998, .195, .021, 2.12, .047);
  for (const y of [.957,1.49,2.025,2.56]) {
    box(m.wenge, 0, y, .283, 5.138, .061, .344);
    box(m.gold, 0, y+.01, .458, 5.147, .036, .015);
    box(m.glow, 0, y+.048, .252, 5.022, .039, .073);
    for (let i = 0; i < 15; i++) {
      const x = (i-7)*.319+.043*Math.cos(i*9+y*4);
      const height = .285+.088*Math.cos(5*i+y*3);
      const mat = [m.walnut,m.leaf,m.cabernet,m.wenge,m.bronze][(i+Math.round(y*3))%5];
      turn(mat, x, y+.031, .354,
        [[.046,0],[.046,height*.622],[.021,height*.771],[.021,height]], 1, 7);
      disc(i%2 ? m.shell : m.gold, x, y+.041+height*.306, .354, .0468, height*.256, .0468, 1, 7);
      disc(m.gold, x, y+.03+height, .354, .024, .032, .024, 1, 7);
    }
  }
  box(m.wenge, 0, .477, .331, 5.171, .953, .503);
  box(m.shale, 0, .994, .381, 5.213, .047, .541);
  box(m.wenge, 0, .53, 1.811, 5.11, 1.06, .611, .49);
  box(m.shale, 0, 1.059, 1.842, 5.365, .091, .936);
  box(m.gold, 0, 1.038, 2.315, 5.362, .018, .011);
  box(m.glow, 0, .154, 2.127, 5.022, .146, .039);
  for (let i = -5; i <= 5; i++) {
    box(m.bronze, i*.484, .558, 2.139, .023, .996, .074);
    box(m.walnut, i*.484, .582, 2.181, .01, .629, .012);
  }
  k.rod(m.gold, [-2.531,.234,2.337], [2.531,.234,2.337], .044);
  for (const side of both) {
    k.rod(m.bronze, [2.41*side,.229,2.331], [2.41*side,.229,2.072], .036);
    lamp(1.787*side,1.105,1.895);
    seats(k).lilies(2.312*side,1.105,1.694,false);
  }
  for (let i = -2; i <= 2; i++) {
    place(i*.964, 0, 2.676, pi, () => {
      disc(m.silver, 0, .023, 0, .233, .046, .233, .906, 14);
      disc(m.silver, 0, .388, 0, .041, .684, .041, 1, 10);
      disc(m.gold, 0, .696, 0, .211, .063, .211, 1, 14);
      disc(m.boucle, 0, .769, 0, .223, .094, .223, 1, 16);
      k.ring(m.silver, 0, .25, 0, .173, .011, .173, false, 12);
      k.rod(m.silver, [0,.251,-.166], [0,.251,.166], .016);
      for (const side of both) k.rod(m.bronze, [side*.128,.732,-.148], [side*.156,.955,-.212], .022);
      k.raw.box(m.boucle, 0,.976,-.228,.42,.127,.062,.024,-.239);
    });
  }
}
