import { ACCOUNT_LOCATION_REQUIREMENTS, ACCOUNT_SHARED_CITY_NAMES } from './data/account_location_requirements';

export function accountCityQualifier(country: string | null, region: string | null, city: string) {
  if (country !== 'CN') return undefined;
  const key = city.toLowerCase();
  if (!Object.hasOwn(ACCOUNT_SHARED_CITY_NAMES, key)) return undefined;
  const choices = ACCOUNT_SHARED_CITY_NAMES[key]!;
  const code = region?.replace(/^CN-/, '') ?? '';
  const match = Object.hasOwn(choices, code) ? choices[code] : undefined;
  if (!match) return null;
  const [province, provinceZh, cityZh] = match;
  return { province, provinceZh, cityZh };
}

export const ACCOUNT_PROVIDER_LABELS: Record<string, { zh: string; en: string }> = {
  email: { zh: '邮箱', en: 'Email' },
  phone: { zh: '手机', en: 'Phone' },
  wca: { zh: 'WCA', en: 'WCA' },
  apple: { zh: 'Apple', en: 'Apple' },
  google: { zh: 'Google', en: 'Google' },
  wechat: { zh: '微信', en: 'WeChat' },
  alipay: { zh: '支付宝', en: 'Alipay' },
  qq: { zh: 'QQ', en: 'QQ' },
  douyin: { zh: '抖音', en: 'Douyin' },
};

/** Douyin OpenID and AlliedID represent one visible sign-in method. */
export function visibleAccountIdentities<T extends { provider: string }>(identities: readonly T[]): T[] {
  return identities.filter((row, index, all) => row.provider !== 'douyin'
    || all.findIndex(item => item.provider === 'douyin') === index);
}

// 内部账号相关的纯逻辑(无 DB / 无 crypto 依赖),前后端共用 + 可单测。
// 后端 apps/api/src/utils/account.ts 从这里再导出,前端可直接 import 校验输入。

/**
 * 归属键:业务表主键 / 所有权判定用它。绑了 WCA = 真实 wca_id(现有数据零迁移);
 * 没绑 = 合成 `u<uid>`。合成键小写 `u` 打头,WCA id 全大写,两者天然不撞(见 isWcaIdFormat)。
 */
export function ownerKey(uid: number | undefined | null, wcaId: string | null | undefined): string {
  if (wcaId) return wcaId;
  if (uid != null) return `u${uid}`;
  return '';
}

// WCA id 形如 2017YANR02:4 位年份 + 4 位大写字母 + 2 位序号。
const WCA_ID_RE = /^\d{4}[A-Z]{4}\d{2}$/;
export function isWcaIdFormat(s: string): boolean {
  return WCA_ID_RE.test(s);
}

/**
 * 注销账号后留在公开内容上的墓碑键 —— 账号没了,帖子 / 复盘 / 评论还在,作者位换成它。
 * 与 ownerKey 同域不撞:WCA id 全大写(见 isWcaIdFormat),合成键 `u` 打头,墓碑键 `deleted:` 打头。
 *
 * 带 uid 而不是共用一个 'deleted':同一个人的历史发言仍串成一条线(论坛看得出连着几楼是同一位
 * 已注销用户),但这个 uid 已从 app_users 删除、也不会被复用,回溯不到任何身份。
 * 长度必须 ≤ 20 —— comments.author_id / notifications.user_key 是 VARCHAR(20)。
 */
export const DELETED_OWNER_PREFIX = 'deleted:';
export function deletedOwnerKey(uid: number): string {
  return `${DELETED_OWNER_PREFIX}${uid}`;
}
export function isDeletedOwner(key: string | null | undefined): boolean {
  return !!key && key.startsWith(DELETED_OWNER_PREFIX);
}

/**
 * 注销确认要用户照抄的账号主标识:邮箱 > 手机 > WCA ID > 合成键。
 * 前后端共用同一优先级 —— 否则前端提示抄 A、后端拿 B 比对,谁都注销不掉。
 * 取「用户认得出是自己的那个串」:三方(微信/Google)的 uid 是不透明数字串,人抄不出来,故排除。
 */
export function primaryHandle(
  identities: readonly { provider: string; providerUid: string }[],
  uid: number | undefined | null,
): string {
  for (const p of ['email', 'phone', 'wca'] as const) {
    const hit = identities.find((i) => i.provider === p);
    if (hit) return hit.providerUid;
  }
  return uid != null ? `u${uid}` : '';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}
export function isValidEmail(e: string): boolean {
  return e.length <= 320 && EMAIL_RE.test(e);
}

// 目前只支持中国大陆手机号(阿里云个人免资质通道只发 +86)。规范化成 E.164 +86XXXXXXXXXXX。
const PHONE_RE = /^\+861\d{10}$/;
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (/^1\d{10}$/.test(digits)) return `+86${digits}`;
  if (/^861\d{10}$/.test(digits)) return `+${digits}`;
  return raw.trim();
}
export function isValidPhone(p: string): boolean {
  return PHONE_RE.test(p);
}

// 站内用户名只是展示名,不是唯一 handle,也不参与登录。按 Unicode code point 计数,
// 避免 emoji 等代理对被当成两个字符;拒绝控制符和双向文本控制符,防止换行 / 欺骗显示。
export const DISPLAY_NAME_MAX_LENGTH = 50;
const DISPLAY_NAME_FORBIDDEN_RE = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u;

export function normalizeDisplayName(raw: string): string {
  return raw.normalize('NFC').trim();
}

export function displayNameLength(name: string): number {
  return Array.from(name).length;
}

export function isValidDisplayName(name: unknown): name is string {
  if (typeof name !== 'string') return false;
  const length = displayNameLength(name);
  return length >= 1 && length <= DISPLAY_NAME_MAX_LENGTH && !DISPLAY_NAME_FORBIDDEN_RE.test(name);
}

export const ACCOUNT_GENDERS = ['male', 'female', 'nonbinary', 'other', 'undisclosed'] as const;
export type AccountGender = (typeof ACCOUNT_GENDERS)[number];

export interface AccountBasicProfile {
  /** Server-derived exemption for authors who participated before the profile rule. */
  forumProfileExempt?: boolean;
  forumBanned?: boolean;
  fullName: string | null;
  birthDate: string | null;
  gender: AccountGender | null;
  countryIso2: string | null;
  regionCode: string | null;
  cityName: string | null;
  countrySource: 'self' | 'wca';
  genderSource?: 'self' | 'wca';
}

export const ACCOUNT_BIRTH_DATE_MIN = '1900-01-01';

export function isAccountGender(value: unknown): value is AccountGender {
  return typeof value === 'string' && (ACCOUNT_GENDERS as readonly string[]).includes(value);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function isValidBirthDate(value: unknown, todayIso: string): value is string {
  return isValidIsoDate(value)
    && isValidIsoDate(todayIso)
    && value >= ACCOUNT_BIRTH_DATE_MIN
    && value <= todayIso;
}

export function normalizeCountryIso2(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidCountryIso2(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value);
}

export function normalizeAccountRegionCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidAccountRegionCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9-]{1,8}$/.test(value);
}

export function normalizeAccountCityName(value: string): string {
  return value.normalize('NFC').trim();
}

export function isValidAccountCityName(value: unknown): value is string {
  return typeof value === 'string'
    && value.length >= 1
    && value.length <= 160
    && !/[\u0000-\u001f\u007f]/.test(value);
}

export function isValidAccountLocation(
  countryIso2: string | null,
  regionCode: string | null,
  cityName: string | null,
): boolean {
  return (regionCode === null || (countryIso2 !== null && isValidAccountRegionCode(regionCode)))
    && (cityName === null || (regionCode !== null && isValidAccountCityName(cityName)));
}

// 密码:仅长度约束(8..128)。不强制字符组成(NIST 800-63B:长度优先,组成规则反而降安全),
// 前后端共用同一判据。真正的抗爆破靠服务端 scrypt 慢哈希 + 每 IP 限流。
export function isValidPassword(pw: unknown): pw is string {
  return typeof pw === 'string' && pw.length >= 8 && pw.length <= 128;
}

/** Public teacher attribution; never used as an identity or roster filter. */
export interface TeacherSignature {
  mode: 'name' | 'organization' | 'both';
  organization: string;
}

export function parseTeacherSignature(value: unknown): TeacherSignature | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entry = value as Record<string, unknown>;
  if (Object.keys(entry).some(key => key !== 'mode' && key !== 'organization')
    || !['name', 'organization', 'both'].includes(String(entry.mode))
    || typeof entry.organization !== 'string'
    || /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(entry.organization)) return null;
  const organization = entry.organization.normalize('NFC').trim();
  if (Array.from(organization).length > 40) return null;
  return { mode: entry.mode as TeacherSignature['mode'], organization };
}

export function formatTeacherSignature(name: string, signature?: TeacherSignature | null): string {
  const organization = signature?.organization.trim();
  if (!organization || !signature || signature.mode === 'name') return name;
  return signature.mode === 'organization' ? organization : `${name} ${organization}`;
}

/** Saved private profile required for forum replies; unavailable location inputs are exempt. */
export function isForumReplyProfileComplete(profile: AccountBasicProfile | null, todayIso: string): boolean {
  if (!profile || !profile.fullName?.trim() || !isValidDisplayName(profile.fullName)
    || !isValidBirthDate(profile.birthDate, todayIso) || !isAccountGender(profile.gender)
    || !profile.countryIso2 || !Object.hasOwn(ACCOUNT_LOCATION_REQUIREMENTS, profile.countryIso2)) return false;
  const regions = ACCOUNT_LOCATION_REQUIREMENTS[profile.countryIso2];
  if (Object.keys(regions).length === 0) return true;
  if (!profile.regionCode || !Object.hasOwn(regions, profile.regionCode)) return false;
  return !regions[profile.regionCode] || Boolean(profile.cityName?.trim() && isValidAccountCityName(profile.cityName));
}
