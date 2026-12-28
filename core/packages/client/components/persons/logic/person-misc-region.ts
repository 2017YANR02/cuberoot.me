// 「去过的省份」聚合:中国比赛按省份(从 WCA comp.city 串解析),国外比赛按国家/地区。
// 复刻 cubingchina visitedProvinces。HK/Macau/Taiwan 走自己的 country_iso2(hk/mo/tw)落国家分支,
// 与 cubingchina「province_id 2/3/4 排除出大陆省份」效果一致。
//
// 省份来源:WCA cityName 对中国比赛是「城市, 省份」(直辖市裸名,偶有 " Province" 后缀 / 裸城市)。
// 逐段规范化后查 CN_PLACE_PROVINCE(城市 + 省份都收录,源自 cubingchina region 种子表)。
// 查不到(多地点比赛 / 新城市)回退到国家「中国」,不丢数据。

import { countryName } from '@/lib/country-name';
import { resolveCnProvince } from '@/lib/city-localize';
import type { WcaCompetition } from '@/lib/wca-person-api';

import { groupVisitedRegions } from '@cuberoot/shared/site-assistant';
export type { RegionStat } from '@cuberoot/shared/site-assistant';
export function buildRegionStats(comps:WcaCompetition[],isZh:boolean){
  return groupVisitedRegions(comps,isZh,resolveCnProvince,countryName);
}
