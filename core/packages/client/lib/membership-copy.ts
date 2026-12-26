/** Shared labels for membership cards, checkout and subscription management. */
export const MEMBERSHIP_COPY = {
  renewal: { zh: '自动续费', en: 'Auto-renewal' },
  manual: { zh: '单次购买', en: 'One-time purchase' },
  monthly: { zh: 'Pro 月付', en: 'Pro Monthly' },
  annual: { zh: 'Pro 年付', en: 'Pro Annual' },
  enterpriseMonthly: { zh: 'Pro 企业月付', en: 'Pro Monthly for Business' },
  enterpriseAnnual: { zh: 'Pro 企业年付', en: 'Pro Annual for Business' },
  manage: { zh: '管理自动续费', en: 'Manage auto-renewal' },
  agreement: { zh: '自动续费服务协议', en: 'Auto-renewal Agreement' },
  subscribe: { zh: '立即开通', en: 'Subscribe now' },
  buy: { zh: '立即购买', en: 'Buy now' },
} as const;

export function proExpiryCopy(daysLeft: number | null, date?: string) {
  const days = Math.max(0, daysLeft ?? 0);
  return {
    zh: `Pro 还有 ${days} 天到期${date ? `（${date}）` : ''}`,
    en: `Your Pro access expires in ${days} ${days === 1 ? 'day' : 'days'}${date ? ` (${date})` : ''}`,
  };
}
