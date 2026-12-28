'use client';

import { localizedCompetitionHref } from '@/lib/comp-link';
import { useContext, useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, FlaskConical, Trophy } from '@app-foundation/icons/lucide';
import { competitionProjectSupported } from '@cuberoot/shared/timer';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { CompetitionHostAccessContext } from '@/hooks/useCompetitionRole';
import { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import BoolToggle from '@/components/BoolToggle';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useDialogMotion, useModalBackdrop } from '@/hooks/useModalDismiss';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { copyClipboardText } from '@/lib/clipboard';
import { competitionHref, competitionWorkspaceHref, WEEKLY_TEST_PATH } from '@/lib/competition-links';
import {
  cleanupCompetitionTest, createCompetitionTest, listOrganizerApplications, startCompetitionTest,
  type CompetitionTestSettings, type OnlineCompetition,
} from '@/lib/online-competition-api';
import { competitionModeName } from './CompetitionDraftForm';
import './online-competitions.css';

const testProjects = new Set<string>(WCA_TIMED_EVENT_ORDER);
const noUnofficialProjects = new Set<string>();

export function CompetitionTestBadge({ title }: { title: string }) {
  const t = useT();
  if (/^(?:测试赛(?:[（(]|$)|Test competition(?:[ (]|$))/i.test(title)) return null;
  return <span className="competition-state">{t('测试赛', 'Test competition')}</span>;
}

function testError(cause: unknown, t: ReturnType<typeof useT>) {
  switch (cause instanceof Error ? cause.message : '') {
    case 'An approved organizer and active owner or administrator access are required':
    case 'Competition organizer access required':
      return t('当前账号没有该机构的办赛权限。', 'You do not have permission to host for this organization.');
    case 'Self-service elimination competitions require a smart cube':
      return t('线上自助双败赛仅支持智能三阶。', 'Online self-service double elimination requires a smart 3×3.');
    case 'In-person Ao5 only supports standard cubes':
      return t('线下 Ao5 仅支持普通魔方。', 'In-person Ao5 only supports standard cubes.');
    case 'No approved competition organizer is available':
      return t('当前没有获批的主办组织。', 'No approved organizer is available.');
    case 'At least one confirmed competitor is required to start Ao5':
      return t('请先分享参赛链接，至少一人报名后可开赛。', 'Share the entry link first. At least one confirmed entrant is required.');
    case 'At least two confirmed competitors are required to start a duel':
      return t('双败赛至少需要两人确认报名。', 'At least two confirmed entrants are needed for double elimination.');
    case 'Wait for held registrations to be resolved before starting':
      return t('还有未完成的报名，请处理后再开赛。', 'Resolve held registrations before starting.');
    case 'A test competition with a non-zero order cannot be cleaned up':
      return t('该赛事有非零金额订单，无法清理。', 'This competition has a non-zero order and cannot be cleaned up.');
    case 'Choose an active organization supervisor or site administrator':
      return t('所选监督员已不可用。', 'The selected supervisor is no longer eligible.');
    default:
      return t('操作未完成，请重试。', 'The action could not be completed. Try again.');
  }
}

export function CompetitionTestCreateButton() {
  const t = useT();
  const access = useContext(CompetitionHostAccessContext);
  const user = useAuthUser();
  const [open, setOpen] = useState(false);
  if (!user || access !== 'host') return null;
  return <>
    <button className="competition-secondary" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <FlaskConical size={16} aria-hidden />{t('一键测试赛', 'Quick test competition')}
    </button>
    {open && <CreateTestDialog key={user.uid} onClose={() => setOpen(false)} />}
  </>;
}

const modes = ['self_service', 'supervised', 'offline'] as const;
const formats = ['average', 'advancement'] as const;
const devices = ['ordinary', 'smart'] as const;

function CreateTestDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useLang();
  const router = useEntryRouter();
  const admin = hasAdminAccess(useAuthUser());
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const retry = useRef<{ payload: string; key: string } | null>(null);
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string }>>();
  const [organizationId, setOrganizationId] = useState('');
  const [revision, setRevision] = useState(0);
  const [project, setProject] = useState<CompetitionTestSettings['project']>('333');
  const [autoEnter, setAutoEnter] = useState(true);
  const [capacity, setCapacity] = useState(16);
  const [creating, setCreating] = useState('');
  const [error, setError] = useState('');
  const { motionRef, close, isClosing } = useDialogMotion(onClose, { surface: true });
  const disabled = !!creating || isClosing;
  const dismiss = () => { if (!pending.current) close(); };
  const backdrop = useModalBackdrop(dismiss, disabled);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  useEffect(() => {
    let active = true;
    setError('');
    void listOrganizerApplications().then(result => {
      if (!active) return;
      const names = new Map(result.eligibleOrganizations?.map(org => [org.id, org.name]));
      const options = result.eligibleOrganizationIds.map(id => ({ id, name: names.get(id) ?? id }));
      setOrganizations(options);
      setOrganizationId(options[0]?.id ?? '');
    }, () => {
      if (active) setError(t('暂时无法读取主办机构。', 'Could not load host organizations.'));
    });
    return () => { active = false; };
  }, [revision, t]);

  async function launch(format: CompetitionTestSettings['format'], mode: CompetitionTestSettings['supervisionMode'], device: CompetitionTestSettings['device']) {
    if (pending.current || isClosing || !organizationId || !competitionProjectSupported(mode, format, device)) return;
    const direct = format === 'average' && mode === 'self_service' && autoEnter;
    const body: CompetitionTestSettings = {
      organizationId, format, supervisionMode: mode, device, project: device === 'smart' ? '333' : project,
      autoEnter: direct, ...(!direct && { capacity }),
    };
    const payload = JSON.stringify(body);
    if (retry.current?.payload !== payload) retry.current = { payload, key: crypto.randomUUID() };
    pending.current = true;
    setCreating(`${mode}-${format}-${device}`);
    setError('');
    try {
      const result = await createCompetitionTest(body, retry.current.key);
      if (!dialog.current?.open) return;
      const href = result.registrationId
        ? `${competitionHref(result.slug)}?entry=${encodeURIComponent(result.registrationId)}`
        : competitionWorkspaceHref('manage', result.id);
      close();
      router.push(localizedCompetitionHref(href, lang === 'zh'));
    } catch (cause) {
      setError(testError(cause, t));
    } finally {
      pending.current = false;
      setCreating('');
    }
  }

  const deviceLabels = {
    ordinary: t('普通魔方', 'Standard cube'),
    smart: t('智能三阶', 'Smart 3×3'),
  };
  return <dialog ref={dialog} className="competition-report-dialog competition-test-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); dismiss(); }} {...backdrop}>
    <div className="competition-report-panel competition-test-form" ref={motionRef} data-af-glass-optics="frosted" data-site-surface="popover">
      <header>
        <h3 id={titleId}>{t('一键测试赛', 'Quick test competition')}</h3>
        <ClearButton variant="standalone" ariaLabel={t('关闭', 'Close')} disabled={disabled} onClick={dismiss} />
      </header>
      {!organizations && !error && <p role="status">{t('正在读取主办机构…', 'Loading host organizations…')}</p>}
      {organizations?.length === 0 && <p role="status">{t('暂无获批的主办机构。', 'No approved host organizations are available.')}</p>}
      {!!organizations?.length && <fieldset disabled={disabled} className="competition-test-fields">
        {organizations.length > 1 && <label className="competition-field competition-test-wide">
          {t('主办机构', 'Host organization')}
          <select className="competition-test-select" value={organizationId} onChange={event => setOrganizationId(event.target.value)}>
            {organizations.map(org => <option value={org.id} key={org.id}>{org.name}</option>)}
          </select>
        </label>}
        <div className="competition-field">
          <span>{t('普通魔方项目', 'Standard cube event')}</span>
          <PuzzlePicker wcaEvents={testProjects} availableEvents={noUnofficialProjects} selectedEvent={project} isZh={lang === 'zh'}
            showTriggerIcon showTriggerLabel showArrow triggerVariant="pill"
            onSelect={value => setProject(value as typeof project)} />
        </div>
        <label className="competition-field">{t('多人赛人数上限', 'Group capacity')}
          <select className="competition-test-select" value={capacity} onChange={event => setCapacity(Number(event.target.value))}>
            {[2, 4, 8, 16, 32, 64].map(limit => <option key={limit} value={limit}>{limit}</option>)}
          </select>
        </label>
        <div className="competition-test-wide">
          <BoolToggle label={t('自助 Ao5 直接入场', 'Enter self-service Ao5 immediately')} value={autoEnter} onChange={setAutoEnter} />
        </div>
        <table className="competition-test-modes competition-test-wide">
          <thead><tr><th scope="col">{t('比赛方式', 'Mode')}</th>
            {devices.map(device => <th key={device} scope="col">{deviceLabels[device]}</th>)}
          </tr></thead>
          <tbody>{modes.flatMap(mode => formats.map(format => {
            const label = competitionModeName(mode, t);
            const formatLabel = format === 'average' ? 'Ao5' : t('双败', 'Double elimination');
            const direct = mode === 'self_service' && format === 'average' && autoEnter;
            const action = direct ? t('入场', 'Enter') : t('创建', 'Create');
            return <tr key={mode + format}>
              <th scope="row">{label}&ensp;{formatLabel}</th>
              {devices.map(device => {
                const key = `${mode}-${format}-${device}`;
                return <td key={device}>{competitionProjectSupported(mode, format, device)
                  ? <button type="button" className={`competition-test-launch ${direct ? 'competition-primary' : 'competition-secondary'}`}
                      aria-label={`${action} ${label} ${formatLabel} ${deviceLabels[device]}`}
                      onClick={() => void launch(format, mode, device)}>
                      {creating === key ? t('创建中…', 'Creating…') : action}
                    </button>
                  : <span className="competition-muted">{t('不支持', 'Unavailable')}</span>}</td>;
              })}
            </tr>;
          }))}</tbody>
        </table>
        <p className="competition-muted competition-test-wide">
          {t('测试赛免费，不在公开列表展示。多人赛创建后可复制参赛链接，双败至少需两人报名。', 'Tests are free and unlisted. Share the entry link after creating a group test. Double elimination needs at least two entrants.')}
        </p>
      </fieldset>}
      {error && <div className="competition-toolbar">
        <span role="alert" className="competition-error">{error}</span>
        {!organizations && <button type="button" className="competition-secondary" onClick={() => setRevision(value => value + 1)}>{t('重试', 'Retry')}</button>}
      </div>}
      {(admin || !!organizations?.length) && <AppLink href={WEEKLY_TEST_PATH} className="competition-secondary competition-test-weekly"
        aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined}
        onClick={event => { if (disabled) event.preventDefault(); }} onNavigate={close}>
        <Trophy size={16} aria-hidden />{t('周擂台测试，智能三阶', 'Weekly Arena test Smart 3×3')}
        <ArrowUpRight size={16} aria-hidden />
      </AppLink>}
    </div>
  </dialog>;
}

export function CompetitionTestControls({ competition, canStart, onStarted }: {
  competition: OnlineCompetition; canStart: boolean; onStarted: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const router = useEntryRouter();
  const pending = useRef(false);
  const keys = useRef<Partial<Record<'start' | 'cleanup', string>>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function copy() {
    const path = (lang === 'zh' ? '/zh' : '') + competitionHref(competition.slug);
    const copied = await copyClipboardText(new URL(path, window.location.origin).href);
    setNotice(copied ? t('已复制参赛链接', 'Entry link copied') : '');
    setError(copied ? '' : t('复制失败，请从赛事页复制网址。', 'Copy failed. Copy the URL from the competition page.'));
  }
  async function mutate(action: 'start' | 'cleanup') {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice('');
    setError('');
    const key = keys.current[action] ??= crypto.randomUUID();
    try {
      if (action === 'start') {
        await startCompetitionTest(competition.id, key);
        onStarted();
        setNotice(t('测试赛已开始', 'Test competition started'));
      } else {
        await cleanupCompetitionTest(competition.id, key);
        router.push(localizedCompetitionHref(competitionWorkspaceHref('manage'), lang === 'zh'));
      }
    } catch (cause) {
      setError(testError(cause, t));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <div className="competition-toolbar">
    {!competition.canCleanupSoloTest && <button className="competition-secondary" type="button" disabled={busy} onClick={() => void copy()}>{t('复制参赛链接', 'Copy entry link')}</button>}
    {canStart && !competition.canCleanupSoloTest && <button className="competition-primary" type="button" disabled={busy || confirm} onClick={() => void mutate('start')}>{t('立即开赛', 'Start now')}</button>}
    {confirm ? <>
      <span className="competition-muted">{t('这会下线赛事并关闭监督视频。', 'This takes the competition offline and closes supervision video.')}</span>
      <button className="competition-secondary" type="button" disabled={busy} onClick={() => void mutate('cleanup')}>{t('确认清理', 'Confirm cleanup')}</button>
      <button className="competition-secondary" type="button" disabled={busy} onClick={() => setConfirm(false)}>{t('取消', 'Cancel')}</button>
    </> : <button className="competition-secondary" type="button" disabled={busy} onClick={() => setConfirm(true)}>{t('清理测试赛', 'Clean up test competition')}</button>}
    {notice && <span role="status">{notice}</span>}
    {error && <span role="alert" className="competition-error">{error}</span>}
  </div>;
}
