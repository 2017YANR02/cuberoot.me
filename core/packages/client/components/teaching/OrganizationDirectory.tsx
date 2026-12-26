'use client';

import { useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Building2, Check, ChevronRight, Plus } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import SearchInput from '@/components/SearchInput';
import SettingsDialog from '@/components/SettingsDialog';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { useT } from '@/hooks/useT';
import { PlatformEntryRolesContext } from '@/lib/platform-navigation-context';
import { organizationEntry, organizationHomeHref } from '@/lib/teaching/organization-entry';
import { createTeachingOrganization, listTeachingOrganizations, TeachingApiError, type TeachingOrganizationAccess as School } from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel, useOperationKey } from './TeachingUi';
import './organization-directory.css';

export function useOrganizationLink() {
  const router = useEntryRouter();
  const lang = usePathname().startsWith('/zh/') ? '/zh' : '';
  return useCallback((organization: School, replace = false) => {
    const href = lang + organizationHomeHref(organization.slug);
    if (replace) router.replace(href);
    else router.push(href);
  }, [lang, router]);
}

function OrganizationList({ items, selected, onChoose }: {
  items: readonly School[]; selected?: string; onChoose: (item: School) => boolean;
}) {
  const t = useT();
  const [q, setQ] = useState('');
  const filtered = items.filter(item => item.name.toLowerCase().includes(q.trim().toLowerCase()));
  return <>
    {items.length > 6 && <SearchInput withSearchIcon type="search" value={q} onChange={setQ}
      placeholder={t('搜索机构', 'Search organizations')} ariaLabel={t('搜索机构', 'Search organizations')} />}
    <ul className="org-school-list">
      {filtered.map(item => {
        const current = selected === item.id;
        const enabled = item.status === 'active';
        const content = <>
          <Building2 size={20} aria-hidden />
          <span><strong>{item.name}</strong><small>{teachingRoleLabel(item.role, t)}</small></span>
          {!enabled && <small>{item.status === 'archived' ? t('已归档', 'Archived') : t('已停用', 'Suspended')}</small>}
          {current ? <Check size={18} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
        </>;
        return <li key={item.id}>
          <AppLink prefetch={false} href={organizationHomeHref(item.slug)} replace={!selected}
            aria-current={current ? 'true' : undefined} onNavigate={event => { if (!onChoose(item)) event.preventDefault(); }}>
            {content}
          </AppLink>
        </li>;
      })}
    </ul>
    {!!q && !filtered.length && <p role="status">{t('没有匹配的机构', 'No matching organizations')}</p>}
  </>;
}

type CreationProps = { onCreated: (organization: School) => void; onClose: () => void };

export function CreateSchoolDialog({ onCreated, onClose }: CreationProps) {
  const t = useT();
  const [name, setName] = useState('');
  const generatedSlug = useRef<string | null>(null);
  const [timezone, setTimezone] = useState('Asia/Shanghai');
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const operation = useOperationKey();
  const alive = useRef(false);
  const lock = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const zones = useMemo(() => [...new Set(['Asia/Shanghai', 'UTC',
    ...(typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone')
      : ['Asia/Hong_Kong', 'Asia/Tokyo', 'America/Los_Angeles', 'America/New_York', 'Europe/London'])])], []);
  const displayZone = (zone: string) => zone === 'Asia/Shanghai' ? t('中国标准时间（上海）', 'China Standard Time (Shanghai)') : zone;
  const results = zones.filter(zone => (zone + ' ' + displayZone(zone)).replaceAll('_', ' ').toLowerCase()
    .includes(query.trim().replaceAll('_', ' ').toLowerCase()));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    if (!name.trim()) { setError(t('请填写机构名称。', 'Enter an organization name.')); return; }
    lock.current = true;
    setSubmitting(true);
    setError('');
    try {
      generatedSlug.current ??= 'school-' + crypto.randomUUID().replaceAll('-', '').slice(0, 12);
      const input = { name: name.trim(), slug: generatedSlug.current, timezone };
      const organization = await createTeachingOrganization(input, operation.get(JSON.stringify(input)));
      if (!alive.current) return;
      operation.reset();
      onCreated(organization);
    } catch (reason) {
      if (!alive.current) return;
      lock.current = false;
      setSubmitting(false);
      if (reason instanceof TeachingApiError && reason.code === 'CONFLICT') {
        generatedSlug.current = null;
        setError(t('请先查看“我的机构”，若未创建成功，请重试。', 'Check My organizations first. If the organization is missing, try again.'));
      } else setError(teachingErrorMessage(reason, t));
    }
  }

  if (picking) return <SettingsDialog key="timezone" label={t('选择时区', 'Choose time zone')} heading
    panelClassName="org-school-dialog" onClose={() => setPicking(false)}>
    <SearchInput type="search" withSearchIcon value={query} onChange={setQuery} placeholder={t('搜索时区或城市', 'Search zones or cities')}
      ariaLabel={t('搜索时区或城市', 'Search zones or cities')} />
    <div className="org-zone-options">{results.map(zone =>
      <button className="org-zone-option" key={zone} type="button" aria-pressed={zone === timezone} onClick={() => { setTimezone(zone); setPicking(false); }}>
        {displayZone(zone)}{zone === timezone && <Check size={17} aria-hidden />}
      </button>)}
      {!results.length && <p role="status">{t('没有匹配的时区', 'No matching time zones')}</p>}
    </div>
    <button type="button" className="btn-secondary" onClick={() => setPicking(false)}>
      <ArrowLeft size={16} aria-hidden />{t('返回填写', 'Back to form')}
    </button>
  </SettingsDialog>;

  return <SettingsDialog key="create" heading label={t('创建机构', 'Create organization')} panelClassName="org-school-dialog"
    onBeforeClose={() => !lock.current && (!(name || timezone !== 'Asia/Shanghai')
      || window.confirm(t('放弃未保存的更改？', 'Discard unsaved changes?')))}
    dismissDisabled={submitting} onClose={onClose}>
    {close => <form className="org-school-create" onSubmit={submit}>
      <fieldset disabled={submitting}>
        <label>{t('老师或机构名称', 'Teacher or organization name')}
          <input className="org-school-input" name="name" autoComplete="organization" maxLength={160} required value={name}
            placeholder={t('例如王老师的课堂', 'For example, Alex’s class')}
            onChange={event => setName(event.currentTarget.value)} />
        </label>
        <div><span id="org-timezone-label">{t('机构时区', 'Time zone')}</span>
          <button type="button" className="org-zone-trigger" aria-haspopup="dialog" aria-labelledby="org-timezone-label org-timezone"
            onClick={() => { setQuery(''); setPicking(true); }}>
            <span id="org-timezone">{displayZone(timezone)}</span><ChevronRight size={17} aria-hidden />
          </button>
        </div>
        <MutationMessage message={error} error />
        <div className="org-school-buttons">
          <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>
          <button type="submit" className="btn-primary">{submitting ? t('创建中…', 'Creating…') : t('创建机构', 'Create organization')}</button>
        </div>
      </fieldset>
    </form>}
  </SettingsDialog>;
}

function AddSchoolButton({ onClick, first = false }: { onClick: () => void; first?: boolean }) {
  const t = useT();
  return <button type="button" className={first ? 'btn-primary' : 'btn-secondary'} aria-haspopup="dialog" onClick={onClick}>
    <Plus size={17} aria-hidden />{first ? t('创建机构', 'Create organization') : t('新增机构', 'Add organization')}
  </button>;
}

export function OrganizationChooser({ organization, onClose, canLeave, onLoaded, inline = false }: {
  organization?: School; onClose: () => void; canLeave: () => boolean; onLoaded: (items: School[]) => void; inline?: boolean;
}) {
  const t = useT();
  const navigate = useOrganizationLink();
  const [items, setItems] = useState<School[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    let current = true;
    setFailed(false);
    void listTeachingOrganizations().then(list => { if (current) { onLoaded(list); setItems(list); } })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [attempt, onLoaded]);
  const form = creating && <CreateSchoolDialog onCreated={item => { onClose(); navigate(item, inline); }} onClose={() => setCreating(false)} />;
  const list = failed ? <div role="alert">{t('无法加载机构列表。', 'Could not load your organizations.')}
    <button className="btn-secondary" type="button" onClick={() => setAttempt(n => n + 1)}>{t('重试', 'Retry')}</button></div>
    : !items ? <LoadingIndicator>{t('正在加载机构…', 'Loading organizations…')}</LoadingIndicator>
      : <>
        <OrganizationList items={items} selected={organization?.id} onChoose={item => {
          if (item.id === organization?.id) { onClose(); return false; }
          if (!canLeave()) return false;
          onClose();
          return true;
        }} />
        <div className="org-school-buttons">
          <AddSchoolButton first={!items.length} onClick={() => { if (canLeave()) setCreating(true); }} />
        </div>
      </>;
  if (inline) return <main className="org-studio-error org-page org-entry">
    <h1>{t('我的机构', 'My organizations')}</h1>
    <p role="alert">{t('该机构不存在，或当前账号没有访问权限。', 'This organization is unavailable or your account no longer has access.')}</p>
    {list}
    {form}
  </main>;
  if (form) return form;
  return <SettingsDialog label={t('我的机构', 'My organizations')} heading panelClassName="org-school-dialog" onClose={onClose}>
    {list}
  </SettingsDialog>;
}

export function OrganizationEntry({ owner, createRequested, consumeRequest }: {
  owner: string; createRequested: boolean; consumeRequest: () => void;
}) {
  const t = useT();
  const { organizations, failed, retry } = useContext(PlatformEntryRolesContext);
  const [creating, setCreating] = useState(false);
  const navigate = useOrganizationLink();
  const target = useMemo(() => organizations && organizationEntry(owner, organizations), [owner, organizations]);
  const redirected = useRef(false);
  useEffect(() => {
    if (createRequested) {
      setCreating(true);
      consumeRequest();
      return;
    }
    if (!target || creating || redirected.current) return;
    redirected.current = true;
    navigate(target, true);
  }, [target, creating, createRequested, consumeRequest, navigate]);

  if (!organizations || target && !creating) return <main className="org-page org-centered org-entry">
    {failed && !organizations ? <div role="alert"><p>{t('暂时无法加载机构。', 'Your organizations could not be loaded.')}</p>
      <button type="button" className="btn-secondary" onClick={retry}>{t('重试', 'Retry')}</button></div>
      : <LoadingIndicator>{t('正在加载机构…', 'Loading organizations…')}</LoadingIndicator>}
  </main>;
  const first = organizations.length === 0;
  return <main className="org-page org-entry">
    <Building2 size={36} aria-hidden />
    <h1>{first ? t('创建第一家机构', 'Create your first organization') : t('我的机构', 'My organizations')}</h1>
    {first ? <p>{t('个人老师也可以用。填个名字就能开始教学，地址自动生成，无需企业认证。',
      'Independent teachers are welcome. Enter a name to get started. We suggest an address, and business verification is optional.')}</p>
      : <OrganizationList items={organizations} onChoose={() => true} />}
    <AddSchoolButton first={first} onClick={() => setCreating(true)} />
    {creating && <CreateSchoolDialog onCreated={item => navigate(item, true)} onClose={() => setCreating(false)} />}
  </main>;
}
