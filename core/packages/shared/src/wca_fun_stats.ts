import type { WCA_EVENT_ORDER } from './wca_events.js';
export const FUN_EVENTS = [
  '333', '222', '444', '555', '666', '777',
  '333bf', '333fm', '333oh',
  'minx', 'pyram', 'clock', 'skewb', 'sq1',
  '444bf', '555bf', '333mbf',
];
export const BEST_TYPE_EVENTS = new Set(['333fm', '333bf', '444bf', '555bf', '333mbf']);
export const NO_AVERAGE: ReadonlySet<string> = new Set(['333mbf', '333mbo']);


export type FamKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
type Shape =
  | 'countrySor' | 'medals' | 'countPerson' | 'countComp' | 'bestPodiums'
  | 'misser' | 'recordsPerson' | 'recordsComp' | 'oldestRecords'
  | 'solvesPerson' | 'solvesPersonComp' | 'solvesComp' | 'top100';

export interface FunStat {
  id: string;
  family: FamKey;
  zh: string; en: string;
  endpoint: string;            // /v1/wca/fun/<...>
  shape: Shape;
  fixed?: Record<string, string>;  // 固定 query 参数(type/pos/...)
  eventMode?: 'select' | 'multi';
  typeToggle?: boolean;        // 显示单次/平均切换(C 家族)
  needsYear?: boolean;         // E6
  countLabelZh?: string; countLabelEn?: string;
}

export const FUN_STATS: FunStat[] = [
  // A 各地综合排行
  { id: 'country-sor-single', family: 'A', zh: '各地全项目单次综合排行榜', en: 'Sum of Country Ranks (Single)', endpoint: '/v1/wca/fun/country-sor', shape: 'countrySor', fixed: { type: 'single' }, eventMode: 'multi'
},
  { id: 'country-sor-average', family: 'A', zh: '各地全项目平均综合排行榜', en: 'Sum of Country Ranks (Average)', endpoint: '/v1/wca/fun/country-sor', shape: 'countrySor', fixed: { type: 'average' }, eventMode: 'multi'
},
  // B 奖牌 & 名次
  { id: 'medals-all', family: 'B', zh: '全项目累计奖牌榜', en: 'Medal Collection (All Events)', endpoint: '/v1/wca/fun/medals', shape: 'medals', fixed: { type: 'all' }
},
  { id: 'medals-event', family: 'B', zh: '分项目累计奖牌榜', en: 'Medal Collection (by Event)', endpoint: '/v1/wca/fun/medals', shape: 'medals', fixed: { type: 'event' }, eventMode: 'select'
},
  { id: 'most-second-all', family: 'B', zh: '全项目第二名次数', en: 'Most 2nd Places (All Events)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '2', type: 'all' }, countLabelZh: '第二名次数', countLabelEn: '2nd Places'
},
  { id: 'most-second-event', family: 'B', zh: '分项目第二名次数', en: 'Most 2nd Places (by Event)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '2', type: 'event' }, eventMode: 'select', countLabelZh: '第二名次数', countLabelEn: '2nd Places'
},
  { id: 'most-fourth-all', family: 'B', zh: '全项目第四名次数', en: 'Most 4th Places (All Events)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '4', type: 'all' }, countLabelZh: '第四名次数', countLabelEn: '4th Places'
},
  { id: 'most-fourth-event', family: 'B', zh: '分项目第四名次数', en: 'Most 4th Places (by Event)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '4', type: 'event' }, eventMode: 'select', countLabelZh: '第四名次数', countLabelEn: '4th Places'
},
  { id: 'best-podiums', family: 'B', zh: '赛事领奖台成绩榜', en: 'Best Podiums', endpoint: '/v1/wca/fun/best-podiums', shape: 'bestPodiums', eventMode: 'select'
},
  // C 遗憾榜
  { id: 'uncrowned-kings', family: 'C', zh: '无冕之王', en: 'Uncrowned Kings', endpoint: '/v1/wca/fun/uncrowned-kings', shape: 'misser', eventMode: 'select', typeToggle: true
},
  { id: 'podium-missers', family: 'C', zh: '奖牌遗珠', en: 'Podium Missers', endpoint: '/v1/wca/fun/podium-missers', shape: 'misser', eventMode: 'select', typeToggle: true
},
  { id: 'record-missers', family: 'C', zh: '纪录之憾', en: 'Record Missers', endpoint: '/v1/wca/fun/record-missers', shape: 'misser', eventMode: 'select', typeToggle: true
},
  // D 纪录
  { id: 'records-person', family: 'D', zh: '选手创纪录数量排行榜', en: 'Records Set (by Person)', endpoint: '/v1/wca/fun/records-person', shape: 'recordsPerson'
},
  { id: 'records-comp', family: 'D', zh: '赛事创纪录数量排行榜', en: 'Records Set (by Competition)', endpoint: '/v1/wca/fun/records-comp', shape: 'recordsComp'
},
  { id: 'oldest-records', family: 'D', zh: '纪录现保持时间排行榜', en: 'Oldest Standing Records', endpoint: '/v1/wca/fun/oldest-records', shape: 'oldestRecords'
},
  // E 参赛 & 复原次数
  { id: 'most-comps-person', family: 'E', zh: '选手比赛次数', en: 'Most Competitions (Person)', endpoint: '/v1/wca/fun/most-comps-person', shape: 'countPerson', countLabelZh: '比赛次数', countLabelEn: 'Competitions'
},
  { id: 'most-persons-comp', family: 'E', zh: '赛事选手人数', en: 'Most Competitors (Competition)', endpoint: '/v1/wca/fun/most-persons-comp', shape: 'countComp', countLabelZh: '选手人数', countLabelEn: 'Competitors'
},
  { id: 'most-solves-person-comp', family: 'E', zh: '个人单场总复原次数', en: 'Most Solves in One Competition', endpoint: '/v1/wca/fun/most-solves-person-comp', shape: 'solvesPersonComp'
},
  { id: 'most-solves-comp', family: 'E', zh: '赛事总复原次数', en: 'Most Total Solves (Competition)', endpoint: '/v1/wca/fun/most-solves-comp', shape: 'solvesComp'
},
  { id: 'most-solves-person', family: 'E', zh: '个人累积总复原次数', en: 'Most Career Solves (Person)', endpoint: '/v1/wca/fun/most-solves-person', shape: 'solvesPerson'
},
  { id: 'most-solves-person-year', family: 'E', zh: '个人年度复原与轮次', en: 'Annual Solves & Rounds', endpoint: '/v1/wca/fun/most-solves-person-year', shape: 'solvesPerson', needsYear: true, eventMode: 'select'
},
  // F Top100 占席
  { id: 'top100-appearances-single', family: 'F', zh: '各项单次成绩前100占席', en: 'Top-100 Single Appearances', endpoint: '/v1/wca/fun/top100-appearances', shape: 'top100', fixed: { type: 'single' }, eventMode: 'select'
},
  { id: 'top100-appearances-average', family: 'F', zh: '各项平均成绩前100占席', en: 'Top-100 Average Appearances', endpoint: '/v1/wca/fun/top100-appearances', shape: 'top100', fixed: { type: 'average' }, eventMode: 'select'
},
];


export interface FunBoard {
  id:string;
  region:'world'|'CN'|'US'|'JP'|'asia'|'europe';
  event:typeof WCA_EVENT_ORDER[number]|'';
  year:number;
  sort:'solve'|'attempt'|'rounds';
  page:1;
  typeAvg:boolean;
  limit?:number;
}

export function funStatsPath(stat:FunStat,filters:Omit<FunBoard,'id'|'limit'|'page'|'region'|'event'>&{page:number; region:string; event:string;
  size:number; selEvents:ReadonlySet<string>; availableEvents:ReadonlySet<string>;
}) {
  const {region,event,year,sort,page,size,typeAvg,selEvents,availableEvents}=filters;
  const qs = new URLSearchParams({ v: stat.needsYear ? '3' : '2' });
  if (stat.fixed) for (const [k, v] of Object.entries(stat.fixed)) qs.set(k, v);
  qs.set('scope', region);
  if (stat.eventMode === 'select') qs.set('event', event);
  if (stat.eventMode === 'multi') {
    const sel = [...selEvents].filter(e => availableEvents.has(e));
    if (sel.length > 0 && sel.length < availableEvents.size) qs.set('events', sel.join(','));
  }
  if (stat.typeToggle) qs.set('type', typeAvg ? 'average' : 'single');
  if (stat.needsYear && year) qs.set('year', String(year));
  if (stat.needsYear) qs.set('sort', sort);
  qs.set('page', String(page));
  qs.set('size', String(size));
  return stat.endpoint + '?' + qs.toString();
}
