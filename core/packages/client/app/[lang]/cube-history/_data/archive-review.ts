import type { Cube, LocalizedText, Source } from './types';

// Stable public links to pre-announcement records and alternate catalog names.
export const archiveAliases = new Map<string, string>([
  ['moyu-aolong-v6', '333-aolong-v6-20m'],
  ['haiyan-original-cube', '333-alpha-haiyan-original'],
  ['haiyan-memory', '333-alpha-haiyan-memory'],
]);

// Each photograph is from the named product or its exact variant. The optional
// date is the retailer's explicit Added field, never an image upload timestamp.
const editionPhotos: [id: string, publisher: string, page: string, image: string, added?: string][] = [
  ['333-aolong-v6-20m', 'TheCubicle',
    'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-20-magnet-ball-core-maglev-uv',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/MoYu_AoLong_V6_3x3_20M_Ball-Core.png?v=1792250545', '2026-10-17'],
  ['333-aolong-v6-8m', 'TheCubicle',
    'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-8-magnet-ball-core-maglev-uv',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/6wuuzfJjeJUnpfu5kg1j1SkvgVY2_2FPg88YKjdO-OuevWyz9Ri9_2FMoYu_20AoLong_20V6_203x3_208M_20Ball-Core.png?v=1792250387', '2026-10-17'],
  ['333-aolong-v6-magnetic-uv', 'TheCubicle',
    'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-magnetic-uv',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/6wuuzfJjeJUnpfu5kg1j1SkvgVY2_2FvYmfpbNcT2NyAMHWeRi14_2FMoYu_20AoLong_20V6_203x3_20Magnetic_20UV.png?v=1792250275', '2026-10-17'],
  ['333-aolong-v6-magnetic', 'TheCubicle',
    'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-magnetic',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/6wuuzfJjeJUnpfu5kg1j1SkvgVY2_2FOq5PJQbBfKHkTW6lAJknF_2FMoYu_20AoLong_20V6_203x3_20Magnetic.png?v=1792250209', '2026-10-17'],
  ['333-aolong-v6-20m-nano', 'TheCubicle',
    'https://www.thecubicle.com/products/moyu-aolong-v6-3x3-nano-skin-edition-20-magnet-ball-core-maglev-uv',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/MoYu_AoLong_V6_3x3_20M_Ball-Core_Nano_Skin_1.png?v=1792252998', '2026-10-17'],
  ['333-mfg-g3-small-frosted', 'CuberShop',
    'https://cubershop.com/products/mfg-g3-compact-frosted',
    'https://cdn.shopify.com/s/files/1/0762/7053/4891/files/qiyi-mfg-g3-studio-17.jpg?v=1795171554'],
  ['333-mfg-g3-large-frosted', 'CuberShop',
    'https://cubershop.com/products/mfg-g3-large-frosted',
    'https://cdn.shopify.com/s/files/1/0762/7053/4891/files/qiyi-mfg-g3-studio-15.jpg?v=1795171543'],
  ['333-mfg-g3-small', 'CuberShop',
    'https://cubershop.com/products/mfg-g3-compact-uv',
    'https://cdn.shopify.com/s/files/1/0762/7053/4891/files/qiyi-mfg-g3-2085-kit.jpg?v=1795171556'],
  ['333-mfg-g3-large', 'CuberShop',
    'https://cubershop.com/products/mfg-g3-large-uv',
    'https://cdn.shopify.com/s/files/1/0762/7053/4891/files/qiyi-mfg-g3-2084-kit.jpg?v=1795171554'],
  ['333-tg-v2-20m-3rd', 'TheCubicle',
    'https://www.thecubicle.com/products/huameng-tg-v2-3x3-3rd-anniversary-edition',
    'https://cdn.shopify.com/s/files/1/0035/5205/1273/files/6wuuzfJjeJUnpfu5kg1j1SkvgVY2_2F_oc1jOM7Nc5oz7fKnTaDV_2FHuaMeng_20TG_20V2_203rd_20Anniversary_20Edition.png?v=1796439388', '2026-12-04'],
  ['gan17-jurassic-world', 'GANCUBE',
    'https://www.gancube.com/products/gan17-magdrive-jurassic-world-edition',
    'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN17Jurassic_29.webp?v=1791972575'],
  ['gan356-me-jurassic-world', 'GANCUBE',
    'https://www.gancube.com/products/gan-356m-e-jurassic-world-edition',
    'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN356MEjurassic_23.webp?v=1791972522'],
  ['gan12-maglev-stickered-black', 'GANCUBE',
    'https://www.gancube.com/products/gan12-maglev-3x3-magnetic-speed-cube',
    'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/gan12-maglev-sticker.jpg?v=1770705066'],
  ['333-gan17-umbra', 'GANCUBE',
    'https://www.gancube.com/products/umbra-2026-winter-limited-edition',
    'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/umbra_1_49099ba2-2e3f-465f-a7ba-ea7fe18fee81.webp?v=1796981328'],
  ['gan356-air-s-floral-blue', 'GlobalCube', 'https://globalcube.store/gan-limited-edition-cubes/',
    'https://globalcube.store/wp-content/uploads/2026/09/%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_20250103225514.jpg'],
  ['gan356-air-sm-floral-blue', 'GlobalCube', 'https://globalcube.store/gan-limited-edition-cubes/',
    'https://globalcube.store/wp-content/uploads/2026/09/20250102_223501_008-1-1070x800.png'],
];

type Evidence = [kind: Source['kind'], publisher: string, url: string];
type Observation = [id: string, date: string, note: LocalizedText, first: Evidence, ...rest: Evidence[]];
const observations: Observation[] = [
  ['gan356-xs-lite', '2022-07',
    { zh: '2022 年 7 月的比价表已单列 XS Lite。商家沿用了 2019 年原版 XS 的商品页，简装版的首售日待核。', en: 'A July 2022 price comparison names the XS Lite. The shop reused the 2019 XS listing. The first sale of the Lite remains unconfirmed.' },
    ['archive', '不思議ブログ', 'https://fusigisan.seesaa.net/article/488793403.html'],
    ['retailer', 'ZiiCube', 'https://www.ziicube.com/GAN356XS']],
  ['333-gan17-umbra', '2026-12',
    { zh: 'GAN 在 2026 年 12 月展示了透金色的 Umbra 冬季限定版。', en: 'GAN showed the translucent gold Umbra winter edition in December 2026.' },
    ['official', 'GANCUBE', 'https://www.youtube.com/watch?v=3hDttyZ-8vU']],
  ['gan11-m-pro-frosted-black', '2020-09-30',
    { zh: '同期答复确认，雾面免贴纸款有黑色和原色内件可选。', en: 'A contemporary discussion records both black and primary internals for the frosted stickerless model.' },
    ['archive', 'r/Cubers', 'https://www.reddit.com/r/Cubers/comments/j2jfyj/']],
  ['gan11-m-pro-stickered-black', '2021-03-11',
    { zh: 'TheCubicle 当天展示了贴有六色贴纸的黑底 GAN11 M Pro。', en: 'TheCubicle showed a black GAN11 M Pro with vinyl stickers on this date.' },
    ['review', 'TheCubicle', 'https://www.youtube.com/watch?v=lXFB64Dbb0w']],
  ['gan12-maglev-stickered-black', '2022-03-11',
    { zh: '日本商店当天已有原厂贴纸版的买家评论。这一版用黑色塑料，另有免贴纸的 UV 版和磨砂版。', en: 'A review of the factory-stickered version appeared on the Japanese store on this date. It uses black plastic. GAN also offers stickerless UV and frosted versions.' },
    ['retailer', 'tribox', 'https://store.tribox.com/products/detail.php?product_id=3398'],
    ['retailer', 'Strefa Kostek', 'https://strefa-kostek.pl/en/gan-12-maglev-black-5442.html']],
  ['gan356-air-grand-master', '2017',
    { zh: '收藏资料将四色限定版归入 2017 年，年初的评测也已列出 Grand Master。', en: 'A collector’s guide dates the four-color edition to 2017. A January review also listed the Grand Master.' },
    ['archive', 'GlobalCube', 'https://globalcube.store/gan-limited-edition-cubes/'],
    ['review', 'YouTube', 'https://www.youtube.com/watch?v=TNwDposPLHg']],
  ['gan356-air-um-maxpark', '2017-09-25',
    { zh: '当天已有 Max Park 签名版的实物演示。该版本限量 639 套，纪念他创造的 6.39 秒三阶平均世界纪录。', en: 'A video shows the Max Park Signature Edition by this date. Its run of 639 commemorates his 6.39-second 3×3 world record average.' },
    ['review', 'YouTube', 'https://www.youtube.com/watch?v=9UC6RFy6q5U'],
    ['archive', 'SpeedSolving Wiki', 'https://www.speedsolving.com/wiki/index.php/GAN']],
  ['shengshou-pearl-3x3', '2017-06',
    { zh: '圣手年表将明珠三阶列在 2017 年 6 月。7 月的开箱标题明确写出 Pearl 三阶。', en: 'The ShengShou chronology lists the Pearl 3×3 in June 2017. A July unboxing identifies the three-layer model by name.' },
    ['archive', 'SpeedSolving Wiki', 'https://www.speedsolving.com/wiki/index.php/ShengShou'],
    ['review', 'YouTube', 'https://www.youtube.com/watch?v=jgu_L0H-Dek']],
  ['shengshou-fangyuan-v2-m', '2018-10-27',
    { zh: '日本商店的方圆 V2 M 单品页当天已有买家评论。', en: 'The Japanese store had a customer review for the magnetic FangYuan V2 by this date.' },
    ['retailer', 'tribox', 'https://store.tribox.com/products/detail.php?product_id=2499']],
  ['yuxin-huanglong-nonmag', '2018-04-23',
    { zh: 'TheCubicle 旧站将无磁黄龙编为 10477，另有编号 10478 的磁力版。日期取无磁版商品档案。', en: 'The original TheCubicle catalog lists the non-magnetic HuangLong as item 10477. This date comes from that listing. The magnetic version was item 10478.' },
    ['retailer', 'TheCubicle', 'https://legacy.thecubicle.us/yuxin-huanglong-p-10477.html']],
  ['444-aosu-mini', '2015-03-11',
    { zh: '当时已有迷你傲速的对比评测。同年 6 月的玩家文章也比较了 60 mm 迷你版和 62 mm 常规版。', en: 'A comparison of the Mini AoSu appeared on this date. A June account also compares the 60 mm Mini and the regular 62 mm model.' },
    ['review', 'YouTube', 'https://www.youtube.com/watch?v=lzIAGcQadfM'],
    ['review', 'Speedcube Australia', 'https://www.speedcube.com.au/blogs/speedcubing_news_and_advice/37185283-june-2015-my-main-speedcubes']],
];

const combine = (...lists: string[][]) => [...new Set(lists.flat())];

function withDate(cube: Cube, date: string, basis: Cube['release']['basis'], note: LocalizedText, refs: string[]): Cube {
  return {
    ...cube, year: Number(date.slice(0, 4)),
    release: {
      date, basis, note, precision: date.length === 4 ? 'year' : date.length === 7 ? 'month' : 'day',
      sourceIds: refs,
    },
    // Simulator-only entries repeat the date note in comparisons. Keep original
    // editorial assessments when a catalog record already has one.
    assessment: cube.assessment.tradeoffs.zh === cube.release.note.zh
      ? { ...cube.assessment, tradeoffs: note, sourceIds: combine(cube.assessment.sourceIds, refs) }
      : cube.assessment,
    sourceIds: combine(cube.sourceIds, cube.release.sourceIds, refs),
  };
}

function mergeEarlierEntries(records: Map<string, Cube>) {
  for (const [oldId, id] of archiveAliases) {
    const old = records.get(oldId);
    const current = records.get(id);
    if (!old || !current) continue;
    // The first AoLong V6 announcement describes the family, not a sixth SKU.
    // Haiyan's dated retail records and first-hand reviews belong to two separate builds.
    const details = oldId === 'moyu-aolong-v6' ? current : old;
    records.set(id, {
      ...details, id, event: current.event, brand: current.brand, series: current.series,
      status: current.status, tier: current.tier, category: current.category,
      tags: combine(current.tags, old.tags, [oldId, old.name.zh, old.name.en, old.brand]),
      sourceIds: combine(current.sourceIds, old.sourceIds),
      specs: {
        ...details.specs,
        size: current.specs.size ?? old.specs.size, weight: current.specs.weight ?? old.specs.weight,
        mechanism: combine(current.specs.mechanism, old.specs.mechanism),
      },
      highlights: oldId === 'moyu-aolong-v6' ? [...current.highlights, {
        zh: '魔域在 2026 年 10 月 2 日预告傲龙 V6 系列，随后公布五款配置。',
        en: 'MoYu previewed the AoLong V6 family on October 2, 2026. Five configurations followed.',
      }] : [...current.highlights, ...old.highlights],
    });
    records.delete(oldId);
  }
}

function groupAlphaCC(records: Map<string, Cube>, cite: (source: Source) => string) {
  const dated = cite({
    id: 'alpha-cc-2012', title: 'Alpha CC1, CC2 and CC3', kind: 'archive', publisher: 'Gamer',
    url: 'https://forum.gamer.com.tw/C.php?bsn=60532&snA=256&tnum=2',
  });
  const note = {
    zh: '2011 年视频只写国甲 CC。2012 年 8 月的消息分别提及 CC1、CC2 和 CC3。此处按代数首次可核的年份排列，具体底色的首售日期待核。',
    en: 'A 2011 video names only the CC family. An August 2012 report identifies CC1, CC2 and CC3 separately. The date is for the generation. Launch dates for individual shell colors remain unconfirmed.',
  };
  // The simulator groups all three generations in one selector. The archive
  // separates generations and keeps white and black shells together.
  for (const key of ['cc1', 'cc2', 'cc3']) {
    const model = key.toUpperCase();
    const name = { zh: '国甲天下 ' + model, en: 'Alpha ' + model };
    const group = key === 'cc2' ? '333-alpha-cc-cc2' : 'archive-alpha-' + key;
    for (const id of [group, '333-alpha-cc-' + key + '-white']) {
      const cube = records.get(id);
      if (!cube) continue;
      const white = id.endsWith('-white');
      const version = key === 'cc2' ? { zh: model, en: model } : white
        ? { zh: '白底贴纸版', en: 'White / Stickered' }
        : { zh: '黑底贴纸版', en: 'Black / Stickered' };
      records.set(id, withDate({
        ...cube,
        name: key === 'cc2' ? name : { zh: name.zh + ' ' + version.zh, en: name.en + ' ' + version.en },
        series: { id: group, name, version, preference: white ? 1 : 0 },
        tags: combine(cube.tags, [name.zh, name.en, cube.name.zh, cube.name.en]),
      }, '2012', 'documented', note, [dated]));
    }
  }
}

function groupYjMgc2(records: Map<string, Cube>, cite: (source: Source) => string) {
  // The two original generations have distinct layouts and separate factory
  // galleries. The shop date is for each model, not for a particular shell.
  const models = [
    {
      id: '222-mgc2', sku: 'YJ8102', size: '50 mm', magnets: 48, date: '2018-09-11',
      official: 'https://www.yjcube.com/2x2x2/mgc-series-level-2',
      chart: 'https://c3.hongcdn.com/uploads-yj/2503/25031702522540780-!j.webp',
      cutaways: ['25031702513169465', '25031702520596414'],
      internals: {
        zh: '初代的角块由三片外壳拼合。原厂拆件图里，角脚和内轨呈象牙色，十字轴呈青色。',
        en: 'Three shell pieces form each corner. YJ shows ivory corner feet and tracks around a turquoise core.',
      },
      store: 'https://www.thecubicle.com/products/yj-mgc-2x2',
      images: ['https://c3.hongcdn.com/uploads-yj/2410/24100802383852517-!p.webp',
        'https://c3.hongcdn.com/uploads-yj/2410/24100802383847857-!p.webp'],
    },
    {
      id: '222-mgc2-elite', sku: 'YJ8122', size: '51 mm', magnets: 36, date: '2020-05-29',
      official: 'https://www.yjcube.com/2x2x2/mgc-elite',
      chart: 'https://c3.hongcdn.com/uploads-yj/2503/25031310522796721-!j.webp',
      cutaways: ['25031310485356110', '25031310511094926', '25031310520703420'],
      internals: {
        zh: '原厂剖面图里，青色十字轴周围的内件有黑色和乳白色两种。两种外壳沿用相同的拼接结构。',
        en: 'YJ shows both black and ivory internals around a turquoise core. The two shell options use the same assembly design.',
      },
      store: 'https://www.thecubicle.com/products/yj-mgc2-elite-2x2',
      images: ['https://c3.hongcdn.com/uploads-yj/2410/24100704095201974-!p.webp',
        'https://c3.hongcdn.com/uploads-yj/2410/24100704095162665-!p.webp'],
    },
  ];
  for (const model of models) {
    const base = records.get(model.id) ?? records.get(model.id + '-stickerless');
    if (!base) continue;
    const family = base.series?.name ?? base.name;
    const title = 'YJ ' + family.en;
    const product = cite({ id: model.id + '-yj', publisher: 'YJ', kind: 'official', title, url: model.official });
    const chart = cite({ id: model.id + '-finish', publisher: 'YJ', kind: 'official', title: title + ' / ORACAL', url: model.chart });
    const cutaways = model.cutaways.map((key, index) => cite({
      id: model.id + '-inside-' + index, publisher: 'YJ', kind: 'official', title: title + ' / ' + (index + 1),
      url: 'https://c3.hongcdn.com/uploads-yj/2503/' + key + '-!j.webp',
    }));
    const added = cite({ id: model.id + '-tc', publisher: 'TheCubicle', kind: 'retailer', title, url: model.store });
    for (const [preference, url] of model.images.entries()) {
      const black = preference === 1;
      const id = black ? model.id + '-black' : base.id;
      const existing = records.get(id) ?? base;
      const tiled = !black && model.sku === 'YJ8122';
      const version = black ? { zh: '黑底贴纸版', en: 'Black / Stickered' }
        : tiled ? { zh: '六色贴片版', en: 'Colored tiles' } : { zh: '六色版', en: 'Stickerless' };
      const name = { zh: family.zh + ' ' + version.zh, en: family.en + ' ' + version.en };
      const surface = black
        ? { zh: '黑色 ABS 外壳贴有 0.13 mm 厚的德国 ORACAL 贴纸。', en: 'The black ABS shell carries 0.13 mm ORACAL stickers made in Germany.' }
        : tiled ? { zh: '六面采用对称的彩色硬质贴片。', en: 'Symmetrical colored plastic tiles form the six faces.' }
        : { zh: '六色 ABS 外壳直接呈色，无需贴纸。', en: 'Colored ABS forms the six faces without stickers.' };
      const note = {
        zh: '日期为 TheCubicle 收录该型号的时间，两种外壳的首售日期待核。',
        en: 'TheCubicle listed this model on this date. The launch date of each shell option remains unconfirmed.',
      };
      const detail = {
        zh: model.sku + ' 配有 ' + model.magnets + ' 颗磁铁。' + surface.zh,
        en: model.sku + ' uses ' + model.magnets + ' magnets. ' + surface.en,
      };
      const refs = combine(existing.sourceIds, [product, chart, ...cutaways], existing.image ? [existing.image.sourceId] : []);
      records.set(id, withDate({
        ...existing, id, name, series: { id: model.id, name: family, version, preference },
        tags: combine(existing.tags, [model.sku, version.zh, version.en], black ? ['ORACAL'] : []),
        highlights: [...existing.highlights, detail, model.internals], sourceIds: refs,
        specs: {
          ...existing.specs, size: model.size,
          weight: existing.specs.weight ?? (model.sku === 'YJ8122' ? '≈ 72 g' : null),
          mechanism: combine(existing.specs.mechanism, ['magnet', black ? 'sticker' : tiled ? 'tiled' : 'split']),
        },
        image: { url, sourceId: product, match: 'exact', alt: name, note: {
          zh: '永骏官网所列的' + version.zh + '。', en: 'YJ factory photograph of the ' + version.en.toLowerCase() + ' version.',
        } },
      }, model.date, 'retailer', note, [added]));
    }
  }
}

export function applyArchiveReview(records: Map<string, Cube>, cite: (source: Source) => string) {
  mergeEarlierEntries(records);
  groupAlphaCC(records, cite);
  groupYjMgc2(records, cite);
  for (const [id, publisher, page, image, added] of editionPhotos) {
    const cube = records.get(id);
    if (!cube) continue;
    const sourceId = cite({
      id: 'edition-' + id, title: cube.name.en, url: page, publisher,
      kind: publisher === 'GANCUBE' ? 'official' : publisher === 'GlobalCube' ? 'archive' : 'retailer',
    });
    let next: Cube = {
      ...cube, sourceIds: combine(cube.sourceIds, cube.image ? [cube.image.sourceId] : [], [sourceId]),
      image: {
        url: image, sourceId, match: 'exact', alt: cube.name,
        note: publisher === 'GlobalCube'
          ? { zh: '图鉴把花木蓝的 Air S 和 Air SM 分栏展示，图片取自对应版本。', en: 'The collector guide shows the Air S and Air SM separately. This photo comes from the matching entry.' }
          : { zh: '图片来自该版本的商品页。', en: 'Photograph from the listing for this edition.' },
      },
    };
    if (added) {
      next = withDate(next, added, 'retailer', {
        zh: '日期取自 TheCubicle 收录这一版本的时间，全球首售日待核。',
        en: 'TheCubicle listed this version on this date. Its worldwide launch date is unconfirmed.',
      }, [sourceId]);
    }
    if (id === 'gan17-jurassic-world' || id === 'gan356-me-jurassic-world') {
      const note = {
        zh: '日期为 GAN 公布联名型号的时间。官方商店随后单独发售了这一版，具体首售日期待核。',
        en: 'This date marks the GAN announcement. Its store later offered this edition separately. The first day of sales remains unconfirmed.',
      };
      next = {
        ...next, status: 'released',
        release: { ...cube.release, note, sourceIds: combine(cube.release.sourceIds, [sourceId]) },
        assessment: { ...cube.assessment, tradeoffs: note, sourceIds: combine(cube.assessment.sourceIds, [sourceId]) },
      };
    }
    records.set(id, next);
  }
  for (const [id, date, note, ...sources] of observations) {
    const cube = records.get(id);
    if (!cube) continue;
    const refs = sources.map(([kind, publisher, url], i) => cite({
      id: 'dated-' + id + '-' + i, kind, publisher, url, title: cube.name.en + ' / ' + publisher,
    }));
    const basis = id === 'yuxin-huanglong-nonmag' ? 'retailer' : sources[0][0] === 'official' ? 'official' : 'documented';
    records.set(id, withDate(cube, date, basis, note, refs));
  }
  const lite = records.get('gan356-xs-lite');
  if (lite) {
    const refs = ['3414', '3422'].map((product, i) => cite({
      id: 'tribox-xs-lite-' + product, publisher: 'tribox', kind: 'retailer',
      url: 'https://store.tribox.com/products/detail.php?product_id=' + product,
      title: i === 0 ? 'GAN356 XS Lite Stickerless' : 'GAN356 XS Lite Black',
    }));
    const summary = {
      zh: '六色简装版保留原版的调节结构，只配黑色内件，包装和收纳盒有变化。黑底简装版沿用原版包装和收纳盒，少了 GAN ROBOT 专用中心盖。',
      en: 'The stickerless Lite keeps the original adjustment system, uses black internals and changes the packaging and case. The black Lite keeps the original packaging and case but omits the GAN ROBOT center caps.',
    };
    records.set(lite.id, {
      ...lite, highlights: [summary, ...lite.highlights], sourceIds: combine(lite.sourceIds, refs),
      tags: combine(lite.tags, ['简装版', '黑色内件', 'black internals']),
      assessment: { ...lite.assessment, summary, tradeoffs: lite.release.note, sourceIds: combine(lite.assessment.sourceIds, refs, lite.release.sourceIds) },
    });
  }
  for (const [id, zh, extra] of [
    ['gan11-m-pro-frosted-black', 'GAN11 M Pro 雾面黑色内件', ['matte', 'stickerless']],
    ['gan11-m-pro-stickered-black', 'GAN11 M Pro 黑底贴纸版', ['sticker']],
    ['gan12-maglev-stickered-black', 'GAN12 MagLev 黑底贴纸版', ['sticker']],
    ['shengshou-pearl-3x3', '圣手 明珠三阶', []],
    ['shengshou-fangyuan-v2-m', '圣手 方圆 V2 M', []],
  ] as const) {
    const cube = records.get(id);
    if (!cube) continue;
    const name = { ...cube.name, zh };
    records.set(id, {
      ...cube, name, tags: combine(cube.tags, [cube.name.zh]),
      image: cube.image ? { ...cube.image, alt: name } : null,
      specs: { ...cube.specs, mechanism: combine(cube.specs.mechanism, [...extra]) },
    });
  }
  for (const [id, zh, en] of [
    ['gan11-m-pro-frosted-black', '雾面免贴纸版有两种内件颜色。这一款配黑色内件，另有原色内件可选。', 'The frosted stickerless version came in two internal colors. This edition uses black internals. Primary internals were also available.'],
    ['gan12-maglev-stickered-black', '这款 GAN12 使用磁悬浮结构，黑色外壳贴有六色贴纸。', 'This GAN12 uses magnetic levitation and six colors of stickers on a black shell.'],
    ['gan356-air-s-floral-blue', 'GAN356 Air S 花木蓝内外同色，全球限量 3000 颗。', 'The GAN356 Air S Floral Blue has matching blue internals and exterior. GAN limited production to 3,000 units.'],
    ['gan356-air-sm-floral-blue', 'GAN356 Air SM 花木蓝采用磁力定位，全球限量 500 颗。', 'The magnetic GAN356 Air SM Floral Blue was limited to 500 units.'],
  ] as const) {
    const cube = records.get(id);
    if (!cube) continue;
    const summary = { zh, en };
    records.set(id, {
      ...cube, highlights: cube.highlights.map(item => item.zh === cube.assessment.summary.zh ? summary : item),
      assessment: { ...cube.assessment, summary },
    });
  }
  const gt = records.get('444-aosu-gt');
  if (gt) records.set(gt.id, { ...gt, status: 'unverified', release: {
    ...gt.release, note: {
      zh: '资料提到少量样品，尚未确认是否正式量产发售。',
      en: 'Accounts mention a handful of units. A commercial production run has yet to be confirmed.',
    },
  } });
}
