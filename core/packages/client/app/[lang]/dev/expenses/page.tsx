'use client';

import Image from 'next/image';
import { UserRound } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import DevTopbar from '../_shared/DevTopbar';
import { useLang } from '@/i18n/tr';
import { annualExpenseCny, RMB_PER_USD, EXPENSES, ANNUAL_RECURRING_CNY, EQUIPMENT_GROUPS, ONE_TIME_EXPENSES, ONE_TIME_TOTAL, type RecurringAmount, type EquipmentAmount } from '@/lib/infrastructure-costs';
import './expenses.css';

type Lang = 'zh' | 'en';

const EXPENSE_LOGOS: Record<string, { file: string; lightFile?: string; appIcon?: boolean }> = {
  'Alibaba Cloud server': { file: 'aliyun.svg' },
  'Codex Pro': { file: 'openai.svg', lightFile: 'openai-light.svg' },
  'Apple Developer Program': { file: 'apple-developer.jpg', appIcon: true },
  'Vercel Pro': { file: 'vercel.svg', lightFile: 'vercel-light.svg' },
  'WeChat Open Platform verification': { file: 'wechat.png', appIcon: true },
  'CapCut Chinese version': { file: 'jianying.jpg', appIcon: true },
  'Business online banking service fee': { file: 'cmb.png' },
};

function equipmentPrice(amount: EquipmentAmount): number {
  if (typeof amount === 'number') return amount;
  return 'value' in amount ? amount.value : -Infinity;
}

const recurringByPrice = [...EXPENSES].sort((a, b) => annualExpenseCny(b.amount) - annualExpenseCny(a.amount));
const oneTimeByPrice = [...ONE_TIME_EXPENSES].sort((a, b) => b.amount - a.amount);
const equipmentByCategory = EQUIPMENT_GROUPS.map(group => ({
  ...group,
  items: [...group.items].sort((a, b) => equipmentPrice(b.amount) - equipmentPrice(a.amount)),
}));

function localize<T>(lang: Lang, value: { zh: T; en: T }): T {
  return value[lang];
}

function formatYuan(lang: Lang, value: number): string {
  return `${lang === 'zh' ? '¥' : 'CN¥'}${value.toLocaleString('en-US')}`;
}

function formatRecurringAmount(lang: Lang, amount: RecurringAmount): string {
  const currency = amount.currency === 'CNY' ? (lang === 'zh' ? '¥' : 'CN¥') : 'US$';
  const price = `${currency}${amount.displayValue ?? amount.value.toLocaleString('en-US')}`;
  const period = localize(lang, amount.period === 'month'
    ? { zh: '/月', en: '/month' }
    : { zh: '/年', en: '/year' });
  return `${price}${amount.plusUsage ? '+' : ''}${period}`;
}

function formatEquipmentAmount(lang: Lang, amount: EquipmentAmount): string {
  if (typeof amount === 'number') return formatYuan(lang, amount);
  if ('label' in amount) return localize(lang, amount.label);
  const formatted = formatYuan(lang, amount.value);
  if (amount.qualifier === 'approx') return localize(lang, { zh: `约 ${formatted}`, en: `Approx. ${formatted}` });
  return localize(lang, { zh: `首发 ${formatted} 起`, en: `Launched from ${formatted}` });
}

export default function ExpensesPage() {
  const lang = useLang();
  const t = useT();

  return (
    <main className="expenses-page dev-width">
      <DevTopbar />
      <header className="expenses-hero">
        <h1 className="dev-page-title">{t('支出与设备', 'Expenses & Equipment')}</h1>
        <AppLink href="/dev/infrastructure" prefetch={false}>{t('基础设施与运维', 'Infrastructure & operations')}</AppLink>
      </header>

      <dl className="expenses-summary">
        <div>
          <dt>{t('一次性投入', 'One-time investment')}</dt>
          <dd>{t(`${formatYuan('zh', ONE_TIME_TOTAL)} 起`, `From ${formatYuan('en', ONE_TIME_TOTAL)}`)}</dd>
        </div>
        <div>
          <dt>{t('预计年度持续支出', 'Estimated annual recurring costs')}</dt>
          <dd>{t(
            `约 ${formatYuan('zh', Math.round(ANNUAL_RECURRING_CNY))}/年`,
            `Approx. US$${Math.round(ANNUAL_RECURRING_CNY / RMB_PER_USD).toLocaleString('en-US')}/year`,
          )}</dd>
        </div>
      </dl>
      <details className="expenses-method">
        <MoreToggle as="summary">{t('金额计算口径', 'How totals are calculated')}</MoreToggle>
        <ul>
          <li>{t('一次性投入包含已标价设备和一年工位租赁订单（含可退押金）。部分设备使用中国大陆首发价，2020 款 MacBook Pro 按 512GB 基础配置计入。', 'The one-time total includes priced equipment and the one-year workspace order, including its refundable deposit. Some devices use mainland China launch prices. The 2020 MacBook Pro uses the 512GB base configuration.')}</li>
          <li>{t(
            `持续支出按 12 个月估算，美元费用采用 2026-08-27 中间价 US$1 = ¥${RMB_PER_USD.toFixed(4)}，不含工位、用量费用及税费。`,
            `Recurring costs are annualized over 12 months using the August 27, 2026 central parity rate (US$1 = CN¥${RMB_PER_USD.toFixed(4)}). Workspace, usage charges and taxes are excluded.`,
          )}</li>
        </ul>
      </details>

      <section className="expenses-section" aria-labelledby="recurring-expenses">
        <h2 id="recurring-expenses">{t('持续支出', 'Recurring expenses')}</h2>
        <dl className="expenses-list">
          {recurringByPrice.map(expense => {
            const logo = EXPENSE_LOGOS[expense.name.en];
            return (
              <div key={expense.name.en} className="expenses-row">
                <dt>
                  <span className="expenses-logo" aria-hidden="true">
                    {logo ? (
                      <>
                        <Image
                          className={`${logo.lightFile ? 'expenses-logo-dark ' : ''}${logo.appIcon ? 'expenses-app-icon' : ''}`.trim()}
                          src={`/images/dev/infrastructure/brands/${logo.file}`}
                          alt="" width={48} height={48} unoptimized
                        />
                        {logo.lightFile && (
                          <Image className="expenses-logo-light" src={`/images/dev/infrastructure/brands/${logo.lightFile}`}
                            alt="" width={48} height={48} unoptimized />
                        )}
                      </>
                    ) : <UserRound size={22} strokeWidth={1.5} />}
                  </span>
                  <span>{localize(lang, expense.name)}<small>{localize(lang, expense.purpose)}</small></span>
                </dt>
                <dd>{formatRecurringAmount(lang, expense.amount)}</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <section className="expenses-section" aria-labelledby="one-time-expenses">
        <h2 id="one-time-expenses">{t('一次性投入', 'One-time expenses')}</h2>
        <h3>{t('一年工位租赁', 'One-year workspace lease')}</h3>
        <dl className="expenses-list">
          {oneTimeByPrice.map(expense => (
            <div key={expense.name.en} className="expenses-row">
              <dt><span>{localize(lang, expense.name)}<small>{localize(lang, expense.detail)}</small></span></dt>
              <dd>{formatYuan(lang, expense.amount)}</dd>
            </div>
          ))}
        </dl>
        {equipmentByCategory.map(group => (
          <section key={group.category.en} className="expenses-category" aria-label={localize(lang, group.category)}>
            <h3>{localize(lang, group.category)}</h3>
            <dl className="expenses-list">
              {group.items.map(item => (
                <div key={item.name.en} className="expenses-row">
                  <dt>
                    <span className="expenses-photo">
                      <Image
                        style={item.imageScale ? { transform: `scale(${item.imageScale})` } : undefined}
                        src={item.imageSrc}
                        alt="" width={72} height={64} unoptimized
                      />
                    </span>
                    <span>
                      {item.href ? <a href={item.href} target="_blank" rel="noreferrer">{localize(lang, item.name)}</a> : localize(lang, item.name)}
                      <small>{localize(lang, item.detail)}</small>
                    </span>
                  </dt>
                  <dd>{formatEquipmentAmount(lang, item.amount)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </section>
    </main>
  );
}
