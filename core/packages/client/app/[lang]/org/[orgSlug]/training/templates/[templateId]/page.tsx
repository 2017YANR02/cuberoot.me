'use client';

import { LoadingIndicator } from '@/components/LoadingIndicator';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import {
  TRAINING_EVIDENCE_SOURCES,
  TRAINING_SOURCE_ACTIVITIES,
  SPEED_TRACKS,
  SPEED_QUESTION_IDS,
  type SpeedTrack,
  isSpeedTrack,
  hasTeachingPermission,
  type TeachingOrganizationRole,
  type TeachingTrainingTemplate,
  type TrainingEvidenceActivity,
  type TrainingEvidenceSource,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import {
  archiveTeachingTrainingTemplate,
  createTeachingTrainingTemplateVersion,
  getTeachingTrainingTemplate,
  listTeachingTrainingTemplateVersions,
} from '@/lib/teaching-saas-api';
import { trainingSourceLabel } from '@/lib/teaching-training';
import { TRACKS } from '@/lib/speed-training/tracks';
import OrgWorkspace from '../../../../_components/OrgWorkspace';
import { entityStatusLabel, MutationMessage, teachingErrorMessage, useOperationKey, useTeachingPage } from '../../../../_components/OrgUi';

const PAGE_SIZE = 100;

export default function TrainingTemplatePage() {
  const params = useParams<{ lang: string; orgSlug: string; templateId: string }>();
  const language = params.lang === 'zh' ? 'zh' : 'en';
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => <TemplateContent orgSlug={params.orgSlug} templateId={params.templateId} role={organization.role} language={language} />}
    </OrgWorkspace>
  );
}

function TemplateContent({ orgSlug, templateId, role, language }: { orgSlug: string; templateId: string; role: TeachingOrganizationRole; language: 'zh' | 'en' }) {
  const t = useT();
  const [template, setTemplate] = useState<TeachingTrainingTemplate | null>(null);
  const [loadError, setLoadError] = useState('');
  const loader = useCallback(() => listTeachingTrainingTemplateVersions(orgSlug, templateId, 1, PAGE_SIZE), [orgSlug, templateId]);
  const versions = useTeachingPage(loader);
  const canManage = hasTeachingPermission(role, 'training:template:manage');

  const loadTemplate = useCallback(async () => {
    try {
      setTemplate(await getTeachingTrainingTemplate(orgSlug, templateId));
      setLoadError('');
    } catch (reason) {
      setLoadError(teachingErrorMessage(reason, t));
    }
  }, [orgSlug, t, templateId]);

  useEffect(() => { void loadTemplate(); }, [loadTemplate]);

  if (loadError) return <MutationMessage message={loadError} error />;
  if (!template) return <ClientLoadStatus label={{ zh: '正在加载模板…', en: 'Loading template…' }} />;

  return (
    <>
      <AppLink href={`/org/${orgSlug}/training`} prefetch={false}>{t('训练任务', 'Training assignments')}</AppLink>
      <div className="org-heading-row"><h2>{template.name}</h2><span className="org-status">{entityStatusLabel(template.status, t)}</span></div>
      <p className="org-lead">{template.description || t('暂无模板说明。', 'No template description.')}</p>

      <section className="org-section">
        <h2>{t('模板版本', 'Template versions')}</h2>
        {versions.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : versions.error ? <MutationMessage message={versions.error} error /> : !versions.result?.items.length ? (
          <p className="org-empty">{t('还没有可用于布置任务的版本。', 'No version is available for assignments yet.')}</p>
        ) : (
          <div className="org-list">
            {versions.result.items.map((version) => (
              <div className="org-row" key={version.id}>
                <div className="org-row-main">
                  <div className="org-row-title">v{version.versionNumber} {version.title}</div>
                  <div className="org-row-meta">{trainingSourceLabel(version.source, language, version.toolConfig)}{!('speedTrack' in version.toolConfig) && ` / ${version.activity}`} / {new Date(version.publishedAt).toLocaleString()}</div>
                  <p>{version.instructions}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {canManage && template.status === 'active' && (
        <section className="org-section">
          <h2>{t('发布新版本', 'Publish a new version')}</h2>
          <CreateVersionForm orgSlug={orgSlug} templateId={templateId} language={language} onCreated={versions.reload} />
          <ArchiveTemplateButton orgSlug={orgSlug} template={template} onArchived={(next) => setTemplate(next)} />
        </section>
      )}
    </>
  );
}

const QuestionPicker = dynamic(() => import('@/app/[lang]/speed-training/QuestionPicker'));

function CreateVersionForm({ orgSlug, templateId, language, onCreated }: { orgSlug: string; templateId: string; language: 'zh' | 'en'; onCreated: () => void }) {
  const t = useT();
  const operationKey = useOperationKey();
  const [tool, setTool] = useState<TrainingEvidenceSource | 'classroom'>('timer');
  const [track, setTrack] = useState<SpeedTrack>('cross');
  const [selected, setSelected] = useState<readonly string[]>(SPEED_QUESTION_IDS.cross);
  const all = SPEED_QUESTION_IDS[track];
  const source = tool === 'classroom' ? 'predict' : tool;
  const activities = useMemo(() => TRAINING_SOURCE_ACTIVITIES[source] as readonly TrainingEvidenceActivity[], [source]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '').trim();
    const instructions = String(data.get('instructions') ?? '').trim();
    const activity = tool === 'classroom' ? 'prediction' : String(data.get('activity') ?? '') as TrainingEvidenceActivity;
    const speedTrack = data.get('speedTrack');
    const mode = data.get('speedMode');
    const speedMode = mode === 'turn' || mode === 'plan' ? mode : undefined;
    if (tool === 'classroom' && !selected.length) {
      setError(t('请至少选一道题。', 'Choose at least one question.'));
      return;
    }
    if (!title || !instructions || !activities.includes(activity) || (tool === 'classroom' && !isSpeedTrack(speedTrack))) {
      setError(t('请完整填写版本信息。', 'Complete the version details.'));
      return;
    }
    setSubmitting(true); setMessage(''); setError('');
    try {
      await createTeachingTrainingTemplateVersion(orgSlug, templateId, {
        title,
        instructions,
        source,
        activity,
        toolConfig: tool === 'classroom' && isSpeedTrack(speedTrack) ? {
          schemaVersion: 1, speedTrack, ...(speedMode ? { speedMode } : {}),
          ...(selected.length === all.length ? {} : { questionIds: all.filter(id => selected.includes(id)) }),
        } : { schemaVersion: 1 },
      }, operationKey.get());
      form.reset(); operationKey.reset(); onCreated(); setMessage(t('新版本已发布。', 'New version published.'));
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="org-form" onSubmit={submit} onChange={() => { operationKey.reset(); setMessage(''); }}>
      <fieldset disabled={submitting}>
        <label>{t('版本标题', 'Version title')}<input autoComplete="off" className="org-form-control" name="title" required maxLength={160} /></label>
        <label>{t('主站工具', 'Main-site tool')}
          <select className="org-form-control" name="source" value={tool} onChange={(event) => { setTool(event.target.value as typeof tool); operationKey.reset(); }}>
            {TRAINING_EVIDENCE_SOURCES.map((item) => <option value={item} key={item}>{trainingSourceLabel(item, language)}</option>)}
            <option value="classroom">{t('魔方提速课', 'Speedcubing class')}</option>
          </select>
        </label>
        {tool === 'classroom' ? <>
          <label>{t('练习主题', 'Practice topic')}
            <select className="org-form-control" name="speedTrack" value={track} onChange={event => {
              const next = event.target.value;
              if (isSpeedTrack(next)) { setTrack(next); setSelected(SPEED_QUESTION_IDS[next]); }
            }}>
              {SPEED_TRACKS.map(item => <option value={item} key={item}>{TRACKS[item].title[language]}</option>)}
            </select>
          </label>
          <label>{t('练习方式', 'Practice mode')}
            <select className="org-form-control" name="speedMode" defaultValue="">
              <option value="">{t('学生自选', 'Student choice')}</option>
              <option value="plan">{t('看图选', 'Choose')}</option>
              <option value="turn">{t('自己拧', 'Turn')}</option>
            </select>
          </label>
          <div className="org-field-wide">
            <QuestionPicker track={track} selected={selected} onChange={ids => {
              setSelected(ids); operationKey.reset(); setMessage(''); setError('');
            }} />
          </div>
        </> : <label>{t('训练活动', 'Activity')}
          <select className="org-form-control" name="activity" key={source}>{activities.map((activity) => <option value={activity} key={activity}>{activity}</option>)}</select>
        </label>}
        <label className="org-field-wide">{t('训练说明', 'Instructions')}<textarea autoComplete="off" className="org-form-control org-form-textarea" name="instructions" required maxLength={8_000} /></label>
        <p className="org-help org-field-wide">{tool === 'classroom'
          ? t('不用提示独立做对才算成功。打开学员记录可查看题目、答案和提示使用情况。', 'Only correct attempts without a hint count as successes. Review each question, response and hint in the student record.')
          : t('在主站工具中完成练习，记录会关联到这项任务。', 'Attempts from the linked practice tool are attached to this assignment.')}</p>
        <div className="org-form-actions"><button className="org-form-button" type="submit">{submitting ? t('发布中…', 'Publishing…') : t('发布版本', 'Publish version')}</button></div>
      </fieldset>
      <MutationMessage message={error || message} error={!!error} />
    </form>
  );
}

function ArchiveTemplateButton({ orgSlug, template, onArchived }: { orgSlug: string; template: TeachingTrainingTemplate; onArchived: (template: TeachingTrainingTemplate) => void }) {
  const t = useT();
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  async function archive() {
    setSubmitting(true); setError('');
    try {
      onArchived(await archiveTeachingTrainingTemplate(orgSlug, template.id, operationKey.get()));
      operationKey.reset();
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="org-subsection">
      <p className="org-help">{t('归档后不能再创建版本，已有任务和历史仍保留。', 'Archiving stops new versions while preserving assignments and history.')}</p>
      <button type="button" className="org-secondary-button" disabled={submitting} onClick={() => { void archive(); }}>{submitting ? t('归档中…', 'Archiving…') : t('归档模板', 'Archive template')}</button>
      <MutationMessage message={error} error />
    </div>
  );
}
