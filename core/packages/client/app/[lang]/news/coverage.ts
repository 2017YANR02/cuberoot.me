import type { Story } from './Desk';

type Translate = (zh: string, en: string) => string;
export type Headline = { title: string; publishedAt: string; href: string; section: string; minutes?: number };

// Dated source notes written for these specific articles. Never match by keywords or position.
export function reportsFromChina(t: Translate, items: Headline[]): Story[] {
  const publisher = t('中国体育报', 'China Sports Daily');
  const reports: Story[] = [
    {
      id: 'c30237290', date: '2026-12-14', original: '全国智能魔方大赛广州收官',
      title: t('智能魔方怎样判分？广州收官赛记录每一步转动', 'How smart cubes recorded every turn at the Guangzhou final'),
      summary: t('来自二十多个城市的选手在广州花都同场比赛。智能魔方通过传感器记录转动，再用蓝牙同步数据，供系统计时、判分和赛后核对。',
        'Competitors from over 20 cities met in Huadu, Guangzhou. Sensors logged individual turns and Bluetooth relayed the data for timing, scoring and review.'),
    },
    {
      id: 'c30219384', date: '2026-12-07', original: '以赛事为纽带促进项目规范化建设 中国魔方运动巡回赛总决赛北京举行',
      title: t('五站选拔之后，中国魔方运动巡回赛在北京收官', 'Five qualifiers led to the Chinese cubing tour final in Beijing'),
      summary: t('从江苏东台到湖北随州，五站分站赛选出的选手在北京东城区体育馆会师。报道还介绍了巡回赛如何培养赛事人才、完善竞赛规范。',
        'Five qualifying events brought cubers to the Dongcheng Gymnasium in Beijing. The report also looks at training and competition standards.'),
    },
  ].map(({ id, date, original, title, summary }) => ({
    id, date, title, summary, category: 'news', tag: t('国内报道', 'China'),
    sources: [{ id, name: publisher, title: original, date,
      url: 'https://www.sport.gov.cn/n20001280/n20067662/n20067613/' + id + '/content.html' }],
  }));
  for (const item of items) {
    const id = item.href.match(/^https:\/\/www\.sport\.gov\.cn\/n20001280\/n20067662\/n20067613\/(c\d+)\/content\.html$/)?.[1];
    if (!id || reports.some(r => r.id === id) || !Number.isFinite(Date.parse(item.publishedAt))) continue;
    const { title, publishedAt: date, href: url } = item;
    reports.push({ id, title, date, summary: '', category: 'news', tag: t('国内报道', 'China'),
      sources: [{ id, name: t('国家体育总局', 'General Administration of Sport of China'), title, url, date }] });
  }
  return reports.sort((a,b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

function readingNotes(t: Translate): Record<string, [string, string]> {
  return {
    'which-smart-cube-should-you-buy-in-2026-a-guide-to-the-best-bluetooth-speedcubes': [
      t('2026 年智能魔方怎么选？从手感、预算和蓝牙功能看起', 'Choosing a Bluetooth speedcube in 2026'),
      t('Yact 开发者 Sayed 对比多款蓝牙魔方，梳理转动手感、价格和智能功能各自适合的练习需求。', 'Yact developer Sayed compares Bluetooth cubes by feel, price and training features.'),
    ],
    'robot-solves-rubiks-cube-0-081-seconds-world-record': [
      t('三菱电机的机器人用 0.081 秒还原三阶魔方', 'Mitsubishi Electric robot solves a 3×3 in 0.081 seconds'),
      t('这次挑战在日本名古屋进行。报道介绍了机器人如何把还原时间压到十分之一秒以内，成绩属于机器人项目。', 'The report covers a sub-tenth-of-a-second robot solve in Nagoya, Japan, in the separate robotics category.'),
    ],
    'how-to-interpret-smart-cube-data-and-improve-your-speedcubing': [
      t('看懂智能魔方数据，找出还原时的停顿', 'Finding pauses in smart cube data'),
      t('把一次还原分阶段看，对比步数、转速和停顿时间，判断下一轮练习该重点改进哪一段。', 'Compare move count, turning speed and pauses at each stage to choose a focus for your next practice session.'),
    ],
    'how-to-lubricate-a-smart-cube': [
      t('智能魔方的清洁和润滑', 'Cleaning and lubricating a smart cube'),
      t('这篇指南介绍了清洁、润滑和保养对智能魔方转动手感的影响。', 'A guide to how cleaning, lubricating and maintaining a smart cube affects turning feel.'),
    ],
    '98428': [
      t('Kruxmind 更新，新增相机解魔方功能并扩展智能魔方支持', 'Kruxmind adds a camera solver and more smart cubes'),
      t('SpeedSolving 软件版的更新帖还介绍了 KruxCup 和为 StackChan 制作的机器人计时器。', 'The software thread also covers KruxCup and a robot timer for StackChan.'),
    ],
    '98435': [
      t('MoreTry 天马 X3+ 32M BC 使用再体验', 'MoreTry Tianma X3+ 32M BC revisited'),
      t('一位魔友在 SpeedSolving 器材评测版分享了再次上手这款三阶魔方的感受。', 'A cuber shares a second look at the puzzle in the SpeedSolving review forum.'),
    ],
  };
}

export function publicStories(items: Headline[], forum: boolean, t: Translate): Story[] {
  const notes = readingNotes(t);
  const name = forum ? 'SpeedSolving' : 'Speedcubing.org';
  return items.flatMap(item => {
    const url = URL.parse(item.href);
    if (!url || url.origin !== (forum ? 'https://www.speedsolving.com' : 'https://speedcubing.org')) return [];
    const key = forum ? url.pathname.match(/\.(\d+)\/$/)?.[1] : url.pathname.split('/').pop();
    if (!key || !Number.isFinite(Date.parse(item.publishedAt))) return [];
    const note = Object.hasOwn(notes, key) ? notes[key] : undefined;
    const id = name + '-' + key;
    const date = item.publishedAt;
    const tag = forum ? t('论坛讨论', 'Discussion') : t('专题文章', 'Feature');
    return [{ id, date, title: note?.[0] ?? item.title, summary: note?.[1] ?? '', category: item.section, tag,
      minutes: item.minutes, sources: [{ id, date, name, title: item.title, url: url.href }] }];
  });
}

export type Discovery = Headline & { id: string; original: string; summary: string; model: string };

// Curated cross-references for differently worded reports of the same event.
// A match must point at an article actually returned by the search worker.
const relatedArticles = new Map([
  ['https://news.southcn.com/node_54a44f01a2/2d5b166c20.shtml', 'c30237290'],
  ['https://m.163.com/dy/article/LE1RDMD90514H8NQ.html', 'c30237290'],
]);

// Only merge identical, specific headlines across publishers within three days.
// Preserve the original story ID for bookmarks and include all links in the detail view.
export function mergeDiscoveries(reports: Story[], items: Discovery[], t: Translate) {
  const known = new Set(reports.flatMap(s => s.sources.map(src => src.url)));
  const fresh: Story[] = [];
  const byId = new Map(reports.map(s => [s.id, s]));
  const byTitle = new Map<string, Story>();
  const headline = (s: string) => s.split(/[|｜_]/)[0].normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  for (const s of reports) {
    if (s.category === 'news') byTitle.set(headline(s.sources[0].title), s);
  }
  for (const item of items) {
    const url = item.href;
    if (known.has(url) || !url.startsWith('https://') || !URL.canParse(url)) continue;
    known.add(url);
    const id = 'search-' + item.id;
    const host = new URL(url).hostname.replace(/^www\./, '');
    const name = host === 'news.southcn.com' ? t('南方网', 'Southcn')
      : host === 'm.163.com' ? t('网易', 'NetEase') : host;
    const source = { id, name, url, title: item.original, date: item.publishedAt };
    const title = headline(item.original);
    const match = byId.get(relatedArticles.get(url) ?? '') ?? (title.length >= 12 ? byTitle.get(title) : undefined);
    const credit = t('千问摘要 / ' + item.model, 'Original headline');
    if (match?.date && Math.abs(Date.parse(match.date) - Date.parse(item.publishedAt)) <= 3 * 86400000) {
      if (!match.sources.some(s => s.id.startsWith('search-'))) {
        match.title = t(item.title, match.title);
        match.summary = t(item.summary, match.summary);
        match.tag = t(credit, match.tag ?? 'News');
      }
      match.sources.push(source);
      continue;
    }
    const story = { id, category: item.section, date: item.publishedAt, featured: fresh.length < 6,
      title: t(item.title, item.original), summary: t(item.summary, ''), tag: credit, sources: [source] };
    fresh.push(story);
    byTitle.set(title, story);
  }
  return fresh;
}
