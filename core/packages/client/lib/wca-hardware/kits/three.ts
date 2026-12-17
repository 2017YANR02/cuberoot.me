import type { KitCatalog, KitPart } from './types';

const moyuCase: KitPart = {
  kind: 'case', color: 0xf9f9fb, clear: true, hinge: 'lift',
  name: ['透明盖收纳盒', 'Clear-lid case'],
};
const athleteCards: KitPart = { kind: 'card', count: 2, name: ['选手卡', 'Team cards'], color: 0x141827 };
const moyuKey: KitPart = { kind: 'key', clear: true, name: ['调节工具', 'Adjustment key'] };
const solution: KitPart = { kind: 'guide', name: ['还原教程', 'Solving guide'] };

const ganBag: KitPart = { kind: 'bag', color: 0x123d87, print: 'GAN' };
const ganCase: KitPart = { kind: 'case', color: 0xffffff, hinge: 'flip', print: 'GAN17 BOX' };
const ganOpener: KitPart = { kind: 'opener', hinge: 'lift', color: 0xffffff, name: ['起盖器', 'Cap opener'] };
const ganTool: KitPart = { kind: 'tool', color: 0xffffff, name: ['调节工具', 'Tuning tool'] };
const ganRods: KitPart[] = [
  { kind: 'rod', count: 8, color: 0x25c8ea, name: ['蓝色弱磁棒', 'Blue rods, weak'] },
  { kind: 'rod', count: 8, color: 0x00ce91, name: ['绿色强磁棒', 'Green rods, strong'] },
];
const ganPod: KitPart = { kind: 'charger', clear: false, color: 0xfcfcfc, hinge: 'flip', name: ['GAN 储电盒', 'GAN Power GanPod'] };
const typeC: KitPart = { kind: 'cable', color: 0xffffff, name: ['USB-C 充电线', 'USB-C charging cable'] };
const idCard: KitPart = { kind: 'card', name: ['身份卡', 'ID card'] };

const maru = (id: number) => `https://store.maru.tw/index.php?route=product/product&product_id=${id}`;
const zii = (slug: string) => `https://www.ziicube.com/${slug}`;
const aolong = (version: string) => `https://maplecubeshop.com/product/moyu-aolong-v6-3x3-${version}/`;
const cfop: KitPart = { kind: 'guide', name: ['三阶 CFOP 教程', '3×3 CFOP guide'], print: 'CFOP' };
const designer: KitPart = { kind: 'card', name: ['设计师卡', 'Designer card'] };
const accessory: KitPart = { kind: 'box', color: 0xf7f7f7, print: 'ACCESSORY', name: ['配件盒', 'Accessory box'] };
const wandGuide: KitPart = { kind: 'manual', name: ['魔方手杖说明书', 'Cube Wand manual'] };
const wand: KitPart = { ...moyuKey, name: ['魔方手杖', 'Cube Wand'] };
const flipCase: KitPart = { kind: 'case', hinge: 'flip', color: 0xfffdf8, name: ['翻盖收纳盒', 'Flip-top case'] };
const promotional: KitPart = { kind: 'card', name: ['选手收藏卡', 'Player collectible card'] };
const huamengItems: KitPart[] = [
  flipCase, { ...accessory, print: 'HUAMENG' }, cfop, { ...promotional, name: ['杜宇生宣传卡', 'Du Yusheng promo card'] },
  { kind: 'key', color: 0xb4c9f2, name: ['魔方火炬', 'Cube Torch'] },
  { kind: 'manual', name: ['魔方火炬说明书', 'Cube Torch manual'] },
];

const redGift = { artwork: 'type' as const, base: 0x961823, accent: 0xd09c48, ink: 0xffd987 };
const moyuCharger: KitPart = {
  kind: 'charger', color: 0xf9f8f5, accent: 0xff7625, clear: true, hinge: 'flip', name: ['翻盖充电盒', 'Flip-top charging case'],
};
const blueCharger: KitPart = { ...moyuCharger, accent: 0x7eacf8 };
const aiGuide: KitPart = { kind: 'manual', name: ['智能魔方说明书', 'Smart cube manual'] };
const springKit: KitPart[] = [
  { kind: 'spring', count: 6, color: 0xbcbec4 },
  { kind: 'cap', count: 6, color: 0xa6c7f4, name: ['弹力帽', 'Elasticity caps'] },
  { kind: 'holder', count: 6, color: 0xf5f3e9, name: ['弹簧仓', 'Spring chambers'] },
];
const moyuInvitation: KitPart = { kind: 'card', name: ['邀请卡', 'Invitation card'] };
const anniversary19: KitPart = { kind: 'card', name: ['19 周年纪念卡', '19th anniversary card'], color: redGift.base, print: '19' };
const anniversary18: KitPart = { kind: 'card', name: ['18 周年纪念卡', '18th anniversary card'], color: redGift.base, print: '18' };
const superAoLongItems: KitPart[] = [
  { kind: 'box', print: 'mailer', name: ['原厂寄件箱', 'Factory mailing box'] },
  { kind: 'bag', print: 'tote', name: ['手提袋', 'Tote bag'] },
  accessory, wand, wandGuide, cfop, designer,
  { ...promotional, detail: ['随机附一张。', 'One random player card.'] }, ...springKit,
];
const superAoLong = zii('MY-333-Super-AoLong');
const superAoLongAI = zii('MY-333-Super-AoLong-Ai');
const superWeilongManual = 'https://rubik.bg/img/moyu-super-weiLong-v2-20m-ball-core-uv-booklet-en.pdf';
// Manufacturer booklet, p. 20. Only the magnetic suspension kits have
// extra sets of springs. The spring edition ships with its springs fitted.
const superWeiLongItems: KitPart[] = [
  flipCase, { ...accessory, color: 0x233d87, print: 'MOYU' }, wand, wandGuide, cfop, designer, promotional,
];
const smartV11 = zii('WeiLong-11-Ai');

const tuneManual: KitPart = { kind: 'manual', name: ['调节说明书', 'Adjustment manual'] };
const flatDriver: KitPart = { kind: 'driver', name: ['一字螺丝刀', 'Flat-head screwdriver'] };
const mfgParts = (compact: boolean): KitPart[] => {
  const blue = compact ? 0x354796 : 0x319ec5;
  return [
    { kind: 'case', print: 'G3 Magic Box', hinge: 'flip', color: 0xf1e4c9, accent: 0xffb337 },
    { kind: 'strap', print: 'lanyard', color: 0x183780, name: ['收纳盒挂绳', 'Case lanyard'] },
    { kind: 'box', print: 'magnets', hinge: 'flip', clear: true, count: 2, name: ['磁力配件盒', 'Magnet trays'] },
    { kind: 'rod', count: 8, color: 0x34aa7b, name: ['绿色角块磁棒', 'Green corner rods'] },
    { kind: 'rod', count: 8, color: blue, name: ['蓝色角块磁棒', 'Blue corner rods'] },
    { kind: 'foot', count: 12, color: 0x34aa7b, name: ['绿色棱脚', 'Green edge feet'] },
    { kind: 'foot', count: 12, color: blue, name: ['蓝色棱脚', 'Blue edge feet'] },
    { kind: 'key', color: 0xf5f6f7, name: ['磁吸调节手柄', 'Magnetic tuning handle'],
      detail: ['一端是六角套筒，另一端是一字起子。', 'Hex socket on one end, flat-head driver on the other.'] },
    idCard, tuneManual,
  ];
};
const mfgUV = 'https://www.qiyitoys.net/sys-nd/101.html';
const mfgMatte = 'https://qiyitoys.net/sys-pd/293.html';
const xGuides: KitPart[] = [
  { kind: 'guide', name: ['入门教程', 'Beginner tutorial'] },
  { kind: 'guide', name: ['桥式入门教程', 'Roux beginner tutorial'], print: 'Roux' },
  { kind: 'guide', name: ['公式表', 'Algorithm sheet'], print: 'CFOP' },
];
const xDriver: KitPart = { kind: 'driver', color: 0xbe2226, clear: true, name: ['调节螺丝刀', 'Adjustment screwdriver'] };
const x5Items: KitPart[] = [
  { kind: 'case', color: 0xfffdf7, hinge: 'split', print: 'X-BOX', name: ['X-BOX 收纳盒', 'X-BOX case'] },
  { kind: 'bag', color: 0xfffdf9 }, designer, xDriver, { kind: 'cloth', color: 0xf8f7f7 }, tuneManual, ...xGuides,
];
const x4Official = 'https://www.qiyitoys.net/sys-pd/230.html';
const powerCase: KitPart = { kind: 'case', print: 'charging', hinge: 'lift', clear: true, color: 0xfdfcf9,
  name: ['蓄电盒', 'Power case'], detail: ['内置电池，可随身给魔方充电。', 'The built-in battery charges your cube on the go.'] };
const phoneStand: KitPart = { kind: 'stand', print: 'phone', name: ['手机支架', 'Phone stand'] };
const x4Items: KitPart[] = [
  designer, typeC, phoneStand, xDriver, { kind: 'cap', color: 0xffffff, name: ['无充电孔中心盖', 'Port-free center cap'] },
  aiGuide, ...xGuides,
];

const redFeet: KitPart = { kind: 'foot', color: 0xec4822, clear: true, count: 12, name: ['无磁替换棱脚', 'Non-magnetic edge feet'] };
const yjDriver: KitPart = { kind: 'driver', clear: true, color: 0xcacece };
const metaBox = zii('YJ-333-META3');
const metaItems: KitPart[] = [
  { kind: 'bag', color: 0x1a3485, print: 'YJ' }, yjDriver, cfop, tuneManual,
];
const betaBox = zii('MGC-333-Beta');
const yjBox: KitPart = { ...accessory, print: 'YJ' };
const betaBook: KitPart = { kind: 'manual', name: ['MGC3 Beta 调试说明书', 'MGC3 Beta tuning guide'] };
const betaItems: KitPart[] = [yjDriver, betaBook, solution];
const beta20 = {
  print: 'MGC3 Beta 20th', items: betaItems, sources: [betaBox, maru(3072)],
};
const zhanChi = zii('DaYan-333-ZhanChi-V5');
const zhanChiItems: KitPart[] = [
  { kind: 'case', hinge: 'lift', color: 0xec6827, clear: true }, { kind: 'bag', color: 0x96c2cc },
  { kind: 'key', color: 0xcd1717, clear: true }, tuneManual, solution,
];
const guHongKit = (sku: number, accent: number) => ({ sources: [maru(sku)], accent });

const vinJapan = 'https://www.cubing.jp/p/m023yn/VinCube-3x3x3-Nova-Maglev-Core-Magnet-UV-Coated-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9';
const vinItems: KitPart[] = [
  { kind: 'bag', color: 0x181821, accent: 0xd42a2e, print: 'VIN' }, { kind: 'card', name: ['收藏卡', 'Collector card'] },
  { kind: 'key', color: 0xc82823, name: ['迷你火箭调节工具', 'Mini Rocket tool'],
    detail: ['用于调节角块配重，红色或黑色随机随附。', 'Adjusts the corner weights. Supplied in red or black at random.'] },
  { kind: 'tool', clear: true, name: ['辅助调节工具', 'Auxiliary adjustment tool'] }, solution, tuneManual,
];
const vinCase: KitPart = { kind: 'case', color: 0x17171a, accent: 0xd83937, hinge: 'flip', print: 'VIN' };
const huanglongSource = (finish: 'vt' | 'uv') => [
  `https://www.666toy.com/yuxin-huanglong-1524${finish}-maglev-3x3-magic-cube-flagship-cube-product/`,
  zii('HuangLong-333-V2'), maru(2998),
];
const ms3rSources = (uv: boolean, black: boolean) => [
  maru(uv ? 2790 : 2789),
  'https://www.cubemania.cz/p/kostka-3x3x3-diansheng-ms3r',
  black
    ? `https://mastercubestore.dk/3x3-cubes/${uv ? '2309' : '2307'}-diansheng-ms3r-3x3-m-stickerless-${uv ? 'uv-coated-' : ''}black-core-6954256108536.html`
    : 'https://cccstore.ru/product/diansheng-3x3x3-ms3r-uv-coated/',
];

export const threeKits: KitCatalog = {
  '333-ms3r': {
    print: 'MS3R', box: 'book', artwork: 'mark', faceRatio: 1, base: 0x18151e, accent: 0xb1cd47, ink: 0xf3eadd, evidence: 'list',
    sources: ms3rSources(false, false),
    items: [
      { ...flipCase, color: 0xfdfbf4, accent: 0xe72d2d },
      { kind: 'stand', clear: true, color: 0x175bbb, name: ['透明蓝支架', 'Blue display stand'] }, solution,
    ],
    note: ['蓝色支架收在翻盖盒里。中心件可徒手调节。', 'The blue stand fits inside the case. Adjust the centers by hand.'],
    editions: {
      uv: { sources: ms3rSources(true, false) },
      'gloss-black': { sources: ms3rSources(false, true) },
      'uv-black': { sources: ms3rSources(true, true) },
    },
  },
  '333-longlin': {
    print: 'LongLin', box: 'sleeve', artwork: 'mark', base: 0xf7f7f7, accent: 0x161719, ink: 0x8e3922, evidence: 'list',
    mm: [141, 79, 93], sources: [maru(3456), zii('SS-LongLin-333'),
      'https://www.cubing.jp/p/47byk2/SengSo-LongLin-3x3x3-20M-Ball-Core-MagLev-UV-Coated-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9'],
    items: [{ kind: 'case', color: 0xf9f9fa, clear: true, hinge: 'lift' }, 'stand', solution, tuneManual],
    note: ['还原教程与调节说明分成两份。', 'Solving and adjustment are covered in separate guides.'],
  },
  '333-waverider-v2': {
    print: 'WaveRider V2', box: 'lift', artwork: 'product', imageRect: [.5, .44, .737], base: 0x212438, accent: 0x5ba3c5, ink: 0xf8fbff, evidence: 'list',
    mm: [120, 90, 69], sources: ['https://www.cubing.jp/p/s3gzn8/HaiTun-WaveRider-V2-3x3x3-Flagship',
      'https://speedcubeshop.com/products/waverider-v2-3x3-flagship-magnetic-20-magnet-ball-core'],
    items: [
      { kind: 'case', clear: true, hinge: 'lift', color: 0xf7f7f7, name: ['二阶、三阶通用收纳盒', '2×2 and 3×3 case'] },
      { kind: 'stand', color: 0x58c8fa }, { kind: 'key', color: 0x9356cf, name: ['海豚调节钥匙', 'HaiTun adjustment key'] },
      { kind: 'cloth', color: 0xf9f9f9 }, idCard, 'manual', solution,
    ],
  },
  '333-vin3': {
    print: 'VIN3 Nova', box: 'lift', artwork: 'type', base: 0x141239, accent: 0x5659c6, ink: 0xf3f7fd, evidence: 'list',
    mm: [117, 88, 67], sources: [vinJapan, maru(3297), zii('Vin-333')], items: [vinCase, ...vinItems],
    editions: {
      racer: {
        print: 'VIN3 Racer', sources: [vinJapan, maru(3332)],
        items: [{ ...vinCase, color: 0xdc2a32, accent: 0x15161b }, ...vinItems],
      },
      lite: { print: 'VIN3 Lite', sources: [vinJapan, maru(3331)], items: vinItems },
    },
  },
  '333-huanglong-v2': {
    print: 'HuangLong V2', box: 'lift', artwork: 'structure', imageRect: [.5, .48, .724], base: 0x22448f, accent: 0x688aca, ink: 0xf9f9fb, evidence: 'photos',
    mm: [110, 71, 71], sources: huanglongSource('vt'),
    items: [
      { kind: 'stand', color: 0x151822 }, { kind: 'key', color: 0xfad231, clear: true }, solution,
      { kind: 'bag', color: 0xf5d83f, print: 'YUXIN' }, tuneManual, { kind: 'card', name: ['产品卡', 'Product card'] },
    ],
    editions: { uv: { sources: huanglongSource('uv') } },
  },
  '333-meta3': {
    print: 'META3', box: 'lift', artwork: 'type', base: 0x18161c, accent: 0x97bde1, ink: 0xe9ca78, evidence: 'list',
    mm: [90, 66, 68], sources: [metaBox, maru(3174)], items: [...metaItems, redFeet],
    editions: {
      core: { accent: 0xc4a163, sources: [metaBox, maru(3173)], items: metaItems },
      wing: { accent: 0xb4b5b9, sources: [metaBox, maru(3172)], items: metaItems },
    },
  },
  '333-mgc3-beta': {
    print: 'MGC Beta', box: 'lift', artwork: 'type', base: 0x414598, accent: 0x62c1be, ink: 0xf7f0fc, evidence: 'photos',
    mm: [91, 66, 68], sources: [maru(3071), betaBox, 'https://www.thecubicle.com/products/yj-mgc3-beta-8-magnet-ball-core-uv-coated-maglev'],
    manual: 'https://rubik.bg/img/yj-mgc-beta-3x3-booklet-en.pdf', items: [yjBox, ...betaItems, redFeet],
    editions: {
      core: { sources: [maru(3070), betaBox] },
      magnetic: { items: [yjBox, yjDriver, solution], evidence: 'list', sources: [maru(3102), betaBox] },
      sakura: { ...beta20, accent: 0xf29f9a },
      lime: { ...beta20, accent: 0x7abf58, base: 0xf2f3e9, ink: 0x33683c },
      aero: {
        print: 'MGC Beta Aero', evidence: 'list',
        items: [yjBox, solution, tuneManual, { kind: 'tool', clear: true, color: 0xe4e9eb, name: ['调节工具', 'Adjustment tool'] }],
        manual: undefined, mm: undefined, faceRatio: 1.39,
        sources: [maru(3433), 'https://globalcube.store/product/yongjun-cube-mgc-beta-3x3x3-cloud-feel-version-magnetic-cube/',
          'https://www.thecubicle.com/products/yj-mgc3-beta-3x3-aero-maglev-uv',
          'https://speedcubeshop.com/products/yj-mgc-beta-3x3-aero-magnetic-maglev'],
        note: ['云感版的透明调节工具用于调节轴距和弹力。', 'Use the clear Aero tool to adjust travel and compression.'],
      },
    },
  },
  '333-guhong-pro-plus': {
    print: 'GuHong Pro+', box: 'lift', artwork: 'type', faceRatio: 1, base: 0xf6f5f3, accent: 0x407faf, ink: 0x9e0d16, evidence: 'list',
    sources: [maru(3197)], items: [solution, { ...flatDriver, color: 0x58ade8 }],
    editions: {
      '54-maglev': guHongKit(3200, 0x407faf),
      '55-spring': guHongKit(3198, 0xca6141), '55-maglev': guHongKit(3201, 0xca6141),
      '56-spring': guHongKit(3199, 0x489c56), '56-maglev': guHongKit(3202, 0x489c56),
    },
  },
  '333-zhanchi-v5': {
    print: 'ZhanChi V5', box: 'lift', artwork: 'type', base: 0x9684c4, accent: 0x7bd6d5, ink: 0xffffff, evidence: 'list',
    mm: [113, 78, 74], sources: [zhanChi, maru(3019)], manual: 'https://rubik.bg/img/dayan-zhanchi-v5-m-booklet-en.pdf',
    items: [...zhanChiItems,
      { kind: 'ring', count: 6, color: 0xf8f7f5, name: ['白色无磁盖轴件', 'White non-magnetic cap inserts'] },
      { kind: 'ring', count: 6, color: 0x79d6aa, name: ['绿色弱磁盖轴件', 'Green weak cap inserts'] },
      { kind: 'ring', count: 6, color: 0xf2a34f, name: ['橙色强磁盖轴件', 'Orange strong cap inserts'] },
    ],
    editions: {
      fancy: { sources: [zhanChi, maru(3018)], items: zhanChiItems },
      standard: { sources: [zhanChi, maru(3017)], items: zhanChiItems },
    },
  },
  '333-mfg-g3': {
    print: 'MFG G3', box: 'lift', artwork: 'type', base: 0x101525, accent: 0x345aca, ink: 0xfbe3b7, evidence: 'list',
    mm: [134, 87, 78], sources: [mfgUV, zii('QY-MFG-G3')], items: mfgParts(false),
    note: ['大、小球轴版的磁力配件不能混用。', 'Core-Large and Core-Compact take different magnetic parts.'],
    editions: {
      small: { accent: 0x2daa75, items: mfgParts(true), sources: [mfgUV, maru(3462)] },
      'large-frosted': { sources: [mfgMatte, maru(3452)] },
      'small-frosted': { accent: 0x2daa75, items: mfgParts(true), sources: [mfgMatte, maru(3453)] },
    },
  },
  '333-tornado-v5': {
    print: 'Tornado V5', box: 'lift', artwork: 'type', base: 0x122133, accent: 0xe88d39, ink: 0xe5f3ff, evidence: 'list',
    mm: [116.7, 70.7, 66.1], sources: [zii('XMD-333-Tornado-V5')], items: x5Items,
    note: ['X-BOX 的两片顶盖向左右打开。', 'The two halves of the X-BOX lid open to either side.'],
    editions: {
      'pioneer-black': {
        sources: [maru(3396), zii('XMD-333-Tornado-V5')],
        items: [...x5Items, { kind: 'cap', color: 0xffffff, name: ['白色中心盖', 'White center cap'] }],
      },
    },
  },
  '333-tornado-v4-ai': {
    print: 'Tornado V4 AI', box: 'lift', artwork: 'mark', base: 0x102e36, accent: 0xd9b965, ink: 0xf4efdf, evidence: 'list',
    mm: [171, 89, 82], sources: [x4Official, 'https://www.thecubicle.com/products/x-man-tornado-v4-ai-3x3-uv-with-charging-case'],
    items: [powerCase, ...x4Items],
    note: ['QY31005 先锋版配蓄电盒。', 'QY31005 Pioneer includes a power case.'],
    editions: {
      'uv-dock': {
        sources: [x4Official, 'https://www.thecubicle.com/products/x-man-tornado-v4-ai-3x3-uv-with-charging-base'],
        items: [{ kind: 'charger', color: 0xfafafa, name: ['充电座', 'Charging dock'] }, ...x4Items],
        note: ['QY31004 旗舰版使用外接电源的充电座。', 'The QY31004 Flagship dock needs external power.'],
      },
      zephyr: {
        presentation: 'side-by-side',
        print: 'Tornado V4 AI Zephyr', box: 'window', artwork: 'type', base: 0x133f89, accent: 0x3eb179, ink: 0xf3f7ed, mm: [320, 300, 110],
        sources: [maru(3337), zii('QY-3x3-Tornado-AI-Limited')],
        items: [
          { ...powerCase, color: 0xfff9ea, accent: 0xe8cd76 }, { ...accessory, color: 0x17458b, print: 'ZEPHYR' },
          { kind: 'bag', color: 0x1d64ae }, designer, aiGuide, ...xGuides, { ...flatDriver, color: 0xb61f2c },
          { kind: 'strap', print: 'band', color: 0x2853a0, accent: 0x4ab73c, name: ['手环', 'Wristband'] },
          { kind: 'base', print: 'crystal', clear: true, name: ['透明立方', 'Clear display cube'] },
          { kind: 'pin', print: 'badge', color: 0x21314c, name: ['胸章', 'Badge'] },
          { kind: 'ring', print: 'keychain', color: 0x8fc9ce, name: ['钥匙圈', 'Key ring'] },
          typeC, { ...phoneStand, color: 0x235327, clear: true }, { kind: 'stickers', print: 'Fenghua' },
        ],
        note: ['透明立方是独立摆件，手机支架可折叠。', 'The clear cube is a separate display piece. The phone stand folds.'],
      },
    },
  },
  '333-super-aolong': {
    print: 'Super AoLong', box: 'lift', artwork: 'structure', imageRect: [.5, .396, .877], base: 0xf8f7f3, accent: 0xad1e29, ink: 0x743127, evidence: 'list',
    mm: [100, 143, 115], sources: [superAoLong, maru(3238)], items: [flipCase, ...superAoLongItems],
    note: ['盒内另有六套弹簧组件，可替换磁悬浮结构。', 'Six spring assemblies let you switch from MagLev to springs.'],
    editions: {
      matte: { sources: [superAoLong, maru(3237)] },
      '19th': { ...redGift, sources: [superAoLong, maru(3398)], evidence: 'photos',
        items: [flipCase, ...superAoLongItems, anniversary19] },
    },
  },
  '333-super-aolong-ai': {
    print: 'Super AoLong AI', box: 'lift', artwork: 'structure', imageRect: [.5, .409, .907], base: 0xf8f7f3, accent: 0xac2028, ink: 0x6e3029, evidence: 'list',
    mm: [99, 177, 112], sources: [superAoLongAI, superAoLong, maru(3239)],
    items: [moyuCharger, moyuCase, ...superAoLongItems, aiGuide, moyuInvitation],
    note: ['橙色内衬的是充电盒，使用时需要接电。透明盖收纳盒单独随附。',
      'Plug in the orange-lined case to charge. A separate clear-lid case is included.'],
    editions: {
      '19th': { ...redGift, sources: [superAoLongAI, superAoLong, maru(3399)], evidence: 'photos',
        items: [moyuCharger, moyuCase, ...superAoLongItems, aiGuide, anniversary19] },
    },
  },
  '333-super-weilong-v2': {
    print: 'Super WeiLong V2', box: 'lift', artwork: 'structure', imageRect: [.5, .398, .672],
    base: 0x102c76, accent: 0x70b8ff, ink: 0xffffff, evidence: 'list',
    mm: [150, 102, 106], manual: superWeilongManual, sources: [maru(3053), zii('Super-WeiLong-V2'), superWeilongManual + '#page=20'],
    items: [...superWeiLongItems, ...springKit],
    editions: {
      spring: {
        sources: [maru(3114), superWeilongManual + '#page=20'], items: superWeiLongItems,
        note: ['弹簧已装在魔方中。', 'The springs are already fitted.'],
      },
      '18th': { ...redGift, evidence: 'photos', sources: [zii('Super-WeiLong-V2')],
        items: [flipCase, accessory, wand, solution, designer, anniversary18, ...springKit] },
    },
  },
  '333-super-weilong-v2-ai': {
    print: 'Super WeiLong V2 AI', box: 'lift', base: 0x13397b, accent: 0x73c8fb, ink: 0xffffff, evidence: 'photos',
    mm: [150, 102, 106], manual: superWeilongManual, sources: [zii('Super-WeiLong-V2-Ai'), superWeilongManual],
    items: [blueCharger, { ...accessory, color: 0x233d87, print: 'MOYU' }, wand, aiGuide, cfop, designer, promotional,
      { ...moyuInvitation, name: ['WCU CUBE 邀请卡', 'WCU CUBE invitation'] }, ...springKit],
    editions: {
      '18th': { ...redGift, items: [blueCharger, accessory, wand, aiGuide, solution, designer, anniversary18, ...springKit] },
    },
  },
  '333-weilong-v11-ai': {
    print: 'WeiLong V11 AI', box: 'lift', base: 0x15255c, accent: 0x46c6e3, ink: 0xf5f7ff, evidence: 'photos',
    mm: [140, 82, 78], sources: [smartV11],
    items: [moyuCharger, { ...accessory, color: 0x152255 }, wand, wandGuide, aiGuide, solution, designer],
    editions: {
      'ai-18th': { ...redGift, items: [moyuCharger, wand, wandGuide, solution, anniversary18, { ...aiGuide, color: redGift.base }] },
      'ai-guided': {
        box: 'flap', base: 0x1b2661, accent: 0xb2c6f7, mm: [205, 97, 93], evidence: 'list',
        sources: [zii('WeiLong-11-Ai-Guided')],
        items: [blueCharger, { ...accessory, color: 0x1c3064 }, wand, wandGuide, cfop, designer,
          { kind: 'manual', name: ['指示复原版说明书', 'Guided edition manual'] },
          { ...moyuInvitation, name: ['WCU CUBE 邀请卡', 'WCU CUBE invitation'] }],
      },
    },
  },
  '333-aolong-v6': {
    print: 'AoLong V6', box: 'lift', artwork: 'structure', faceRatio: .62, imageRect: [.5, .385, .892], base: 0xc31d2e, accent: 0xf7c766, ink: 0xfff9e5, evidence: 'list',
    sources: [maru(3438), aolong('20-magnet-ball-core-maglev-uv')],
    items: [{ ...moyuCase, color: 0x16181b }, { ...accessory, print: 'MOYU' }, wand, wandGuide, cfop, designer],
    editions: {
      '20m-nano': { sources: [maru(3439), aolong('20-magnet-ball-core-maglev-nano-skin-feel')],
        artwork: 'product', imageRect: [.5, .395, .799], base: 0x320e12 },
      '8m': { sources: [maru(3437), aolong('8-magnet-ball-core-maglev-uv')], artwork: 'product', imageRect: [.5, .37, .873] },
      magnetic: { sources: [maru(3435), aolong('magnetic')], imageRect: [.5, .38, .862] },
      'magnetic-uv': { sources: [maru(3436), 'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-magnetic-uv'] },
    },
  },
  '333-pb-wr': {
    print: 'PBCube WR', box: 'lift', artwork: 'type', faceRatio: .60, base: 0xff7923, accent: 0xffce65, ink: 0xfff4df, evidence: 'list',
    sources: ['https://www.cubing.jp/p/qi6kpg/MoYu-PB-Cube-WR-3x3x3-20M-Ball-Core-Maglev-UV-Coated-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9',
      'https://maplecubeshop.com/product/moyu-pbcube-wr-3x3-20-magnet-ball-core-maglev-uv/'],
    items: [{ ...flipCase, accent: 0xfe8831 }, { ...accessory, color: 0xeb7822 }, wand, wandGuide, cfop, designer,
      { ...promotional, color: 0xf68026, name: ['王艺衡宣传卡', 'Wang Yiheng promo card'] }],
  },
  '333-tg-v2': {
    print: 'TG V2', box: 'lift', artwork: 'structure', imageRect: [.5, .468, .863], base: 0x34a8a7, accent: 0xc7faf1, ink: 0xf0fcfb, evidence: 'list',
    mm: [70, 116, 68], sources: [zii('HuaMeng-TG-V2-3x3')], items: huamengItems,
    editions: {
      '20m-3rd': {
        print: 'TG V2 3rd', base: 0x9af5d6, accent: 0x3ca891, ink: 0x14594c,
        items: [{ ...flipCase, color: 0x7edec0, clear: true }, ...huamengItems.slice(1),
          { kind: 'card', name: ['三周年邀请卡', 'Third anniversary invitation'] }],
        sources: ['https://speedcubeshop.com/products/moyu-huameng-tg-3x3-v2-magnetic-20-magnet-ball-core-uv-coated-3rd-anniversary-edition'],
      },
    },
  },
  '333-gan17': {
    print: 'GAN17 MagDrive', box: 'lift', artwork: 'type', mm: [118, 80, 84], base: 0x100e22, accent: 0x4bdb8c, ink: 0xe9deff, evidence: 'list',
    sources: ['https://www.gancube.com/products/gan17-magdrive-3x3-speed-cube', 'https://www.ziicube.com/GAN-17'],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN17_MagDrive_User_Manual.pdf?v=1788166694',
    items: [ganCase, ganBag, idCard, ganOpener, ganTool, 'manual', ...ganRods],
    note: ['白色中磁棒已装在角块内，蓝、绿两组可替换。', 'White medium rods are fitted. Swap in blue or green to change the pull.'],
    editions: {
      'new-black': {
        print: 'GAN17 NewBlack', artwork: 'mark', mm: [137, 194, 116], base: 0x19170f, accent: 0xe2a544,
        sources: ['https://www.gancube.com/products/gan17-magdrive-jurassic-world-edition',
          'https://www.ziicube.com/1983', 'https://www.cubing.jp/p/p0gy5w/GAN17-MagDrive-Jurassic-World-Edition'],
        items: [
          { ...ganCase, print: 'egg', color: 0xcfdde1, name: ['恐龙蛋收纳盒', 'Egg-shaped GANBOX'] },
          { ...ganBag, color: 0x18181b, accent: 0xf9cf1d }, { ...ganOpener, color: 0xff9518, clear: true },
          { ...ganTool, color: 0xffad18 }, 'manual', ...ganRods,
        ],
        note: ['蛋壳沿锯齿形接缝打开。', 'Open the egg along its zigzag seam.'],
      },
      umbra: {
        print: 'GAN17 Umbra', mm: undefined, faceRatio: 1.43, base: 0x0d141c, accent: 0xe3b267,
        sources: ['https://www.gancube.com/products/umbra-2026-winter-limited-edition'],
        items: [
          { ...ganCase, color: 0xe7bc78, clear: true }, { ...ganBag, color: 0x161614, accent: 0xe6bc6d },
          idCard, { kind: 'poster', name: ['海报卡', 'Poster card'] }, { ...ganOpener, color: 0x262728, clear: true },
          { ...ganTool, color: 0xcaa25a }, 'manual', 'stickers',
          { kind: 'rod', count: 8, name: ['备用磁棒', 'Spare magnet rods'] },
        ],
        note: ['原厂清单列出 8 根磁棒，配图展示了三种颜色。', 'GAN lists eight rods and shows three colors.'],
      },
    },
  },
  '333-gan16-ui': {
    print: 'GAN16 ui', box: 'lift', artwork: 'structure', faceRatio: 1.47, imageRect: [.5, .47, .715], base: 0x070f1b, accent: 0x117cd5, ink: 0xe6f2ff, evidence: 'list',
    sources: ['https://www.gancube.com/products/gan16-ui-maglev-max'],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN16_ui_Maglev_MAX_User_Manual.pdf?v=1788169898',
    items: [ganPod, ganBag, idCard, ganOpener, ganTool, typeC, { kind: 'manual', name: ['智能魔方说明书', 'Smart cube manual'] }],
    editions: {
      minions: {
        artwork: 'product', imageRect: [.5, .422, .536], base: 0xe6d846, accent: 0xa9e23c, ink: 0x191818,
        sources: ['https://www.gancube.com/products/gan16-ui-maglev-max-minions-edition'],
        items: [
          { ...ganPod, color: 0xffd439 }, { ...ganBag, color: 0x499e39, accent: 0xdef440, name: ['怪兽收纳袋', 'Monster bag'] },
          { ...ganOpener, color: 0xc8ed50, clear: true }, { ...ganTool, color: 0x96d942 },
          { kind: 'stickers', name: ['电影主题贴纸', 'Movie-themed stickers'] },
        ],
        note: ['按联名版配件图列出，游戏内奖励另行领取。', 'Shown as in the collaboration set. Digital rewards are separate.'],
      },
    },
  },
  '333-weilong-v11': {
    print: 'WeiLong V11', box: 'lift', base: 0x101d56, accent: 0x3dacc7, ink: 0xe1e6fa,
    mm: [104, 71, 67], evidence: 'photos',
    items: [moyuCase, { kind: 'box', color: 0x142056, print: 'ACCESSORY' }, moyuKey, athleteCards, solution],
    sources: ['https://www.ziicube.com/WeiLong-V11'],
    manual: 'https://rubik.bg/img/moyu-weilong-v11-booklet-en.pdf',
    note: ['向上提起透明盖。四版正面的结构图不同，随盒选手卡以实物为准。',
      'Lift the clear lid. Each edition has a different mechanism illustration. Team cards can vary.'],
    editions: {
      '20m': { accent: 0x35c9bd },
      '8m': { accent: 0x779ecb },
      magnetic: { accent: 0x8eaae4 },
      'magnetic-uv': { accent: 0x6695de },
    },
  },
};
