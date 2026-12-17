import type { Cube, Source } from './types';

// Release Date fields copied from the pre-migration catalogue. A dated listing
// is evidence of retail availability, not necessarily a worldwide debut.
const listings: [id: string, date: string, slug: string][] = [
  ['yj-chilong', '2013-10-16', 'chilong-p-1617'],
  ['yj-sulong', '2013-09-27', 'sulong-p-1253'],
  ['diansheng-3x3-metal-cube', '2014-05-30', 'diansheng-metal-cube-p-2985'],
  ['diansheng-mini-3x3-30mm', '2014-08-19', 'diansheng-mini-30mm-p-3366'],
  ['qiyi-3x3', '2013-09-27', 'qiyi-p-1255'],
  ['qiyi-mini-42', '2014-02-21', 'mini-qiyi-42mm-p-2147'],
  ['qiyi-bullfight', '2014-08-04', 'qiyi-bullfight-p-3257'],
  ['qiyi-dimension-3x3', '2015-05-01', 'qiyi-dimension-p-4380'],
];

export function addEarlyRecords(byId: Map<string, Cube>, cite: (source: Source) => string) {
  for (const [id, date, slug] of listings) {
    const cube = byId.get(id);
    if (!cube || (cube.release.date && cube.release.date < date)) continue;
    const key = cite({
      id: 'legacy-listing-' + id, title: cube.name.en + ' / Release Date',
      url: 'https://legacy.thecubicle.us/' + slug + '.html', publisher: 'TheCubicle', kind: 'retailer',
    });
    byId.set(id, {
      ...cube, year: Number(date.slice(0, 4)),
      release: {
        date, precision: 'day', basis: 'retailer', sourceIds: [key, ...cube.release.sourceIds],
        note: {
          zh: '日期来自 TheCubicle 迁站前的商品页。全球首售日待核。',
          en: 'The date comes from the original TheCubicle listing. The worldwide launch date is unconfirmed.',
        },
      },
      sourceIds: [...new Set([...cube.sourceIds, key])],
    });
  }

  const first = byId.get('gan1');
  if (!first) return;
  const press = cite({
    id: 'gan1-interview', kind: 'archive', publisher: '白鲸出海',
    title: '魔方界的“苹果”，他们真的玩到极致', url: 'https://www.baijing.cn/article/47639',
  });
  const contemporary = cite({
    id: 'gan1-discussion', kind: 'archive', publisher: 'SpeedSolving',
    title: '3 NEW PRODUCT', url: 'https://www.speedsolving.com/threads/3-new-product.27813/',
  });
  const wiki = cite({
    id: 'gan1-chronology', kind: 'archive', publisher: 'Speedsolving Wiki',
    title: 'GAN / Ganspuzzle I', url: 'https://www.speedsolving.com/wiki/index.php/Gans',
  });
  const dateNote = {
    zh: '中文报道将 GAN1 追溯到 2010 年。2011 年 3 月的玩家帖已展示公开影像。首售时间尚有分歧。',
    en: 'A Chinese account dates GAN1 to 2010. A video was in circulation by March 2011. Sources disagree on its retail debut.',
  };
  byId.set('gan1', {
    ...first, name: { zh: 'GAN1（初代）', en: 'GAN1 (Ganspuzzle I)' }, year: 2010,
    release: { date: '2010', precision: 'year', basis: 'approximate', note: dateNote,
      sourceIds: [press, contemporary, wiki, ...first.release.sourceIds] },
    sourceIds: [...new Set([...first.sourceIds, press, contemporary, wiki])],
    highlights: [{
      zh: '玩家资料记载，初代尝试了免贴纸的彩色外壳，下一代又采用了贴纸。',
      en: 'Contemporary accounts describe an early stickerless design. Its successor used stickers.',
    }],
    tags: [...first.tags, 'Ganspuzzle I', '免贴纸', 'stickerless'],
    assessment: {
      ...first.assessment, sourceIds: [...first.assessment.sourceIds, press, contemporary, wiki],
      summary: {
        zh: 'GAN 团队确认过初代型号的名称。现存讨论还记录了它与同时代孤鸿在外壳上的差别。',
        en: 'The GAN team confirmed the model name. An early discussion compares its housing with a contemporary GuHong.',
      },
      tradeoffs: {
        zh: '现存影像不足以确认首批零件尺寸、售价和不同批次的具体变化。',
        en: 'The available footage does not establish the first production dimensions, price or changes between batches.',
      },
    },
  });
}
