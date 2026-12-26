'use client';

import { employeeDetails, payoutFields, type EmployeeProfile } from '@cuberoot/shared/workspace-contracts';
import { ProfileField, useProfileLabels } from './EmployeeProfile';
import { useState } from 'react';
import { Field, Form, value } from '@app-foundation/workspace-ui';
import { DateRangeInput } from '@/components/DateRangeInput';
import { useT } from '@/hooks/useT';
import { WorkspaceButton as Button } from './WorkspaceControls';
import { defaultInternshipSettlement, internshipDailyRateCents, MONTHLY_PAYMENT_TIME, validInternshipPeriod, type InternshipFields } from './contract-template-fields';

export default function InternshipFieldForm({initial, profile, title, canSave, onApply, onSave, onCancel}: {
  initial: InternshipFields;
  profile?: EmployeeProfile | null;
  title: string;
  canSave: boolean;
  onApply: (fields: InternshipFields) => void | Promise<void>;
  onSave: (fields: InternshipFields) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useT();
  const labels = useProfileLabels();
  const [useLatest,setUseLatest] = useState(false);
  const personal = (name:keyof EmployeeProfile) => <ProfileField key={name+String(useLatest)} name={name}
    label={name === 'employeeName' ? t('乙方姓名','Employee name') : labels[name]}
    initial={useLatest && profile ? profile[name] : initial[name]} />;
  const [period, setPeriod] = useState({from: initial.start, to: initial.end});
  const [settlement, setSettlement] = useState(() => defaultInternshipSettlement(initial, title));
  const storedDailyRate = internshipDailyRateCents(initial.allowance);
  const field = (key: Exclude<keyof InternshipFields, 'settlement'>, label: string, required = false) => (
    <Field label={label} width="medium">
      <input name={key} defaultValue={initial[key]} required={required} maxLength={220} />
    </Field>
  );
  return <Form submit={async (data, button) => {
    const saving = button === 'save';
    const checkPeriod = saving ? period.from && period.to : period.from || period.to;
    if (checkPeriod && !validInternshipPeriod(period.from, period.to)) {
      throw new Error(t('请填写完整的实习起止日期，结束日期不能早于开始日期。', 'Enter a complete internship period with the end date on or after the start date.'));
    }
    const fields = {...initial, start: period.from, end: period.to, settlement, paymentTime: MONTHLY_PAYMENT_TIME};
    for (const key of Object.keys(initial) as (keyof InternshipFields)[]) {
      if (key === 'settlement' || key === 'allowance') continue;
      if (data.has(key)) fields[key] = value(data,key).trim();
    }
    const rate = value(data, 'dailyRate').trim();
    const dailyRate = internshipDailyRateCents(rate);
    if (settlement === 'daily' && (!saving || rate) && dailyRate === null) {
      throw new Error(t('请填写有效的日薪金额，最多两位小数。', 'Enter a valid daily rate with up to two decimal places.'));
    }
    fields.allowance = dailyRate === null ? '' : `${dailyRate / 100}元/日`;
    if (saving) await onSave(fields);
    else await onApply(fields);
  }}>
    <h2>{t('合同填写项', 'Contract fields')}</h2>
    <div className="staff-form-row staff-actions">
      {personal('employeeName')}
      {field('role', t('实习岗位', 'Internship role'), true)}
    </div>
    <DateRangeInput
      from={period.from}
      to={period.to}
      onChange={(from, to) => setPeriod({from, to})}
      clearable={false}
      showSeparator={false}
      ariaLabel={t('实习期限', 'Internship period')}
      fromLabel={t('实习开始日期', 'Internship start date')}
      toLabel={t('实习结束日期', 'Internship end date')}
    />
    <Field label={t('工作内容（每行一项）', 'Duties (one per line)')} width="wide">
      <textarea autoComplete="off" name="duties" defaultValue={initial.duties} rows={5} maxLength={3500} required />
    </Field>
    <div className="staff-form-row staff-actions">
      {field('location', t('实习地点与方式', 'Work location and arrangement'))}
      {field('schedule', t('每周实习安排', 'Weekly schedule'), true)}
      {field('mentor', t('指导老师', 'Mentor'))}
      {field('mentorRole', t('指导老师职位', 'Mentor’s role'))}
      <Field label={t('计酬方式', 'Pay calculation')} width="medium">
        <select name="settlement" value={settlement} onChange={event => setSettlement(event.target.value === 'project' ? 'project' : 'daily')}>
          <option value="daily">{t('线下（按日计酬）', 'On-site (daily rate)')}</option>
          <option value="project">{t('线上（按项目计酬）', 'Remote (per project)')}</option>
        </select>
      </Field>
      {settlement === 'daily' && <Field label={t('日薪（元）', 'Daily rate (CNY)')} width="medium">
        <input autoComplete="off" name="dailyRate" inputMode="decimal" pattern="[0-9]+(?:[.][0-9]{1,2})?" required
          defaultValue={storedDailyRate === null ? '' : String(storedDailyRate / 100)} />
      </Field>}
      <div className="staff-field">
        <span>{t('发薪日', 'Payday')}</span>
        <p className="contract-payday-text">{t('每月 15 日发放上月报酬', 'Previous month’s pay is issued on the 15th')}</p>
      </div>
    </div>
    {settlement === 'project' && <p className="staff-muted">{t(
      '项目分配后直接开始，金额、预计交付日期、验收标准和可选奖金以项目任务卡为准。验收通过后，项目金额和确认的奖金计入验收当月报酬。延期不会自动扣款。',
      'Work starts on assignment. The task card lists the fee, expected delivery date, acceptance criteria and optional bonus. The fee and confirmed bonus count toward pay for the month the project is accepted. Late delivery does not automatically reduce pay.',
    )}</p>}
    {profile && !useLatest && [...employeeDetails,...payoutFields].some(k => initial[k] !== profile[k]) &&
      <Button variant="secondary" onClick={() => {
        if (window.confirm(t('用员工资料替换表单中的姓名、学籍、联系方式和收款信息？','Replace the personal and payout fields with the employee profile?'))) setUseLatest(true);
      }}>{t('带入员工资料','Use employee details')}</Button>}
    <h2>{t('学籍、联系方式与收款资料', 'Education, contact and payment details')}</h2>
    <div className="staff-form-row staff-actions">
      {employeeDetails.slice(1).map(personal)}
      {payoutFields.map(personal)}
    </div>
    <div className="staff-actions contract-field-actions">
      <Button type="submit">{t('填入正文', 'Fill contract body')}</Button>
      <Button type="submit" value="save" formNoValidate disabled={!canSave} variant="secondary">{t('保存草稿', 'Save draft')}</Button>
      <Button variant="secondary" onClick={onCancel}>{t('返回正文', 'Back to contract body')}</Button>
    </div>
  </Form>;
}
