'use client';
import { parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { ErrorNotice, useResource, useWorkspace } from '@app-foundation/workspace-ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { WORKSPACE_SECTION_LABELS } from '../../workspace/workspace-section';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import Onboarding from './Onboarding';
import Offboarding from './Offboarding';
import QualityStandards from './QualityStandards';
import WorkflowGuide from './WorkflowGuide';
import TeamAnnouncement from './TeamAnnouncement';
import './development-standards.css';

const sections = ['notice', 'quality', 'workflow', 'collaboration', 'delivery', 'office', 'onboarding', 'offboarding'] as const;
function TeamDevelopmentUrls() {
  const lang = useLang();
  const t = useT();
  const { formatName = name => name } = useWorkspace();
  const resource = useResource<{ urls: { name: string; host: string }[] }>('development-urls');
  const urls = resource.data?.urls;
  return <section className="team-development-urls" aria-labelledby="team-development-urls-title">
    <h3 id="team-development-urls-title">{t('开发网址', 'Development URLs')}</h3>
    <ErrorNotice error={resource.error} retry={resource.reload} />
    {resource.loading && !urls && <p role="status">{t('正在加载…', 'Loading…')}</p>}
    {urls && (urls.length ? <ul>{urls.map(({ name, host }) => <li key={host}>
      <span>{formatName(name)}</span>
      <a href={`https://${host}${lang === 'zh' ? '/zh' : '/'}`} target="_blank" rel="noreferrer">{host}</a>
    </li>)}</ul> : <p>{t('暂无已批准的开发网址', 'No approved development URLs yet')}</p>)}
  </section>;
}

export default function StaffSopPage({ canViewTeam }: { canViewTeam: boolean }) {
  const t = useT();
  const admin = useIsAdmin();
  const [{ section, standard }, setPage] = useQueryStates({
    section: parseAsString,
    standard: parseAsStringEnum([...sections]).withDefault('notice'),
  }, { scroll: false });
  const tab = section === 'onboarding' || section === 'offboarding' ? section : standard;
  const setTab = (key: typeof sections[number]) => setPage({ section: 'sop', standard: key });
  const labels = [admin ? t('团队公告', 'Announcements') : t('开发网址', 'Development URLs'), t('质量标准', 'Quality standards'), t('工作流程', 'Workflow'), t('协作交接', 'Collaboration'), t('发布验收', 'Delivery'), t('工作约定', 'Team conventions'), t('入职', 'Onboarding'), t('离职', 'Offboarding')];
  const visible = sections.filter(key => canViewTeam || key !== 'notice');
  const active = !canViewTeam && tab === 'notice' ? 'quality' : tab;
  const heading = t(...WORKSPACE_SECTION_LABELS.sop);
  const title = tab === 'notice' ? heading : labels[sections.indexOf(active)];
  useDocumentTitle(title, title);
  return <section className="development-standards">
    <h2>{heading}</h2>
    <div className="development-standards-tabs" role="tablist" aria-label={t('开发规范分类', 'Development standards sections')}>
      {visible.map((key, index) => <button className="development-standards-tab" key={key} id={`standard-${key}`} type="button" role="tab" aria-controls="standard-panel" aria-selected={active === key} tabIndex={active === key ? 0 : -1} onClick={() => setTab(key)} onKeyDown={event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % visible.length : event.key === 'ArrowLeft' ? (index + visible.length - 1) % visible.length : event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1 : -1;
        if (next < 0) return;
        event.preventDefault(); void setTab(visible[next]); document.getElementById(`standard-${visible[next]}`)?.focus();
      }}>{labels[sections.indexOf(key)]}</button>)}
    </div>
    <div id="standard-panel" role="tabpanel" aria-labelledby={`standard-${active}`} tabIndex={0}>
      {active === 'onboarding' ? <Onboarding /> : active === 'offboarding' ? <Offboarding /> :
        active === 'notice' ? <>{admin && <TeamAnnouncement />}<TeamDevelopmentUrls /></> : active === 'quality' ? <QualityStandards /> : <WorkflowGuide area={active} />}
    </div>
  </section>;
}
