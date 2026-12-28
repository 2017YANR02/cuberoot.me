'use client';

import { localizedCompetitionHref } from '@/lib/comp-link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check } from '@app-foundation/icons/lucide';
import { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { COMPETITION_CHECK_IN_LEAD_MS, COMPETITION_PAID_BRACKET_LEAD_MS, COMPETITION_REFUND_TEMPLATES, competitionProjectSupported } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { competitionErrorMessage } from './competition-error';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import { platformMajorToMinor, platformMinorToMajor } from '@/lib/platform-commerce-fields';
import { competitionFees, competitionFeeText } from '@/lib/competition-fees';
import { competitionRefundText } from './competition-registration';
import { CompetitionWorkspaceSplit } from './CompetitionWorkspaceSplit';
import { useLang } from '@/i18n/tr';
import { hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { competitionDateInput, competitionDateIso, competitionDateTime } from '@/lib/competition-date';
import { competitionWorkspaceHref } from '@/lib/competition-links';
import {
  createOnlineCompetition, publishOnlineCompetition, updateCompetitionDraft,
  type CompetitionDraftSettings, type CompetitionMode, type CompetitionRefundTemplate,
  type CompetitionSetup, type CompetitionSettlementTerms, type OnlineCompetition,
} from '@/lib/online-competition-api';
import { createCompetitionSlug } from './competition-slug';

const timedProjects = new Set<string>(WCA_TIMED_EVENT_ORDER);
const smartProjects = new Set<string>(['333']);
const noUnofficialProjects = new Set<string>();
const modes = ['self_service', 'supervised', 'offline'] as const;
const formats = ['average', 'advancement'] as const;
const devices = ['ordinary', 'smart'] as const;
const refundTemplates = ['before_24h', 'before_start', 'custom'] as const;
const emptyVenue = { city: '', address: '', contact: '', checkinGuide: '' };

export function competitionModeName(mode: CompetitionMode, t: ReturnType<typeof useT>) {
  const labels = {
    self_service: t('线上自助赛', 'Online self-service'),
    supervised: t('视频监督赛', 'Video-supervised competition'),
    offline: t('线下合作赛', 'In-person partner competition'),
  };
  return labels[mode];
}
export function competitionFormatName(format: CompetitionSetup['format'], t: ReturnType<typeof useT>) {
  return format === 'advancement' ? t('1v1 双败淘汰', '1v1 double elimination') : t('Ao5 竞速', 'Ao5 speed competition');
}
export function competitionDeviceName(device: CompetitionSetup['device'], t: ReturnType<typeof useT>) {
  return device === 'smart' ? t('智能魔方', 'Smart cube') : t('普通魔方', 'Standard cube');
}

type ProjectInput = { key: number; project: string; device: CompetitionSetup['device']; fee: string; capacity: string };
const emptyProject: ProjectInput = { key: 0, project: '', device: 'ordinary', fee: '0.00', capacity: '' };
function parseFee(value: string): number | null {
  try {
    const minor = platformMajorToMinor(value);
    return minor != null && minor <= 10_000_000 ? minor : null;
  } catch {
    return null;
  }
}

type PreviewRow = {
  id: string;
  project: string;
  device: CompetitionSetup['device'];
  capacity: number | null;
  amountMinor: number | null;
};

export function CompetitionFeePreview({ baseFeeMinor, projects, interactive = false }: {
  baseFeeMinor: number | null;
  projects: PreviewRow[];
  interactive?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const [excluded, setExcluded] = useState<string[]>([]);
  const selectable = interactive && projects.length > 1;
  const selected = projects.filter(row => !selectable || !excluded.includes(row.id));
  const prices = selected.flatMap(row => row.amountMinor === null ? [] : [{ amountMinor: row.amountMinor }]);
  const total = baseFeeMinor !== null && prices.length === selected.length && selected.length > 0
    ? competitionFees(baseFeeMinor, prices).totalAmountMinor : null;
  const display = (amount: number | null) => amount === null ? '—' : competitionFeeText(amount);
  return <section className="competition-fee-preview">
    <h3>{interactive ? t('报名费试算', 'Fee calculator') : t('报名费明细', 'Registration fees')}</h3>
    <div className="competition-fee-line">
      <span>{t('基础报名费', 'Base fee')}</span>
      <strong>{display(baseFeeMinor)}</strong>
    </div>
    {projects.map(row => {
      const included = !selectable || !excluded.includes(row.id);
      const content = <>
        <span className="competition-fee-description">
          <strong><EventIcon event={row.project} aria-hidden /> {eventDisplayName(row.project, lang === 'zh')}</strong>
          <span>{competitionDeviceName(row.device, t)}&ensp;{row.capacity == null ? t('名额待设置', 'Capacity to be set') : t(`${row.capacity} 个名额`, row.capacity === 1 ? '1 place' : `${row.capacity} places`)}</span>
        </span>
        <span>{row.amountMinor !== null && '+'}{display(row.amountMinor)}</span>
      </>;
      return selectable ? <label key={row.id} className="competition-fee-line" data-excluded={!included || undefined}>
        {/* allow-checkbox: 多选项目用于报名费试算 */}
        <input type="checkbox" className="competition-fee-checkbox" checked={included} onChange={event => {
          event.stopPropagation();
          setExcluded(current => included ? [...current, row.id] : current.filter(id => id !== row.id));
        }} />
        {content}
      </label> : <div className="competition-fee-line" key={row.id}>{content}</div>;
    })}
    <div className="competition-fee-line competition-fee-total" aria-live="polite">
      <span>{interactive ? t(`已选 ${selected.length} 项`, `Events selected ${selected.length}`) : t('全部项目合计', 'Total for all events')}</span>
      <strong>{total === 0 ? t('免费', 'Free') : display(total)}</strong>
    </div>
  </section>;
}

const validInteger = (value: string, min: number, max: number) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;

export function CompetitionSettlementFields({ terms, onChange }: {
  terms: { rate: string; days: string; anchor: string };
  onChange: (terms: { rate: string; days: string; anchor: string }) => void;
}) {
  const t = useT();
  return <div className="competition-form-grid">
    <label>{t('平台抽成比例（%）', 'Platform commission (%)')}<input className="platform-field-control" type="number" min={0} max={100} step="0.01" value={terms.rate} onChange={event => onChange({ ...terms, rate: event.target.value })} /></label>
    <label>{t('结算起点', 'Settlement starts from')}<select className="platform-field-control" value={terms.anchor} onChange={event => onChange({ ...terms, anchor: event.target.value })}>
      <option value="">{t('选择结算起点', 'Choose starting point')}</option>
      <option value="ended">{t('比赛结束', 'Competition end')}</option><option value="finalized">{t('成绩定稿', 'Final results')}</option>
    </select></label>
    <label>{t('结算等待天数', 'Settlement delay in days')}<input className="platform-field-control" type="number" min={0} max={3650} value={terms.days} onChange={event => onChange({ ...terms, days: event.target.value })} /></label>
  </div>;
}
export function parseCompetitionSettlementTerms(terms: { rate: string; days: string; anchor: string }): CompetitionSettlementTerms | undefined {
  const commissionBps = parseFee(terms.rate);
  if (commissionBps === null || commissionBps > 10000 || !validInteger(terms.days, 0, 3650) || (terms.anchor !== 'ended' && terms.anchor !== 'finalized')) return undefined;
  return { commissionBps, settlementDays: Number(terms.days), settlementAnchor: terms.anchor };
}

export function CompetitionDraftForm({ organizers = [], competition, onSaved }: {
  organizers?: Array<{ id: string; name: string }>;
  competition?: OnlineCompetition;
  onSaved?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const admin = hasAdminAccess(useAuthUser());
  const router = useEntryRouter();
  const [step, setStep] = useState(0);
  const [organizationId, setOrganizationId] = useState('');
  const selectedOrganization = competition?.organizationId ?? (organizationId || (organizers.length === 1 ? organizers[0].id : ''));
  const [titleZh, setTitleZh] = useState(competition?.titleZh ?? '');
  const [titleEn, setTitleEn] = useState(competition?.titleEn ?? '');
  const [format, setFormat] = useState(competition?.format ?? competition?.setup?.format ?? 'average');
  const [mode, setMode] = useState<CompetitionMode>(competition?.supervisionMode ?? 'supervised');
  const [baseFee, setBaseFee] = useState(platformMinorToMajor(competition?.baseFeeMinor ?? 0));
  const [configuredProjects, setProjects] = useState<ProjectInput[]>(() => {
    if (competition?.projects.length) return competition.projects.map((p, key) => ({ ...p, key, fee: platformMinorToMajor(p.amountMinor), capacity: String(p.capacity) }));
    const old = competition?.setup;
    return old?.project ? [{ key: 0, project: old.project, device: old.device, fee: platformMinorToMajor(old.feeMinor ?? 0), capacity: String(old.capacity) }] : [emptyProject];
  });
  const smartOnly = !competitionProjectSupported(mode, format, 'ordinary');
  // Keep the editable rows intact when switching modes. Only the active rows
  // participate in validation, fee previews, and the saved draft.
  const [smartDraft, setSmartDraft] = useState<ProjectInput | null>(null);
  const smartRow = configuredProjects.find(row => row.device === 'smart');
  const sourceRow = configuredProjects.find(row => row.project === '333') ?? configuredProjects[0];
  const projects: ProjectInput[] = smartOnly
    ? [smartRow ?? smartDraft ?? { ...sourceRow, device: 'smart', project: '333' }]
    : configuredProjects;
  const smartNotice = t('线上自助双败赛仅支持智能三阶。', 'Online self-service double elimination requires a smart 3×3.');
  const nextRow = useRef(100);
  const [venue, setVenue] = useState(competition?.offlineVenue ?? emptyVenue);
  const [dates, setDates] = useState({
    registrationOpensAt: competitionDateInput(competition?.registrationOpensAt ?? ''),
    registrationClosesAt: competitionDateInput(competition?.registrationClosesAt ?? ''),
    startsAt: competitionDateInput(competition?.startsAt ?? ''),
    endsAt: competitionDateInput(competition?.endsAt ?? ''),
  });
  const [refundTemplate, setRefundTemplate] = useState<CompetitionRefundTemplate>(competition?.refundTemplate ?? (competition ? 'custom' : 'before_24h'));
  const [refund, setRefund] = useState(refundTemplate === 'custom' ? competition?.refundPolicy ?? '' : '');
  const [recording, setRecording] = useState(competition?.recordingPolicy ?? '');
  const [terms, setTerms] = useState({
    rate: competition?.commissionBps == null ? '' : String(competition.commissionBps / 100),
    days: competition?.settlementDays == null ? '' : String(competition.settlementDays),
    anchor: competition?.settlementAnchor ?? '',
  } as { rate: string; days: string; anchor: string });
  const [saving, setSaving] = useState<'draft' | 'publish' | 'review' | null>(null);
  const busy = saving !== null;
  const [error, setError] = useState('');
  const [savedDraftId, setSavedDraftId] = useState(competition?.id ?? '');
  const [saved, setSaved] = useState('');
  const slug = useRef('');
  const requestRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const persisted = useRef('');
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const summaryId = useId();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const initialStep = useRef(true);
  const steps = [t('基本信息', 'Details'), t('项目与费用', 'Events and fees'), t('比赛时间', 'Schedule'), t('规则与核对', 'Rules and review')];
  const finalStep = step === steps.length - 1;

  useEffect(() => {
    if (initialStep.current) { initialStep.current = false; return; }
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    if (!error) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid-project] button[aria-haspopup="menu"]');
    (invalid ?? feedback.current)?.focus();
  }, [error, step]);
  const minimum = format === 'advancement' ? 2 : 1;
  const baseFeeMinor = parseFee(baseFee);
  const previewRows = projects.map(row => ({
    id: String(row.key), project: row.project, device: row.device, amountMinor: parseFee(row.fee),
    capacity: validInteger(row.capacity, minimum, 1000000) ? Number(row.capacity) : null,
  }));
  const paid = (baseFeeMinor ?? 0) > 0 || previewRows.some(p => (p.amountMinor ?? 0) > 0);
  const settlement = parseCompetitionSettlementTerms(terms);
  const paidBracket = format === 'advancement' && paid;
  const leadMinutes = COMPETITION_PAID_BRACKET_LEAD_MS / 60_000;
  const bracketNotice = t(`收费双败须至少提前 ${leadMinutes} 分钟截止报名，留出付款、出签和检录时间。`,
    `Close paid double elimination registration at least ${leadMinutes} minutes before the start for payment, the draw and check-in.`);
  const templateLabels = {
    before_24h: t(COMPETITION_REFUND_TEMPLATES.before_24h.zh, COMPETITION_REFUND_TEMPLATES.before_24h.en),
    before_start: t(COMPETITION_REFUND_TEMPLATES.before_start.zh, COMPETITION_REFUND_TEMPLATES.before_start.en),
    custom: t('自定义', 'Custom'),
  };
  const refundPolicy = refundTemplate === 'custom' ? refund.trim() : templateLabels[refundTemplate];
  const requiredDates = [dates.registrationOpensAt, dates.registrationClosesAt, dates.startsAt, dates.endsAt];
  const validTime = (value: string) => !!value && Number.isFinite(Date.parse(value + ':00+08:00'));
  const validDates = requiredDates.every(validTime);
  const detailIssue = !selectedOrganization ? t('请选择主办组织。', 'Choose an organizer.')
    : !titleZh.trim() && !titleEn.trim() ? t('请填写比赛名称。', 'Enter a competition name.') : '';
  const feeIssue = t('金额须为 0 至 100000 元，最多两位小数。', 'Enter 0 to 100,000 CNY with up to two decimal places.');
  const projectIssue = baseFeeMinor === null ? feeIssue
    : projects.some(p => !competitionProjectSupported(mode, format, p.device))
      ? smartOnly ? smartNotice : t('线下 Ao5 仅支持普通魔方，请修改设备组别。', 'In-person Ao5 only supports standard cubes. Change the equipment division.')
    : projects.some(p => !timedProjects.has(p.project) || (p.device === 'smart' && p.project !== '333'))
      ? t('请选择每个组别的比赛项目。', 'Choose an event for each division.')
    : new Set(projects.map(p => `${p.project}:${p.device}`)).size !== projects.length
      ? t('项目和设备组别重复。', 'An event and equipment division appears twice.')
    : previewRows.some(row => row.amountMinor === null) ? feeIssue
    : previewRows.some(row => row.capacity === null)
      ? t(`每项名额须为 ${minimum} 至 1000000 的整数。`, `Enter a whole number from ${minimum} to 1,000,000 for each capacity.`)
    : mode !== 'supervised' && previewRows.reduce((sum, row) => sum + (row.capacity ?? 0), 0) > 1000000
      ? t('各项目名额合计不能超过 1000000。', 'Combined capacity cannot exceed 1,000,000.') : '';
  const scheduleIssue = !validDates ? t('请填写时间安排中的必填项。', 'Complete the required schedule fields.')
    : dates.registrationOpensAt >= dates.registrationClosesAt || dates.startsAt >= dates.endsAt || dates.registrationClosesAt > dates.startsAt
      ? t('请按顺序设置报名和比赛时间。', 'Set registration and competition times in chronological order.')
      : paidBracket && Date.parse(competitionDateIso(dates.startsAt)) - Date.parse(competitionDateIso(dates.registrationClosesAt)) < COMPETITION_PAID_BRACKET_LEAD_MS
        ? bracketNotice
      : mode === 'offline' && (!venue.city.trim() || !venue.address.trim()) ? t('请填写城市和场馆地址。', 'Enter the city and venue address.') : '';

  const issues = [detailIssue, projectIssue, scheduleIssue];

  function applySchedule(preset: 'tonight' | 'weekend' | 'next_week') {
    const minute = 60_000;
    const hour = 60 * minute;
    const day = 24 * hour;
    const now = Math.ceil(Date.now() / minute) * minute;
    // The form and API interpret its wall times as Beijing time.
    const midnight = Date.parse(competitionDateInput(new Date(now).toISOString()).slice(0, 10) + 'T00:00:00+08:00');
    const weekday = new Date(midnight + 8 * hour).getUTCDay();
    const saturday = midnight + ((6 - weekday + 7) % 7) * day;
    const nextMonday = midnight + (((8 - weekday) % 7) || 7) * day;
    const weekendStart = saturday + 10 * hour;
    const starts = preset === 'tonight' ? Math.max(midnight + 19 * hour, now + hour)
      : preset === 'weekend' ? weekendStart + (weekendStart <= now + hour ? 7 * day : 0)
        : nextMonday + 19 * hour;
    const ends = starts + (preset === 'tonight' ? 2 * hour : preset === 'weekend' ? 32 * hour : 6 * day + 3 * hour);
    const input = (time: number) => competitionDateInput(new Date(time).toISOString());
    const next = { registrationOpensAt: input(now), registrationClosesAt: input(starts - (paidBracket ? COMPETITION_PAID_BRACKET_LEAD_MS : Math.max(15 * minute, COMPETITION_CHECK_IN_LEAD_MS))),
      startsAt: input(starts), endsAt: input(ends) };
    setDates(next);
    setError('');
  }

  function changeProject(key: number, update: Partial<ProjectInput>) {
    setError('');
    if (smartOnly && !smartRow && (smartDraft || sourceRow.project)) {
      // A temporary smart entry must not overwrite the original standard entry.
      setSmartDraft(current => ({ ...(current ?? projects[0]), ...update }));
      return;
    }
    setProjects(current => current.map(row => row.key === key
      ? { ...(smartOnly ? projects[0] : row), ...update }
      : row));
  }

  async function save(submit: boolean) {
    if (busy) return;
    setError(''); setSaved('');
    const invalidStep = issues.findIndex(Boolean);
    if (invalidStep !== -1) { setStep(invalidStep); setError(issues[invalidStep]); return; }
    if (submit && !recording.trim()) {
      setError(t('请填写成绩申诉说明。', 'Enter the result appeal policy.'));
      return;
    }
    if (submit && paid && !refundPolicy) {
      setError(t('请填写退款说明。', 'Enter the refund instructions.'));
      return;
    }
    if (submit && paid && admin && !settlement) {
      setError(t('请填写结算条款。', 'Enter the settlement terms.'));
      return;
    }
    const startsAt = competitionDateIso(dates.startsAt);
    const endsAt = competitionDateIso(dates.endsAt);
    const payload: CompetitionDraftSettings = {
      titleZh: titleZh.trim(), titleEn: titleEn.trim(), supervisionMode: mode, format,
      baseFeeMinor: baseFeeMinor!,
      projects: previewRows.map(row => ({ project: row.project, device: row.device, amountMinor: row.amountMinor!, capacity: row.capacity! })),
      ...(mode === 'offline' ? { offlineVenue: venue } : {}),
      startsAt, endsAt,
      registrationOpensAt: competitionDateIso(dates.registrationOpensAt), registrationClosesAt: competitionDateIso(dates.registrationClosesAt),
      refundTemplate: paid ? refundTemplate : 'custom',
      refundPolicy: paid ? refundPolicy : '',
      recordingPolicy: recording.trim(),
    };
    slug.current ||= createCompetitionSlug(titleZh || titleEn, 'competition');
    const fingerprint = JSON.stringify([savedDraftId, selectedOrganization, slug.current, payload]);
    if (requestRef.current?.fingerprint !== fingerprint) requestRef.current = { fingerprint, key: crypto.randomUUID() };
    const key = requestRef.current.key;
    setSaving(!submit ? 'draft' : admin ? 'publish' : 'review');
    try {
      let draftId = savedDraftId;
      const snapshot = JSON.stringify(payload);
      if (persisted.current !== snapshot) {
        const draft = draftId
          ? await updateCompetitionDraft(draftId, payload, key)
          : await createOnlineCompetition({ ...payload, organizationId: selectedOrganization, slug: slug.current }, key);
        draftId = draft.id;
        setSavedDraftId(draftId);
        persisted.current = snapshot;
        submission.current = null;
      }
      if (submit) {
        const fingerprint = JSON.stringify([draftId, settlement]);
        if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, key: crypto.randomUUID() };
        await publishOnlineCompetition(draftId, admin && paid ? settlement : undefined, submission.current.key);
      }
      setSaved(submit ? admin ? t('比赛已发布。', 'Competition published.') : t('已提交平台审核。', 'Submitted for review.') : t('草稿已保存。', 'Draft saved.'));
      if (competition) onSaved?.();
      else router.push(localizedCompetitionHref(competitionWorkspaceHref('manage', draftId), lang === 'zh'));
    } catch (cause) {
      const fallback = !submit ? t('草稿保存失败，请重试。', 'Could not save the draft. Try again.')
        : admin ? t('比赛发布失败，请重试。', 'Could not publish the competition. Try again.')
          : t('提交审核失败，请重试。', 'Could not submit for review. Try again.');
      setError(competitionErrorMessage(cause, fallback));
    } finally { setSaving(null); }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (finalStep) { void save(true); return; }
    const issue = issues[step];
    setError(issue);
    if (!issue) setStep(step + 1);
  }

  const primaryTitle = lang === 'zh' ? titleZh : titleEn;
  const alternateTitle = lang === 'zh' ? titleEn : titleZh;
  const setPrimaryTitle = lang === 'zh' ? setTitleZh : setTitleEn;
  const setAlternateTitle = lang === 'zh' ? setTitleEn : setTitleZh;
  const organizerName = competition?.organizationName ?? organizers.find(org => org.id === selectedOrganization)?.name;
  const chosenProjects = previewRows.filter(row => row.project);
  const showProjectError = !!error && error === projectIssue;
  const fixedSummary = step === 1 || finalStep;
  const scheduleFields = [
    ['registrationOpensAt', t('报名开放', 'Registration opens')], ['registrationClosesAt', t('报名截止', 'Registration closes')],
    ['startsAt', t('比赛开始', 'Competition starts')],
    ['endsAt', mode === 'offline' ? t('赛程截止', 'Schedule deadline') : t('参赛截止', 'Participation deadline')],
  ] as const;
  const summaryLabel = finalStep ? t('提交前核对', 'Final review') : t('赛事摘要', 'Competition summary');
  const unset = t('待设置', 'To be set');
  const showDetailError = !!error && error === detailIssue;
  const showScheduleError = !!error && error === scheduleIssue;
  const summary = <aside className="competition-draft-summary" data-expanded={fixedSummary || summaryOpen || undefined} data-fixed={fixedSummary || undefined}>
    <h2>{summaryLabel}</h2>
    {!fixedSummary && <MoreToggle type="button" className="competition-summary-toggle" expanded={summaryOpen} aria-controls={summaryId}
      onClick={() => setSummaryOpen(value => !value)}>
      {summaryLabel}
    </MoreToggle>}
    <div id={summaryId} className="competition-summary-content">
      <strong>{primaryTitle.trim() || alternateTitle.trim() || t('未命名比赛', 'Untitled competition')}</strong>
      {organizerName && <p>{organizerName}</p>}
      {step !== 1 && <dl>
        <div><dt>{t('比赛方式', 'Competition mode')}</dt><dd>{competitionModeName(mode, t)}</dd></div>
        <div><dt>{t('赛制', 'Format')}</dt><dd>{competitionFormatName(format, t)}</dd></div>
      </dl>}
      {step >= 2 && <dl>
        <div><dt>{t('关键时间', 'Key dates')}</dt><dd>{t('北京时间', 'UTC+8')}</dd></div>
        {scheduleFields.map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{validTime(dates[key]) ? competitionDateTime(competitionDateIso(dates[key])) : unset}</dd>
        </div>)}
        {finalStep && mode === 'offline' && <div><dt>{t('场地', 'Venue')}</dt><dd>{venue.city}&ensp;{venue.address}</dd></div>}
      </dl>}
      {step > 0 && <CompetitionFeePreview baseFeeMinor={baseFeeMinor} projects={chosenProjects} interactive={step === 1} />}
    </div>
  </aside>;
  return <section className="competition-editor competition-setup competition-draft">
    {competition?.reviewNote && <p className="competition-review-note" role="status">{competition.reviewNote}</p>}
    {competition?.reviewStatus === 'pending_approval' && <p className="competition-muted">{t('赛事正在审核。保存修改后需要重新提交。', 'Review is pending. Saving changes requires resubmission.')}</p>}
    <ol className="competition-setup-progress competition-draft-progress" aria-label={t('发布进度', 'Publication progress')}>
      {steps.map((label, index) => {
        const completed = index < step;
        return <li key={label} aria-current={index === step ? 'step' : undefined} data-complete={completed || undefined}>
          {completed ? <button type="button" className="competition-setup-step" disabled={busy} onClick={() => { setError(''); setStep(index); }}>
            <span aria-hidden><Check size={15} /></span><span>{label}</span>
          </button> : <div className="competition-setup-step"><span aria-hidden>{index + 1}</span><span>{label}</span></div>}
        </li>;
      })}
    </ol>
    <form ref={form} className="competition-setup-panel" noValidate onSubmit={onSubmit} onChange={() => setError('')}>
      <fieldset className="competition-form-fields" disabled={busy}>
        <CompetitionWorkspaceSplit kind="editor" label={t('调整表单与摘要宽度', 'Resize form and summary')}
          secondary={summary} primary={<>
        <h2 className="sr-only" ref={heading} tabIndex={-1}>{steps[step]}</h2>
        {step === 0 && <>
          <div className="competition-form-grid">
            <label>{t('主办组织', 'Organizer')}
              {competition || savedDraftId || organizers.length === 1 ? <strong>{competition?.organizationName ?? organizers.find(org => org.id === selectedOrganization)?.name}</strong>
                : <select className="platform-field-control" value={selectedOrganization} aria-invalid={showDetailError && !selectedOrganization || undefined} onChange={event => { setOrganizationId(event.target.value); }}>
                  <option value="">{t('选择主办组织', 'Choose an organizer')}</option>{organizers.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>}
            </label>
            <label>{t('比赛名称', 'Competition name')}<input className="platform-field-control" maxLength={160} value={primaryTitle} aria-invalid={showDetailError && !titleZh.trim() && !titleEn.trim() || undefined} onChange={event => setPrimaryTitle(event.target.value)} /></label>
            <label>{t('比赛方式', 'Competition mode')}<select className="platform-field-control" value={mode} onChange={event => setMode(event.target.value as CompetitionMode)}>
              {modes.map(value => <option key={value} value={value}>{competitionModeName(value, t)}</option>)}
            </select></label>
            <label>{t('赛制', 'Format')}<select className="platform-field-control" value={format} onChange={event => setFormat(event.target.value as typeof format)}>
              {formats.map(value => <option key={value} value={value}>{competitionFormatName(value, t)}</option>)}
            </select></label>
          </div>
          {smartOnly && <p className="competition-muted" role="status">{smartNotice}</p>}
          <details className="competition-rules competition-alternate-title" open={alternateTitle ? true : undefined}>
            <MoreToggle as="summary">{t('另一语言的比赛名称', 'Competition name in the other language')}</MoreToggle>
            <input aria-label={t('英文比赛名称', 'Chinese competition name')} className="platform-field-control" maxLength={160} value={alternateTitle} onChange={event => setAlternateTitle(event.target.value)} />
          </details>
        </>}
        {step === 1 && <>
          <div className="competition-base-fee">
            <label className="competition-field">{t('基础报名费（元）', 'Base registration fee (CNY)')}
              <input className="platform-field-control competition-base-fee-input" name="baseFee" inputMode="decimal" value={baseFee} onFocus={event => event.currentTarget.select()}
                aria-invalid={showProjectError && baseFeeMinor === null || undefined} onChange={event => setBaseFee(event.target.value)} />
            </label>
            <p className="competition-muted">{t('每位选手只收一次基础报名费，再加上所选项目的费用。免费项填 0。',
              'Charge the base fee once per competitor, then add the fees for their events. Enter 0 to waive a fee.')}</p>
          </div>
          <h3>{t('项目费用与名额', 'Event fees and capacity')}</h3>
          {smartOnly && <p className="competition-muted">{smartNotice}
            {configuredProjects.some(row => row.device === 'ordinary' && row.project) && t('保存时仅保留智能三阶，切回其他比赛方式可继续编辑原项目。',
              ' Only the smart 3×3 division will be saved. Switch back before saving to edit the other events.')}
          </p>}
          <div className="competition-project-editors">
            {projects.map((row, index) => <fieldset className="competition-project-editor" key={row.key}
              aria-label={t(`第 ${index + 1} 个比赛项目`, `Competition event ${index + 1}`)}
              data-invalid-project={showProjectError && !timedProjects.has(row.project) || undefined}>
              <div className="competition-field">
                <span>{t('项目', 'Event')}</span>
                <PuzzlePicker selectedEvent={row.project || undefined} wcaEvents={row.device === 'smart' ? smartProjects : timedProjects} availableEvents={noUnofficialProjects}
                  isZh={lang === 'zh'} placeholderLabel={t('选择比赛项目', 'Choose an event')} triggerVariant="pill" showTriggerLabel showArrow
                  onSelect={value => changeProject(row.key, { project: value })} />
              </div>
              <label className="competition-field">{t('设备组别', 'Equipment division')}
                <select className="platform-field-control" value={row.device} disabled={smartOnly} aria-invalid={showProjectError && !competitionProjectSupported(mode, format, row.device) || undefined} onChange={event => {
                  const device = event.target.value as ProjectInput['device'];
                  changeProject(row.key, { device, project: device === 'smart' ? '333' : row.project });
                }}>{devices.filter(value => !smartOnly || value === 'smart').map(value => <option key={value} value={value} disabled={!competitionProjectSupported(mode, format, value)}>{competitionDeviceName(value, t)}</option>)}</select>
              </label>
              <label className="competition-field">{t('项目费（元）', 'Event fee (CNY)')}
                <input className="platform-field-control" name="eventFee" inputMode="decimal" value={row.fee} onFocus={event => event.currentTarget.select()}
                  aria-invalid={showProjectError && previewRows[index].amountMinor === null || undefined} onChange={event => changeProject(row.key, { fee: event.target.value })} />
              </label>
              <label className="competition-field">{t('名额', 'Capacity')}
                <input className="platform-field-control" name="capacity" type="number" min={minimum} max={1000000} value={row.capacity}
                  aria-invalid={showProjectError && previewRows[index].capacity === null || undefined} onChange={event => changeProject(row.key, { capacity: event.target.value })} />
              </label>
              {projects.length > 1 && <button className="competition-secondary competition-project-remove" type="button"
                onClick={() => { setError(''); setProjects(current => current.filter(project => project.key !== row.key)); }}>{t('移除项目', 'Remove event')}</button>}
            </fieldset>)}
          </div>
          {!smartOnly && projects.length < 8 && <button className="competition-secondary" type="button" onClick={() => {
            setError('');
            const key = nextRow.current++;
            setProjects(current => [...current, { ...emptyProject, key }]);
          }}>{t('添加项目', 'Add event')}</button>}
        </>}
        {step === 2 && <>
          <p className="competition-muted">{t('所有时间使用北京时间（UTC+8）。', 'All times are in Beijing time (UTC+8).')}</p>
          <div className="competition-schedule-presets" role="group" aria-label={t('时间快捷预设', 'Schedule presets')}>
            <button className="competition-secondary" type="button" onClick={() => applySchedule('tonight')}>{t('今晚快赛（2 小时）', 'Tonight (2 hours)')}</button>
            <button className="competition-secondary" type="button" onClick={() => applySchedule('weekend')}>{t('本周末两日赛', 'This weekend (2 days)')}</button>
            <button className="competition-secondary" type="button" onClick={() => applySchedule('next_week')}>{t('下周常规赛', 'Next week (7 days)')}</button>
          </div>
          <div className="competition-form-grid">{scheduleFields.map(([key, label]) => <label key={key}>{label}<input className="platform-field-control" type="datetime-local" value={dates[key]} aria-invalid={showScheduleError && !validTime(dates[key]) || undefined} onChange={event => setDates({ ...dates, [key]: event.target.value })} /></label>)}</div>
          {paidBracket && <p className="competition-muted">{bracketNotice}</p>}
          {smartOnly && <p className="competition-muted">{t(
            '双方须同时在线，连接智能魔方并完成检录后按对阵参赛。',
            'Both players must be online together. Connect a smart cube and check in to play your match.',
          )}</p>}
          {mode === 'self_service' && format === 'average' && <p className="competition-muted">{t(
            '选手可在参赛截止前自行完成比赛。所有项目完成后，系统记录实际完赛时间。',
            'Competitors can finish any time before the deadline. The competition ends when all events are complete.',
          )}</p>}
          {mode === 'offline' && <div className="competition-form-grid">{([
            ['city', t('城市', 'City')], ['address', t('场馆地址', 'Venue address')],
            ['contact', t('联系方式', 'Contact')], ['checkinGuide', t('签到指引', 'Check-in instructions')],
          ] as const).map(([key, label]) => <label key={key}>{label}<input className="platform-field-control" value={venue[key]} onChange={event => setVenue({ ...venue, [key]: event.target.value })} /></label>)}</div>}
          {mode === 'supervised' && <p className="competition-muted">{t(
            '本机构裁判在比赛开放后进入监督台。系统按检录顺序分配选手或对局。',
            'Referees from your organization join the supervision desk when the event opens. The system assigns seats or matches in check-in order.',
          )}</p>}
        </>}
        {finalStep && <>
          <div className="competition-policy-fields">
            {paid && <>
              <label>{t('退款规则模板', 'Refund policy template')}<select className="platform-field-control" value={refundTemplate} onChange={event => {
                const template = event.target.value as CompetitionRefundTemplate;
                setRefundTemplate(template);
              }}>
                {refundTemplates.map(value => <option key={value} value={value}>{templateLabels[value]}</option>)}
              </select></label>
              <label>{t('退款说明', 'Refund instructions')}<textarea className="platform-field-control" rows={3} maxLength={10000}
                readOnly={refundTemplate !== 'custom'} value={refundTemplate === 'custom' ? refund : refundPolicy} onChange={event => setRefund(event.target.value)} /></label>
              {refundTemplate !== 'custom' && validDates && <p className="competition-muted">
                {competitionRefundText({ refundTemplate, startsAt: competitionDateIso(dates.startsAt), refundPolicy }, t)}
              </p>}
            </>}
            <label>{t('成绩申诉说明', 'Result appeal policy')}<textarea className="platform-field-control" rows={3} maxLength={10000} value={recording} onChange={event => setRecording(event.target.value)} /></label>
          </div>
          {admin && paid && <><h3>{t('结算条款', 'Settlement terms')}</h3><CompetitionSettlementFields terms={terms} onChange={setTerms} /></>}
        </>}
        {error && <p ref={feedback} tabIndex={-1} className="competition-error" role="alert">{error}</p>}
        {saved && <p role="status">{saved}</p>}
        </>} />
        <div className="competition-setup-footer">
          {step > 0 && <button type="button" className="competition-secondary" onClick={() => { setError(''); setStep(step - 1); }}>{t('上一步', 'Previous')}</button>}
          {finalStep && <button type="button" className="competition-secondary" onClick={() => { void save(false); }}>{saving === 'draft' ? t('正在保存草稿…', 'Saving draft…') : t('保存草稿', 'Save draft')}</button>}
          <button type="submit" className="competition-primary">{saving === 'publish' ? t('正在发布…', 'Publishing…') : saving === 'review' ? t('正在提交审核…', 'Submitting for review…')
            : !finalStep ? <>{t('下一步', 'Next')}<ArrowRight size={17} aria-hidden /></>
              : admin ? t('立即发布', 'Publish now') : t('提交平台审核', 'Submit for review')}</button>
        </div>
      </fieldset>
    </form>
    {!competition && savedDraftId &&
      <AppLink href={competitionWorkspaceHref('manage', savedDraftId)}>{t('查看已保存赛事', 'View saved competition')}</AppLink>}
  </section>;
}
