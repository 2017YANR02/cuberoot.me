/** Keep amounts in minor units. The server checks the total under the competition lock. */
export function competitionFees(baseFeeMinor: number, projects: readonly { amountMinor: number }[], basePaid = false) {
  const base = basePaid || !projects.length ? 0 : baseFeeMinor;
  const projectFeeMinor = projects.reduce((sum, project) => sum + project.amountMinor, 0);
  return { baseFeeMinor: base, projectFeeMinor, totalAmountMinor: base + projectFeeMinor };
}

export function competitionFeeText(
  t: (zh: string, en: string) => string,
  minor: number,
  currency = 'CNY',
  display: 'compact' | 'statement' = 'compact',
) {
  return new Intl.NumberFormat(t('zh-CN', 'en'), {
    style: 'currency', currency,
    ...(display === 'compact' && { minimumFractionDigits: minor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }),
  }).format(minor / 100);
}
