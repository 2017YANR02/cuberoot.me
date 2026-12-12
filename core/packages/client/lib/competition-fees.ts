/** Keep amounts in minor units. The server checks the total under the competition lock. */
export function competitionFees(baseFeeMinor: number, projects: readonly { amountMinor: number }[], basePaid = false) {
  const base = basePaid || !projects.length ? 0 : baseFeeMinor;
  const projectFeeMinor = projects.reduce((sum, project) => sum + project.amountMinor, 0);
  return { baseFeeMinor: base, projectFeeMinor, totalAmountMinor: base + projectFeeMinor };
}

export function competitionFeeText(minor: number, currency = 'CNY') {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency', currency, minimumFractionDigits: minor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2,
  }).format(minor / 100);
}
