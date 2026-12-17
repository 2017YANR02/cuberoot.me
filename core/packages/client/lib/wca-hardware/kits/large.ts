import type { BoxSpec, KitCatalog, KitPart, KitSpec } from './types';

// The first URL is the link on the packing list. Keep each track and coating
// tied to its own retail evidence even where the loose parts are identical.
const zii = (path: string) => 'https://www.ziicube.com/' + path;
const maru = (id: number) => 'https://store.maru.tw/index.php?product_id=' + id + '&route=product%2Fproduct';
const whiteCloth: KitPart = { kind: 'cloth', color: 0xf3f3ef };
const greyPouch: KitPart = { kind: 'bag', color: 0xc8c6c9, accent: 0x242633 };
const card: KitPart = { kind: 'card', name: ['选手卡', 'Speedcuber card'] };
const light: KitPart = { kind: 'spring', count: 6, name: ['软弹簧', 'Light spring'], color: 0xd8e1eb };
const firm: KitPart = { kind: 'spring', count: 6, name: ['硬弹簧', 'Firm spring'], color: 0x9aa6b2 };
const spare: KitPart = { kind: 'spring', name: ['备用弹簧组', 'Spare spring set'] };

function moyu(
  print: string, mm: BoxSpec['mm'], base: number, accent: number, sources: string[],
  listings: Record<string, number>, withCase = false,
): KitSpec {
  // V4 packs a clear cube case alongside a smaller, navy accessory carton.
  const items: BoxSpec['items'] = [
    withCase ? { kind: 'box', color: 0x1b2664 } : { kind: 'box', color: 0x4785be, print: 'MoYu' },
    { kind: 'driver', print: 'stub', color: 0x255cc1 },
    { kind: 'guide', print: '六阶、七阶魔方教程' },
    {
      kind: 'card', count: 2, name: ['随盒卡片', 'Enclosed cards'],
      detail: [
        '开箱照片里能看到一张选手卡和另一张深色卡片。卡面为示意，数量和印刷可能随批次变化。',
        'The photos show a team card and a second dark card. The designs here are illustrative. Contents vary by batch.',
      ],
    },
  ];
  if (withCase) items.unshift({ kind: 'case', clear: true, hinge: 'lift' });
  return {
    box: 'lift', mm, print, base, accent, ink: 0xf5fbff, artwork: 'type', items, evidence: 'photos', sources,
    editions: Object.fromEntries(Object.entries(listings).map(([id, page]) => [
      id, { sources: [maru(page), ...sources] },
    ])),
  };
}

function mgc(order: 5 | 6 | 7, accent: number, page: string, photo: string): KitSpec {
  // YJ lists the six washers separately only for the MGC 5.
  const items: BoxSpec['items'] = [
    { kind: 'box', color: 0x202128, print: 'YJ' },
    { kind: 'driver', color: 0xe24439 }, firm, light,
    { kind: 'magnet', name: ['备用磁铁', 'Spare magnet'], count: 8 },
  ];
  if (order === 5) items.push({ kind: 'washer', count: 6 });
  items.push('guide');
  return {
    box: 'lift', mm: [128, 87, 87], print: 'MGC ' + order, artwork: 'type',
    base: 0xf5f5f3, accent, ink: order === 5 ? 0x161719 : 0x17223d, evidence: 'list', items,
    sources: [
      'https://www.youngjoecube.com/' + page,
      'https://c14.hongcdn.com/uploads-yj/' + photo + '-!j.webp',
      zii('YJ-MGC-' + String(order).repeat(3)),
    ],
  };
}

const vin = [zii('Vin-555'), 'https://www.thecubeology.com/products/vincube-5x5-m'];
const nezha = [
  maru(2610),
  'https://speedcubeshop.com/a/blog/dayan-nezha-5x5-speed-cube',
];
const xman = {
  box: 'drawer', base: 0xf8f7f3, ink: 0xa68d46, artwork: 'type', evidence: 'list',
} as const;

export const largeKits: KitCatalog = {
  '555-solar-s5m-plus': {
    box: 'lift', mm: [113, 93, 67], print: "Solar'S 5M", artwork: 'type',
    base: 0xfffcf7, accent: 0xe8a53f, ink: 0x252334,
    items: [
      { kind: 'stand', color: 0x2e49bd }, { kind: 'driver', print: 'short', color: 0x212124 }, 'guide',
    ],
    evidence: 'photos', sources: [zii('DS-SolarS-555'), maru(3098)],
  },
  '555-vin': {
    box: 'sleeve', mm: [118, 85, 78], print: 'VIN CUBE 5×5', artwork: 'type',
    base: 0x382370, accent: 0x60d8b4, ink: 0xffffff,
    items: [
      { kind: 'bag', color: 0x16161b, accent: 0xba232b, print: 'VIN' },
      { kind: 'driver', color: 0x232329, name: ['挂扣式调节起子', 'Keychain screwdriver'] }, 'guide',
    ],
    evidence: 'photos', sources: ['https://www.thecubicle.com/products/vin-cube-5x5-ball-core', maru(3158), ...vin],
    editions: {
      uv: { sources: [
        'https://www.thecubicle.com/products/vin-cube-5x5-ball-core-uv', maru(3159), ...vin,
        'https://cubixrube.in/products/vin-cube-5x5-ball-core-uv',
      ] },
    },
  },
  '555-aochuang-v6': moyu('傲创 V6', [97, 71, 66], 0x122154, 0x51deee, [
    zii('image/cube/MoYu/555-AoChuang-V6/MY-555-AoChuang-V6-02.jpg'),
    'https://www.moyucube.com/Advanced-Series-Level-4-7/AoChuang-V6-5x5-Cube.html', zii('MY-555-AoChuang-V6'),
  ], { 'triple-uv': 2960, 'dual-uv': 2959, 'single-uv': 2958, single: 2957 }),
  '555-gan562-m': {
    box: 'lift', mm: [121, 81, 75], print: 'GAN562 M',
    base: 0x060d1d, accent: 0x56c6e0, ink: 0xf9fdff, artwork: 'product', imageRect: [.5, .45, .74],
    items: [
      { kind: 'case', name: ['GAN 魔方盒 v13', 'GAN Box v13'], hinge: 'flip', color: 0xf8f8f6 },
      'guide', { kind: 'driver', color: 0x1c1e23 }, { kind: 'bag', color: 0x0a245e, accent: 0x2866cb },
      { kind: 'card', name: ['GAN 身份卡', 'GAN identity card'], color: 0x173a76 },
    ],
    evidence: 'list', sources: [
      'https://www.gancube.com/products/gan562-m-5x5-speed-cube',
      zii('image/cube/Gan/562M/GAN-562M-31.jpg'), zii('GAN-562M'),
    ],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN_562_M_User_Manual.pdf?v=1788771321',
  },
  '555-hong': {
    ...xman, mm: [95, 73, 70], print: '鸿', accent: 0x75d677,
    items: [
      'guide', { kind: 'card', name: ['设计介绍卡', 'Design card'] },
      whiteCloth, { kind: 'driver', color: 0x235dc9 },
    ],
    sources: [
      zii('image/cube/QiYi/555-Hong/XMD-555-Hong-29.jpg'),
      'https://rubik.bg/img/qiyi-xmd-hong-booklet-en.pdf', zii('XMD-555-Hong'), maru(2836),
    ],
  },
  '555-nezha': {
    box: 'lift', faceRatio: 1.32, print: '哪吒 5M', artwork: 'type',
    base: 0xf9f8f5, accent: 0xe7a692, ink: 0xa86354,
    items: [
      { kind: 'case', hinge: 'split', clear: true }, { ...greyPouch, accent: 0x008ccc },
      { kind: 'driver', color: 0x40c3fa }, spare,
    ],
    evidence: 'photos', sources: nezha,
    editions: {
      medium: { sources: [...nezha, 'https://strefa-kostek.pl/en/dayan-nezha-5m-5x5-medium-magnetic-5707.html'] },
      strong: { sources: [...nezha, 'https://strefa-kostek.pl/en/dayan-nezha-5m-5x5-strong-magnetic-5706.html'] },
    },
    note: [
      '外盒比例按实物图估算。不同来源对备用弹簧的软硬说法不一。',
      'Box proportions are estimated from photos. Sources disagree about the stiffness of the spare springs.',
    ],
  },
  '555-yufeng': {
    box: 'lift', mm: [141, 91, 76], print: '御风 5', artwork: 'type',
    base: 0xf9f9f7, accent: 0x259347, ink: 0x205a34,
    items: [
      { kind: 'driver', color: 0x22303c }, 'guide', spare,
      { kind: 'screw', name: ['备用螺丝组', 'Spare screw set'] },
      { kind: 'washer', name: ['备用垫片组', 'Spare washer set'] },
    ],
    evidence: 'photos', sources: [zii('SS-YuFeng-555'), maru(2675)],
  },
  '555-mgc5': mgc(5, 0x00b7b5, '5x5x5/mgc-series-level-5', '2410/24100810334222869'),
  '666-aoshi-v4': moyu('傲世 V4', [106, 76, 71], 0x1c2a70, 0x79caff, [
    zii('image/cube/MoYu/666-AoShi-V4/MY-666-AoShi-V4-02.jpg'),
    'https://www.moyucube.com/Advanced-Series-Level-4-7/MoYu-Culture-Aoshi-V4.html',
    zii('MY-666-AoShi-V4'), 'https://cubuzzle.com/products/moyu-aoshi-v4-6x6-triple-track-m-magnetic-speedcube-stickerless-cube',
  ], { 'triple-uv': 3247, triple: 3188, dual: 3187, single: 3186 }, true),
  '666-shadow-v3': {
    ...xman, mm: [103, 73, 68], print: '影 V3', accent: 0xbad2ed,
    items: [
      { kind: 'box', color: 0xf9f8f4 }, greyPouch, whiteCloth, 'guide', card, { kind: 'spring', count: 6 },
    ],
    sources: [
      'https://www.davidcube.com/wp-content/uploads/2026/11/xmdyingv3_10.jpg',
      'https://www.davidcube.com/product/x-man-design-xmd-shadow-ying-v3-cube-6x6/', maru(3147),
    ],
  },
  '666-mgc6': mgc(6, 0xb62448, '6x6x6/mgc-6x6', '2412/24121703120103352'),
  '777-aofu-v5': moyu('傲赋 V5', [99, 73, 68], 0x1d2470, 0x96cfff, [
    zii('image/cube/MoYu/777-AoFu-V5/MY-777-AoFu-V5-02.jpg'),
    'https://www.moyucube.com/Advanced-Series-Level-4-7/MoYu-AoFu-V5.html', zii('MY-777-AoFu-V5'),
  ], { 'triple-uv': 3248, triple: 3162, dual: 3161, single: 3160 }),
  '777-spark-v2': {
    ...xman, mm: [104, 74, 69], print: '烨 V2', accent: 0xff635b,
    items: [greyPouch, whiteCloth, 'guide', card, light, { ...firm, color: 0x395f93 }],
    sources: [zii('image/cube/QiYi/XMD-777-Spark-V2/XMD-777-Spark-V2-59.jpg'), zii('XMD-777-Spark-V2')],
  },
  '777-mgc7': mgc(7, 0x42648b, '7x7x7/mgc-series-level-7', '2410/24100811043595210'),
};
