import { expect, it } from 'vitest';
import { competitionFeeText } from '@/lib/competition-fees';
import { competitionMoney, competitionPriceWithCurrency } from '@/components/competitions/competition-registration';

it.each([
  ['en', 'CN¥', '$'],
  ['zh', '¥', 'US$'],
])('uses the %s page locale for registration, entry passes and settlement', (lang, yuan, dollar) => {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  expect(competitionFeeText(t, 1200)).toBe(yuan + '12');
  expect(competitionFeeText(t, 1250)).toBe(yuan + '12.50');
  expect(competitionPriceWithCurrency(t, 1200, 'CNY')).toBe(yuan + '12.00 CNY');
  expect(competitionMoney(t, 1200, 'USD')).toBe(dollar + '12.00');
});
