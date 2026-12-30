import CUBING_TERMS from './cubing-terms.generated.json' with { type: 'json' };
export { CUBING_TERMS };

export type SiteDirectoryPlacement = 'primary' | 'wca' | 'section' | 'footer';
export type SiteDirectoryTier = 'medium' | 'standard' | 'utility';

export const MIRROR_CROSS_HREF = '/predict?puzzle=mirror';

export const HOME_MEMBER_SECTION_IDS = { enterprise: 'enterprise-members', individual: 'individual-members' } as const;
// Internal pages excluded from public navigation.
export const ADMIN_INTERNAL_ROUTES = ['/bp', '/partnership', '/courses', '/daily'] as const;

// Complete account directory, including entries hidden by account permissions.
export const ACCOUNT_CARD_GROUP_ID = 'account';
export const ACCOUNT_CARD_IDS = [
  'pet', 'onboarding', 'wca', 'recon', 'trail-film', 'link-wca', 'workspace', 'team', 'cube-archive', 'progress', 'learning-center', 'enterprise',
  'friends', 'vault', 'notifications', 'permissions', 'timing-reviews', 'mcp', 'submissions',
] as const;

export interface SiteDirectoryText {
  en: string;
  zh: string;
}

// Public names and homepage copy live here so the website and Mini Program do
// not maintain two destination catalogs that can silently drift apart.
export const SITE_DIRECTORY_TEXTS = {
  brand: { en: 'CubeRoot', zh: 'CubeRoot' },
  solver: { en: 'or18 Solver', zh: 'or18 求解器' },
  wcaStats: { en: 'WCA', zh: 'WCA' },
  recon: { en: 'Recon', zh: '复盘' },
  algTrainer: { en: 'mihlefeld Trainer', zh: 'mihlefeld 训练器' },
  blddb: { en: 'BLDDB', zh: 'BLDDB' },
  hthGrapher: { en: 'Calculator', zh: '计算器' },
  viz: { en: 'Distribution', zh: '分布' },
  upcoming: { en: 'Calendar', zh: '日历' },
  globe: { en: 'Globe', zh: '地球' },
  cstimer: { en: 'csTimer', zh: 'csTimer' },
  contests: { en: 'Unofficial Contests', zh: '非官方比赛' },
  onlineCompetitions: { en: 'Online competitions', zh: '线上比赛' },
  timer: { en: 'Timer', zh: '计时' },
  f2lOrientation: { en: 'F2L Orientation', zh: 'F2L 色向' },
  predict: { en: CUBING_TERMS.lookahead.en + ' Challenge', zh: CUBING_TERMS.lookahead.zh + '训练' },
  mirrorCross: { en: 'Mirror Cube Practice', zh: '镜面训练' },
  colorTest: { en: 'Colour Tests', zh: '颜色测试' },
  cubingLab: { en: 'Cubing Lab', zh: '魔方实验室' },
  draw: {en:'Lucky Draw',zh:'抽奖'},
  frameCount: { en: 'Video Tools', zh: '视频工具' },
  puzzleSolver: { en: 'Puzzle Solver', zh: '求解器' },
  algTraining: { en: 'Algorithm Trainer', zh: '公式训练' },
  crossTraining: { en: 'Cross Trainer', zh: '十字训练' },
  recognizeTraining: { en: CUBING_TERMS.recognition.en, zh: CUBING_TERMS.recognition.zh + '训练' },
  lsllTraining: { en: 'LSLL Trainer', zh: 'LSLL 训练' },
  timeAttack: { en: 'Time Attack', zh: '公式连拧' },
  bldTraining: { en: '3BLD Trainer', zh: '盲拧训练' },
  rouxTraining: { en: 'Roux Trainer', zh: '桥式训练' },
  pattern: { en: 'Patterns', zh: '花式' },
  scramble: CUBING_TERMS.scramble,
  alg: { en: 'Tutorial', zh: '教程' },
  teachingManagement: { en: 'Teaching', zh: '教学管理' },
  learningCenter: { en: 'Learning Center', zh: '学习中心' },
  teaching: { en: 'Courses', zh: '课程' },
  platform: { en: 'Courses & Learning', zh: '课程与学习' },
  teachers: { en: 'Teachers & Schools', zh: '老师与机构' },
  liveScripts: { en: 'Live Scripts', zh: '直播话术' },
  documents: { en: 'Collaborative Docs', zh: '协作文档' },
  interview: { en: '面试', zh: '面试' },
  partnership: { en: 'Business plan', zh: '商业计划书' },
  algdb: { en: 'Algorithms', zh: '公式' },
  wiki: { en: 'Cubing Wiki', zh: '魔方百科' },
  cubeHistory: { en: 'Speedcubing History', zh: '魔方发展史' },
  notation: { en: 'Notation', zh: '记号' },
  quiz: { en: 'Quiz', zh: '问答' },
  sitesDirectory: { en: 'Web Directory', zh: '网站导航' },
  mosaic: { en: 'Mosaic', zh: '马赛克' },
  lettering: { en: 'Cube Lettering', zh: '拼字' },
  worldBests: { en: 'World Bests', zh: '非官方纪录' },
  blog: { en: 'Blog', zh: '博客' },
  prediction: { en: 'Record Forecast', zh: '纪录预测' },
  paint: { en: 'Paint', zh: '绘制' },
  analyze: { en: 'Analyzer', zh: '打乱分析' },
  gen: { en: 'Scrambles', zh: '生成打乱' },
  memo: { en: 'BLD Letter Pairs', zh: '盲拧编码' },
  music: { en: 'Music', zh: '音乐' },
  gallery: { en: 'Gallery', zh: '图库' },
  dev: { en: 'Dev', zh: '开发' },
  timezone: { en: 'Time Zones', zh: '时区' },
  calendar: { en: 'Calendar', zh: '日历' },
  sim: { en: 'Sim', zh: '模拟' },
  space: { en: 'Cube space', zh: '魔方空间' },
  paperOdyssey: { en: 'Paper Odyssey', zh: '山河滑行' },
  compSim: { en: 'Competition Practice', zh: '赛前训练' },
  icon: { en: 'Cube Icons', zh: '图标库' },
  comp: { en: 'Comp', zh: '比赛' },
  theoryGroup: { en: 'Math', zh: '数学' },
  regulation: { en: 'Regulation', zh: '规则' },
  whyCube: { en: 'Why Cube', zh: '为何学魔方' },
  forum: { en: 'Forum', zh: '论坛' },
  contact: { en: 'Contact', zh: '联系' },
  feedback: { en: 'Feedback', zh: '反馈' },
  meet: { en: 'Meeting', zh: '会议' },
  achievements: { en: 'Milestones', zh: '项目成果' },
  drive: { en: 'Drive', zh: '网盘' },
  creator: { en: 'Ruimin Yan', zh: '颜瑞民' },
  competitions: { en: 'Competitions', zh: '比赛' },
  records: { en: 'Records', zh: '纪录' },
  rankings: { en: 'Results', zh: '成绩' },
  statistics: { en: 'Statistics', zh: '统计' },
  about: { en: 'About', zh: '关于' },
  credits: { en: 'Credits', zh: '致谢' },
  sponsorship: { en: 'Sponsorship', zh: '赞助' },
  github: { en: 'GitHub', zh: 'GitHub' },
  comingSoon: { en: 'Coming soon', zh: '即将上线' },
  creditsPrefix: { en: 'Inspired by', zh: '致谢' },
} as const satisfies Record<string, SiteDirectoryText>;

export type SiteDirectoryTextKey = keyof typeof SITE_DIRECTORY_TEXTS;

export const SITE_CREATOR_PROFILE = {
  href: '/ruimin-yan',
  wcaId: '2017YANR02',
  nameZh: '颜瑞民',
  nameEn: 'Ruimin Yan',
} as const;

interface SiteDirectoryEntryShape {
  id: string;
  href: string;
  internal: boolean;
  tier: SiteDirectoryTier;
  nameKey: SiteDirectoryTextKey;
  secondary?: boolean;
  secondaryGroup?: string;
  lockedForNonAdmin?: boolean;
  adminOnly?: boolean;
  miniProgramAction?: 'copy' | 'disabled';
  miniProgramNote?: SiteDirectoryText;
}

export interface SiteDirectorySecondaryGroup {
  id: string;
  label: SiteDirectoryText;
}

interface SiteDirectoryGroupShape {
  id: string;
  placement: SiteDirectoryPlacement;
  eyebrow: SiteDirectoryText;
  title: SiteDirectoryText;
  sub: SiteDirectoryText;
  secondaryLabel?: SiteDirectoryText;
  secondaryGroups?: readonly SiteDirectorySecondaryGroup[];
  entries: readonly SiteDirectoryEntryShape[];
}

export const SITE_DIRECTORY_GROUPS = [
  {
    id: 'main',
    placement: 'primary',
    eyebrow: { en: 'MAIN', zh: '常用' },
    title: { en: 'Core tools.', zh: '常用入口。' },
    sub: {
      en: 'Timer, algorithms, simulation, reconstructions and scrambles.',
      zh: '计时、公式、模拟、复盘与打乱。',
    },
    entries: [
      { id: 'timer', href: '/timer', internal: true, tier: 'medium', nameKey: 'timer' },
      { id: 'algdb', href: '/alg', internal: true, tier: 'medium', nameKey: 'algdb' },
      { id: 'sim', href: '/sim', internal: true, tier: 'medium', nameKey: 'sim' },
      { id: 'recon', href: '/recon', internal: true, tier: 'medium', nameKey: 'recon' },
      { id: 'scramble', href: '/scramble', internal: true, tier: 'medium', nameKey: 'scramble' },
      { id: 'alg', href: '/tutorial', internal: true, tier: 'medium', nameKey: 'alg' },
    ],
  },
  {
    id: 'wca',
    placement: 'wca',
    eyebrow: { en: 'WCA', zh: 'WCA' },
    title: { en: 'Competitions, records, rankings.', zh: '比赛、纪录、排名。' },
    sub: {
      en: 'WCA competitions, records, rankings and statistics.',
      zh: 'WCA 比赛、纪录、排名与统计。',
    },
    entries: [
      { id: 'competitions', href: '/wca/comp', internal: true, tier: 'medium', nameKey: 'competitions' },
      { id: 'wca-results', href: '/wca/results', internal: true, tier: 'medium', nameKey: 'rankings' },
      { id: 'wca-stats', href: '/wca', internal: true, tier: 'medium', nameKey: 'statistics' },
    ],
  },
  {
    id: 'train',
    placement: 'section',
    eyebrow: { en: 'TRAIN', zh: '训练' },
    title: { en: 'Training', zh: '训练' },
    sub: { en: '', zh: '' },
    secondaryLabel: { en: 'Quick drills & external tools', zh: '轻工具与外站工具' },
    entries: [
      { id: 'alg-training', href: '/timer?content=oll&source=cases&view=select', internal: true, tier: 'medium', nameKey: 'algTraining' },
      { id: 'cross-training', href: '/timer?training=%2Falg%2F3x3%2Fcross', internal: true, tier: 'medium', nameKey: 'crossTraining' },
      { id: 'f2l-orientation', href: '/f2l-orientation', internal: true, tier: 'standard', nameKey: 'f2lOrientation' },
      { id: 'recognize', href: '/timer?content=pll&source=cases&method=recognition', internal: true, tier: 'medium', nameKey: 'recognizeTraining' },
      { id: 'predict', href: '/predict', internal: true, tier: 'medium', nameKey: 'predict' },
      { id: 'comp-sim', href: '/comp-sim', internal: true, tier: 'medium', nameKey: 'compSim' },
      { id: 'lsll-training', href: '/timer?content=lsll&source=cases&view=select&train.resume=1', internal: true, tier: 'standard', nameKey: 'lsllTraining' },
      { id: 'time-attack', href: '/timer?training=%2Falg%2Ftime-attack', internal: true, tier: 'standard', nameKey: 'timeAttack' },
      { id: 'bld-training', href: '/alg/3bld', internal: true, tier: 'standard', nameKey: 'bldTraining' },
      { id: 'memo', href: '/memo/colpi', internal: true, tier: 'standard', nameKey: 'memo' },
      { id: 'mirror-cross', href: MIRROR_CROSS_HREF, internal: true, tier: 'standard', nameKey: 'mirrorCross' },
      { id: 'roux-training', href: '/timer?training=%2Falg%2Froux', internal: true, tier: 'standard', nameKey: 'rouxTraining' },
      { id: 'cubing-lab', href: '/cubing-lab', internal: true, tier: 'standard', nameKey: 'cubingLab', secondary: true },
      { id: 'color-test', href: '/color-test', internal: true, tier: 'standard', nameKey: 'colorTest', secondary: true },
      { id: 'blddb', href: '/blddb', internal: true, tier: 'standard', nameKey: 'blddb', secondary: true },
      { id: 'trainer', href: '/alg-trainers', internal: true, tier: 'standard', nameKey: 'algTrainer', secondary: true },
      { id: 'cstimer', href: '/cstimer', internal: true, tier: 'standard', nameKey: 'cstimer', secondary: true },
    ],
  },
  {
    id: 'comp',
    placement: 'section',
    eyebrow: { en: 'COMP', zh: '赛事' },
    title: { en: 'Competitions', zh: '赛事' },
    sub: { en: '', zh: '' },
    secondaryLabel: { en: 'Forecast & calculator', zh: '分析与预测' },
    entries: [
      { id: 'online-competitions', href: '/competitions', internal: true, tier: 'medium', nameKey: 'onlineCompetitions' },
      { id: 'contests', href: '/contests', internal: true, tier: 'medium', nameKey: 'contests' },
      { id: 'wb', href: '/wb', internal: true, tier: 'medium', nameKey: 'worldBests' },
      { id: 'prediction', href: '/wca/prediction', internal: true, tier: 'standard', nameKey: 'prediction', secondary: true },
    ],
  },
  {
    id: 'tool',
    placement: 'section',
    eyebrow: { en: 'TOOL', zh: '工具' },
    title: { en: 'Tools', zh: '工具' },
    sub: { en: '', zh: '' },
    secondaryGroups: [
      { id: 'creative', label: { en: 'Creative & events', zh: '创意与活动' } },
      { id: 'general', label: { en: 'General & external tools', zh: '通用工具与外站' } },
    ],
    entries: [
      { id: 'frame-count', href: '/frame-count', internal: true, tier: 'medium', nameKey: 'frameCount' },
      { id: 'puzzle-solver', href: '/scramble/solver', internal: true, tier: 'medium', nameKey: 'puzzleSolver' },
      { id: 'calc', href: '/calc', internal: true, tier: 'medium', nameKey: 'hthGrapher' },
      { id: 'space', href: '/space', internal: true, tier: 'medium', nameKey: 'space' },
      { id: 'mosaic', href: '/mosaic', internal: true, tier: 'medium', nameKey: 'mosaic', secondary: true, secondaryGroup: 'creative' },
      { id: 'lettering', href: '/lettering', internal: true, tier: 'medium', nameKey: 'lettering', secondary: true, secondaryGroup: 'creative' },
      { id: 'pattern', href: '/scramble/pattern', internal: true, tier: 'medium', nameKey: 'pattern', secondary: true, secondaryGroup: 'creative' },
      { id: 'draw', href: '/lucky-draw', internal: true, tier: 'medium', nameKey: 'draw', secondary: true, secondaryGroup: 'creative' },
      { id: 'solver', href: '/solver', internal: true, tier: 'medium', nameKey: 'solver', secondary: true, secondaryGroup: 'general' },
      { id: 'paint', href: '/paint', internal: true, tier: 'medium', nameKey: 'paint', secondary: true, secondaryGroup: 'general' },
      { id: 'documents', href: '/docs', internal: true, tier: 'medium', nameKey: 'documents', secondary: true, secondaryGroup: 'general' },
      { id: 'meet', href: '/meet', internal: true, tier: 'medium', nameKey: 'meet', secondary: true, secondaryGroup: 'general' },
      { id: 'drive', href: '/drive', internal: true, tier: 'medium', nameKey: 'drive', secondary: true, secondaryGroup: 'general' },
      { id: 'timezone', href: '/timezone', internal: true, tier: 'medium', nameKey: 'timezone', secondary: true, secondaryGroup: 'general' },
      { id: 'icon', href: '/icon', internal: true, tier: 'medium', nameKey: 'icon', secondary: true, secondaryGroup: 'general' },
      { id: 'calendar', href: '/calendar', internal: true, tier: 'medium', nameKey: 'calendar', secondary: true, secondaryGroup: 'general' },
    ],
  },
  {
    id: 'learn',
    placement: 'section',
    eyebrow: { en: 'KNOWLEDGE', zh: '知识' },
    title: { en: 'Knowledge', zh: '知识' },
    sub: { en: '', zh: '' },
    secondaryGroups: [
      { id: 'guides', label: { en: 'Glossary & guides', zh: '百科与科普' } },
      { id: 'courses', label: { en: 'Courses & schools', zh: '课程与机构' } },
    ],
    entries: [
      { id: 'regulation', href: '/regulation', internal: true, tier: 'medium', nameKey: 'regulation' },
      { id: 'math-hub', href: '/math', internal: true, tier: 'medium', nameKey: 'theoryGroup' },
      { id: 'cube-history', href: '/cube-history', internal: true, tier: 'medium', nameKey: 'cubeHistory' },
      { id: 'notation', href: '/notation', internal: true, tier: 'medium', nameKey: 'notation' },
      { id: 'wiki', href: '/wiki', internal: true, tier: 'medium', nameKey: 'wiki', secondary: true, secondaryGroup: 'guides' },
      { id: 'quiz', href: '/quiz', internal: true, tier: 'medium', nameKey: 'quiz', secondary: true, secondaryGroup: 'guides' },
      { id: 'why-cube', href: '/why-cube', internal: true, tier: 'medium', nameKey: 'whyCube', secondary: true, secondaryGroup: 'guides' },
      { id: 'platform', href: '/platform', internal: true, tier: 'medium', nameKey: 'platform', secondary: true, secondaryGroup: 'courses', lockedForNonAdmin: true },
      { id: 'teaching-management', href: '/org', internal: true, tier: 'medium', nameKey: 'teachingManagement', secondary: true, secondaryGroup: 'courses', lockedForNonAdmin: true },
      { id: 'learning-center', href: '/learn', internal: true, tier: 'medium', nameKey: 'learningCenter', secondary: true, secondaryGroup: 'courses', lockedForNonAdmin: true },
      { id: 'teachers', href: '/teachers', internal: true, tier: 'medium', nameKey: 'teachers', secondary: true, secondaryGroup: 'courses' },
    ],
  },
  {
    id: 'other',
    placement: 'section',
    eyebrow: { en: 'COMMUNITY', zh: '社区' },
    title: { en: 'Community', zh: '社区' },
    sub: { en: '', zh: '' },
    secondaryLabel: { en: 'More', zh: '更多' },
    entries: [
      { id: 'forum', href: '/forum/feed', internal: true, tier: 'medium', nameKey: 'forum' },
      { id: 'site', href: '/site', internal: true, tier: 'medium', nameKey: 'sitesDirectory' },
      { id: 'dev', href: '/dev', internal: true, tier: 'medium', nameKey: 'dev' },
      { id: 'feedback', href: '/feedback', internal: true, tier: 'medium', nameKey: 'feedback' },
      { id: 'music', href: '/music', internal: true, tier: 'medium', nameKey: 'music', secondary: true },
      { id: 'blog', href: '/blog/', internal: false, tier: 'medium', nameKey: 'blog', secondary: true },
    ],
  },
  {
    id: 'footer',
    placement: 'footer',
    eyebrow: { en: 'ABOUT', zh: '关于' },
    title: { en: 'About CubeRoot.', zh: '了解 CubeRoot。' },
    sub: {
      en: 'Project introduction, contact, credits, sponsorship, and source code.',
      zh: '项目介绍、联系方式、致谢、赞助与开源代码。',
    },
    entries: [
      { id: 'about', href: '/about', internal: true, tier: 'utility', nameKey: 'about' },
      { id: 'contact', href: '/contact', internal: true, tier: 'utility', nameKey: 'contact' },
      { id: 'credits', href: '/credits', internal: true, tier: 'utility', nameKey: 'credits' },
      { id: 'support', href: '/support', internal: true, tier: 'utility', nameKey: 'sponsorship' },
      {
        id: 'github',
        href: 'https://github.com/2017YANR02/cuberoot.me',
        internal: false,
        tier: 'utility',
        nameKey: 'github',
        miniProgramAction: 'copy',
        miniProgramNote: { en: 'Copy link', zh: '点击复制链接' },
      },
    ],
  },
] as const satisfies readonly SiteDirectoryGroupShape[];

export type SiteDirectoryGroup = (typeof SITE_DIRECTORY_GROUPS)[number];
export type SiteDirectoryEntry = SiteDirectoryGroup['entries'][number];
export type SiteDirectoryEntryId = SiteDirectoryEntry['id'];

export function listSiteDirectoryEntries(): SiteDirectoryEntry[] {
  return SITE_DIRECTORY_GROUPS.flatMap((group) => [...group.entries]);
}
