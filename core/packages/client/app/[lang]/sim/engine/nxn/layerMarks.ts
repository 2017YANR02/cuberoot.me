import type { CapMark } from './logo';

// Original white face viewed with blue at the top and red on the right.
// Positions are the actual row and column of the printed piece, starting
// at 1. The sizes include the transparent padding of each vector mask.
export function layerMark(id: string, edition: string): CapMark | undefined {
  function at(file: string, row: number, column: number, width: number, rotation = 0, tint?: number): CapMark {
    return { src: '/images/brands/' + file, row: row - 1, column: column - 1, width, rotation, tint };
  }
  const black = 0x141419, blue = 0x154590, red = 0xe3192a, gold = 0xc99743;
  const core = edition === 'core';
  const qiyi = 'qiyi-m-cap.svg', yj = 'layer-yj-cap.svg', star = 'layer-stellar-cap.svg';
  const solar = 'shape-diansheng.svg';
  // The Core close-ups show a pale rounded outline local to the monogram.
  // It does not establish that the whole piece has a removable sticker.
  function stellar(slot: number, width: number, rotation = 180, patch = 0): CapMark {
    return { ...at(star, slot, slot, width, rotation, core ? gold : 0xffd506), patch };
  }
  switch (id) {
    case '222-gan251-m':
      // The anniversary set also carries a silver ten-year emblem on
      // yellow. D is viewed with blue in front and red on the right.
      if (edition.endsWith('-10th')) return {
        ...at('gan251-anniversary-cap.svg', 1, 2, .62, -4), reverse: { row: 0, column: 1, width: .62 },
      };
      return at('gan-color.svg', 1, 2, .55);
    case '222-gan251-v2': return at('gan-color.svg', 1, 2, .56);
    case '222-gan251-ui': return at('gan-color.svg', 2, 2, .57, 90);
    case '222-weipo-v5':
    case '222-weipo-v5-ai': return at('moyu-cap.svg', 1, 1, .52, 180);
    case '222-flare': return edition === 'black'
      ? at('shape-xmd.svg', 2, 2, .44, 180, red) : at('shape-xmd.svg', 1, 1, .44, 0, red);
    case '222-tengyun-plus': return at('dayan-mark.png', 1, 1, .58, 0, gold);
    case '222-vin-v2': return at('vin-cap.svg', 1, 2, .73, 0, red);
    case '222-mgc2-beta': return at('mgc-cap.svg', 1, 2, .65, 45, blue);
    case '222-qiyi-m-pro': return at(qiyi, 2, 2, .6, 180, edition === 'core' ? red : black);
    case '222-warrior': return edition === 'plain'
      ? at('layer-qiyi-cap.svg', 1, 1, .39, 0, black) : edition === 'black' ? at(qiyi, 2, 2, .55, 177, black) : at(qiyi, 2, 2, .6, 180, black);
    case '222-yupo-ii': return edition === 'clicky'
      ? at(yj, 2, 2, .5, 0, black) : at(yj, 1, 1, .41, 180, black);
    case '222-yufeng': return at('layer-yufeng-cap.svg', 1, 1, .52);
    case '222-stellar': return stellar(1, core ? .47 : .44, 180, core ? 1.17 : 0);
    case '222-solar-s': return at(solar, 2, 2, .51, 155, black);
    case '222-solar':
      if (edition === 'plain') return at('layer-diansheng-cap.svg', 2, 2, .40, 155, black);
      return edition === 'uv' ? at(solar, 2, 2, .73, 140, black) : at(solar, 2, 2, .51, 135, black);
    case '444-aosu-v7': return at('moyu-cap.svg', 2, 2, .68, 180);
    case '444-jinghong': return at('dayan-mark.png', 3, 2, .78, 180, 0xc71921);
    case '444-qiyi-m-pro-v2': return at(qiyi, 3, 3, .82, 180, black);
    case '444-gan460-v2': return at('gan-color.svg', 2, 3, .66);
    case '444-ambition': return at('xman-cap.svg', 2, 2, .58);
    case '444-mgc4': return at('shape-mgc-original.svg', 2, 2, .59, 180, black);
    case '444-mgc4-elite': return at('layer-mgc-elite-cap.svg', 2, 2, .59, 180, gold);
    case '444-yusu-ii': return edition === 'clicky' ? undefined : at(yj, 2, 2, .56, 180, black);
    case '444-pocket': return at(yj, 2, 2, .56, 180, black);
    case '444-zhilong': return edition === 'core-uv'
      ? at(yj, 2, 2, .56, 180, black) : at(yj, 3, 3, .57, 0, black);
    case '444-solar': return edition === 'matte'
      ? at('layer-diansheng-cap.svg', 3, 3, .73, 135, black) : at(solar, 3, 3, .86, 135, black);
    case '444-solar-s4m': return at(solar, 2, 2, .82, 135, black);
    case '444-stellar': return core ? stellar(2, .61, 180, 1.18) : stellar(3, .65);
    case '444-vin-v2': return edition === 'apex'
      ? at('vin-cap.svg', 3, 2, .82, 180, blue) : at('vin-cap.svg', 3, 3, .76, 90, red);
    case '444-warrior': return edition === 'black' ? at(qiyi, 3, 3, .78, 177, black) : edition === 'plain'
      ? at('layer-qiyi-cap.svg', 2, 2, .64, 0, black) : at(qiyi, 2, 2, .81, 0, black);
    case '555-aochuang-v6': return at('moyu-cap.svg', 3, 3, .67, 180);
    case '555-gan562-m': return at('gan-color.svg', 3, 3, .70);
    case '555-hong': return at('xman-cap.svg', 3, 3, .83, 180);
    case '555-mgc5': return at('shape-mgc-original.svg', 3, 3, edition === 'black' ? .81 : .73, 90, black);
    case '555-nezha': return at('dayan-mark.png', 3, 3, .79, 180, gold);
    case '555-pocket':
    case '555-zhilong': return at(yj, 3, 3, .75, 180, black);
    case '555-qiyi-m-pro': return at(qiyi, 3, 3, .84, 180, black);
    case '555-solar': return edition === 'matte'
      ? at('layer-diansheng-cap.svg', 3, 3, .69, 135, black) : at(solar, 3, 3, .73, 140, black);
    case '555-solar-s5m-plus': return at(solar, 3, 3, .81, 140, black);
    case '555-stellar': return core ? stellar(3, .68) : stellar(3, .68, 0);
    case '555-vin': return edition === 'uv'
      ? at('vin-cap.svg', 3, 3, .80, 180, red) : at('vin-cap.svg', 3, 3, .87, 90, red);
    case '555-warrior': return edition === 'plain'
      ? at('layer-qiyi-cap.svg', 3, 3, .61, 0, black) : edition === 'black' ? at(qiyi, 3, 3, .74, 177, black) : at(qiyi, 3, 3, .85, 180, black);
    case '666-aoshi-v4': return at('moyu-cap.svg', 3, 3, .65, 180);
    case '666-shadow-v3': return at('xman-cap.svg', 3, 3, .66);
    case '666-qiyi-m-pro': return at(qiyi, 3, 3, .75, 0, black);
    case '666-mgc6': return at('shape-mgc-original.svg', 4, 3, .81, 90, black);
    case '666-solar': return at('layer-diansheng-cap.svg', 4, 4, .71, 135, black);
    case '666-stellar': return core ? stellar(3, .63, 180, 1.17) : stellar(2, .64);
    case '666-warrior': return edition === 'plain'
      ? at('layer-qiyi-cap.svg', 4, 4, .69, 180, black) : at(qiyi, 3, 3, .8, 0, black);
    case '666-meilong-v2': return at('shape-mfjs.svg', 3, 3, .69, 180, 0x198dd3);
    case '777-aofu-v5': return at('moyu-cap.svg', 4, 4, .54, 180);
    case '777-spark-v2': return at('xman-cap.svg', 4, 4, .76);
    case '777-mgc7': return at('shape-mgc-original.svg', 4, 4, .67, 90, black);
    case '777-qiyi-m-pro': return at(qiyi, 4, 4, .70, 0, black);
    case '777-stellar': return core ? stellar(4, .65, 180, 1.17) : stellar(4, .71);
    case '777-warrior': return edition === 'plain'
      ? at('layer-qiyi-cap.svg', 4, 4, .57, 0, black) : at(qiyi, 4, 4, .90, -90, black);
    case '777-meilong-v2': return at('shape-mfjs.svg', 4, 4, .74, 180, 0x198dd3);
    case '777-solar': return at('layer-diansheng-cap.svg', 4, 4, .59, -140, black);
    case '777-smc': return at('layer-smc-cap.svg', 4, 4, .70, 180);
    case '777-pocket': return at(yj, 7, 7, .68, 0, black);
  }
}
