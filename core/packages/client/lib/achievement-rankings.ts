import { ACHIEVEMENT_TITLES, type AchievementKind } from '@/components/persons/sections/AchievementMedal';
import { EXPLORER_ACHIEVEMENTS, type ExplorerKind } from './person-achievements';

export type RankingCategoryKey = 'journey' | 'podium' | 'records' | 'unranked';

export interface AchievementRankingEntry {
  kind: AchievementKind;
  category: RankingCategoryKey;
  /** Backed directly by /stats/<statId>.json and rendered inline via WcaStatView. */
  statId?: string;
  /** Backed by a dedicated interactive route when no single stat JSON applies. */
  href?: string;
  /** Optional description override for non-explorer core badges. */
  description?: { zh: string; en: string };
}

export const RANKING_CATEGORIES: { key: RankingCategoryKey; zh: string; en: string }[] = [
  { key: 'journey', zh: '旅程与参赛', en: 'Travel & attendance' },
  { key: 'podium', zh: '领奖台与冠军', en: 'Podiums & champions' },
  { key: 'records', zh: '纪录与突破', en: 'Records & streaks' },
  { key: 'unranked', zh: '暂未汇榜', en: 'Profile-only' },
];

export const ACHIEVEMENT_RANKINGS: AchievementRankingEntry[] = [
  // Travel & attendance
  { kind: 'traveler', category: 'journey', statId: 'most_visited_countries' },
  { kind: 'continents', category: 'journey', statId: 'most_visited_continents' },
  {
    kind: 'hundred',
    category: 'journey',
    statId: 'most_attended_competitions',
    description: {
      zh: '参加过至少 100 场正式 WCA 比赛。同一比赛只计一次，DNF 计入参赛，只有 DNS 的比赛不计。',
      en: 'Participate in at least 100 official WCA competitions. Each competition counts once; DNF counts as participation, while DNS-only competitions do not.',
    },
  },
  { kind: 'evergreen', category: 'journey', statId: 'longest_streak_of_years_competed' },
  { kind: 'reunion', category: 'journey', statId: 'longest_comeback_gap' },
  { kind: 'thaw', category: 'journey', statId: 'longest_wait_to_break_pr' },
  { kind: 'finals', category: 'journey', statId: 'most_finals' },
  { kind: 'solves', category: 'journey', statId: 'most_completed_solves' },
  { kind: 'firstWin', category: 'journey', statId: 'most_competitions_before_winning' },
  { kind: 'butterfly', category: 'journey', statId: 'most_solves_before_bld_success' },
  {
    kind: 'allEvents',
    category: 'journey',
    href: '/wca/all-events-done',
    description: {
      zh: '所有现役 WCA 项目均有正式有效单次成绩，包含盲拧、最少步和多盲。',
      en: 'Record an official successful single in every active WCA event, including blindfolded, fewest moves and multi-blind.',
    },
  },

  // Podiums & champions
  { kind: 'passport', category: 'podium', statId: 'best_medal_collection_from_abroad_by_person' },
  { kind: 'worldPodium', category: 'podium', statId: 'world_championship_podiums_by_person' },
  {
    kind: 'champion',
    category: 'podium',
    statId: 'world_championship_podiums_by_person',
    description: {
      zh: '在 WCA 世锦赛中获得过至少一个项目的冠军。',
      en: 'Win at least one event at a WCA World Championship.',
    },
  },
  { kind: 'together', category: 'podium', statId: 'most_podiums_together' },
  { kind: 'podiumStreak', category: 'podium', statId: 'longest_streak_of_podiums' },
  { kind: 'haul', category: 'podium', statId: 'most_podiums_at_single_competition' },
  { kind: 'podiumPuzzle', category: 'podium', statId: 'podiums_in_most_events' },
  { kind: 'championPuzzle', category: 'podium', statId: 'wins_in_most_events' },
  { kind: 'debutWin', category: 'podium', statId: 'most_debut_event_wins' },
  { kind: 'defend', category: 'podium', statId: 'longest_world_championship_win_streak' },
  { kind: 'sweep', category: 'podium', statId: 'complete_competition_winners' },
  { kind: 'triplets', category: 'podium', statId: 'tied_podium_results' },
  {
    kind: 'slam',
    category: 'podium',
    href: '/wca/grand-slam',
    description: {
      zh: '同一个项目在世锦赛、洲际赛、国家赛均获得过前三名，并打破过世界纪录。',
      en: 'Reach the podium at world, continental and national championships in the same event, and have broken a world record in that event.',
    },
  },
  {
    kind: 'gold',
    category: 'podium',
    href: '/wca/grand-slam?onlyFirst=1',
    description: {
      zh: '满足大满贯条件，且同一项目在世锦赛、洲际赛、国家赛都获得过冠军。',
      en: 'Meet the Grand Slam conditions with first place in all three championship levels in the same event.',
    },
  },

  // Records & streaks
  {
    kind: 'historicalWR',
    category: 'records',
    statId: 'world_records_by_person',
    description: {
      zh: '正式单次或平均成绩曾获 WR 标记的累计次数排行。',
      en: 'Ranking of official single and average WR markers achieved per person.',
    },
  },
  {
    kind: 'wr',
    category: 'records',
    href: '/wca/results?tab=records&rshow=current&rregion=world',
    description: {
      zh: '在现役 WCA 项目中，当前单次或平均世界排名为第一，包含并列第一。',
      en: 'Currently rank first, including ties, in single or average for an active WCA event.',
    },
  },
  { kind: 'weekly', category: 'records', statId: 'winned_week_count' },
  { kind: 'sub5', category: 'records', statId: 'consecutive_sub_5_average' },
  { kind: 'breakthrough', category: 'records', statId: 'longest_streak_of_personal_records' },
  { kind: 'storm', category: 'records', statId: 'most_records_at_single_competition' },
  { kind: 'constellation', category: 'records', statId: 'records_in_most_events' },
  { kind: 'monument', category: 'records', statId: 'longest_standing_records' },
  { kind: 'firstRecord', category: 'records', statId: 'first_r_is_wr' },
  { kind: 'worldsBest', category: 'records', statId: 'world_championship_records' },
  { kind: 'perfectBlind', category: 'records', statId: 'best_perfect_mbld' },
  { kind: 'calendar', category: 'records', statId: 'date_match_pr' },
  {
    kind: 'historicalCR',
    category: 'records',
    href: '/wca/results?tab=records&rshow=history&rregion=asia',
    description: {
      zh: '正式单次或平均成绩曾获洲际纪录标记，如 AsR、ER、NAR。',
      en: 'An official single or average has received a continental record marker, such as AsR, ER or NAR.',
    },
  },
  {
    kind: 'historicalNR',
    category: 'records',
    href: '/wca/results?tab=records&rshow=history&rregion=CN',
    description: {
      zh: '正式单次或平均成绩曾获 NR 标记。',
      en: 'An official single or average has received an NR marker.',
    },
  },

  // Profile-only (binary / capped checklist badges — no meaningful ranking)
  ...(['twelveMonths', 'allInOne', 'blindQuartet', 'medalTrio', 'blindRelay'] as ExplorerKind[])
    .map(kind => ({ kind, category: 'unranked' as const })),
];

const BY_KIND = new Map<AchievementKind, AchievementRankingEntry>(
  ACHIEVEMENT_RANKINGS.map(entry => [entry.kind, entry]),
);

export function getAchievementRanking(kind: AchievementKind): AchievementRankingEntry | undefined {
  return BY_KIND.get(kind);
}

export function hasAchievementLeaderboard(kind: AchievementKind): boolean {
  const entry = BY_KIND.get(kind);
  return Boolean(entry?.statId || entry?.href);
}

export function achievementRankingHref(kind: AchievementKind): string | undefined {
  const entry = BY_KIND.get(kind);
  if (entry?.statId) return `/wca/${entry.statId}`;
  return entry?.href;
}

export function badgesForStatId(statId: string): AchievementKind[] {
  return ACHIEVEMENT_RANKINGS.filter(entry => entry.statId === statId).map(entry => entry.kind);
}

export function badgesForRoute(route: string): AchievementKind[] {
  const normalized = route.split('?')[0];
  return ACHIEVEMENT_RANKINGS.filter(entry => entry.href?.split('?')[0] === normalized).map(entry => entry.kind);
}

export function achievementRankingMeta(kind: AchievementKind) {
  const explorer = (EXPLORER_ACHIEVEMENTS as Partial<Record<AchievementKind, (typeof EXPLORER_ACHIEVEMENTS)[ExplorerKind]>>)[kind];
  const entry = BY_KIND.get(kind);
  return {
    title: explorer?.title ?? ACHIEVEMENT_TITLES[kind],
    description: explorer?.description ?? entry?.description,
    tiers: explorer?.tiers ? [...explorer.tiers] : undefined,
  };
}
