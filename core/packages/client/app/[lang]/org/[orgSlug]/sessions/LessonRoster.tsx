'use client';

import { useState } from 'react';
import { useT } from '@/hooks/useT';
import { StudentPage, STUDENT_PAGE_SIZE, useStudentPage } from './StudentPage';
import { invalidBilling, MAX_SESSION_ATTENDEES, type Billing, type Participant, type RosterStudent } from './lesson-groups';

function StudentBilling({ label, student, packages, choose }: {
  label: string; student: Participant; packages: RosterStudent['packages']; choose: (billing: Billing) => void;
}) {
  const t = useT();
  const free = t('只记出勤，不扣课时', 'Attendance only, no charge');
  if (!packages.length && student.mode === 'free') return <span className="org-help">{free}</span>;
  return <>
    <select className="org-form-control" aria-label={t(label + '的记课方式', 'Billing for ' + label)}
      value={student.mode === 'package' ? student.pack.id : student.mode}
      onChange={e => {
        const pack = packages.find(item => item.id === e.target.value);
        if (pack) choose({ mode: 'package', pack, cost: pack.creditUnit === 'minute' ? 0 : 1 });
        else if (e.target.value === 'free') choose({ mode: 'free' });
      }}>
      <option disabled value="pending">{packages.length ? t('选择课包或只记出勤', 'Choose a package or attendance only')
        : t('没有可用课包，请选择', 'No available package. Choose an option')}</option>
      <option value="free">{free}</option>
      {packages.map(pack => <option key={pack.id} value={pack.id}>
        {pack.productName} ({t('余 ', 'Left ')}{pack.remainingCredits} {pack.creditUnit === 'minute' ? t('分钟', 'min') : t('节', 'lessons')})
      </option>)}
    </select>
    {student.mode === 'package' && <>
      <span>{t('扣', 'Use')}</span>
      <input className="org-form-control" type="number" min={1} max={student.pack.remainingCredits} required
        aria-label={t(label + '的扣课数', 'Credits for ' + label)} value={student.cost || ''}
        onChange={e => choose({ ...student, cost: Number(e.target.value) })} />
      <span>{student.pack.creditUnit === 'minute' ? t('分钟', 'min') : t('节', 'lessons')}</span>
    </>}
  </>;
}

export default function LessonRoster({ members, roster, select, bill, change }: {
  members: Map<string, RosterStudent>; roster: Participant[];
  select: (ids: string[] | 'all', active: boolean) => void;
  bill: (ids: string[], choice: Billing) => void; change: () => void;
}) {
  const t = useT();
  const state = useStudentPage();
  const [scope, setScope] = useState('all');
  // A row under review must not disappear when the first digit of the cost is valid.
  const [reviewIds, setReviewIds] = useState(new Set<string>());
  const selected = new Map(roster.map(student => [student.id, student]));
  const pending = roster.filter(invalidBilling);
  const names = new Map<string, number>();
  for (const student of members.values()) names.set(student.displayName, (names.get(student.displayName) ?? 0) + 1);
  const filtered = [...members.values()].filter(item => {
    const person = selected.get(item.id);
    if (scope === 'selected' && !person) return false;
    if (scope === 'pending' && (!person || !reviewIds.has(item.id))) return false;
    return !state.term || [item.displayName, item.externalRef, item.id.slice(-8)].some(text => text?.toLowerCase().includes(state.term));
  });
  const offset = (state.number(filtered.length) - 1) * STUDENT_PAGE_SIZE;
  const visible = filtered.slice(offset, offset + STUDENT_PAGE_SIZE);
  const classWide = scope === 'all' && !state.term;
  const selection = classWide ? 'all' : filtered.map(item => item.id);
  const newCount = filtered.filter(item => !selected.has(item.id)).length;
  const undecided = filtered.filter(item => selected.get(item.id)?.mode === 'pending');
  return <div className="org-field-wide lesson-roster">
    <div className="lesson-mark">
      <strong>{t('上课学生', 'Students')}</strong>
      <div className="org-row-action">
        {newCount > 0 && <button type="button" className="org-text-button"
          disabled={roster.length + newCount > MAX_SESSION_ATTENDEES}
          onClick={() => { select(selection, true); change(); }}>
          {classWide ? t('全选', 'Select all') : t('全选匹配学员', 'Select matches')}
        </button>}
        {filtered.length > newCount && <button type="button" className="work-danger" onClick={() => { select(selection, false); change(); }}>
          {classWide ? t('取消全选', 'Deselect all') : t('取消选择匹配学员', 'Deselect matches')}
        </button>}
      </div>
    </div>
    {members.size > STUDENT_PAGE_SIZE && <>
      <StudentPage state={state} total={filtered.length} placeholder={t('搜索姓名或外部编号', 'Search name or external reference')} />
      <div className="lesson-line">
        <select className="org-form-control" value={scope} aria-label={t('筛选学员', 'Filter students')}
          onChange={event => {
            setScope(event.target.value);
            setReviewIds(new Set(pending.map(person => person.id)));
            state.search('');
          }}>
          <option value="all">{t('全部学员', 'All students')}</option>
          <option value="selected">{t('已选学员', 'Selected students')}</option>
          <option value="pending">{t('待核对记课方式', 'Billing to review')}</option>
        </select>
        {pending.length > 0 && <span role="status">{t(`${pending.length} 人待核对记课方式`, `Review billing for ${pending.length}`)}</span>}
      </div>
    </>}
    {undecided.length > 1 && <div className="org-row-action">
      <button className="btn-secondary" type="button" onClick={() => {
        if (!window.confirm(t(`将当前筛选中尚未选择记课方式的 ${undecided.length} 人设为只记出勤，不扣课时？`,
          `Use attendance only for all ${undecided.length} matching students without a billing choice? No credits will be charged.`))) return;
        bill(undecided.map(item => item.id), { mode: 'free' });
        change();
      }}>{t(`为待选的 ${undecided.length} 人只记出勤`, `Attendance only for ${undecided.length} undecided students`)}</button>
    </div>}
    {visible.map(item => {
      const person = selected.get(item.id);
      const label = (names.get(item.displayName) ?? 0) > 1
        ? item.displayName + ' #' + item.id.slice(-8) : item.displayName;
      return <div className="lesson-line" key={item.id}>
        {person ? <strong>{label}</strong> : <span className="org-help">{label}</span>}
        {item.externalRef && <span className="org-help">{item.externalRef}</span>}
        {person && <StudentBilling label={label} student={person} packages={item.packages}
          choose={choice => { bill([item.id], choice); change(); }} />}
        {person ? <button type="button" className="org-text-button" aria-label={t('移除' + label, 'Remove ' + label)}
          onClick={() => { select([item.id], false); change(); }}>{t('移除', 'Remove')}</button>
          : <button type="button" className="btn-secondary" disabled={roster.length >= MAX_SESSION_ATTENDEES}
            aria-label={t('选择' + label, 'Select ' + label)} onClick={() => { select([item.id], true); change(); }}>
            {t('选择', 'Select')}</button>}
      </div>;
    })}
  </div>;
}
