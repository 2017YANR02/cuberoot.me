import { CHAMPIONSHIP_RE, localizeChampionshipNameZh } from './comp_championship_localize';

const CJK_RE = /[㐀-鿿豈-﫿]/;

// Practice locations share the free-text comp column with competition names.
// Only the preset writes this key. Legacy "家" and "Home" have no provenance.
export const RECON_HOME_KEY = '@cuberoot:practice:home';
export const RECON_HOME_LABEL = { zh: '家', en: 'Home' } as const;

export function reconLocation(
  { comp, compWcaId, official }: { comp?: string | null; compWcaId?: string | null; official?: string | null },
  isZh: boolean,
): string {
  if (comp === RECON_HOME_KEY && !compWcaId && (!official || official === 'practice')) {
    return RECON_HOME_LABEL[isZh ? 'zh' : 'en'];
  }
  return comp || '';
}

export function stripWcaPrefix(value: string): string {
  if (!value) return value;
  let output = value.replace(/WCA ?/gi, '');
  if (CJK_RE.test(output)) {
    output = output.replace(/魔方/g, '');
    output = output.replace(/^(\d{4})年?(.+)$/, (_match, year: string, rest: string) => {
      const separator = /[A-Za-z0-9]$/.test(rest) ? ' ' : '';
      return `${rest}${separator}${year}`;
    });
  }
  return output.trim();
}

/** Accept both official Chinese names and the site's shortened display form.
 * Keep the year in the key so editions of the same competition stay distinct. */
export function createCompNameEnResolver(names: Readonly<Record<string, string>>): (name: string) => string {
  const exact = new Map<string, string>();
  const display = new Map<string, string>();
  for (const [en, zh] of Object.entries(names)) {
    if (!zh) continue;
    if (!exact.has(zh)) exact.set(zh, en);
    const key = stripWcaPrefix(zh);
    if (!display.has(key)) display.set(key, en);
  }
  return name => exact.get(name) ?? display.get(stripWcaPrefix(name)) ?? '';
}

/**
 * Remove a duplicated competition year only when the host already displays
 * that same year through a date/range. The canonical data remains unchanged.
 */
export function stripCompYear(name: string, isoDateOrYear?: string | null): string {
  const year = /^(\d{4})/.exec((isoDateOrYear ?? '').trim())?.[1];
  if (!name || !year) return name;
  const output = name
    .replace(new RegExp(`\\s*${year}\\s*$`), '')
    .replace(new RegExp(`^\\s*${year}\\s*年?\\s*`), '')
    .trim();
  return output || name;
}

export interface LocalizeCompOpts {
  upcomingNameZhById?: ReadonlyMap<string, string> | null;
  explicitNameZh?: string | null;
  /** A date/year already visible beside the name; null keeps the year. */
  date?: string | null;
  resolveNameZh?(canonicalName: string): string;
  resolveNameEnFromZh?(localizedName: string): string;
}

export function resolveCompName(
  id: string,
  name: string,
  isZh: boolean,
  opts?: LocalizeCompOpts,
): string {
  if (!name) return name;
  if (!id && name === RECON_HOME_KEY) return reconLocation({ comp: name }, isZh);
  if (!isZh) {
    if (CJK_RE.test(name)) {
      const english = opts?.resolveNameEnFromZh?.(name);
      if (english) return english;
    }
    return name;
  }
  const suppliedName = opts?.explicitNameZh || opts?.upcomingNameZhById?.get(id);
  const isChampionship = CHAMPIONSHIP_RE.test(name);
  if (suppliedName && (!isChampionship || suppliedName.includes('锦标赛'))) return suppliedName;
  // WCA Worlds share an ID format even when sponsors change the English title.
  const worldChampionship = /^WC(\d{4})$/i.exec(id);
  if (worldChampionship) {
    const year = worldChampionship[1];
    let sponsor = '';
    if (/\bmoyu\b/i.test(name)) sponsor = '魔域';
    else if (/\brubik['’]s\b/i.test(name)) sponsor = '鲁比克';
    return `${sponsor}世界锦标赛${year}`;
  }
  // A few legacy result rows can supply just this series ID as the label.
  const hongKongChampionship = /^HongKongChampionship(\d{4})$/i.exec(id);
  if (hongKongChampionship && !isChampionship) return `香港锦标赛${hongKongChampionship[1]}`;

  const mappedName = opts?.resolveNameZh?.(name);
  if (isChampionship && !mappedName?.includes('锦标赛')) return localizeChampionshipNameZh(name);
  return mappedName || name;
}

export function localizeCompName(
  id: string,
  name: string,
  isZh: boolean,
  opts?: LocalizeCompOpts,
): string {
  return stripCompYear(stripWcaPrefix(resolveCompName(id, name, isZh, opts)), opts?.date);
}

const CONTINENT_NAME: Record<string, [string, string]> = {
  '_Africa': ['非洲', 'Africa'],
  '_Asia': ['亚洲', 'Asia'],
  '_Europe': ['欧洲', 'Europe'],
  '_North America': ['北美洲', 'North America'],
  '_Oceania': ['大洋洲', 'Oceania'],
  '_South America': ['南美洲', 'South America'],
};

export function championshipLevelLabel(level: string, lang: 'zh' | 'en'): string {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  if (level === 'world') return t('世界', 'World');
  const cont = CONTINENT_NAME[level];
  if (Object.hasOwn(CONTINENT_NAME,level) && cont) return t(cont[0], cont[1]);
  if (level === 'greater_china') return t('大中华区', 'Greater China');
  if (/^[A-Z]{2}$/.test(level)) {
    try { return new Intl.DisplayNames([lang], { type: 'region' }).of(level) ?? level; } catch { return level; }
  }
  return level;
}
