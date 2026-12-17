import type { BoxSpec, KitCatalog, KitPart } from './types';

const zii = (slug: string) => 'https://www.ziicube.com/' + slug;
const cubicle = (slug: string) => 'https://www.thecubicle.com/products/' + slug;
const gan = (slug: string) => 'https://www.gancube.com/products/' + slug;
const maru = (id: number) => 'https://store.maru.tw/index.php?product_id=' + id + '&route=product%2Fproduct';
const manual: KitPart = { kind: 'manual' };
const guide: KitPart = { kind: 'guide' };
const clockStand: KitPart = {
  kind: 'stand', clear: true, print: 'clock', name: ['透明展示架', 'Clear clock stand'],
};
const qiyiCards: KitPart = { kind: 'card', name: ['奇艺卡片组', 'QiYi card set'] };
const clockTray: KitPart = { kind: 'tray', print: 'clock', color: 0xf7f6f2, name: ['吸塑内托', 'Moulded insert'] };
const qiyiClock = [clockStand, qiyiCards, guide];
const voltParts: KitPart[] = [
  { kind: 'tray', clear: true, name: ['吸塑底托', 'Clear insert'] },
  { kind: 'spring', name: ['较强的备用弹簧', 'Stiffer spare spring'] }, { kind: 'washer' },
  { kind: 'stickers', count: 2, print: 'XMD', name: ['备用标志贴', 'Spare logo decals'] },
  guide,
];
const voltStickers: KitPart[] = [...voltParts, { kind: 'stickers', print: 'Square-1', name: ['备用贴纸组', 'Spare sticker set'] }];

const blackSet: KitPart = {
  kind: 'cap', print: 'Megaminx', color: 0x171717,
  name: ['黑色整面替换件', 'Black face set'],
};
const galaxyParts: KitPart[] = [blackSet, guide];
const galaxyHeader: BoxSpec['header'] = { fraction: .36, title: ['星五魔方二代', 'Megaminx V2'], mark: 'GALAXY' };
// The stickered concave boxes have separate inventories. The tribox records
// (2301 for M and 2264 for plain) are archived locally with the photo notes.
function stickeredGalaxy(cubezz: number): Partial<BoxSpec> {
  return {
    items: [], evidence: 'list',
    sources: ['https://cubezz.com/goods.php?id=' + cubezz, zii('XMD-Megaminx-Galaxy-V2')],
    note: ['按 tribox 这批的清单，盒内只有五魔方本体，贴纸已在出厂时贴好。', 'The tribox listing for this batch includes only the Megaminx, with stickers already applied.'],
  };
}
const vinParts: KitPart[] = [
  { kind: 'bag', color: 0xc8c2b5, print: 'VIN' }, { kind: 'driver', color: 0x252423 },
  { kind: 'card', name: ['VIN 收藏卡', 'VIN collection card'], color: 0x11264c, print: 'VIN-AZURE' }, guide,
];

const weilongTools: KitPart[] = [
  { kind: 'driver', print: 'stub', color: 0x126ad4 },
  { kind: 'key', print: 'socket', color: 0x126ad4, name: ['调节套筒', 'Adjustment socket'] },
  { kind: 'tool', print: 'magnet', color: 0x28292d, name: ['磁力调节棒', 'Magnet adjustment tool'] },
];
const blueCarton: KitPart = { kind: 'box', print: 'MoYu', color: 0x82c4f0 };
const driver: KitPart = { kind: 'driver', color: 0x141419 };
const magnets: KitPart = { kind: 'magnet', print: 'stack', name: ['备用磁铁组', 'Spare magnets'] };
const dayanSlotted: KitPart = { kind: 'driver', print: 'slotted', color: 0x429cdf,
  name: ['一字螺丝刀', 'Flat-head screwdriver'] };
const bellDriver: KitPart = { ...driver, print: 'Bell V2',
  name: ['磁吸批头螺丝刀', 'Magnetic bit driver'],
  detail: ['打开手柄尾部的磁吸盖，可看到替换批头。', 'The spare bits sit inside the handle, under a magnetic cap.'] };
const ges: KitPart = {
  kind: 'box', print: 'GES+', clear: true, hinge: 'lift', name: ['GES+ 弹力仓套盒', 'GES+ nut set'],
  detail: ['黄、蓝、紫各四颗，绿色已装入魔方。', 'Four each in yellow, blue and purple. Green nuts are installed.'],
};

export const shapeKits: KitCatalog = {
  'clock-qiyi': {
    print: '传世魔表', box: 'lift', artwork: 'product', faceRatio: 1, base: 0xf7f6f2, accent: 0x37383a,
    imageRect: [.5, .46, .716],
    sources: ['https://www.cubelelo.com/collections/puzzles/products/qiyi-magnetic-clock', zii('QY-MFG-Clock-4B'),
      'https://theqiyi.com/qiyi-magnetic-clock-puzzle-chuanshi.html'],
    evidence: 'list', items: [clockTray, clockStand, { ...qiyiCards, count: 6, name: ['奇艺随盒卡', 'QiYi card'] }, guide],
    editions: {
      blue: { accent: 0x1545a6, evidence: 'photos', items: qiyiClock, imageRect: [.402, .456, .565] },
      lilac: { accent: 0x8161bf, evidence: 'photos', items: qiyiClock, imageRect: [.391, .486, .545],
        sources: [maru(3033), zii('QY-MFG-Clock-4B')] },
      pink: { accent: 0xdf7298, evidence: 'photos', items: qiyiClock, imageRect: [.391, .486, .545],
        sources: [maru(3175), zii('QY-MFG-Clock-4B')] },
      '2024': {
        base: 0xb9212a, accent: 0xe4bf79, ink: 0xffedce, items: [clockStand], evidence: 'partial',
        sources: [cubicle('qiyi-magnetic-clock-2024-limited-edition'), zii('QY-Clock-LE')],
      },
      '2025': {
        base: 0xd8a768, accent: 0xb82028, items: [clockTray, ...qiyiClock,
          { kind: 'strap', print: 'Chinese knot', name: ['中国结挂饰', 'Chinese knot tassel'], color: 0xcd1419 }],
        evidence: 'list', imageRect: [.5, .476, .527],
        sources: [maru(3034), zii('QY-Clock-Limited'),
          'https://monterubik.me/en/mnrm-qiyi-magnetic-clock-2025-chinese-knotting-limited-edition-en'],
      },
      green: {
        base: 0xcadcb2, accent: 0x455f34, items: [clockStand, guide], evidence: 'list', imageRect: [.396, .49, .548],
        sources: [maru(3108), cubicle('qiyi-magnetic-clock-green-limited-edition')],
      },
      emerald: {
        base: 0xecf7f6, accent: 0x139589,
        items: [clockTray, ...qiyiClock, { kind: 'ring', print: 'keychain', clear: true, color: 0x1ba38f,
          name: ['千山翠钥匙圈', 'Emerald Clock keychain'] }],
        evidence: 'list', imageRect: [.342, .592, .482],
        sources: [maru(3168), zii('QY-Clock-Limited'), cubicle('qiyi-magnetic-clock-2025-limited-edition-emerald')],
      },
      grey: {
        accent: 0x747883, items: [clockStand, guide], evidence: 'list', imageRect: [.387, .49, .553],
        sources: [maru(3230), cubicle('qiyi-magnetic-clock-grey-limited-edition')],
      },
      sunflower: {
        base: 0xfff5df, accent: 0xd87611, items: [clockStand, guide], evidence: 'list', imageRect: [.399, .489, .563],
        sources: ['https://www.cubelelo.com/products/qiyi-magnetic-clock-limited-edition', cubicle('qiyi-magnetic-clock-sunflower-le')],
      },
    },
  },
  'clock-shengshou-v2': {
    print: 'SENGSO MAGIC CLOCK', box: 'flap', base: 0xfdfcf9, accent: 0x252527, artwork: 'product', faceRatio: 1,
    imageRect: [.5, .518, .792],
    sources: [maru(3244), zii('SS-LongLin-Clock-4B'), cubicle('shengshou-magnetic-clock-v2')],
    items: [{ ...clockTray, clear: true, color: 0xf4f8fc }, guide], evidence: 'list',
    editions: {
      green: { base: 0x50825a, accent: 0xdfede2, ink: 0xf6fcfa, items: [guide],
        sources: [maru(3293), cubicle('shengshou-magnetic-clock-v2-miracle-green-limited-edition')] },
      red: { base: 0xb83236, accent: 0xf9dc89, ink: 0xfff3d9, items: [guide],
        sources: [maru(3309), cubicle('shengshou-magnetic-clock-v2-red-limited-edition')] },
    },
  },
  'clock-estar': {
    print: 'ESTAR CLOCK', box: 'lift', faceRatio: 1, base: 0xf9f9f6, accent: 0x2b343e,
    sources: ['https://cuboss.com/shop/estar-clock-magnetic/', cubicle('estar-clock-magnetic'),
      'https://speedcubeshop.com/products/estar-clock-magnetic-bearing'],
    evidence: 'list', items: [
      { kind: 'cap', print: 'dial', color: 0x151619, name: ['黑色备用中心盘', 'Black spare centre dial'] },
      { kind: 'cap', print: 'dial', color: 0xf7f6f1, name: ['白色备用中心盘', 'White spare centre dial'] },
      { kind: 'driver' }, { kind: 'magnet', count: 10 }, manual,
    ],
    editions: {
      bearing: { sources: [maru(3264), 'https://cuboss.com/shop/estar-clock-magnetic/',
        'https://speedcubeshop.com/products/estar-clock-magnetic-bearing'] },
      orange: {
        accent: 0xff6d16, evidence: 'list',
        items: ['screw', magnets, { kind: 'cap', print: 'gear', count: 2, name: ['备用齿轮', 'Spare gear'] },
          { kind: 'card', print: 'ESTAR', name: ['随盒卡片', 'Enclosed card'] }, manual],
        sources: [cubicle('estar-clock-magnetic-bearings-le'),
          'https://kubekings.com/magic-clock/estar-clock-magnetic-bearing-limited-edition-alkaid-orange.html'],
      },
      hmm: { base: 0xf3d9d1, accent: 0x287f8b, evidence: 'partial', items: [], imageRect: [.5, .464, .65],
        sources: [cubicle('estar-clock-hmm-limited-edition')] },
    },
  },
  'clock-weilong': {
    print: '威龙魔表', box: 'window', faceRatio: 1, base: 0xf8f8f7, accent: 0x828995, artwork: 'type',
    sources: [zii('MY-WeiLong-Clock-4B'), 'https://www.davidcube.com/product/moyu-weilong-magnetic-clock/'],
    evidence: 'list', items: [clockStand, manual],
  },
  'sq1-volt-v2': {
    print: 'VOLT V2 M', box: 'flap', base: 0x141318, accent: 0xc84239, ink: 0xf7f5ef,
    artwork: 'type', mm: [101, 65, 71],
    sources: [maru(2162), 'https://store.maru.tw/index.php?manufacturer_id=59&page=3&product_id=2161&route=product%2Fproduct',
      zii('XMD-SQ1-Volt-V2'), cubicle('x-man-volt-square-1-v2-m-ud-fully-magnetic'),
      cubicle('x-man-volt-square-1-v2-m-magnetic-slice'), 'https://www.cuberspace.shop/products/x-man-volt-square-1-v2m'],
    items: voltParts, evidence: 'list',
    editions: {
      'full-sticker': { items: voltStickers },
      slice: { accent: 0x379aba },
      'slice-black': { accent: 0x379aba },
      'slice-sticker': { accent: 0x379aba, items: voltStickers },
    },
  },
  'sq1-mr-m': {
    print: 'SQ-1 M', box: 'flap', faceRatio: 1, artwork: 'type', base: 0xfaf9f6, accent: 0x161519,
    sources: ['https://store.maru.tw/index.php?path=3_24&product_id=2571&route=product%2Fproduct',
      zii('SS-SQ1-M'), cubicle('shengshou-mr-m-square-1')], items: [guide], evidence: 'list',
  },
  'sq1-mgc-v2': {
    print: 'MGC SQ V2', box: 'lift', faceRatio: 1.465, base: 0xe5edf4, accent: 0x144285, artwork: 'type',
    sources: [zii('MGC-SQ1-V2'), 'https://maplecubeshop.com/product/yj-mgc-square-1-v2-uv-coated/', maru(3233)],
    evidence: 'list', items: [
      { kind: 'box', print: 'MGC' }, { kind: 'card', print: 'MGC', name: ['MGC 收藏卡', 'MGC collectible card'] },
      { kind: 'driver', clear: true, color: 0xe8e7e3 }, guide,
    ],
    editions: { matte: {
      evidence: 'partial', items: [], sources: [zii('MGC-SQ1-V2'), cubicle('yj-mgc-sq-1-v2-magnetic-matte')],
      note: ['磨砂版的随盒配件还需同版开箱照片确认。', 'Accessories for the matte version still need a matching unboxing photo.'],
    } },
  },
  'sq1-gan': {
    print: 'GAN SQ-1', box: 'flap', faceRatio: .78, artwork: 'type', base: 0xf4f3f4, accent: 0x181820,
    sources: [gan('gan-sq1'), zii('GAN-SQ1')],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN_SQ-1_User_Manual.pdf?v=1788166688',
    evidence: 'list', items: [
      { kind: 'case', hinge: 'lift', clear: true, name: ['透明 GAN BOX', 'Clear GAN BOX'] },
      { kind: 'tool', print: 'SQ-1', color: 0xf8f7f4 }, manual,
    ],
  },
  'sq1-estar': {
    print: 'ESTAR SQUARE-1', box: 'lift', faceRatio: 1.53, plinth: .119, base: 0x15161c, accent: 0x6998ee, ink: 0xe8f2f9,
    artwork: 'product', imageRect: [.5, .498, .672],
    sources: ['https://select.tribox.com/products/esc-estar-square-1-m-maglev-uv-coated', cubicle('estar-square-1-maglev-uv'),
      'https://store.smartship.co.jp/product/estar-sq1-uv-black-top-stickerless/'],
    evidence: 'photos',
    items: [
      { kind: 'magnet', count: 2, name: ['翻切增磁片', 'Extra slice magnet'],
        detail: ['两枚附加磁铁可增强翻切层的定位感。', 'The two extra magnets increase the pull as a slice settles.'] },
      { kind: 'driver', clear: true, color: 0x30bde6, print: 'mini-slotted',
        name: ['透明蓝柄一字螺丝刀', 'Clear blue flat-head screwdriver'],
        detail: ['用于调节上下层滑轨的弹力。', 'Adjusts the spring compression on the upper and lower tracks.'] },
      { kind: 'wrench', name: ['L 形扳手', 'L-shaped wrench'],
        detail: ['用于侧面的五档轴距调节器。', 'Fits the five-position travel adjuster on the side.'] },
    ],
    editions: {
      'uv-yellow': {
        sources: ['https://store.smartship.co.jp/product/estar-sq1-uv-yellow-top-stickerless/',
          'https://speedcubeshop.com/products/estar-square-1-magnetic-maglev-uv-coated'],
        items: [], evidence: 'partial', faceRatio: 1.62, imageRect: [.5, .5, .72],
      },
    },
  },
  'minx-xman-galaxy-v2': {
    print: 'GALAXY Megaminx V2', box: 'sleeve', aperture: 'pentagon', fingerHole: true,
    artwork: 'type', faceRatio: .913, base: 0x211f24, accent: 0xecebea,
    evidence: 'photos', items: galaxyParts,
    sources: [zii('XMD-Megaminx-Galaxy-V2'), zii('XMD-Megaminx-Galaxy-V2LM'),
      cubicle('x-man-galaxy-megaminx-v2-lm-sculpted')],
    editions: {
      lm: {
        print: 'GALAXY Megaminx V2 LM', aperture: undefined, faceRatio: 1.48, evidence: 'list',
        items: [...galaxyParts, { kind: 'magnet', name: ['备用磁铁', 'Spare magnet'] }],
      },
      l: { print: 'GALAXY Megaminx V2 L', aperture: undefined, faceRatio: 1.48 },
      // The plain stickerless box in the ZiiCube photos has a display flap.
      sculpted: { header: galaxyHeader },
      concave: { header: galaxyHeader },
      'm-concave-black': stickeredGalaxy(8910),
      'concave-black': stickeredGalaxy(5565),
      'concave-white': stickeredGalaxy(5564),
    },
  },
  'minx-aohun-wr': {
    print: 'AoHun WR M', box: 'lift', artwork: 'type', faceRatio: 1,
    base: 0xfdfdfa, accent: 0x174390, sources: [zii('MoYu-Megaminx-AoHun-WRM'), cubicle('moyu-aohun-wr-m-megaminx')],
    evidence: 'photos', items: [{ kind: 'card', name: ['选手卡', 'Player card'] }, guide,
      { kind: 'key', print: 'socket', color: 0xf78224, name: ['调节套筒', 'Adjustment socket'] }],
  },
  'minx-shengshou-yufeng': {
    print: '御风五魔方', box: 'flap', artwork: 'product', faceRatio: 1,
    base: 0x201f24, accent: 0xccccda, ink: 0xffffff, items: [guide], evidence: 'list',
    sources: [zii('SS-YuFeng-Megaminx'), 'https://colombiarubikstore.com.co/producto/shengshou-yufeng-megaminx/'],
  },
  'minx-gan-maglev': {
    print: 'GAN Megaminx MagLev', box: 'flap', artwork: 'product', faceRatio: 1, imageRect: [.5, .438, .542],
    base: 0x1f40b0, accent: 0xd2e5ff, ink: 0xffffff, evidence: 'list',
    items: [
      { kind: 'case', print: 'GAN BALL', hinge: 'flip', color: 0xfbfbf5, accent: 0x1851b4, name: ['GAN BALL 收纳盒', 'GAN BALL case'] },
      { kind: 'card', print: 'MEGAMINX M', color: 0x1742ab, name: ['身份卡', 'ID card'] },
      { kind: 'key', print: 'pin', color: 0xf4f3f1 },
      { ...manual, name: ['调试说明书', 'Tuning manual'] }, guide, { kind: 'bag', color: 0x16171c },
    ],
    sources: [gan('megaminx-maglev-minx-cube'), zii('GAN-Megaminx-V2'), 'https://rubik.bg/img/gan-megaminx-v2-maglev-booklet-en.pdf'],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/gancube-megaminx-maglev-manual.pdf?v=1787896927',
  },
  'minx-galaxy': {
    print: 'Galaxy Megaminx M', box: 'lift', artwork: 'product', faceRatio: 1,
    imageRect: [.5, .514, .79],
    base: 0x252538, accent: 0x673b92, ink: 0xfefefe,
    sources: [maru(2993), cubicle('diansheng-galaxy-megaminx-magnetic')], items: [guide], evidence: 'list',
  },
  'minx-dayan-pro-plus': {
    print: 'DaYan Megaminx Pro+ M', box: 'flap', artwork: 'product', faceRatio: 1,
    base: 0xf7f7f7, accent: 0xa22b2f, ink: 0x1d1d23,
    sources: [zii('DY-Megaminx-ProM-v2'), cubicle('dayan-megaminx-pro-maglev'), maru(3274)],
    items: [blackSet, dayanSlotted, guide], evidence: 'list',
    editions: {
      m: { sources: [maru(3273), zii('DY-Megaminx-ProM-v2')] },
      lm: { print: 'DaYan Megaminx Pro+ LM', sources: [maru(3388)] },
    },
  },
  'minx-yuhu-v3': {
    print: 'YuHu V3', box: 'flap', artwork: 'product', faceRatio: 1, imageRect: [.5, .457, .635],
    base: 0x4d9a87, accent: 0x43568c, ink: 0xf7fffe, evidence: 'list',
    items: [{ ...manual, name: ['调试说明书', 'Tuning manual'] }],
    sources: ['https://store.maru.tw/index.php?manufacturer_id=51&page=1&product_id=3311&route=product%2Fproduct',
      zii('YJ-Megaminx-YuHu-V3'), cubicle('yj-yuhu-megaminx-v3-maglev'), cubicle('yj-yuhu-megaminx-v3-magnetic')],
    editions: { m: { sources: [
      'https://store.maru.tw/index.php?manufacturer_id=51&page=1&product_id=3298&route=product%2Fproduct',
      zii('YJ-Megaminx-YuHu-V3'), cubicle('yj-yuhu-megaminx-v3-magnetic'),
    ] } },
  },
  'minx-vin-azure': {
    print: 'VIN-AZURE', box: 'lift', artwork: 'type', base: 0x131631, accent: 0x78cde3, ink: 0xd5fbff,
    mm: [117, 88, 83.5], evidence: 'list', items: vinParts,
    sources: [zii('Vin-Azure-Megaminx'), 'https://cuboss.com/shop/vin-cube-azure-megaminx-m/',
      'https://www.cubenationshop.com/product/vincube-azure-megaminx-lite-m-stickerless'],
    editions: { lite: { items: [...vinParts, blackSet] } },
  },
  'pyram-bell-v2': {
    print: 'BELL V2 M', box: 'drawer', artwork: 'type', faceRatio: 1.56,
    base: 0x19181d, accent: 0xc33635, ink: 0xfbfaf7,
    sources: [zii('XMD-Pyraminx-Bell-V2M'), cubicle('x-man-bell-magnetic-pyraminx-v2'),
      'https://cccstore.ru/blog/articles/obzor-piramidki-x-man-bell-v2-i-magnitnogo-kloka-ot-shengshou/'],
    evidence: 'photos', items: [bellDriver, magnets, manual, { kind: 'card', count: 3, print: 'XMD' }],
    editions: {
      sticker: {
        evidence: 'list', items: [bellDriver, magnets, { kind: 'card', print: 'XMD' }],
        sources: ['https://cubezz.com/goods.php?id=6256',
          'https://colombiarubikstore.com.co/producto/qiyi-x-man-bell-v2-pyraminx-magnetic-negro/'],
      },
    },
  },
  'pyram-gan': {
    print: 'GAN Pyraminx M', box: 'flap', artwork: 'type', faceRatio: 1,
    base: 0x00c332, accent: 0xffd01f, ink: 0xfdfcf5, evidence: 'photos',
    sources: [gan('pyraminx-m-minx-cube'), maru(2501), cubicle('gan-pyraminx-m-enhanced-uv-coated'),
      cubicle('gan-pyraminx-m-enhanced'), cubicle('gan-pyraminx-m-explorer'), cubicle('gan-pyraminx-m')],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN_Pyraminx_User_Manual.pdf?v=1788428862',
    items: [ges, guide],
    editions: {
      standard: { items: [guide], evidence: 'list', sources: [maru(2358), gan('pyraminx-m-minx-cube')] },
      'enhanced-uv': { evidence: 'list' },
      explorer: { base: 0xf3ede4, accent: 0x164778 },
    },
  },
  'pyram-weilong': {
    print: '威龙金字塔', box: 'lift', artwork: 'product', imageRect: [.49, .46, .67], faceRatio: 1.28,
    base: 0xfcfbfa, accent: 0x442974, evidence: 'photos',
    sources: [zii('Moyu-WeiLong-Pyraminx-Maglev'), 'https://speedcubeshop.com/products/moyu-weilong-pyraminx-magnetic-maglev'],
    items: [blueCarton, ...weilongTools, guide],
    editions: { m: { accent: 0x1c8ad4, items: [...weilongTools, guide] } },
  },
  'pyram-mgc-evo': {
    print: 'MGC EVO Pyraminx', box: 'lift', artwork: 'type', faceRatio: 1.19,
    base: 0x14405d, accent: 0x74c6b2, ink: 0xf0f0f6, evidence: 'list',
    sources: ['https://cubuzzle.com/collections/whats-new-1/products/yj-mgc-evo-pyramid-magnetic-speedcube',
      zii('YJ-MGC-Pyraminx'), 'https://www.youngjoecube.com/pyraminx/mgc-evo-pyramid-3x3',
      'https://store.maru.tw/index.php?manufacturer_id=51&page=4&product_id=2647&route=product%2Fproduct'],
    items: [{ kind: 'bag', print: 'MGC' }, { kind: 'driver', color: 0x419dc8, clear: true },
      guide, manual, { kind: 'card', print: 'MGC' }],
  },
  'pyram-yufeng': {
    print: '御风金字塔', box: 'flap', artwork: 'product', imageRect: [.46, .492, .774], faceRatio: 1,
    base: 0x183562, accent: 0x728fc6, ink: 0xf9fafb, evidence: 'list', items: [guide],
    sources: ['https://mall.iopenmall.tw/021433/index.php?action=product_detail&prod_no=P2143319324670',
      'https://thejokerhouse.com/es/pyraminx/2219-sengso-yufeng-maglev-pyraminx-ball-core-stickerless-6923039179285.html',
      cubicle('shengshou-yufeng-pyraminx')],
  },
  'pyram-solar-s': {
    print: "Solar's Pyraminx", box: 'flap', faceRatio: 1, artwork: 'type',
    base: 0xf8f8f7, accent: 0xe9bb31, ink: 0x1c1d22, evidence: 'photos',
    sources: [zii('DS-SolarS-Pyraminx'), 'http://www.dianshengtoys.com/products/show_141.html',
      cubicle('diansheng-solar-s-pyraminx-m')],
    items: [guide, manual, { kind: 'key', print: 'shaft', color: 0xbcc0c8 }],
  },
  'pyram-dayan-v3': {
    print: 'DaYan Pyraminx V3 M', box: 'lift', faceRatio: 1, artwork: 'type',
    base: 0xbd4334, accent: 0xa1c9b3, ink: 0xffffff, evidence: 'photos', items: [guide, manual],
    sources: [zii('DaYan-Pyraminx-V3M'), cubicle('dayan-pyraminx-v3-maglev-uv'), cubicle('dayan-pyraminx-v3-magnetic')],
  },
  'pyram-qiyi-pro': {
    print: '奇艺 M Pro 金字塔', box: 'case', clearShell: true, artwork: 'type', faceRatio: 1,
    base: 0xf1f2ef, accent: 0xd12127, evidence: 'list', items: [guide, manual],
    sources: [maru(3368), zii('QY-Pyraminx-M-Pro')],
    editions: { flagship: { sources: [maru(3281), zii('QY-Pyraminx-M-Pro')] } },
  },
  'skewb-gan': {
    print: 'GAN Skewb M', box: 'flap', artwork: 'type', faceRatio: 1,
    base: 0x1543ae, accent: 0x2bd5c1, ink: 0xf9f9fd, evidence: 'list',
    sources: [zii('GAN-Skewb-M'), gan('gan-skewb-m-magnetic-cube')],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/gancube-skewb-manual.pdf?v=1787896927',
    items: [
      { kind: 'case', clear: true, hinge: 'lift', name: ['GAN BOX V3 收纳盒', 'GAN BOX V3 case'] },
      { kind: 'bag', color: 0x123984 }, guide, manual,
      { kind: 'key', print: 'GES', color: 0x395da3, name: ['调试棒', 'Tuning rod'] },
      { kind: 'nut', print: 'GES', color: 0xf1f0ea, count: 6, name: ['GES 调节螺母', 'GES nut'] },
    ],
  },
  'skewb-wingy-v2': {
    print: 'WINGY V2 M', box: 'lift', artwork: 'type', faceRatio: 1,
    base: 0xf5f2ef, accent: 0xb3222b, ink: 0x757379, evidence: 'photos',
    sources: [zii('XMD-Skewb-Wingy-V2M'), cubicle('x-man-wingy-magnetic-skewb-v2')],
    items: [driver, guide, manual],
  },
  'skewb-weilong': {
    print: '威龙斜转', box: 'lift', artwork: 'type', faceRatio: 1.49,
    base: 0xfaf9f8, accent: 0x492381, evidence: 'photos',
    sources: [zii('Moyu-WeiLong-Skewb'), 'https://www.cubelelo.com/products/moyu-weilong-skewb-maglev'],
    items: [
      { kind: 'case', clear: true, hinge: 'lift', color: 0x4485d1 }, blueCarton, ...weilongTools, guide, manual,
    ],
  },
  'skewb-dayan-v2': {
    print: 'DaYan Skewb V2 M', box: 'lift', artwork: 'type', faceRatio: 1,
    base: 0x21387f, accent: 0xe2a3c8, ink: 0xffffff, evidence: 'photos', items: [guide, manual],
    sources: [zii('DaYan-Skewb-V2M'), cubicle('dayan-skewb-v2-magnetic-ball-core-maglev'),
      cubicle('dayan-skewb-v2-magnetic-ball-core')],
  },
};
