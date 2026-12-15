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

/** Concise Apple-style subtitle shown inside Bento overview cards (not in hover flyouts). */
export const BENTO_CARD_SUBTITLES: Readonly<Record<string, BentoText>> = {
  // Train
  'alg-training': { zh: 'OLL / PLL / ZBLL 按分组自由抽题与复盘', en: 'Targeted OLL, PLL and ZBLL case drills' },
  'cross-training': { zh: '按步数限定规划底层十字', en: 'Plan bottom cross by move count' },
  'comp-sim': { zh: '五次赛场节奏模拟', en: 'Five-solve match pacing' },
  recognize: { zh: '两面快速判型', en: 'Two-sided last-layer recognition' },
  predict: { zh: '提前看清下一步棱角去向', en: 'Track pieces ahead of each turn' },
  'lsll-training': { zh: '末组槽位衔接顶层', en: 'Last slot into last layer' },
  'time-attack': { zh: '全套公式连续竞速', en: 'Full algorithm set time attack' },
  'roux-training': { zh: '左右双桥与中层复原', en: 'Roux blocks and M-slice practice' },
  'bld-training': { zh: '棱块、角块三循环专项练习', en: '3-cycle drills for edges and corners' },
  memo: { zh: '双字母联想词库与记忆表', en: 'Letter-pair vocabulary and memory tables' },

  // Comp
  competitions: { zh: 'WCA 全球赛程、地图与报名动态', en: 'WCA competitions, map and schedule' },
  'wca-results': { zh: '全球单次与平均排名、选手个人主页', en: 'World rankings and competitor profiles' },
  'wca-stats': { zh: '纪录演变、连冠与国家深度榜单', en: 'Records, streaks and country leaderboards' },
  'online-competitions': { zh: '同步对局与线上赛事专题', en: 'Live brackets and online events' },
  contests: { zh: '周期赛与自定义赛制记录', en: 'Weekly rounds and custom formats' },
  wb: { zh: '非官方世界最佳与特殊项目', en: 'Unofficial world bests across events' },
  prediction: { zh: '按历史走势推演下一次纪录窗口', en: 'Projected record windows from history' },
  calc: { zh: '末把目标线与去头尾均速测算', en: 'Trimmed averages and target solves' },

  // Tool
  'frame-count': { zh: '逐帧测时、分段打点与画面对比', en: 'Frame-by-frame timing and split marks' },
  'puzzle-solver': { zh: '多阶魔方与子阶段最优解搜索', en: 'Optimal and substep puzzle solvers' },
  space: { zh: '交互式三维魔方空间', en: 'Interactive 3D cubing showcase' },
  mosaic: { zh: '图片转魔方像素拼图', en: 'Turn images into cube pixel art' },
  lettering: { zh: '魔方点阵拼出文字', en: 'Dot-matrix lettering with cube tiles' },
  pattern: { zh: '棋盘与回字经典图案', en: 'Classic cube pattern algorithms' },
  draw: { zh: '现场抽签', en: 'Event raffle' },

  // Learn
  regulation: { zh: 'WCA 官方比赛规则中英对照与图解', en: 'Bilingual WCA Regulations with diagrams' },
  'cube-history': { zh: '从 1974 木质原型到现代磁力竞速', en: 'From 1974 prototype to magnetic speedcubes' },
  'math-hub': { zh: '群论结构与上帝之数', en: "Group theory and God's Number" },
  notation: { zh: '基础与宽层转动表示', en: 'Face, slice and wide-turn notation' },
  wiki: { zh: '速拧术语中英词典', en: 'Bilingual speedcubing glossary' },
  quiz: { zh: '魔方知识趣味测验', en: 'Cubing trivia and knowledge quiz' },
  'why-cube': { zh: '给家长与入门者的科普', en: 'Why cubing matters for beginners' },
  teachers: { zh: '按城市与项目查找认证教练与线下机构', en: 'Find certified coaches and cubing schools' },
  platform: { zh: '系统课程与学习进度', en: 'Structured courses and progress' },
  'teaching-management': { zh: '班级、教案与教学管理', en: 'Classes, curricula and school tools' },
  'learning-center': { zh: '个人学习任务与练习入口', en: 'Personal assignments and study hub' },

  // Community
  forum: { zh: '讨论、复盘与话题交流', en: 'Discussions, recons and community' },
  dev: { zh: '更新日志、架构与开源工具', en: 'Changelog, architecture and open tools' },
  site: { zh: '魔方站点索引', en: 'Curated cubing directory' },
  feedback: { zh: '问题与建议', en: 'Issues and ideas' },
  music: { zh: '练魔方时的专注歌单', en: 'Focus playlists for practice' },
  blog: { zh: '长文笔记与幕后记录', en: 'Long-form notes and updates' },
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
    'lsll-training': 'train-specialty',
    'time-attack': 'train-specialty',
    'roux-training': 'train-specialty',
    'bld-training': 'train-bld',
    memo: 'train-bld',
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

  appendEqualRow(slots, specialty, 'train', 'wide', editable, 'card-');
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
