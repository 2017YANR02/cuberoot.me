import { BoxGeometry, type Material, PlaneGeometry } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { sides } from './space-bund-hsbc-kit';
import type { block } from './space-shanghai-block';

// Photographs at https://www.thepaper.cn/newsDetail_forward_16367281
// The clear panes occupy about a fifth of the 9.3 m spacing behind the
// six columns. The 4.4 m openings of root/147/6 include the stone reveals.
export function colonnadeWindows({g, finish}: ReturnType<typeof block>) {
  const stone = heritageFinish(finish('inset stone', 0xbfb6a6, .026, .83, .061), 'ashlar');
  const frame = heritageFinish(finish('bronze sash', 0x373832, .39, .41, .043), 'bronze');
  const sheer = heritageFinish(finish('window lining', 0x828b88, .13, .38, .167), 'window');
  // Omit the backs and the buried ends of through rails.
  function rail(x: number, y: number, z: number, w: number, h: number, d: number, m: Material) {
    const bar = new BoxGeometry(w, h, d);
    const index = bar.index!.array;
    bar.setIndex([...index.slice(w > h ? 12 : 0, w > h ? 24 : 12), ...index.slice(24, 30)]);
    g.add(bar, m, [x, y, z]);
  }
  for (const x of [-9.3, 0, 9.3]) for (const y of [9.5, 14.6, 19.7]) {
    // The fitted muntins sit at -.522 and the old glass at -.600.
    g.add(new PlaneGeometry(2.116, 3.482), sheer, [x, y, -.565]);
    for (const s of sides) {
      g.box([1.134, 3.518, .686], [x + s * 1.642, y, -.241], stone);
      g.box([.176, 3.548, .777], [x + s * 1.091, y, -.19], stone);
      for (const u of [.136, .873, .991]) {
        rail(x + s * u, y, -.459, u === .991 ? .079 : .035, 3.505, .168, frame);
      }
      rail(x, y + s * 1.699, -.442, 2.011, .107, .16, frame);
    }
    // Cap the two 65 mm bars of the original shell at depth -.415.
    // Otherwise the pale cross shows through the darker bronze muntins.
    rail(x, y, -.454, .082, 3.505, .184, frame);
    rail(x, y + .63, -.449, 2.012, .082, .195, frame);
    rail(x, y + .739, -.437, 2.012, .038, .145, frame);
    // A stronger lintel and a geometric fanlight distinguish the low row.
    if (y === 9.5) {
      g.box([3.76, .213, .631], [x, y + 1.995, .318], stone);
      g.box([3.965, .105, .737], [x, y + 2.126, .384], stone);
      for (const s of sides) for (const rise of sides) {
        const z = -.459 + rise * .034;
        g.beam([x + s * .136, y + 1.219 - rise * .48, z],
          [x + s * .873, y + 1.219 + rise * .48, z], .035, frame, .047);
      }
    }
  }
}
