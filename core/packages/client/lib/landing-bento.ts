/**
 * Bento grid layout definitions and same-tier reorder helpers for the five
 * category overview tabs (train, comp, tool, learn, other).
 *
 * Cards keep their single-source directory identity in `@cuberoot/shared/site-directory`.
 * Hover flyout menus, the homepage hero grid, and the admin tab remain unchanged.
 */

export type BentoSectionId = 'train' | 'comp' | 'tool' | 'learn' | 'other';

export type BentoVariant = 'hero' | 'wide' | 'medium' | 'tall' | 'compact' | 'utility';

export interface BentoText {
  zh: string;
  en: string;
}

export interface BentoSlot<T extends { id: string }> {
  card: T;
  span: number;
  rowSpan?: number;
  mobileSpan: 1 | 2;
  variant: BentoVariant;
  tierId: string;
  editable: boolean;
  idPrefix: string;
}

export interface BentoSecondaryGroupPlan<T extends { id: string }> {
  id: string;
  label?: BentoText;
  layout: 'bento' | 'utility';
  slots: BentoSlot<T>[];
}

export interface BentoSectionPlan<T extends { id: string }> {
  primarySlots: BentoSlot<T>[];
  secondaryGroups: BentoSecondaryGroupPlan<T>[];
  tierById: ReadonlyMap<string, string>;
  draggableIds: ReadonlySet<string>;
}

export interface BentoSecondaryGroupInput<T extends { id: string }> {
  id: string;
  label?: BentoText;
  cards: T[];
  extraCards: T[];
}

const BENTO_SECTION_IDS = new Set<string>(['train', 'comp', 'tool', 'learn', 'other']);

export function isBentoSection(sectionId: string): sectionId is BentoSectionId {
  return BENTO_SECTION_IDS.has(sectionId);
}

/** Short visible labels with full descriptions for the tooltip. */
export const BENTO_CARD_SUBTITLES: Readonly<Record<string, BentoText & { description: BentoText }>> = {
  // Train
  'alg-training': { zh: '自选公式，计时练习与复盘', en: 'Timed drills and review',
    description: { zh: '自选公式集和分组，抽题练习、计时复盘', en: 'Choose sets and groups for timed drills and review' } },
  'cross-training': { zh: '十字与拓展十字', en: 'Cross & Xcross',
    description: { zh: '练习十字与拓展十字，对照最优解', en: 'Practice Cross and Xcross with optimal solutions' } },
  'comp-sim': { zh: '模拟比赛与历史重赛', en: 'Simulate or replay',
    description: { zh: '按赛制模拟或重赛历史轮次，设目标、记失误、看复盘', en: 'Simulate or replay rounds, track goals and review mistakes' } },
  recognize: { zh: '看特征识别公式', en: 'Spot cases',
    description: { zh: '观察魔方特征，练习快速识别公式情况', en: 'Recognize cases from sticker patterns' } },
  predict: { zh: '预判块的位置与朝向', en: 'Track pieces',
    description: { zh: '用随机或自选转动，预判块的位置与朝向', en: 'Track pieces through random or custom moves' } },
  'f2l-orientation': { zh: '棱块色向与转体', en: 'Edges and rotations',
    description: { zh: '判断 F2L 棱和黄棱的色向，预判转体后的变化', en: 'Read F2L and yellow edges before and after a rotation' } },
  'lsll-training': { zh: '练习末槽与顶层衔接', en: 'Slot to last layer',
    description: { zh: '选练末槽与顶层的衔接，计时复习', en: 'Choose and time last-slot and last-layer cases' } },
  'time-attack': { zh: '自选公式分组计时', en: 'Timed sets',
    description: { zh: '自选项目、公式集和顺序，分组连拧计时', en: 'Chain timed cases by event, set and order' } },
  'mirror-cross': { zh: '十字、角块与中层棱', en: 'Match by shape',
    description: { zh: '看形状找十字、第一层角块和第二层棱块', en: 'Find the cross, first-layer corners and middle edges by shape' } },
  'roux-training': { zh: '搭桥、CMLL 与 LSE', en: 'Blocks, CMLL & LSE',
    description: { zh: '分析左桥，练习搭桥、CMLL 和 LSE', en: 'Analyze first blocks and drill blocks, CMLL and LSE' } },
  'bld-training': { zh: '读码、记忆、公式与奇偶', en: 'Memo, algs & parity',
    description: { zh: '读码与记忆、棱角公式、浮动、编组和奇偶训练', en: 'Memo, tracing, edge and corner algs, floats, pairs and parity' } },
  memo: { zh: '查找与共编联想词', en: 'Letter-pair words',
    description: { zh: '查字母对联想词，投票、共编或记录个人用词', en: 'Look up, vote on and save letter-pair associations' } },
  // Comp
  competitions: { zh: '全球赛程、地图、报名与历届比赛', en: 'Calendar, map, entry and archives',
    description: { zh: '查全球赛程、地图、报名信息和历届比赛', en: 'Explore schedules, maps, registration and past competitions' } },
  'wca-results': { zh: '选手排名、纪录与奖牌', en: 'Ranks & medals',
    description: { zh: '查选手成绩、排名、纪录和获奖情况', en: 'Competitor results, rankings, records and medals' } },
  'wca-stats': { zh: '排名、纪录与历史趋势', en: 'Ranks & trends',
    description: { zh: '从选手、地区和比赛看排名、纪录与历史趋势', en: 'Rankings, records and trends by competitor, region and competition' } },
  'online-competitions': { zh: '报名与查成绩', en: 'Entry & results',
    description: { zh: '自助赛、视频监督赛和线下合作赛的报名与成绩', en: 'Enter self-run, video-supervised and in-person events and view results' } },
  contests: { zh: '成绩、排名与纪录', en: 'Results & records',
    description: { zh: '查非官方赛事、选手成绩、排名和各地纪录', en: 'Look up contests, competitors, rankings and regional records' } },
  wb: { zh: '特殊项目与团体纪录', en: 'Solo & team bests',
    description: { zh: '查非官方项目、特殊玩法和团体纪录', en: 'Explore unofficial events, special formats and team bests' } },
  prediction: { zh: '走势、极限与概率', en: 'Trends, limits & odds',
    description: { zh: '各项目的纪录走势、极限估计与突破概率', en: 'Record trends, estimated limits and breakthrough odds by event' } },
  calc: { zh: '平均、对决与直播', en: 'Averages & duels',
    description: { zh: '算平均和末把目标，对比成绩、模拟对决与直播', en: 'Compare results, calculate averages and targets, simulate matches or follow live' } },
  // Tool
  'frame-count': { zh: '数帧计时、视频复盘与边拍边复盘', en: 'Frame timing and video reconstruction',
    description: { zh: '数帧计时、分段导出、视频复盘，也可用摄像头计时或边拍边复盘', en: 'Time frames, mark splits and export clips. Reconstruct videos or time and review live camera solves.' } },
  'puzzle-solver': { zh: '打乱与涂色求解', en: 'Scramble or paint',
    description: { zh: '输入打乱或涂色，求解多种魔方和子步骤', en: 'Solve puzzles and substeps from scrambles or painted states' } },
  space: { zh: '摆放魔方与切换视角', en: 'Arrange cubes',
    description: { zh: '摆放和转动魔方，切换视角、保存布局', en: 'Arrange and rotate cubes, change views and save layouts' } },
  mosaic: { zh: '图片转魔方拼图', en: 'Photo mosaics',
    description: { zh: '将图片转成魔方拼图，调整配色和尺寸', en: 'Turn photos into mosaics and adjust colors and size' } },
  lettering: { zh: '文字点阵与拼字公式', en: 'Text to algs',
    description: { zh: '生成文字或符号的点阵和拼字公式', en: 'Generate pixel patterns and algorithms for text and symbols' } },
  pattern: { zh: '查找图案与公式', en: 'Patterns & algs',
    description: { zh: '按分类浏览图案，查看公式或搜索图案', en: 'Browse patterns by category, look up algorithms or search' } },
  draw: { zh: '抽签与联想词训练', en: 'Draws & memo',
    description: { zh: '名单抽奖、比赛选手抽签和盲拧联想词训练', en: 'Draw from lists or competition entries, or drill letter pairs' } },
  // Learn
  regulation: { zh: '中英对照与规则图解', en: 'Bilingual rules and diagrams',
    description: { zh: '中英对照查阅 WCA 比赛规则与图解', en: 'Read WCA rules with bilingual text and diagrams' } },
  'cube-history': { zh: '项目演变与型号对比', en: 'History & models',
    description: { zh: '看 WCA 各项目的演变，比较旗舰型号和原厂版本', en: 'Explore WCA event history and compare flagship puzzles and versions' } },
  'math-hub': { zh: '理论、证明与演示', en: 'Proofs & demos',
    description: { zh: '群论、图论、三阶上帝之数、数学证明与互动演示', en: 'Group and graph theory, 3×3 God\'s Number, proofs and interactive demos' } },
  notation: { zh: '转动图解与动画', en: 'Move diagrams',
    description: { zh: '对照图解和动画，查比赛记号、扩展写法与异形转法', en: 'Diagrams and animations for WCA, extended and non-WCA notation' } },
  wiki: { zh: '中英术语与缩写', en: 'Terms & acronyms',
    description: { zh: '中英对照查术语、缩写和释义', en: 'Look up cubing terms and abbreviations in Chinese and English' } },
  quiz: { zh: '分类答题与解析', en: 'Quiz & answers',
    description: { zh: '按主题和难度答题，查看答案与解析', en: 'Choose a topic and level, then check answers and explanations' } },
  'why-cube': { zh: '魔方锻炼哪些能力', en: 'Skills you build',
    description: { zh: '给家长与新手讲解魔方能锻炼哪些能力', en: 'A guide to the skills cubing develops for families and beginners' } },
  teachers: { zh: '查找或发布教学信息', en: 'Find or list tutors',
    description: { zh: '找老师与机构，查授课方式、联系或发布介绍', en: 'Find teachers and schools, check lesson options or list a profile' } },
  platform: { zh: '课程与学习记录', en: 'Courses & activity',
    description: { zh: '查课程、讲师、机构与活动，管理订单和学习记录', en: 'Courses, instructors, schools, events, orders and learning history' } },
  'teaching-management': { zh: '校区、班级与任务', en: 'Classes & tasks',
    description: { zh: '管理机构、校区、班级、学员和训练任务', en: 'Manage schools, campuses, classes, students and assignments' } },
  'learning-center': { zh: '周报、反馈与任务', en: 'Reports & tasks',
    description: { zh: '查教学周报、课后反馈与训练任务', en: 'Weekly reports, lesson feedback and practice assignments' } },
  // Community
  forum: { zh: '发帖讨论与分享复盘', en: 'Posts & recons',
    description: { zh: '浏览各版块新帖、分享复盘、参与讨论', en: 'Browse boards, share reconstructions and join discussions' } },
  dev: { zh: '更新、架构与工具', en: 'Updates & tools',
    description: { zh: '更新日志、系统架构、算法原理与开发工具', en: 'Changelog, architecture, algorithms and developer tools' } },
  site: { zh: '分类查找魔方网站', en: 'Site directory',
    description: { zh: '按话题、项目、解法或地区查找魔方网站', en: 'Find cubing sites by topic, event, method or region' } },
  feedback: { zh: '提建议、查进度', en: 'Send & track',
    description: { zh: '提交问题与建议，查进展、看回复', en: 'Share ideas, report issues and track replies' } },
  music: { zh: '曲库、队列与歌词', en: 'Queue & lyrics',
    description: { zh: '搜索曲库、管理播放队列、查看同步歌词', en: 'Search tracks, manage the queue and follow synced lyrics' } },
  blog: { zh: '长文与幕后记录', en: 'Notes & stories',
    description: { zh: '长文笔记与幕后记录', en: 'Long-form notes and updates' } },
};

/**
 * Explicit Bento tier membership per section.
 * Only cards sharing the exact same tierId can be drag-reordered with each other.
 * Single-card tiers only allow toggling lock/unlock in edit mode.
 */
const SECTION_CARD_TIERS: Readonly<Record<BentoSectionId, Readonly<Record<string, string>>>> = {
  train: {
    'alg-training': 'train-hero',
    'cross-training': 'train-focus',
    predict: 'train-focus',
    'comp-sim': 'train-quick',
    recognize: 'train-quick',
    'f2l-orientation': 'train-specialty',
    'lsll-training': 'train-specialty',
    'time-attack': 'train-specialty',
    'roux-training': 'train-specialty',
    'mirror-cross': 'train-specialty',
    'bld-training': 'train-bld',
    memo: 'train-bld',
    'cubing-lab': 'train-utility',
    'color-test': 'train-utility',
    blddb: 'train-utility',
    trainer: 'train-utility',
    cstimer: 'train-utility',
  },
  comp: {
    competitions: 'comp-wca-hero',
    'wca-results': 'comp-wca-wide',
    'wca-stats': 'comp-wca-wide',
    'online-competitions': 'comp-community',
    contests: 'comp-community',
    wb: 'comp-community',
    prediction: 'comp-analysis',
    calc: 'comp-analysis',
  },
  tool: {
    'frame-count': 'tool-lead',
    'puzzle-solver': 'tool-core',
    calc: 'tool-core',
    space: 'tool-core',
    mosaic: 'tool-creative-lead',
    lettering: 'tool-creative-mid',
    pattern: 'tool-creative-mid',
    draw: 'tool-creative-mini',
    solver: 'tool-utility',
    paint: 'tool-utility',
    documents: 'tool-utility',
    meet: 'tool-utility',
    drive: 'tool-utility',
    timezone: 'tool-utility',
    icon: 'tool-utility',
  },
  learn: {
    regulation: 'learn-hero',
    'cube-history': 'learn-feature',
    'math-hub': 'learn-math',
    notation: 'learn-notation',
    wiki: 'learn-guides',
    quiz: 'learn-guides',
    'why-cube': 'learn-guides',
    teachers: 'learn-courses',
    platform: 'learn-courses',
    'teaching-management': 'learn-courses',
    'learning-center': 'learn-courses',
  },
  other: {
    forum: 'other-forum',
    dev: 'other-mid',
    site: 'other-mid',
    feedback: 'other-feedback',
    music: 'other-more',
    blog: 'other-more',
  },
};

export function getBentoTierId(sectionId: string, cardId: string): string {
  if (!isBentoSection(sectionId)) return `${sectionId}-default`;
  return SECTION_CARD_TIERS[sectionId][cardId] ?? `${sectionId}-extra`;
}

export function canSwapBentoCards(sectionId: string, activeId: string, overId: string): boolean {
  if (activeId === overId) return false;
  if (!isBentoSection(sectionId)) return true;
  return getBentoTierId(sectionId, activeId) === getBentoTierId(sectionId, overId);
}

/**
 * Reorder two cards in `orderedIds` only if they belong to the same Bento tier.
 * Moving an item within a tier keeps the relative order of every other tier invariant.
 */
export function reorderWithinBentoTier(
  sectionId: string,
  orderedIds: readonly string[],
  activeId: string,
  overId: string,
): string[] | null {
  if (!canSwapBentoCards(sectionId, activeId, overId)) return null;
  const oldIndex = orderedIds.indexOf(activeId);
  const newIndex = orderedIds.indexOf(overId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return null;
  const next = [...orderedIds];
  const [moved] = next.splice(oldIndex, 1);
  next.splice(newIndex, 0, moved);
  return next;
}

/** Distribute 12 desktop columns cleanly across N peer cards in a balanced row. */
function balancedSpans(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [12];
  if (count === 2) return [6, 6];
  if (count === 3) return [4, 4, 4];
  if (count === 4) return [3, 3, 3, 3];
  return Array.from({ length: count }, () => 4);
}

/** Assign mobile 2-col spans so odd last items expand cleanly instead of leaving an orphan. */
function balancedMobileSpans(count: number, preferWide = false): (1 | 2)[] {
  if (count <= 0) return [];
  if (preferWide || count === 1) return Array.from({ length: count }, () => 2 as const);
  return Array.from({ length: count }, (_, index) =>
    (count % 2 === 1 && index === count - 1 ? 2 : 1) as 1 | 2,
  );
}

function makeSlot<T extends { id: string }>(
  card: T,
  sectionId: BentoSectionId,
  config: {
    span: number;
    rowSpan?: number;
    mobileSpan: 1 | 2;
    variant: BentoVariant;
    editable: boolean;
    idPrefix: string;
  },
): BentoSlot<T> {
  return {
    card,
    span: config.span,
    ...(config.rowSpan ? { rowSpan: config.rowSpan } : {}),
    mobileSpan: config.mobileSpan,
    variant: config.variant,
    tierId: getBentoTierId(sectionId, card.id),
    editable: config.editable,
    idPrefix: config.idPrefix,
  };
}

function appendEqualRow<T extends { id: string }>(
  target: BentoSlot<T>[],
  cards: readonly T[],
  sectionId: BentoSectionId,
  variant: BentoVariant,
  editable: boolean,
  idPrefix: string,
  preferMobileWide = false,
) {
  const spans = balancedSpans(cards.length);
  const mobileSpans = balancedMobileSpans(cards.length, preferMobileWide);
  cards.forEach((card, index) => {
    target.push(makeSlot(card, sectionId, {
      span: spans[index] ?? 4,
      mobileSpan: mobileSpans[index] ?? 2,
      variant,
      editable,
      idPrefix,
    }));
  });
}

function buildTrainPrimary<T extends { id: string }>(cards: readonly T[], editable: boolean): BentoSlot<T>[] {
  const byTier = (tier: string) => cards.filter((card) => getBentoTierId('train', card.id) === tier);
  const hero = byTier('train-hero');
  const focus = byTier('train-focus');
  const quick = byTier('train-quick');
  const specialty = byTier('train-specialty');
  const bld = byTier('train-bld');
  const extras = cards.filter((card) => !['train-hero', 'train-focus', 'train-quick', 'train-specialty', 'train-bld'].includes(getBentoTierId('train', card.id)));

  const slots: BentoSlot<T>[] = [];
  const rightCards = focus.length + quick.length;

  if (hero.length === 1 && rightCards > 0) {
    // Interlocking 5x2 hero + right 2-row 7-col showcase.
    const row1: Array<{ card: T; variant: BentoVariant; baseSpan: number }> = [];
    const row2: Array<{ card: T; variant: BentoVariant; baseSpan: number }> = [];
    if (focus[0]) row1.push({ card: focus[0], variant: 'wide', baseSpan: 4 });
    if (quick[0]) row1.push({ card: quick[0], variant: 'medium', baseSpan: 3 });
    if (quick[1]) row2.push({ card: quick[1], variant: 'medium', baseSpan: 3 });
    if (focus[1]) row2.push({ card: focus[1], variant: 'wide', baseSpan: 4 });

    const twoRows = row1.length > 0 && row2.length > 0;
    slots.push(makeSlot(hero[0], 'train', {
      span: 5,
      rowSpan: twoRows ? 2 : undefined,
      mobileSpan: 2,
      variant: 'hero',
      editable,
      idPrefix: 'card-',
    }));

    const rightOrdered = [...row1, ...row2];
    const rightMobileSpans = balancedMobileSpans(rightOrdered.length);
    let mobileCursor = 0;

    for (const row of [row1, row2]) {
      if (row.length === 0) continue;
      row.forEach((item) => {
        slots.push(makeSlot(item.card, 'train', {
          span: row.length === 1 ? 7 : item.baseSpan,
          mobileSpan: rightMobileSpans[mobileCursor++] ?? 1,
          variant: item.variant,
          editable,
          idPrefix: 'card-',
        }));
      });
    }
  } else {
    appendEqualRow(slots, [...hero, ...focus, ...quick], 'train', 'wide', editable, 'card-');
  }

  // Five drills fit in two complete rows, with the last two sharing the second.
  const rows = specialty.length === 5 ? [specialty.slice(0, 3), specialty.slice(3)] : [specialty];
  for (const row of rows) appendEqualRow(slots, row, 'train', 'wide', editable, 'card-');
  appendEqualRow(slots, bld, 'train', 'compact', editable, 'card-', true);
  appendEqualRow(slots, extras, 'train', 'medium', editable, 'card-');
  return slots;
}

function buildCompPrimary<T extends { id: string }>(
  leadingCards: readonly T[],
  primaryCards: readonly T[],
  editable: boolean,
): BentoSlot<T>[] {
  const slots: BentoSlot<T>[] = [];
  const hero = leadingCards.find((card) => card.id === 'competitions');
  const wideWca = leadingCards.filter((card) => card.id !== 'competitions');

  if (hero && wideWca.length > 0) {
    slots.push(makeSlot(hero, 'comp', {
      span: 5,
      rowSpan: wideWca.length >= 2 ? 2 : undefined,
      mobileSpan: 2,
      variant: 'hero',
      editable: false,
      idPrefix: 'comp-ref-',
    }));
    wideWca.forEach((card) => {
      slots.push(makeSlot(card, 'comp', {
        span: 7,
        mobileSpan: 2,
        variant: 'wide',
        editable: false,
        idPrefix: 'comp-ref-',
      }));
    });
  } else {
    appendEqualRow(slots, leadingCards, 'comp', 'wide', false, 'comp-ref-', true);
  }

  appendEqualRow(slots, primaryCards, 'comp', 'medium', editable, 'card-');
  return slots;
}

function buildToolPrimary<T extends { id: string }>(cards: readonly T[], editable: boolean): BentoSlot<T>[] {
  const slots: BentoSlot<T>[] = [];
  const lead = cards.filter((card) => getBentoTierId('tool', card.id) === 'tool-lead');
  const core = cards.filter((card) => getBentoTierId('tool', card.id) !== 'tool-lead');

  if (lead.length === 1 && core.length === 2) {
    // 3 primary cards: 6 + 3 + 3 so both core cards share equal width and reorder cleanly.
    slots.push(makeSlot(lead[0], 'tool', { span: 6, mobileSpan: 2, variant: 'tall', editable, idPrefix: 'card-' }));
    core.forEach((card) => {
      slots.push(makeSlot(card, 'tool', { span: 3, mobileSpan: 1, variant: 'tall', editable, idPrefix: 'card-' }));
    });
  } else if (lead.length === 1 && core.length === 3) {
    // 4 primary cards (including space): balanced 2x2 grid, all 3 core cards equal 6 cols.
    slots.push(makeSlot(lead[0], 'tool', { span: 6, mobileSpan: 2, variant: 'tall', editable, idPrefix: 'card-' }));
    core.forEach((card) => {
      slots.push(makeSlot(card, 'tool', { span: 6, mobileSpan: 2, variant: 'tall', editable, idPrefix: 'card-' }));
    });
  } else if (lead.length === 1 && core.length === 1) {
    slots.push(makeSlot(lead[0], 'tool', { span: 6, mobileSpan: 2, variant: 'tall', editable, idPrefix: 'card-' }));
    slots.push(makeSlot(core[0], 'tool', { span: 6, mobileSpan: 2, variant: 'tall', editable, idPrefix: 'card-' }));
  } else {
    appendEqualRow(slots, [...lead, ...core], 'tool', 'tall', editable, 'card-');
  }

  return slots;
}

function buildToolCreative<T extends { id: string }>(cards: readonly T[], editable: boolean): BentoSlot<T>[] {
  const lead = cards.filter((card) => getBentoTierId('tool', card.id) === 'tool-creative-lead');
  const mid = cards.filter((card) => getBentoTierId('tool', card.id) === 'tool-creative-mid');
  const mini = cards.filter((card) => getBentoTierId('tool', card.id) === 'tool-creative-mini');
  const rest = cards.filter((card) => !['tool-creative-lead', 'tool-creative-mid', 'tool-creative-mini'].includes(getBentoTierId('tool', card.id)));

  const ordered = [...lead, ...mid, ...mini, ...rest];
  if (lead.length === 1 && mid.length === 2 && mini.length === 1 && rest.length === 0) {
    return [
      makeSlot(lead[0], 'tool', { span: 4, mobileSpan: 1, variant: 'tall', editable, idPrefix: 'card-' }),
      makeSlot(mid[0], 'tool', { span: 3, mobileSpan: 1, variant: 'tall', editable, idPrefix: 'card-' }),
      makeSlot(mid[1], 'tool', { span: 3, mobileSpan: 1, variant: 'tall', editable, idPrefix: 'card-' }),
      makeSlot(mini[0], 'tool', { span: 2, mobileSpan: 1, variant: 'tall', editable, idPrefix: 'card-' }),
    ];
  }

  const slots: BentoSlot<T>[] = [];
  appendEqualRow(slots, ordered, 'tool', 'tall', editable, 'card-');
  return slots;
}

function buildLearnPrimary<T extends { id: string }>(cards: readonly T[], editable: boolean): BentoSlot<T>[] {
  const hero = cards.filter((card) => getBentoTierId('learn', card.id) === 'learn-hero');
  const feature = cards.filter((card) => getBentoTierId('learn', card.id) === 'learn-feature');
  const math = cards.filter((card) => getBentoTierId('learn', card.id) === 'learn-math');
  const notation = cards.filter((card) => getBentoTierId('learn', card.id) === 'learn-notation');
  const extras = cards.filter((card) => !['learn-hero', 'learn-feature', 'learn-math', 'learn-notation'].includes(getBentoTierId('learn', card.id)));

  const slots: BentoSlot<T>[] = [];
  const bottomRight = [...math, ...notation];

  if (hero.length === 1 && (feature.length > 0 || bottomRight.length > 0)) {
    const hasTwoRows = feature.length > 0 && bottomRight.length > 0;
    slots.push(makeSlot(hero[0], 'learn', {
      span: 5,
      rowSpan: hasTwoRows ? 2 : undefined,
      mobileSpan: 2,
      variant: 'hero',
      editable,
      idPrefix: 'card-',
    }));
    feature.forEach((card) => {
      slots.push(makeSlot(card, 'learn', {
        span: 7,
        mobileSpan: 2,
        variant: 'wide',
        editable,
        idPrefix: 'card-',
      }));
    });
    if (bottomRight.length === 2) {
      slots.push(makeSlot(bottomRight[0], 'learn', { span: 4, mobileSpan: 1, variant: 'wide', editable, idPrefix: 'card-' }));
      slots.push(makeSlot(bottomRight[1], 'learn', { span: 3, mobileSpan: 1, variant: 'medium', editable, idPrefix: 'card-' }));
    } else if (bottomRight.length === 1) {
      slots.push(makeSlot(bottomRight[0], 'learn', { span: 7, mobileSpan: 2, variant: 'wide', editable, idPrefix: 'card-' }));
    }
  } else {
    appendEqualRow(slots, [...hero, ...feature, ...bottomRight], 'learn', 'wide', editable, 'card-');
  }

  appendEqualRow(slots, extras, 'learn', 'medium', editable, 'card-');
  return slots;
}

function buildOtherPrimary<T extends { id: string }>(cards: readonly T[], editable: boolean): BentoSlot<T>[] {
  const forum = cards.filter((card) => getBentoTierId('other', card.id) === 'other-forum');
  const mid = cards.filter((card) => getBentoTierId('other', card.id) === 'other-mid');
  const feedback = cards.filter((card) => getBentoTierId('other', card.id) === 'other-feedback');
  const rest = cards.filter((card) => !['other-forum', 'other-mid', 'other-feedback'].includes(getBentoTierId('other', card.id)));

  if (forum.length === 1 && mid.length === 2 && feedback.length === 1 && rest.length === 0) {
    return [
      makeSlot(forum[0], 'other', { span: 4, mobileSpan: 1, variant: 'medium', editable, idPrefix: 'card-' }),
      makeSlot(mid[0], 'other', { span: 3, mobileSpan: 1, variant: 'medium', editable, idPrefix: 'card-' }),
      makeSlot(mid[1], 'other', { span: 3, mobileSpan: 1, variant: 'medium', editable, idPrefix: 'card-' }),
      makeSlot(feedback[0], 'other', { span: 2, mobileSpan: 1, variant: 'medium', editable, idPrefix: 'card-' }),
    ];
  }

  const slots: BentoSlot<T>[] = [];
  appendEqualRow(slots, [...forum, ...mid, ...feedback, ...rest], 'other', 'medium', editable, 'card-');
  return slots;
}

export function buildBentoSectionPlan<T extends { id: string }>(params: {
  sectionId: BentoSectionId;
  leadingCards: readonly T[];
  primaryCards: readonly T[];
  secondaryGroups: readonly BentoSecondaryGroupInput<T>[];
  editable: boolean;
}): BentoSectionPlan<T> {
  const { sectionId, leadingCards, primaryCards, secondaryGroups, editable } = params;

  let primarySlots: BentoSlot<T>[];
  switch (sectionId) {
    case 'train':
      primarySlots = buildTrainPrimary(primaryCards, editable);
      break;
    case 'comp':
      primarySlots = buildCompPrimary(leadingCards, primaryCards, editable);
      break;
    case 'tool':
      primarySlots = buildToolPrimary(primaryCards, editable);
      break;
    case 'learn':
      primarySlots = buildLearnPrimary(primaryCards, editable);
      break;
    case 'other':
      primarySlots = buildOtherPrimary(primaryCards, editable);
      break;
  }

  const secondaryPlans: BentoSecondaryGroupPlan<T>[] = secondaryGroups.map((group) => {
    const isUtilityGroup = (sectionId === 'train' && group.id === 'secondary')
      || (sectionId === 'tool' && group.id === 'general');

    if (isUtilityGroup) {
      const slots: BentoSlot<T>[] = [
        ...group.cards.map((card) => makeSlot(card, sectionId, {
          span: 3,
          mobileSpan: 1,
          variant: 'utility',
          editable,
          idPrefix: 'card-',
        })),
        ...group.extraCards.map((card) => makeSlot(card, sectionId, {
          span: 3,
          mobileSpan: 1,
          variant: 'utility',
          editable: false,
          idPrefix: `${sectionId}-ref-`,
        })),
      ];
      return { id: group.id, label: group.label, layout: 'utility', slots };
    }

    if (sectionId === 'tool' && group.id === 'creative') {
      return {
        id: group.id,
        label: group.label,
        layout: 'bento',
        slots: buildToolCreative(group.cards, editable),
      };
    }

    // Balanced feature Bento row (comp analysis, learn guides/courses, community more).
    const allItems = [
      ...group.cards.map((card) => ({ card, itemEditable: editable, idPrefix: 'card-' })),
      ...group.extraCards.map((card) => ({ card, itemEditable: false, idPrefix: `${sectionId}-ref-` })),
    ];
    const spans = balancedSpans(allItems.length);
    const preferWideMobile = sectionId === 'comp' || sectionId === 'other' || group.id === 'courses';
    const mobileSpans = balancedMobileSpans(allItems.length, preferWideMobile);

    const slots: BentoSlot<T>[] = allItems.map((item, index) => makeSlot(item.card, sectionId, {
      span: spans[index] ?? 6,
      mobileSpan: mobileSpans[index] ?? 2,
      variant: 'compact',
      editable: item.itemEditable,
      idPrefix: item.idPrefix,
    }));
    return { id: group.id, label: group.label, layout: 'bento', slots };
  });

  const tierById = new Map<string, string>();
  const editableCountByTier = new Map<string, number>();

  const registerSlot = (slot: BentoSlot<T>) => {
    if (slot.idPrefix !== 'card-') return;
    tierById.set(slot.card.id, slot.tierId);
    if (slot.editable) {
      editableCountByTier.set(slot.tierId, (editableCountByTier.get(slot.tierId) ?? 0) + 1);
    }
  };

  primarySlots.forEach(registerSlot);
  secondaryPlans.forEach((group) => group.slots.forEach(registerSlot));

  const draggableIds = new Set<string>();
  if (editable) {
    for (const [cardId, tierId] of tierById) {
      if ((editableCountByTier.get(tierId) ?? 0) >= 2) {
        draggableIds.add(cardId);
      }
    }
  }

  return {
    primarySlots,
    secondaryGroups: secondaryPlans,
    tierById,
    draggableIds,
  };
}
