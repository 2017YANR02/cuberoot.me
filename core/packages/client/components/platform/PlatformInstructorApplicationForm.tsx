'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, Check, GraduationCap, LockKeyhole, Mail, UserRound } from '@app-foundation/icons/lucide';
import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import { InstructorPledge } from './PlatformInstructorAdmission';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { editableCopyKey, updatedCopyPair } from '@/lib/localized-form-copy';
import { useLang } from '@/i18n/tr';
import { useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { platformDisplayText, type PlatformEntity } from '@/lib/platform-types';
import type { RunAction } from './PlatformActionTypes';
import { INSTRUCTOR_APPLICATION_FIELDS } from './PlatformFormDefinitions';
import { formLines, initialValue, payloadValue } from './PlatformFormValues';
import { InstructorPuzzleTags, PlatformInstructorSpecialties, instructorPuzzleValues, specialtyLimit, specialtyLength } from './PlatformInstructorSpecialties';

type FieldKey = typeof INSTRUCTOR_APPLICATION_FIELDS[number]['key'];
type Values = Record<FieldKey, string>;
type Draft = { values: Values };

const teachingModes = [
  { value: 'online', label: { zh: '线上', en: 'Online' } },
  { value: 'in_person', label: { zh: '线下', en: 'In person' } },
  { value: 'both', label: { zh: '线上与线下', en: 'Both' } },
] as const;

function applicationDraftKey(owner: string) {
  return owner ? `cuberoot:platform:instructor-apply:v1:${owner}` : '';
}

function savedApplication(key: string): (Partial<Draft> & { custom?: unknown }) | null {
  if (!key) return null;
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
  catch { return null; }
}

export function hasApplicationDraft(owner: string): boolean {
  return Boolean(savedApplication(applicationDraftKey(owner))?.values);
}

function readDraft(key: string, entity: PlatformEntity): { draft: Draft; restored: boolean } {
  const saved = savedApplication(key);
  const values = Object.fromEntries(INSTRUCTOR_APPLICATION_FIELDS.map(field => {
    const value = saved?.values?.[field.key];
    return [field.key, typeof value === 'string' ? value : String(initialValue(field, entity))];
  })) as Values;
  if (!teachingModes.some(mode => mode.value === values.teachingMode)) values.teachingMode = 'both';
  // Recover text typed into the old draft field as a removable legacy tag.
  if (typeof saved?.custom === 'string' && saved.custom.trim()) {
    values.specialties = [...new Set(formLines(`${values.specialties}\n${saved.custom}`))].join('\n');
  }
  return { draft: { values }, restored: Boolean(saved?.values) };
}

function focusField(form: HTMLFormElement | null, key: FieldKey | 'pledge') {
  const field = form?.querySelector<HTMLElement>(`[data-application-field="${key}"]`);
  field?.focus({ preventScroll: true });
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  field?.scrollIntoView?.({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
}

function ApplicantMark({ name }: { name: string }) {
  return <span className="platform-application-avatar" aria-hidden="true">
    {Array.from(name.trim())[0] || <UserRound size="1em" />}
  </span>;
}

export function PlatformInstructorApplicationForm({ entity, returning, feedback, name, wcaId, busy, runAction, onSubmitted, actionError }: {
  entity: PlatformEntity;
  returning: boolean;
  feedback?: string;
  name?: string;
  wcaId?: string;
  busy: boolean;
  runAction: RunAction;
  onSubmitted: () => void;
  actionError?: string | null;
}) {
  const t = useT();
  const lang = useLang();
  const owner = useOwnerKey();
  const draftKey = applicationDraftKey(owner);
  const [initial] = useState(() => readDraft(draftKey, entity));
  const [draft, setDraft] = useState(initial.draft);
  // Consent belongs to a single submission, never to a restored draft.
  const [pledgeAccepted, setPledgeAccepted] = useState(false);
  const [saved, setSaved] = useState<boolean | null>(initial.restored ? true : null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [firstInvalid, setFirstInvalid] = useState<{ key: FieldKey } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  const completed = useRef(false);
  const ids = useId();
  const { values } = draft;
  const puzzles = instructorPuzzleValues(values.specialties, lang === 'zh');
  const hasCity = values.teachingMode !== 'online';
  const [primaryNameKey] = useState(() => {
    const keys = { zh: ['publicName', 'publicNameEn'], en: ['publicNameEn', 'publicName'] } as const;
    const [preferred, alternate] = keys[lang];
    return editableCopyKey(initial.draft.values, preferred, alternate);
  });
  const secondaryNameKey = primaryNameKey === 'publicName' ? 'publicNameEn' : 'publicName';
  const primaryName = values[primaryNameKey].trim();
  const previewName = platformDisplayText(primaryName);
  const hasName = Boolean(primaryName);
  const validPuzzles = puzzles.length > 0 && puzzles.length <= specialtyLimit && puzzles.every(tag => tag.length <= specialtyLength);
  const progress = [
    { label: t('姓名', 'Name'), field: primaryNameKey, done: hasName },
    ...(hasCity ? [{ label: t('所在城市', 'City'), field: 'city' as const, done: Boolean(values.city.trim()) }] : []),
    { label: t('擅长项目', 'Puzzles'), field: 'specialties', done: validPuzzles },
    { label: t('教学经历', 'Teaching experience'), field: 'experience', done: Boolean(values.experience.trim()) },
    { label: t('联系方式', 'Contact'), field: 'contact', done: Boolean(values.contact.trim()) },
    { label: t('承诺书', 'Pledge'), field: 'pledge', done: pledgeAccepted },
  ] as const;
  const nextRequired = progress.find(item => !item.done);
  const done = progress.filter(item => item.done).length;
  const remaining = progress.length - done;
  const progressText = t(`必填项 ${done} / ${progress.length}`, `${done} of ${progress.length} required fields complete`);
  const saveHint = saved === null ? null : saved
    ? t('草稿已自动保存到此设备', 'Draft saved automatically on this device')
    : t('草稿未能保存到此设备，请在离开前提交。', 'Could not save on this device. Submit before leaving.');
  const progressMeter = <progress aria-label={progressText} value={done} max={progress.length} />;
  const mode = teachingModes.find(item => item.value === values.teachingMode);
  const city = hasCity && values.city.trim();

  useEffect(() => {
    if (!draftKey || draft === initial.draft || completed.current) return;
    setSaved(persistItem(draftKey, JSON.stringify(draft)));
  }, [draft, draftKey, initial.draft]);

  useEffect(() => {
    if (!firstInvalid) return;
    focusField(formRef.current, firstInvalid.key);
  }, [firstInvalid]);

  const clearError = (key: FieldKey) => setFieldErrors(current => current[key] ? { ...current, [key]: undefined } : current);
  const change = (key: FieldKey, value: string) => {
    setDraft(current => ({ ...current, values: {
      ...current.values, ...(key === primaryNameKey && current.values[secondaryNameKey].trim()
        ? updatedCopyPair(current.values, primaryNameKey, secondaryNameKey, value) : { [key]: value }),
    } }));
    clearError(key);
    if (key === 'teachingMode') clearError('city');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || submitting.current || completed.current) return;
    const next = { ...values, city: values.teachingMode === 'online' ? '' : values.city };
    const errors: Partial<Record<FieldKey, string>> = {};
    if (!hasName) errors[primaryNameKey] = t('请填写姓名', 'Enter your name');
    if (hasCity && !next.city.trim()) errors.city = t('请填写所在城市', 'Enter your city');
    if (!puzzles.length) errors.specialties = t('请至少选择 1 个擅长项目', 'Select at least one puzzle');
    else if (!validPuzzles) errors.specialties = t('最多选择 8 项，每项不超过 50 个字符', 'Enter up to 8 items of 50 characters each');
    if (!next.experience.trim()) errors.experience = t('请填写教学经历', 'Enter your teaching experience');
    if (!next.contact.trim()) errors.contact = t('请填写联系方式', 'Enter your contact details');
    for (const field of INSTRUCTOR_APPLICATION_FIELDS) {
      if (field.maxLength && next[field.key].trim().length > field.maxLength) {
        errors[field.key] = t(`最多填写 ${field.maxLength} 个字符`, `Enter up to ${field.maxLength} characters`);
      }
    }
    setFieldErrors(errors);
    const first = errors[primaryNameKey] ? primaryNameKey : INSTRUCTOR_APPLICATION_FIELDS.find(field => errors[field.key])?.key;
    if (first) {
      setFirstInvalid({ key: first });
      return;
    }

    if (!pledgeAccepted) {
      focusField(formRef.current, 'pledge');
      return;
    }
    next.specialties = puzzles.join('\n');
    next.publicName = next.publicName.trim() || primaryName;
    const payload = Object.fromEntries(INSTRUCTOR_APPLICATION_FIELDS.map(field => [field.key, payloadValue(field, next[field.key])]));
    submitting.current = true;
    try {
      const result = await runAction('apply-instructor', undefined, {
        ...payload, profileDeferred: true, pledgeAccepted, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION,
      });
      if (!result) return;
      completed.current = true;
      try { if (draftKey) localStorage.removeItem(draftKey); } catch { /* Storage may be unavailable. */ }
      onSubmitted();
    } finally { submitting.current = false; }
  };

  const errorId = (key: FieldKey) => `${ids}-${key}-error`;
  const error = (key: FieldKey) => fieldErrors[key] &&
    <small className="platform-application-field-error" id={errorId(key)} role="alert">{fieldErrors[key]}</small>;
  const field = (key: FieldKey, label: string, placeholder: string, options: { optional?: boolean; rows?: number; count?: boolean } = {}) => {
    const maxLength = INSTRUCTOR_APPLICATION_FIELDS.find(item => item.key === key)?.maxLength;
    const control = {
      id: `${ids}-${key}`,
      className: 'platform-field-control',
      'data-application-field': key,
      'aria-invalid': Boolean(fieldErrors[key]),
      'aria-describedby': fieldErrors[key] ? errorId(key) : undefined,
      'aria-required': !options.optional,
      disabled: busy,
      value: values[key], maxLength, placeholder,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, event.target.value),
    };
    return <div className="platform-application-field">
      <label htmlFor={control.id}>{label}{options.optional && <small>{t('选填', 'Optional')}</small>}</label>
      {options.rows ? <textarea {...control} className="platform-field-control platform-application-textarea" rows={options.rows} /> : <input {...control} type="text" />}
      {(fieldErrors[key] || options.count) && <div className="platform-application-field-extra">
        {error(key)}
        {options.count && <small className="platform-application-character-count">{values[key].length} / {maxLength}</small>}
      </div>}
    </div>;
  };

  return <div className="platform-application-edit">
    <header className="platform-application-edit-header">
      <h1>{returning ? t('重新提交申请', 'Reapply as an instructor') : t('申请成为讲师', 'Apply as an instructor')}</h1>
      {(name || wcaId) && <div className="platform-application-applicant">
        <ApplicantMark name={name || wcaId || ''} />
        <span>{t('当前账号', 'Signed in as')}</span><strong>{name ? platformDisplayText(name) : wcaId}</strong>
        {name && wcaId && <span>{wcaId}</span>}
      </div>}
      <p className="platform-application-intro">{t('姓名将用于课程署名。教学经历、作品和联系方式仅供审核。', 'Your name is your course byline. Only reviewers see your teaching experience, portfolio and contact details.')}</p>
      {saveHint && <small className="platform-application-save-state" role="status" data-failed={!saved || undefined}>{saveHint}</small>}
      <div className="platform-application-mobile-progress">
        <span role="status">{progressText}</span>
        {nextRequired ? <button type="button" className="platform-text-button" onClick={() => focusField(formRef.current, nextRequired.field)}>
          {t(`填写${nextRequired.label}`, `Go to ${nextRequired.label}`)}<ArrowDown size={14} aria-hidden />
        </button> : <span><Check size={15} aria-hidden />{t('可提交', 'Ready to submit')}</span>}
        {progressMeter}
      </div>
    </header>
    {feedback && <aside className="platform-application-previous-feedback">
      <strong>{t('上次审核意见', 'Previous review feedback')}</strong><p>{feedback}</p>
    </aside>}
    <div className="platform-application-columns">
      <form className="platform-application-form" ref={formRef} noValidate onSubmit={submit}>
        <fieldset className="platform-application-inputs" disabled={busy}>
          <section className="platform-application-form-section" aria-labelledby={`${ids}-basic`}>
            <h2 id={`${ids}-basic`}><UserRound size={18} aria-hidden />{t('基本信息', 'Basic information')}</h2>
            <div className="platform-application-names">
              {field(primaryNameKey, t('姓名', 'Name'), t('常用名或真实姓名', 'Preferred or full name'))}
            </div>
            <div className="platform-application-mode">
              <div className="platform-application-field">
                <span>{t('授课方式', 'Teaching mode')}</span>
                <LiquidGlassChips items={teachingModes.map(mode => ({ value: mode.value, label: t(mode.label.zh, mode.label.en) }))}
                  value={values.teachingMode as typeof teachingModes[number]['value']} ariaLabel={t('授课方式', 'Teaching mode')}
                  onChange={value => change('teachingMode', value)} />
              </div>
              {hasCity && field('city', t('所在城市', 'City'), t('例如：上海、深圳', 'e.g. London, New York, Singapore'))}
            </div>
          </section>
          <section className="platform-application-form-section" aria-labelledby={`${ids}-teaching`}>
            <h2 id={`${ids}-teaching`}><GraduationCap size={19} aria-hidden />{t('教学能力', 'Teaching background')}</h2>
            <PlatformInstructorSpecialties value={values.specialties}
              onChange={value => change('specialties', value)} error={fieldErrors.specialties} errorId={errorId('specialties')} />
            {field('experience', t('教学经历', 'Teaching experience'), t('你教过哪些学员？教了多久？可以举一个教学实例。', 'Who have you taught, and for how long? Include an example of how you teach.'), { rows: 5, count: true })}
            {field('achievements', t('成绩与作品', 'Results & portfolio'), t('WCA 成绩、教学案例或作品链接', 'WCA results, teaching examples or portfolio links'), { optional: true, rows: 3, count: true })}
          </section>
          <section className="platform-application-form-section" aria-labelledby={`${ids}-review`}>
            <h2 id={`${ids}-review`}><Mail size={18} aria-hidden />{t('审核联系', 'Contact for review')}</h2>
            {field('contact', t('联系方式', 'Contact'), t('微信号、手机号或邮箱，仅用于审核沟通，不会公开', 'Email, Discord, WhatsApp, or phone — used for review only, never published'), { rows: 2 })}
          </section>
          <div className="platform-pledge-signature">
            <InstructorPledge />
            <label>
              {/* allow-checkbox: explicit agreement submitted with the instructor application */}
              <input type="checkbox" className="platform-pledge-checkbox" required data-application-field="pledge" checked={pledgeAccepted}
                onChange={event => setPledgeAccepted(event.currentTarget.checked)} />
              {t('我已阅读并同意上述承诺书', 'I have read and agree to the pledge above')}
            </label>
          </div>
        </fieldset>
        <footer className="platform-application-form-footer">
          <div>
            {saveHint && <small>{saveHint}</small>}
            {nextRequired ? <button type="button" className="platform-text-button platform-application-missing"
              onClick={() => focusField(formRef.current, nextRequired.field)}>
              {t(`还差 ${remaining} 项，去填写${nextRequired.label}`, `${remaining} remaining. Go to ${nextRequired.label}`)}
            </button> : <p>{t('必填项已齐。提交后，管理员会通过站内消息通知审核结果。', 'All required fields are complete. Check your inbox for the review decision after submitting.')}</p>}
            {actionError && <p className="platform-application-field-error" role="alert">{actionError}</p>}
          </div>
          <button type="submit" className="platform-button platform-button-primary platform-application-submit" disabled={busy || !pledgeAccepted}>{busy ? t('正在提交…', 'Submitting…') : t('提交申请', 'Submit application')}</button>
        </footer>
      </form>
      <aside className="platform-application-aside" aria-labelledby={`${ids}-preview`}>
        <div className="platform-application-preview">
          <h2 id={`${ids}-preview`}>{t('申请资料预览', 'Application preview')}</h2>
          <div className="platform-application-preview-identity">
            <ApplicantMark name={previewName} />
            <div>
              <strong>{previewName || t('申请人姓名', 'Applicant name')}</strong>
              {wcaId && <small>{t(`WCA ID: ${wcaId}`, `WCA ID: ${wcaId}`)}</small>}
            </div>
          </div>
          {(city || mode) && <p className="platform-inline-facts">
            {city && <span>{platformDisplayText(city)}</span>}
            {mode && <span>{t(mode.label.zh, mode.label.en)}</span>}
          </p>}
          {puzzles.length ? <InstructorPuzzleTags values={puzzles} /> : <p>{t('尚未选择擅长项目', 'No puzzles selected yet')}</p>}
          <div className="platform-application-meter">
            <span role="status">{progressText}</span>
            {progressMeter}
          </div>
          <ul className="platform-application-checklist" aria-label={t('必填进度', 'Required sections')}>
            {progress.map(item => <li key={item.field}>
              <button type="button" className="platform-application-check-item" data-next={item === nextRequired || undefined} onClick={() => focusField(formRef.current, item.field)}>
                <span className="platform-application-checkmark" data-complete={item.done} aria-hidden="true">
                  {item.done && <Check size={12} />}
                </span>
                {item.label}
                {item === nextRequired && <small>{t('去填写', 'Fill in')}</small>}
                <span className="sr-only">{item.done ? t('，已完成', ', complete') : t('，待填写', ', incomplete')}</span>
              </button>
            </li>)}
          </ul>
          {!nextRequired && <button type="button" className="platform-button platform-application-jump"
            onClick={() => formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus()} disabled={busy}>
            {t('前往提交', 'Go to submission')}<ArrowDown size={16} aria-hidden />
          </button>}
          <p className="platform-application-preview-privacy"><LockKeyhole size={15} aria-hidden />
            {t('入驻后可在工作台单独设置公开主页。', 'You can manage your public profile separately in Instructor Studio after approval.')}
          </p>
        </div>
      </aside>
    </div>
  </div>;
}
