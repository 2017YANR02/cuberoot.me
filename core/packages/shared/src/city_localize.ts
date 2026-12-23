// WCA 比赛城市名本地化(/zh 显示中文)。单一入口 localizeCity / localizeCityName。
// 分层:大中华区(CN/HK/MO/TW)逐段查 CN_PLACE_ZH;其它国家逐段查生成的全球字典
// (PLACE_CITY_ZH 城市段 + PLACE_ADMIN_ZH 行政区段,key=`${ISO2}:${normSeg}`,来源见
// scripts/gen-place-zh.mjs:GeoNames exonym + OpenCC + LLM 兜底);两路都再回退手维护 CITY_ZH;最后原文。

import { CN_PLACE_PROVINCE, CN_PLACE_ZH, CN_PLACE_DISAMBIG } from './data/cn_region';
import { PLACE_CITY_ZH, PLACE_ADMIN_ZH } from './data/place_zh';

// 手维护补充表(覆盖层 / 无 iso2 调用时的兜底 / 台湾等 CN_PLACE_ZH 未覆盖处)。
const CITY_ZH: Record<string, string> = {
  'Monaco': '摩纳哥',
  'Stryków': '斯特雷库夫',
  'Airdrie': '艾尔德里',
  'North Lanarkshire': '北拉纳克郡',
  'Asker': '阿斯克尔',
  'Beijing': '北京', 'Shanghai': '上海', 'Tianjin': '天津', 'Chongqing': '重庆',
  'Hong Kong': '香港', 'Macau': '澳门', 'Macao': '澳门',
  'Hong Kong SAR': '香港', 'Macau SAR': '澳门', 'Macao SAR': '澳门',
  'Anyang': '安阳', 'Baoji': '宝鸡', 'Beihai': '北海', 'Changchun': '长春', 'ChangChun': '长春',
  'Changsha': '长沙', 'Changzhou': '常州', 'Chaozhou': '潮州', 'Chengdu': '成都',
  'Chifeng': '赤峰', 'Dalian': '大连', 'Dandong': '丹东', 'Dongguan': '东莞',
  'Ezhou': '鄂州', 'Foshan': '佛山', 'Fushun': '抚顺', 'Fuzhou': '福州',
  'Guangzhou': '广州', 'Guilin': '桂林', 'Guiyang': '贵阳', 'Haikou': '海口',
  'Hangzhou': '杭州', 'Harbin': '哈尔滨', 'Hefei': '合肥', 'Hengyang': '衡阳', 'Huanggang': '黄冈',
  'Heze': '菏泽', 'Hohhot': '呼和浩特', 'Huaibei': '淮北', 'Huizhou': '惠州',
  'Huzhou': '湖州', 'Jiangmen': '江门', 'Jiaozuo': '焦作', 'Jiaxing': '嘉兴',
  'Jieyang': '揭阳', 'Jinan': '济南', 'Jinhua': '金华', 'Jiujiang': '九江',
  'Kaifeng': '开封', 'Kunming': '昆明', 'Lanzhou': '兰州', 'Leshan': '乐山', 'Lhasa': '拉萨',
  'Linfen': '临汾', 'Linyi': '临沂', 'Lishui': '丽水', 'Liuzhou': '柳州',
  'Longyan': '龙岩', 'Luoyang': '洛阳', 'Maoming': '茂名', 'Meizhou': '梅州',
  'Mianyang': '绵阳', 'Mudanjiang': '牡丹江', 'Nanchang': '南昌', 'Nanjing': '南京',
  'Nanning': '南宁', 'Nantong': '南通', 'Ningbo': '宁波', 'Ordos': '鄂尔多斯',
  'Qianjiang': '潜江', 'Qingdao': '青岛', 'Qinhuangdao': '秦皇岛', 'Qinzhou': '钦州',
  'Quanzhou': '泉州', 'Sanya': '三亚', 'Shantou': '汕头', 'Shaoxing': '绍兴',
  'Shenyang': '沈阳', 'Shenzhen': '深圳', 'Shijiazhuang': '石家庄', 'Suzhou': '苏州',
  'Taiyuan': '太原', 'Taizhou': '台州', 'Tangshan': '唐山', 'Urumqi': '乌鲁木齐',
  'Weifang': '潍坊', 'Weihai': '威海', 'Wenzhou': '温州', 'Wuhan': '武汉',
  'Wuhu': '芜湖', 'Wuxi': '无锡', "Xi'an": '西安', 'Xian': '西安',
  'Xiamen': '厦门', 'Xianyang': '咸阳', 'Xinxiang': '新乡', 'Xining': '西宁',
  'Xuchang': '许昌', 'Xuzhou': '徐州', 'Yancheng': '盐城', 'Yangjiang': '阳江',
  'Yangzhou': '扬州', 'Yantai': '烟台', 'Yichang': '宜昌', 'Yinchuan': '银川',
  'Yingkou': '营口', 'Zhangzhou': '漳州', 'Zhanjiang': '湛江', 'Zhengzhou': '郑州',
  'Zhenjiang': '镇江', 'Zhongshan': '中山', 'Zhuhai': '珠海', 'Zibo': '淄博',
  'Zunyi': '遵义',
  'Multiple Cities': '多地', 'Multiple cities': '多地', 'Multiple cities in China': '中国多地',
  'Chia-yi': '嘉义', 'Chiayi': '嘉义', 'Hsinchu': '新竹', 'Hualien': '花莲',
  'Kaohsiung': '高雄', 'Lienchiang': '连江', 'New Taipei': '新北', 'Penghu': '澎湖',
  'Pingtung': '屏东', 'Taichung': '台中', 'Tainan': '台南', 'Taipei': '台北',
  'Taitung': '台东', 'Taoyuan': '桃园', 'Yilan': '宜兰', 'Yunlin': '云林',
  'Tokyo': '东京', 'Osaka': '大阪', 'Kyoto': '京都', 'Nagoya': '名古屋',
  'Yokohama': '横滨', 'Sapporo': '札幌', 'Fukuoka': '福冈', 'Kobe': '神户',
  'Seoul': '首尔', 'Busan': '釜山', 'Incheon': '仁川',
  'Singapore': '新加坡', 'Bangkok': '曼谷', 'Kuala Lumpur': '吉隆坡',
  'New York': '纽约', 'Los Angeles': '洛杉矶', 'San Francisco': '旧金山',
  'Long Island City': '长岛市', 'Urbandale': '厄班代尔',
  'Chicago': '芝加哥', 'Boston': '波士顿', 'Seattle': '西雅图',
  'London': '伦敦', 'Paris': '巴黎', 'Berlin': '柏林', 'Munich': '慕尼黑',
  'Rome': '罗马', 'Madrid': '马德里', 'Barcelona': '巴塞罗那',
  'Amsterdam': '阿姆斯特丹', 'Brussels': '布鲁塞尔', 'Vienna': '维也纳',
  'Moscow': '莫斯科', 'Sydney': '悉尼', 'Melbourne': '墨尔本',
  'Toronto': '多伦多', 'Vancouver': '温哥华', 'Montreal': '蒙特利尔',
  'São Paulo': '圣保罗', 'Sao Paulo': '圣保罗',
  'Las Vegas': '拉斯维加斯', 'Lake Buena Vista': '布埃纳维斯塔湖',
  'Düsseldorf': '杜塞尔多夫', 'Dusseldorf': '杜塞尔多夫', 'Budapest': '布达佩斯',
  'Ramallah': '拉姆安拉',
  // 生成字典缺口:该城市此前没办过比赛,GeoNames 那一层没收录。生成器的输入
  // (.tmp/geonames)只在本机有,所以补在这个覆盖层。
  'Alella': '阿莱利亚',
  'Athboy': '阿斯博伊',
  'Filadelfia': '菲拉德尔菲亚',
  'Frenaros': '弗雷纳罗斯',
  'Manzini': '曼齐尼',
  'Nuntorp': '农托普',
  'Saint-Quentin-Fallavier': '圣康坦-法拉维耶',
  'Sömmerda': '瑟默达',
  'Tauragė': '陶拉盖',
  'Valdivia': '瓦尔迪维亚',
  'Valladolid': '巴利亚多利德',
  'Strzelce Opolskie': '斯切尔采奥波莱斯基',
  'Brzeg': '布热格',
  'Wałbrzych': '瓦乌布日赫',
  'Jelenia Góra': '耶莱尼亚古拉',
  'Bolesławiec': '博莱斯瓦维茨',
};

// Newly announced venues not yet in the generated tables. Keep the same
// ISO2 + normalized segment keys so a namesake in another country is unaffected.
const EXTRA_CITY_ZH: Record<string, string> = {
  'CH:schanf': '什钱夫',
  'CH:steffisburg': '施特菲斯堡',
  'CL:concon': '孔孔',
  'CM:yaounde': '雅温得',
  'CZ:ostrava': '俄斯特拉发',
  'DK:frederiks': '弗雷德里克斯',
  'EE:otepaa': '奥泰佩',
  'ES:canamares': '卡尼亚马雷斯',
  'FI:hyvinkaa': '许温凯',
  'FR:chateauthebaud': '泰博堡',
  'FR:fontainessursaone': '索恩河畔方丹',
  'FR:lesigny': '莱西尼',
  'FR:menton': '芒通',
  'FR:neuvilledepoitou': '普瓦图地区讷维尔',
  'GB:flitwick': '弗利特威克',
  'HU:godollo': '格德勒',
  'HU:szekesfehervar': '塞克什白堡',
  'IE:newbridge': '纽布里奇',
  'KE:kiambu': '基安布',
  'LK:sapugaskanda': '萨普加斯坎达',
  'NO:sveio': '斯韦奥',
  'NZ:onewhero': '奥内费罗',
  'PK:lahore': '拉合尔',
  'PT:idanhaanova': '新伊达尼亚',
  'SA:riyadh': '利雅得',
  'SI:celje': '采列',
  'SV:nuevocuscatlan': '新库斯卡特兰',
  'TZ:arusha': '阿鲁沙',
  'UY:fraybentos': '弗赖本托斯',
  'VC:kingstown': '金斯敦',
};
const EXTRA_ADMIN_ZH: Record<string, string> = {
  'GB:bedfordshire': '贝德福德郡',
  'UY:departamentoderionegro': '内格罗河省',
};

const GREATER_CN = new Set(['CN', 'HK', 'MO', 'TW']);

// 段归一化(去音标 + 小写 + 去非字母数字),必须与 gen-place-zh.mjs 的 norm 完全一致。
function normSeg(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}
// 大中华区旧表(CN_PLACE_ZH)的 key 归一化(无去音标,拼音无音标)。
const cnNorm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Resolve a mainland-China WCA city string to its province. Explicit province
 * segments win so homographs such as Taizhou, Zhejiang are not inferred from
 * the ambiguous bare city key. A bare known city falls back to its mapped
 * province; empty or unknown input returns null. */
export function resolveCnProvince(city: string): { zh: string; en: string } | null {
  if (!city) return null;
  const keys = city.split(',').map((s) => cnNorm(s)).filter(Boolean);
  for (const key of keys) {
    const hit = CN_PLACE_PROVINCE[key];
    if (hit && (key === cnNorm(hit.en) || key === `${cnNorm(hit.en)}province`)) return hit;
  }
  for (const key of keys) {
    const hit = CN_PLACE_PROVINCE[key];
    if (hit) return hit;
  }
  return null;
}

export function normalizeCityKey(city: string): string {
  let s = city.split(/,\s*/)[0].trim();
  const close = s.endsWith(')') ? s.length - 1 : -1;
  const open = close > 0 ? s.indexOf('(', s.lastIndexOf(')', close - 1) + 1) : -1;
  const paren = open >= 0 ? s.slice(open + 1, close) : '';
  if (paren && /[A-Za-z]/.test(paren)) return paren.trim();
  let digitStart = s.length;
  while (digitStart > 0 && /[0-9]/.test(s[digitStart - 1])) digitStart--;
  if (digitStart < s.length && digitStart > 0 && /\s/.test(s[digitStart - 1])) s = s.slice(0, digitStart).trimEnd();
  if (s.toLowerCase().endsWith('city') && /\s/.test(s[s.length - 5] ?? '')) s = s.slice(0, -4).trimEnd();
  return s.trim();
}

// 单段译:第 1 段=城市,其余=行政区。生成字典(按国家 scope)优先,再回退手维护表。
function translateSeg(seg: string, idx: number, I: string): string {
  // A translated label or native-script-only city must never match an empty
  // transliteration key from a different city in the same country.
  const normalized = normSeg(seg);
  if (!normalized) return seg;
  if (I === 'MY' && normalized === 'penang') return '槟城';
  if (idx > 0 && I === 'US') {
    if (normalized === 'newyork') return '纽约州';
    if (normalized === 'washington') return '华盛顿州';
  }
  const k = `${I}:${normalized}`;
  // 瑞士等地常把州缩写写在城市后面:`La Tour-de-Peilz (VD)`。生成表存的是城市本名,
  // 查整串会变成 latourdepeilzvd 而漏掉已有的 latourdepeilz;只对 2~3 位大写行政缩写
  // 做第二次查找,不碰 `(Vicenza)` 这类真正参与地名消歧的括号内容。
  const bare = seg.trimEnd().replace(/\([A-Z]{2,3}\)$/, '').trim();
  const bareKey = `${I}:${normSeg(bare)}`;
  const lookup = (key: string) => {
    const city = PLACE_CITY_ZH[key] ?? EXTRA_CITY_ZH[key];
    return idx === 0 ? city : PLACE_ADMIN_ZH[key] ?? EXTRA_ADMIN_ZH[key] ?? city;
  };
  const gen = lookup(k) ?? (bareKey !== k ? lookup(bareKey) : undefined);
  return gen ?? CITY_ZH[seg] ?? CITY_ZH[normalizeCityKey(seg)] ?? seg;
}

/** Translate a place in a title, preferring the administrative region over a namesake city. */
export function localizePlaceName(place: string, iso2: string): string {
  const country = iso2.toUpperCase();
  const greaterChinaName = GREATER_CN.has(country) ? CN_PLACE_ZH[cnNorm(place)] : undefined;
  return greaterChinaName ?? translateSeg(place, 1, country);
}

// 中文模式下把整个城市串逐段译成简体(逗号分隔)。
function localizePlaceZh(city: string, iso2?: string | null): string {
  const segs = city.split(',').map((s) => s.trim()).filter(Boolean);
  if (!segs.length) return city;
  const I = (iso2 || '').toUpperCase();
  if (GREATER_CN.has(I)) {
    // 大中华区:先用同串省份段消歧同拼音异地城市(台州/泰州、苏州/宿州…),扁平 CN_PLACE_ZH 每个拼音
    // 只存一个,碰撞城市非此即彼必错一半;再 CN_PLACE_ZH 全量,缺则回退生成字典 / 手维护(覆盖台湾等)。
    const pins = segs.map(cnNorm);
    return segs
      .map((seg, idx) => {
        const k = pins[idx];
        for (let j = 0; j < pins.length; j++) {
          if (j !== idx) {
            const dis = CN_PLACE_DISAMBIG[`${k}|${pins[j]}`];
            if (dis) return dis;
          }
        }
        return CN_PLACE_ZH[k] ?? translateSeg(seg, idx, I);
      })
      .join('，');
  }
  return segs.map((seg, idx) => translateSeg(seg, idx, I)).join('，');
}

/** 比赛城市名本地化。isZh=false 返回英文(已知城市规整去后缀);isZh=true 全段译中文。
 *  传 iso2 才能用全球字典(按国家 scope);不传仍可命中手维护表与大中华区无 scope 段。 */
export function localizeCity(city: string, isZh: boolean, iso2?: string | null): string {
  if (!city) return '';
  if (!isZh) {
    const key = normalizeCityKey(city);
    return CITY_ZH[key] ? key : city;
  }
  return localizePlaceZh(city, iso2);
}

// Match a standalone city in an informal question without interpreting a country,
// province, event qualifier or arbitrary sentence as a city with zero results.
let cityNames: Set<string> | undefined;
export function isKnownCompetitionCity(value: string): boolean {
  if (!cityNames) {
    const names = Object.entries(CITY_ZH).flat();
    for (const [key, zh] of Object.entries(PLACE_CITY_ZH)) names.push(key.slice(3), zh);
    for (const [key, zh] of Object.entries(EXTRA_CITY_ZH)) names.push(key.slice(3), zh);
    for (const [key, zh] of Object.entries(CN_PLACE_ZH)) {
      if (CN_PLACE_PROVINCE[key]?.zh !== zh) names.push(key, zh);
    }
    cityNames = new Set(names.map(name => name.toLowerCase()));
  }
  return cityNames.has(value.toLowerCase().replace(/市$/, ''));
}

const HAS_CJK = /[\u3400-\u9fff]/;
const HAS_TRANSLATABLE_TEXT = /[A-Za-z\u3400-\u9fff]/;

export interface MissingCityTranslation {
  country: string;
  raw: string;
  key: string;
  id: string;
}

/** Find upcoming competition cities that lack any Chinese translation when localized. */
export function findMissingCityTranslations(
  comps: ReadonlyArray<{ id: string; city?: string; country?: string }>,
): MissingCityTranslation[] {
  const missing = new Map<string, MissingCityTranslation>();
  for (const c of comps) {
    if (!c.city || !c.country) continue;
    if (!HAS_TRANSLATABLE_TEXT.test(c.city)) continue;
    const zh = localizeCity(c.city, true, c.country);
    if (!HAS_CJK.test(zh)) {
      const country = c.country.toUpperCase();
      const firstSeg = c.city.split(',')[0].trim();
      const bare = firstSeg.replace(/\([A-Z]{2,3}\)$/, '').trim();
      const key = `${country}:${normSeg(bare || firstSeg)}`;
      const dedupeKey = `${country}|${c.city.trim()}`;
      if (!missing.has(dedupeKey)) {
        missing.set(dedupeKey, { country, raw: c.city, key, id: c.id });
      }
    }
  }
  return [...missing.values()].sort((a, b) =>
    a.country.localeCompare(b.country)
    || a.key.localeCompare(b.key)
    || a.raw.localeCompare(b.raw),
  );
}
