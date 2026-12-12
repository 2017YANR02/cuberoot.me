'use client';

import { ShieldCheck, Users } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

function TaxMenuPath({ steps }: { steps: readonly string[] }) {
  return (
    <div className="admin-tax__menu-path">
      {steps.map((step, index) => (
        <span className="admin-tax__menu-segment" key={step}>
          {index > 0 && <span className="admin-tax__menu-arrow">→</span>}
          <span className="admin-tax__menu-node">{step}</span>
        </span>
      ))}
    </div>
  );
}

export default function TaxFiling() {
  const t = useT();
  return (
    <section aria-labelledby="admin-tax-title">
      <h2 id="admin-tax-title" className="admin-dashboard__tools-title">{t('税务办理', 'Tax filing')}</h2>
      <div className="admin-hub__nav admin-tax__portals">
        <section aria-labelledby="admin-tax-shanghai">
          <a className="admin-hub__link" href="https://etax.shanghai.chinatax.gov.cn/" target="_blank" rel="noopener noreferrer">
            <ShieldCheck size={20} aria-hidden />
            <span>
              <strong id="admin-tax-shanghai">{t('上海市电子税务局', 'Shanghai Electronic Tax Bureau')}</strong>
              <small>{t('增值税及附加、其他税费、财务报表', 'VAT and surcharges, other taxes, and financial statements')}</small>
            </span>
          </a>
          <ol className="admin-tax__steps">
            <li>
              <strong>{t('核对应报项目和已报记录', 'Check what is due and what was filed')}</strong>
              <p>{t('以企业身份登录，选择工作室。查税费种认定和申报记录，对照办税日历逐期核对，即使待办为空也要查。', 'Sign in as a business and select the studio. Compare registered tax obligations and filing records with the tax calendar, even when the task list is empty.')}</p>
              <TaxMenuPath steps={[t('我要查询', 'Queries'), t('一户式查询', 'Taxpayer records'), t('纳税人信息查询', 'Taxpayer information'), t('税费种认定信息', 'Registered tax obligations')]} />
              <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('一户式查询', 'Taxpayer records'), t('申报信息查询', 'Filing records')]} />
            </li>
            <li>
              <strong>{t('选择项目并填表', 'Open and complete each return')}</strong>
              <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('税费申报及缴纳', 'Filing and payment'), t('选择应报项目', 'Select the return')]} />
              <p>{t('确认已漏报的，按逾期申报办理。财务报表在同一菜单下选择「财务报表报送」。', 'Use late filing for confirmed overdue returns. For financial statements, choose Financial Statement Filing in the same menu.')}</p>
            </li>
            <li>
              <strong>{t('提交并确认结果', 'Submit and verify')}</strong>
              <TaxMenuPath steps={[t('核对并提交', 'Review and submit'), t('有税款时缴纳', 'Pay tax if due'), t('申报信息查询', 'Filing records')]} />
            </li>
          </ol>
          <div className="admin-tax__deadlines">
            <h3>{t('申报截止日期', 'Filing deadlines')}</h3>
            <p>{t('增值税按月申报，通常在次月 15 日前办理；按季申报，通常在季末后 15 日内办理，对应 1、4、7、10 月征期。', 'Monthly VAT is generally due by the 15th of the next month. Quarterly VAT is generally due within 15 days of quarter-end, in January, April, July, or October.')}</p>
            <p>{t('财务报表按系统核定周期报送。若要求报送年报，通常在年度结束后 5 个月内办理。其他税费按认定的申报周期和当期征期核对。', 'File financial statements on the schedule shown in the portal. If annual statements are required, they are generally due within five months of year-end. For other taxes, check the registered filing frequency and the current tax calendar.')}</p>
            <a href="https://shanghai.chinatax.gov.cn/bsfw/zqrl/" target="_blank" rel="noopener noreferrer">{t('上海税务办税日历', 'Shanghai tax calendar')}</a>
          </div>
        </section>
        <section aria-labelledby="admin-tax-individual">
          <a className="admin-hub__link" href="https://etax.chinatax.gov.cn/" target="_blank" rel="noopener noreferrer">
            <Users size={20} aria-hidden />
            <span>
              <strong id="admin-tax-individual">{t('自然人电子税务局', 'Individual Electronic Tax Bureau')}</strong>
              <small>{t('经营所得个税、企业代扣代缴', 'Individual income tax on business income and employer withholding')}</small>
            </span>
          </a>
          <ol className="admin-tax__steps">
            <li>
              <strong>{t('扫码登录并逐季查记录', 'Scan to sign in and check each quarter')}</strong>
              <p>{t('用「个人所得税」App 扫码登录。', 'Scan to sign in with the Individual Income Tax app.')}</p>
              <TaxMenuPath steps={[t('我要查询', 'Queries'), t('申报信息查询', 'Filing information'), t('申报查询（更正/作废申报）', 'Filing records (amend or void)')]} />
              <p>{t('查询页的卡片简称「申报查询」。按所属期止逐季核对，确认漏报就补报。', 'On the Queries page, the card is labeled Filing Records. Check each quarter by its end date and file any confirmed missing returns.')}</p>
            </li>
            <li>
              <strong>{t('选表和所属期', 'Choose the form and period')}</strong>
              <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('税费申报', 'Tax filing'), t('经营所得申报', 'Business income filing'), t('经营所得（A表）', 'Business income (Form A)')]} />
              <p>{t('A 表选年度，按统一社会信用代码添加工作室，所属期止选 3、6、9 或 12 月。年度汇算选同一栏的「经营所得（B表）」。', 'On Form A, select the year, add the studio by its unified social credit code, and choose March, June, September, or December as the end month. For annual reconciliation, choose Business Income (Form B) in the same section.')}</p>
            </li>
            <li>
              <strong>{t('核对账目并提交', 'Check the books and submit')}</strong>
              <TaxMenuPath steps={[t('录入计税信息', 'Enter tax figures'), t('录入减免税额', 'Enter tax relief'), t('确认申报信息', 'Review filing'), t('提交', 'Submit')]} />
              <p>{t('A 表填从年初到季末的累计收入和成本，B 表核对全年账目和已预缴税额。提交后查申报记录，有应缴税款时缴纳。', 'Enter year-to-date income and expenses on Form A. On Form B, verify the full-year figures and prepayments. After submitting, check the filing record and pay any tax due.')}</p>
            </li>
          </ol>
          <div className="admin-tax__deadlines">
            <h3>{t('申报截止日期', 'Filing deadlines')}</h3>
            <p>{t('A 表：季末后 15 日内申报，具体日期看当期征期。10 月经营所得随第四季度在次年 1 月申报，所属期止选 12 月。', 'Form A: file within 15 days of quarter-end, subject to the official filing calendar. Include October business income in the fourth-quarter filing the following January, with December as the end month.')}</p>
            <p>{t('B 表：次年 3 月 31 日前完成经营所得年度汇算。', 'Form B: complete the annual business income reconciliation by March 31 of the following year.')}</p>
            <p>{t('如有工资薪金等扣缴事项，走「单位办税 → 扣缴申报」，通常在次月 15 日前申报缴纳。', 'If the studio has salary or other withholding obligations, use Business Services → Withholding Returns. Filing and payment are generally due by the 15th of the next month.')}</p>
            <a href="https://shanghai.chinatax.gov.cn/yptax/ztzl/xgrsdszc/201903/t444282.html" target="_blank" rel="noopener noreferrer">{t('经营所得申报规则', 'Business income filing rules')}</a>
          </div>
        </section>
      </div>
    </section>
  );
}
