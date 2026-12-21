import type { GroupId, Site } from './data/types';

export interface BilingualLabel {
  readonly en: string;
  readonly zh: string;
}

export interface SiteSubcategory {
  readonly id: string;
  readonly categoryId: SiteCategoryId;
  readonly label: BilingualLabel;
  readonly aliases: readonly string[];
}

export interface SiteCategory {
  readonly id: SiteCategoryId;
  readonly label: BilingualLabel;
  /** Sites that lack an explicit functional tag still fall into their primary category via `site.group`. */
  readonly fallbackGroups: readonly GroupId[];
  readonly subcategories: readonly SiteSubcategory[];
}

export interface SiteAttributeTag {
  readonly id: string;
  readonly label: BilingualLabel;
  readonly aliases: readonly string[];
}

export type SiteCategoryId =
  | 'algorithms'
  | 'community'
  | 'competition'
  | 'solvers'
  | 'timing'
  | 'shop';

const norm = (value: string): string => value.trim().toLowerCase();

/**
 * Two-level functional taxonomy for /site:
 *   Level 1: 6 clean, high-level site types (fits on a single row).
 *   Level 2: focused subcategories revealed only for the selected Level 1 type.
 */
/** Top high-frequency subcategories surfaced as 1-click shortcuts when "All" is selected. */
export const FEATURED_SUBCATEGORY_IDS: readonly string[] = [
  'tutorial',
  'alg-db',
  'trainer',
  'solver',
  'stats',
  'alg-tool',
  'simulator',
  'timer',
];

export const SITE_CATEGORIES: readonly SiteCategory[] = [
  {
    id: 'algorithms',
    label: { en: 'Algorithms & Training', zh: '公式与训练' },
    fallbackGroups: ['algorithms'],
    subcategories: [
      {
        id: 'alg-db',
        categoryId: 'algorithms',
        label: { en: 'Algorithm DB', zh: '公式库' },
        aliases: ['Algorithm Database 公式库', 'Algorithm Database', '公式库'],
      },
      {
        id: 'trainer',
        categoryId: 'algorithms',
        label: { en: 'Trainer', zh: '训练器' },
        aliases: ['Trainer 训练器', 'Trainer', '训练器'],
      },
      {
        id: 'alg-tool',
        categoryId: 'algorithms',
        label: { en: 'Algorithm Tool', zh: '公式工具' },
        aliases: ['Algorithm Tool 公式工具', 'Algorithm Tool', '公式工具'],
      },
      {
        id: 'pb-sheet',
        categoryId: 'algorithms',
        label: { en: 'PB Sheet', zh: 'PB 表' },
        aliases: ['PB Sheet PB表', 'PB Sheet', 'PB表', 'PB 表', '表'],
      },
    ],
  },
  {
    id: 'community',
    label: { en: 'Learning & Community', zh: '学习与社区' },
    fallbackGroups: ['learning', 'cubers'],
    subcategories: [
      {
        id: 'tutorial',
        categoryId: 'community',
        label: { en: 'Tutorials', zh: '教程' },
        aliases: ['Tutorial 教程', 'Tutorial', '教程'],
      },
      {
        id: 'forum',
        categoryId: 'community',
        label: { en: 'Forums', zh: '论坛' },
        aliases: ['Forum 论坛', 'Forum', '论坛'],
      },
      {
        id: 'community-hub',
        categoryId: 'community',
        label: { en: 'Community', zh: '魔友社区' },
        aliases: ['Community 魔友社区', 'Community', '魔友社区'],
      },
      {
        id: 'history',
        categoryId: 'community',
        label: { en: 'History', zh: '历史档案' },
        aliases: ['History 历史档案', 'History', '历史档案'],
      },
      {
        id: 'blog',
        categoryId: 'community',
        label: { en: 'News & Blogs', zh: '新闻博客' },
        aliases: ['News Blog 新闻博客', 'News Blog', '新闻博客'],
      },
      {
        id: 'streamer',
        categoryId: 'community',
        label: { en: 'Creators', zh: '主播' },
        aliases: ['Streamer 主播', 'Streamer', '主播'],
      },
    ],
  },
  {
    id: 'competition',
    label: { en: 'Competition & Data', zh: '赛事与数据' },
    fallbackGroups: ['competition', 'recon'],
    subcategories: [
      {
        id: 'stats',
        categoryId: 'competition',
        label: { en: 'Statistics', zh: '统计' },
        aliases: ['Statistics 统计', 'Statistics', '统计'],
      },
      {
        id: 'ranking',
        categoryId: 'competition',
        label: { en: 'Rankings', zh: '排行' },
        aliases: ['Ranking 排行', 'Ranking', '排行'],
      },
      {
        id: 'recon',
        categoryId: 'competition',
        label: { en: 'Reconstructions', zh: '复盘' },
        aliases: ['Reconstruction 复盘', 'Reconstruction', '复盘'],
      },
      {
        id: 'comp-mgmt',
        categoryId: 'competition',
        label: { en: 'Comp Management', zh: '赛事管理' },
        aliases: ['Competition Management 赛事管理', 'Competition Management', '赛事管理'],
      },
      {
        id: 'records',
        categoryId: 'competition',
        label: { en: 'Records', zh: '纪录' },
        aliases: ['Records 纪录', 'Records', '纪录'],
      },
      {
        id: 'results',
        categoryId: 'competition',
        label: { en: 'Results Lookup', zh: '成绩查询' },
        aliases: ['Results Lookup 成绩查询', 'Results Lookup', '成绩查询'],
      },
      {
        id: 'calendar',
        categoryId: 'competition',
        label: { en: 'Calendar', zh: '日历' },
        aliases: ['Calendar 日历', 'Calendar', '日历'],
      },
    ],
  },
  {
    id: 'solvers',
    label: { en: 'Solvers & Simulators', zh: '求解与模拟' },
    fallbackGroups: ['solvers', 'simulators'],
    subcategories: [
      {
        id: 'solver',
        categoryId: 'solvers',
        label: { en: 'Solvers', zh: '求解器' },
        aliases: ['Solver 求解器', 'Solver', '求解器'],
      },
      {
        id: 'simulator',
        categoryId: 'solvers',
        label: { en: 'Simulators', zh: '模拟器' },
        aliases: ['Simulator 模拟器', 'Simulator', '模拟器'],
      },
    ],
  },
  {
    id: 'timing',
    label: { en: 'Timing & Battle', zh: '计时与对战' },
    fallbackGroups: ['timer'],
    subcategories: [
      {
        id: 'timer',
        categoryId: 'timing',
        label: { en: 'Timers', zh: '计时器' },
        aliases: ['Timer 计时器', 'Timer', '计时器'],
      },
      {
        id: 'scramble-gen',
        categoryId: 'timing',
        label: { en: 'Scramble Gen', zh: '打乱生成' },
        aliases: ['Scramble Generator 打乱生成', 'Scramble Generator', '打乱生成'],
      },
      {
        id: 'battle',
        categoryId: 'timing',
        label: { en: 'Online Battle', zh: '线上对战' },
        aliases: ['Online Battle 线上对战', 'Online Battle', '线上对战'],
      },
    ],
  },
  {
    id: 'shop',
    label: { en: 'Shops', zh: '商店' },
    fallbackGroups: ['shop'],
    subcategories: [
      {
        id: 'shop-store',
        categoryId: 'shop',
        label: { en: 'Shop', zh: '商店' },
        aliases: ['Shop 商店', 'Shop', '商店'],
      },
    ],
  },
];

/**
 * Orthogonal technical / platform attributes shown in the filter bar's "Tags" dropdown,
 * keeping them cleanly separate from functional site types.
 */
export const SITE_ATTRIBUTE_TAGS: readonly SiteAttributeTag[] = [
  {
    id: 'open-source',
    label: { en: 'Open Source', zh: '开源' },
    aliases: ['Open Source 开源', 'Open Source', '开源'],
  },
  {
    id: 'smart-cube',
    label: { en: 'Smart Cube', zh: '智能魔方' },
    aliases: ['Smart Cube 智能魔方', 'Smart Cube', '智能魔方', '智能'],
  },
  {
    id: 'mobile-app',
    label: { en: 'Mobile App', zh: '手机 App' },
    aliases: ['Mobile App 手机app', 'Mobile App', '手机app', '手机 App', 'Android', 'iOS'],
  },
  {
    id: 'ai',
    label: { en: 'AI', zh: 'AI' },
    aliases: ['AI'],
  },
];

/** Non-WCA puzzle class tags folded into the "Events" (项目) picker. */
export const EXTRA_PUZZLE_EVENT_OPTIONS: readonly {
  readonly id: 'big-cube' | 'non-wca' | 'hypercube';
  readonly label: BilingualLabel;
  readonly textLabel: BilingualLabel;
  readonly aliases: readonly string[];
}[] = [
  {
    id: 'big-cube',
    label: { en: 'Big Cubes', zh: '高阶' },
    textLabel: { en: 'NxN', zh: 'NxN' },
    aliases: ['Big Cube 高阶', 'Big Cube', '高阶'],
  },
  {
    id: 'non-wca',
    label: { en: 'Non-WCA', zh: '异形' },
    textLabel: { en: 'Alt', zh: '异' },
    aliases: ['Non-WCA 异形', 'Non-WCA', '异形'],
  },
  {
    id: 'hypercube',
    label: { en: 'Hypercube', zh: '高维' },
    textLabel: { en: '4D+', zh: '4D+' },
    aliases: ['Hypercube 高维', 'Hypercube', '高维'],
  },
];

const CATEGORY_BY_ID = new Map<string, SiteCategory>();
const SUBCATEGORY_BY_ID = new Map<string, SiteSubcategory>();
const SUBCATEGORY_BY_ALIAS = new Map<string, SiteSubcategory>();
const ATTRIBUTE_BY_ID = new Map<string, SiteAttributeTag>();
const ATTRIBUTE_BY_ALIAS = new Map<string, SiteAttributeTag>();
const EXTRA_PUZZLE_BY_ALIAS = new Map<string, (typeof EXTRA_PUZZLE_EVENT_OPTIONS)[number]>();

for (const category of SITE_CATEGORIES) {
  CATEGORY_BY_ID.set(category.id, category);
  for (const sub of category.subcategories) {
    SUBCATEGORY_BY_ID.set(sub.id, sub);
    SUBCATEGORY_BY_ALIAS.set(norm(sub.id), sub);
    for (const alias of sub.aliases) SUBCATEGORY_BY_ALIAS.set(norm(alias), sub);
  }
}

for (const attr of SITE_ATTRIBUTE_TAGS) {
  ATTRIBUTE_BY_ID.set(attr.id, attr);
  ATTRIBUTE_BY_ALIAS.set(norm(attr.id), attr);
  for (const alias of attr.aliases) ATTRIBUTE_BY_ALIAS.set(norm(alias), attr);
}

for (const extra of EXTRA_PUZZLE_EVENT_OPTIONS) {
  EXTRA_PUZZLE_BY_ALIAS.set(norm(extra.id), extra);
  for (const alias of extra.aliases) EXTRA_PUZZLE_BY_ALIAS.set(norm(alias), extra);
}

/** Explicit display overrides for raw tags whose ASCII/CJK split would otherwise truncate (e.g. `PB Sheet PB表` -> `PB 表`). */
const INLINE_TAG_DISPLAY_OVERRIDES = new Map<string, BilingualLabel>([
  ['pb sheet pb表', { en: 'PB Sheet', zh: 'PB 表' }],
  ['pb表', { en: 'PB Sheet', zh: 'PB 表' }],
  ['mobile app 手机app', { en: 'Mobile App', zh: '手机 App' }],
  ['手机app', { en: 'Mobile App', zh: '手机 App' }],
  ['smart cube 智能魔方', { en: 'Smart Cube', zh: '智能魔方' }],
  ['智能魔方', { en: 'Smart Cube', zh: '智能魔方' }],
  ['智能', { en: 'Smart Cube', zh: '智能魔方' }],
  ['统计', { en: 'Statistics', zh: '统计' }],
  ['计时器', { en: 'Timer', zh: '计时器' }],
  ['android', { en: 'Android', zh: 'Android' }],
  ['ios', { en: 'iOS', zh: 'iOS' }],
]);

export function splitBilingualTag(raw: string): BilingualLabel {
  const override = INLINE_TAG_DISPLAY_OVERRIDES.get(norm(raw));
  if (override) return override;
  const idx = raw.search(/[㐀-鿿\uF900-\uFAFF]/);
  if (idx <= 0) return { en: raw.trim(), zh: raw.trim() };
  return { en: raw.slice(0, idx).trim(), zh: raw.slice(idx).trim() };
}

export function categoryById(id: string | null | undefined): SiteCategory | undefined {
  return id ? CATEGORY_BY_ID.get(norm(id)) : undefined;
}

export function subcategoryById(id: string | null | undefined): SiteSubcategory | undefined {
  return id ? SUBCATEGORY_BY_ID.get(norm(id)) : undefined;
}

export function subcategoryForTag(rawTag: string): SiteSubcategory | undefined {
  const direct = SUBCATEGORY_BY_ALIAS.get(norm(rawTag));
  if (direct) return direct;
  const { en, zh } = splitBilingualTag(rawTag);
  return SUBCATEGORY_BY_ALIAS.get(norm(en)) ?? SUBCATEGORY_BY_ALIAS.get(norm(zh));
}

export function attributeForTag(rawTag: string): SiteAttributeTag | undefined {
  const direct = ATTRIBUTE_BY_ALIAS.get(norm(rawTag));
  if (direct) return direct;
  const { en, zh } = splitBilingualTag(rawTag);
  return ATTRIBUTE_BY_ALIAS.get(norm(en)) ?? ATTRIBUTE_BY_ALIAS.get(norm(zh));
}

export function attributeById(id: string | null | undefined): SiteAttributeTag | undefined {
  return id ? ATTRIBUTE_BY_ID.get(norm(id)) : undefined;
}

export function extraPuzzleForTag(rawTag: string): (typeof EXTRA_PUZZLE_EVENT_OPTIONS)[number] | undefined {
  const direct = EXTRA_PUZZLE_BY_ALIAS.get(norm(rawTag));
  if (direct) return direct;
  const { en, zh } = splitBilingualTag(rawTag);
  return EXTRA_PUZZLE_BY_ALIAS.get(norm(en)) ?? EXTRA_PUZZLE_BY_ALIAS.get(norm(zh));
}

/** Returns all Level-2 subcategory IDs explicitly matched by a site's tags. */
export function siteSubcategoryIds(site: Site): Set<string> {
  const ids = new Set<string>();
  for (const tag of site.tags ?? []) {
    const sub = subcategoryForTag(tag);
    if (sub) ids.add(sub.id);
  }
  return ids;
}

/** Returns all Level-1 category IDs matched by a site (tag-based, with `site.group` fallback so 100% of sites are classified). */
export function siteCategoryIds(site: Site): Set<SiteCategoryId> {
  const ids = new Set<SiteCategoryId>();
  for (const tag of site.tags ?? []) {
    const sub = subcategoryForTag(tag);
    if (sub) ids.add(sub.categoryId);
  }
  if (ids.size === 0) {
    for (const cat of SITE_CATEGORIES) {
      if (cat.fallbackGroups.includes(site.group)) ids.add(cat.id);
    }
  }
  return ids;
}

export function siteMatchesCategory(site: Site, categoryId: SiteCategoryId): boolean {
  return siteCategoryIds(site).has(categoryId);
}

export function siteMatchesSubcategories(site: Site, subcategoryIds: ReadonlySet<string>): boolean {
  if (subcategoryIds.size === 0) return true;
  const subs = siteSubcategoryIds(site);
  for (const id of subcategoryIds) {
    if (subs.has(id)) return true;
  }
  return false;
}

export function siteMatchesAttributes(site: Site, attributeIds: ReadonlySet<string>): boolean {
  if (attributeIds.size === 0) return true;
  const matched = new Set<string>();
  for (const tag of site.tags ?? []) {
    const attr = attributeForTag(tag);
    if (attr) matched.add(attr.id);
  }
  for (const id of attributeIds) {
    if (matched.has(id)) return true;
  }
  return false;
}

/** Deduplicate and format inline tags shown inside a site row/card. */
export function formatSiteInlineTags(
  rawTags: readonly string[] | undefined,
  lang: 'en' | 'zh',
): { rawTag: string; label: string }[] {
  if (!rawTags || rawTags.length === 0) return [];
  const seen = new Set<string>();
  const out: { rawTag: string; label: string }[] = [];
  for (const rawTag of rawTags) {
    const label = splitBilingualTag(rawTag)[lang].trim();
    if (!label) continue;
    const key = label.toLocaleLowerCase(lang === 'zh' ? 'zh-Hans' : 'en');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ rawTag, label });
  }
  return out;
}
