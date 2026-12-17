import type { BoxSpec, KitCatalog, KitPart } from './types';

// Packing is edition-specific. Quantities are loose parts only. A plural set
// without a documented count stays a set. Store measurements in front order.
const zii = (item: string) => 'https://www.ziicube.com/' + item;
const gan = (item: string) => 'https://www.gancube.com/products/' + item;
const src251 = [gan('gan251-m-flagship-2x2-magnetic-cube-series'), zii('GAN251-M'), 'https://rubik.bg/img/gan-251-m-booklet-en.pdf#page=8'];
const maru = (id: number) => 'https://store.maru.tw/index.php?route=product/product&product_id=' + id;
const ganBag: KitPart = { kind: 'bag', color: 0x1f3882 };
const ganTen: KitPart = { ...ganBag, print: '10 YEARS', name: ['十周年收纳袋', '10th anniversary pouch'] };
const ganCase: KitPart = { kind: 'case', hinge: 'split', color: 0xfaf8f5, name: ['双开收纳盒', 'Split case'] };
const ges: KitPart = { kind: 'holder', print: 'GAN251 GES', name: ['GES 备用弹力仓盘', 'GES spring nut tray'],
  detail: ['按颜色收纳三组备用弹力仓。装机的一组另计。', 'Three spare sets, sorted by color. The installed set is separate.'] };
const key: KitPart = { kind: 'tool', color: 0xc8dcf6, clear: true };
const ganDriver: KitPart = { kind: 'driver', color: 0x115ca9, accent: 0x286db9 };
const id: KitPart = { kind: 'card', name: ['身份卡', 'ID card'] };
const ai: KitPart = { kind: 'card', name: ['应用下载卡', 'App download card'], print: 'WCU-CUBE' };
const team: KitPart = { kind: 'card', name: ['选手卡', 'Player card'] };
const manual: KitPart = { kind: 'manual', name: ['调试说明书', 'Adjustment manual'] };
const screw: KitPart = { kind: 'driver', color: 0x25293a };
const vinFourTools: BoxSpec['items'] = [
  { kind: 'bag', color: 0x161619, accent: 0xd83c43, print: 'VIN' },
  { kind: 'driver', color: 0x38393d, name: ['挂孔调节起子', 'Keychain screwdriver'] },
  { kind: 'card', print: 'VIN4', name: ['VIN4 商品卡', 'VIN4 product card'] },
  { kind: 'manual', name: ['还原与调试说明书', 'Solving and adjustment guide'] },
];
const short: KitPart = { kind: 'driver', color: 0x1a55c0 };
const vinCard: KitPart = { kind: 'card', name: ['VIN 收藏卡', 'VIN collector card'], print: 'VIN CUBE' };
const vinBag: KitPart = { kind: 'bag', color: 0x19212b, accent: 0xd8392e, print: 'VIN' };
const x2 = 'https://www.cubing.jp/p/';
const s4m = 'https://kewbz.co.uk/collections/4x4-cubes/products/diansheng-s4m';
const s4Regular = { sources: [s4m, zii('DS-Solar-4M')], base: 0xfafaef, accent: 0xf1ac22, mm: [87, 64, 64] as [number, number, number],
  items: [{ kind: 'box' }, { kind: 'stand', color: 0x55bb31 }, { ...screw, print: 'short' }, 'guide'], evidence: 'photos' } satisfies Partial<BoxSpec>;
const yufeng: BoxSpec['items'] = [
  { ...screw, print: 'SENGSO' }, { kind: 'screw', name: ['备用螺丝组', 'Spare screw set'] },
  { kind: 'spring', name: ['备用弹簧组', 'Spare spring set'] }, 'guide',
];
const vinTwo = (codename: string) => x2 + codename + '-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9';
const betaTools: BoxSpec['items'] = [{ kind: 'box', print: 'YJ', color: 0xf8f7fa },
  { kind: 'driver', clear: true, color: 0xdce8fa }, { kind: 'card', print: 'MGC', name: ['随盒卡片', 'Enclosed card'] }, manual, 'guide'];
const gan460 = zii('GAN-460-V2');

export const layerKits: KitCatalog = {
  '222-gan251-ui': {
    print: 'GAN251 ui', box: 'lift', base: 0x0e3883, accent: 0x60f1e5, mm: [117, 84, 79],
    artwork: 'structure', imageRect: [.5, .493, .767], evidence: 'list',
    sources: [gan('gan251-ui-2x2-smart-cube'), zii('GAN-251-ui'), zii('image/cube/Gan/251-ui/Gan-251-ui-68.jpg')],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN251_ui_User_Manual.pdf?v=1788771322',
    items: [ganCase, { kind: 'box', color: 0x123579 }, ganBag, id,
      { kind: 'charger', color: 0xf4f2ef, name: ['半球形无线充电座', 'Wireless charging dome'] },
      { kind: 'cable', color: 0xf6f5f2, name: ['USB 充电线', 'USB charging cable'] },
      { kind: 'key', name: ['硬件调节针', 'Hardware adjustment pin'] },
      { kind: 'tool', color: 0x2874d3, name: ['立体调节工具', 'Stereo adjustment tool'] }, 'manual', 'guide'],
    note: ['白色双开盒负责收纳，半球形底座负责充电，两者可以分开查看。',
      'Inspect the split case and the separate wireless charging dome individually.'],
  },
  '222-gan251-m': {
    print: 'GAN251 M', box: 'lift', artwork: 'type', base: 0xf6f0e9, accent: 0x2e72bf, mm: [119, 79, 75],
    sources: [...src251, 'https://manuals.plus/ae/1005003594092808'],
    manual: 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN251_M_Series_User_Manual.pdf?v=1788510019',
    items: [ganCase, ganBag, ges, ganDriver, key, manual, 'guide'], evidence: 'list',
    editions: {
      air: { print: 'GAN251 M Air', ink: 0x1658a2, faceRatio: 1, mm: undefined, sources: [...src251, maru(2476)],
        items: [ganBag, key, manual, 'guide'] },
      pro: { print: 'GAN251 M Pro', accent: 0xd3a046, sources: [...src251, maru(2477)] },
      leap: { print: 'GAN251 M Leap', sources: [...src251, maru(2478)] },
      'leap-uv': { print: 'GAN251 M Leap UV', sources: [...src251, maru(2500)],
        note: ['备用弹力仓配色参照同系列 Leap，UV 版共用配件照片。',
          'The spare nut colors follow the Leap. The two editions share the same accessory photo.'] },
      'leap-10th': {
        print: 'GAN251 M Leap', box: 'sleeve', mm: undefined, faceRatio: .374, artwork: 'type',
        base: 0x0b0c1a, accent: 0x194abf, sources: [gan('gan251-m-leap-ten-years-grand-gift-set'), zii('GAN251-M')],
        items: [ganCase, ganTen, ges, key, manual, 'guide',
          { kind: 'base', print: 'plated-core', name: ['十周年电镀轴', '10th anniversary plated core'],
            detail: ['可单独陈列的纪念件，魔方内保留原装轴。', 'A commemorative display piece. The original core stays installed.'] },
          { kind: 'card', print: '10 YEARS', name: ['十周年科技卡', '10th anniversary tech card'] },
          { kind: 'tray', print: 'display-pane', count: 5, clear: true, name: ['亚克力展示罩板', 'Acrylic display panel'] }],
        note: ['长礼盒内另附电镀轴与五片展示罩板。', 'The long gift pack includes a plated core and five display panels.'],
      },
      'air-10th': {
        print: 'GAN251 M Air', box: 'sleeve', mm: undefined, faceRatio: 1, base: 0x0a0d1d, accent: 0x2b6bd6,
        sources: [gan('gan251-m-air-ten-years-classic-gift-set'), zii('GAN251-M')],
        items: [ganTen, key, manual, 'guide'], evidence: 'photos',
      },
    },
  },
  '222-vin-v2': {
    print: 'VIN2 V2', box: 'lift', base: 0x7bb8df, accent: 0xb1efe3, ink: 0xfcfcff, artwork: 'type',
    mm: [119, 89.5, 66], sources: [vinTwo('dxy4pt/Vin-Cube-2x2x2-V2-Nova')], evidence: 'list',
    items: [{ ...vinBag, color: 0xc9c4ba }, vinCard, screw, { kind: 'key', clear: true, color: 0xe7eef2 }, 'manual'],
    editions: { lite: { sources: [vinTwo('otdvlq/Vin-Cube-2x2x2-V2-Lite')] } },
  },
  '222-mgc2-beta': {
    print: 'MGC2 BETA', box: 'lift', artwork: 'type', base: 0x778dd8, accent: 0xf19957, mm: [91, 66, 68],
    sources: [maru(3179), zii('YJ-MGC-222-BETA'), 'https://cuboss.com/shop/yj-mgc-beta-2x2-ball-core-uv/'], evidence: 'list',
    items: [...betaTools, {
      kind: 'foot', color: 0xfa4825, clear: true, name: ['无磁隐藏棱脚组', 'Non-magnetic inner edge feet'],
      detail: ['可换下原装磁力棱脚。照片能确认有一袋备件，袋内数量为示意。',
        'These replace the installed magnetic feet. The photo shows one packet. The number of clips shown is illustrative.'],
    }],
    editions: { magnetic: { sources: [maru(3178), zii('YJ-MGC-222-BETA'), 'https://www.youtube.com/watch?v=knMeU7gjeLw'],
      items: [{ kind: 'box', print: 'YJ', color: 0xf8f7fa }, { kind: 'driver', clear: true, color: 0xdce8fa }, 'guide'] } },
  },
  '222-weipo-v5': {
    print: '威魄 V5', box: 'lift', artwork: 'structure', base: 0x232089, accent: 0x2b99fb,
    imageRect: [.5, .446, .662], mm: [117, 70, 69], sources: [zii('222-WeiPo-V5'),
      'https://strefa-kostek.pl/en/moyu-weipo-v5-20-m-ball-core-uv-2x2-7298.html'],
    items: [{ kind: 'tray', color: 0xf5f4f0 }, short, { kind: 'key', clear: true, print: 'socket' },
      { ...team, count: 2 }, 'guide', manual], evidence: 'photos',
  },
  '222-weipo-v5-ai': {
    print: '威魄 V5 AI', box: 'lift', artwork: 'structure', base: 0x1d2372, accent: 0x36adcc,
    faceRatio: 1.75, imageRect: [.5, .415, .594], sources: [zii('222-WeiPo-V5-Ai'),
      'https://speedcubeshop.com/products/moyu-weipo-ai-2x2-v5-magnetic-ball-core-bluetooth-smart-cube',
      'https://strefa-kostek.pl/en/moyu-weipo-v5-ai-gyroscope-core-uv-2x2-7027.html'],
    items: [{ kind: 'charger', hinge: 'lift', openTop: true, color: 0xfcfbf7, print: 'WeiPo AI', name: ['充电收纳盒', 'Charging cradle'] },
      { kind: 'box', color: 0x282c73 }, { kind: 'key', clear: true, print: 'socket' }, ai, { ...team, count: 2 }, 'manual'],
    evidence: 'list',
  },
  '222-yufeng': {
    print: '御风 2', box: 'sleeve', faceRatio: 1.57, base: 0xf5f4f2, accent: 0xe68621, artwork: 'type',
    sources: [zii('SS-YuFeng-222'), 'https://www.thecubicle.com/products/shengshou-yufeng-2x2-m'],
    items: yufeng, evidence: 'photos',
  },
  '222-solar-s': {
    print: '太阳系 S2M', box: 'sleeve', faceRatio: 1.38, artwork: 'type',
    base: 0xfaf9f6, accent: 0xe2a11c, evidence: 'list',
    items: [{ ...screw, print: 'short' }, { kind: 'stand', color: 0xe63a27 }, 'guide'],
    sources: ['https://rozetka.com.ua/210204139/p210204139/', 'https://strefa-kostek.pl/en/diansheng-2x2-m-plus-s-5363.html',
      'https://www.thecubicle.com/products/diansheng-solar-s-magnetic-2x2'],
    note: ['加强版采用白色抽拉盒。三角支架颜色随批次变化。',
      'The magnetic Plus edition has a white sleeve. Stand colors vary by batch.'],
  },
  '222-tengyun-plus': {
    print: '腾云二阶 Plus M', box: 'lift', base: 0xb92625, accent: 0xe4c181, ink: 0xf4e8c6,
    mm: [91, 85, 86], artwork: 'type',
    items: [{ kind: 'bag', color: 0xbbbbb6, accent: 0x295387 }, { kind: 'driver', color: 0x169de7 },
      { kind: 'foot', color: 0x1c1b1c, name: ['备用调磁件', 'Spare magnet parts'] }, manual, 'guide'],
    evidence: 'photos', sources: ['https://strefa-kostek.pl/en/dayan-tengyun-2x2-plus-m-5380.html', zii('Dayan-TengYun-222-Plus-M')],
  },
  '444-jinghong': {
    print: '惊鸿四阶', box: 'flap', artwork: 'product', mm: [81, 80, 78], imageRect: [.493, .575, .736],
    base: 0xf2f4fa, accent: 0x357cc3, ink: 0xb57d3c, evidence: 'list',
    items: ['guide', { kind: 'spring', name: ['较硬备用弹簧组', 'Firmer spring set'] }],
    sources: [zii('DY-JingHong%204x4'), 'https://store.maru.tw/index.php?path=2&product_id=3432&route=product%2Fproduct'],
  },
  '444-gan460-v2': {
    print: 'GAN460 M V2', box: 'lift', artwork: 'product', imageRect: [.5, .493, .68],
    base: 0x081e41, accent: 0x2d75bb, ink: 0xc7e7ff, mm: [117, 85, 77], evidence: 'photos',
    sources: [gan('gan460-m-v2-4x4-speedcube'), gan460],
    items: [{ kind: 'case', color: 0xf7f7f3, hinge: 'flip', print: 'GAN BOX' },
      { kind: 'box', color: 0x122b5d }, ganBag, id, 'guide'],
    editions: {
      sp: { print: 'GAN460 M V2 SP', evidence: 'partial', mm: undefined, faceRatio: 1.34, imageRect: [.5, .541, .575],
        items: [{ kind: 'case', color: 0xf3f2ec, hinge: 'flip', print: 'GAN BOX' }, ganBag,
          { kind: 'card', name: ['随盒卡片', 'Enclosed card'], print: 'GAN460 M V2 SP' }],
        sources: ['https://strefa-kostek.pl/35232-large_default/gan-460-m-4x4-v2-sp.jpg',
          'https://speedcubeshop.com/collections/all-products/products/gan-460-4x4-v2-sp-magnetic',
          'https://www.dhes.com.sg/product-page/gan460-m-v2-sp-4x4-magnetic-speed-cube-l-classic-matte-frosted', gan('gan460-m-v2-4x4-speedcube')],
        note: ['SP 随附翻盖盒、绒袋和卡片。尚未核实是否另有纸质说明书。',
          'The SP includes a hinged case, pouch and card. A separate paper manual is unconfirmed.'] },
    },
  },
  '444-vin-v2': {
    print: 'VIN4 V2', box: 'lift', artwork: 'type', faceRatio: 1.372, ink: 0xfefeff, base: 0x160f0f, accent: 0xca2828,
    evidence: 'list', sources: [maru(3373), zii('Vin-444-V2'), 'https://cuboss.com/shop/vin-cube-4x4-v2-m/',
      'https://www.thecubicle.com/en-ca/collections/sales/products/vincube-4x4-v2-apex'],
    items: [{ kind: 'box', color: 0xf3f0e5 }, ...vinFourTools, { kind: 'ring', print: 'VIN4',
      name: ['起子挂环', 'Screwdriver split ring'], detail: ['可穿入调节起子尾端的挂孔。', 'Fits the hole in the handle of the screwdriver.'] }],
    editions: {
      surge: { accent: 0x242a3a, sources: [maru(3330), 'https://speedcubeshop.com/collections/magnetic-cubes/products/vin-cube-4x4-v2-surge-magnetic-core-magnets-uv-coated'], items: vinFourTools },
      sprint: { accent: 0xb3c5de, sources: [maru(3329), 'https://www.thecubicle.com/en-jp/products/vincube-4x4-v2-sprint?f=versions'], items: vinFourTools },
    },
  },
  '444-aosu-v7': {
    print: '傲速 V7', box: 'lift', base: 0x17215a, accent: 0x5bdbdf, ink: 0xc9edfe,
    mm: [97, 71, 66], artwork: 'type', evidence: 'photos',
    sources: [zii('MY-444-AoSu-V7'), 'https://maplecubeshop.com/product/moyu-aosu-v7-4x4-double-track-uv/'],
    items: [{ kind: 'box', color: 0x6594c6 }, short, team, 'guide'],
    editions: { 'dual-uv': { accent: 0x69b3de }, 'single-uv': { accent: 0x6ba0b0 }, single: { accent: 0x839bb7 } },
  },
  '444-solar-s4m': {
    print: '太阳系 S4M', box: 'lift', faceRatio: 1.38, artwork: 'type',
    base: 0x98b1c7, accent: 0x4e79af, ink: 0x152544, evidence: 'photos',
    sources: ['https://strefa-kostek.pl/en/diansheng-solar-s4m-uv-6490.html', 'https://www.thecubicle.com/en-sa/products/diansheng-s4m-4x4-uv-coated'],
    items: [{ kind: 'stand', color: 0x55bb31 }, { ...screw, print: 'short' }],
    editions: { primary: s4Regular, black: s4Regular },
  },
  '444-yufeng': {
    print: '御风 4', box: 'sleeve', artwork: 'type', mm: [141, 91, 76], base: 0xf7f6f5, accent: 0xc72a21,
    sources: [zii('SS-YuFeng-444'), 'https://store.maru.tw/index.php?product_id=2674&route=product%2Fproduct'],
    evidence: 'photos', items: yufeng,
  },
  '444-mgc4-elite': {
    print: 'MGC4 ELITE', box: 'lift', artwork: 'product', imageRect: [.687, .594, .79], faceRatio: 1.33, base: 0xf7f7f5, accent: 0x665feb,
    evidence: 'list', items: ['guide', { kind: 'driver', clear: true, color: 0xf2f6fe }],
    sources: ['https://store.maru.tw/index.php?route=product/product&product_id=3103',
      'https://www.youngjoecube.com/news/mgc4-elite-a-high-performance-4x4-cube-with-unbeatable-value'],
    note: ['随盒附件按精英版出厂清单展示，批次可能有差异。', 'The Elite packing list may vary by batch.'],
  },
};
