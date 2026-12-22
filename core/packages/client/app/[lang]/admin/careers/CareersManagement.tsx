'use client';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useState } from 'react';
import { CAREER_WORK_ARRANGEMENTS, type CareerWorkArrangementId } from '@cuberoot/shared/careers';
import { tr } from '@/i18n/tr';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { apiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { renderDocxPreview } from '@/lib/docx-preview';
import { sessionFetch } from '@/lib/session-fetch';
import { getSessionToken, useIsAdmin } from '@/lib/auth-store';
import { subscribeWebSession } from '@/lib/web-session';
import { EMBEDDED_ACCOUNT_UNAUTHORIZED } from '@/lib/mobile-embed-auth';
import { careerPositions } from '../../careers/positions';
import '../admin.css';
import './careers-admin.css';

type Application = { id: string; position_id: string; city: string; applicant_name: string; phone: string; email: string; wca_id: string | null; cube_average: string | null; education: string; experience: string; channel: string; computer: string; mobile: string; ai_tools: string; ai_subscription_cost: string; github: string; website: string; resume_name: string; photo_name: string | null; created_at: string };

function ApplicationExternalLink({ value }: { value: string }) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return <a href={url.href} target="_blank" rel="noopener noreferrer">{value}</a>;
    }
  } catch {
    return value;
  }

  return value;
}

function ResumePreview({ application }: { application: Application }) {
  const t = useT();
  const [content, setContent] = useState<{ url?: string; html?: string; text?: string } | null>(null);
  const [error, setError] = useState(false);
  const extension = application.resume_name.split('.').pop()?.toLowerCase();
  const supported = ['pdf', 'docx', 'txt'].includes(extension ?? '');
  useEffect(() => {
    if (!supported) return;
    const controller = new AbortController();
    let url: string | undefined;
    void (async () => {
      try {
        const response = await sessionFetch(apiUrl(`/v1/career-applications/${encodeURIComponent(application.id)}/resume`), { headers: authHeaders(false), cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Preview failed');
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        if (extension === 'docx') {
          const html = await renderDocxPreview(blob);
          if (!controller.signal.aborted) setContent({ html });
        } else if (extension === 'txt') {
          const text = await blob.text();
          if (!controller.signal.aborted) setContent({ text });
        } else {
          url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          setContent({ url });
        }
      } catch { if (!controller.signal.aborted) setError(true); }
    })();
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [application.id, extension, supported]);
  if (!supported) return <p>{t('此格式暂不支持在线预览，请下载查看。', 'This format cannot be previewed. Download it to view.')}</p>;
  if (error) return <p role="alert">{t('预览失败，请重新打开或下载查看。', 'Preview failed. Reopen the preview or download the file.')}</p>;
  if (!content) return <p role="status">{t('正在加载简历…', 'Loading resume…')}</p>;
  if (content.text !== undefined) return <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{content.text}</pre>;
  return <iframe title={application.resume_name} src={content.url} srcDoc={content.html} sandbox={content.html ? '' : undefined} referrerPolicy="no-referrer" style={{ width: '100%', height: '75vh', border: 0, marginTop: 12 }} />;
}

export default function CareersManagement() {
  const t = useT();
  const admin = useIsAdmin();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [downloadError, setDownloadError] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!admin) return;
    const controller = new AbortController();
    // A replacement ticket can keep both the document and the same admin profile.
    const marker = getSessionToken();
    const unsubscribe = subscribeWebSession(user => {
      if (user && marker !== getSessionToken()) {
        controller.abort();
        setRevision(value => value + 1);
      }
    });
    setStatus('loading');
    void sessionFetch(apiUrl(`/v1/career-applications?offset=${offset}`), { headers: authHeaders(false), cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (response.status === 401 && !controller.signal.aborted && marker === getSessionToken()) {
          window.dispatchEvent(new Event(EMBEDDED_ACCOUNT_UNAUTHORIZED));
        }
        return handleApi<{ applications: Application[]; hasMore: boolean }>(response);
      })
      .then(data => { if (!controller.signal.aborted) { setApplications(data.applications); setHasMore(data.hasMore); setStatus('ready'); } })
      .catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => { unsubscribe(); controller.abort(); };
  }, [admin, offset, revision]);
  const download = async (id: string, kind: 'resume' | 'photo', filename: string) => {
    setDownloadError(false);
    try {
      const response = await sessionFetch(apiUrl(`/v1/career-applications/${encodeURIComponent(id)}/${kind}`), { headers: authHeaders(false), cache: 'no-store' });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const extension = filename.toLowerCase().match(/\.(pdf|docx?|txt|jpe?g|png)$/)?.[1];
      link.download = extension ? `${kind}.${extension}` : kind;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setDownloadError(true); }
  };
  const remove = async (id: string) => {
    if (deleting || !window.confirm(t('永久删除这份申请及其简历和照片？此操作无法撤销。', 'Permanently delete this application, resume and photo? This cannot be undone.'))) return;
    setDeleteError(false);
    setDeleting(id);
    try {
      await handleApi(await sessionFetch(apiUrl(`/v1/career-applications/${encodeURIComponent(id)}`), { method: 'DELETE', headers: authHeaders(false), cache: 'no-store' }));
      if (applications.length === 1 && offset > 0) setOffset(value => Math.max(0, value - 50));
      else setRevision(value => value + 1);
    } catch { setDeleteError(true); }
    finally { setDeleting(null); }
  };
  return <div className="careers-admin">
    {!admin ? <p>{t('请使用管理员账号登录后查看。', 'Sign in with an administrator account to view applications.')} <AppLink href="/account" prefetch={false}>{t('前往账号页', 'Go to account')}</AppLink></p>
      : status === 'loading' ? <ContentSkeleton variant="cards" rows={3} columns={1} />
      : status === 'error' ? <p role="alert">{t('读取失败，请检查管理员登录状态并刷新页面。', 'Unable to load applications. Check your administrator session and refresh.')}</p>
      : <>
        {downloadError && <p role="alert">{t('附件下载失败，请重试。', 'Could not download the attachment. Please try again.')}</p>}
        {deleteError && <p role="alert">{t('删除失败，请重试。', 'Could not delete the application. Please try again.')}</p>}
        {!applications.length && <p>{t('暂无申请。', 'No applications yet.')}</p>}
        {applications.map(item => <article key={item.id} className="careers-admin-item" data-site-surface="panel">
          <h2>{item.applicant_name}</h2><p>{tr(careerPositions.find(position => position.id === item.position_id)?.title ?? { zh: '其他岗位', en: 'Other position' })}&ensp;{item.city === 'remote-internship' ? t('远程实习（历史）', 'Remote internship (legacy)') : Object.hasOwn(CAREER_WORK_ARRANGEMENTS, item.city) ? tr(CAREER_WORK_ARRANGEMENTS[item.city as CareerWorkArrangementId]) : item.city}&ensp;<time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time></p>
          <dl>
            <dt>{t('手机号码', 'Phone')}</dt><dd>{item.phone}</dd>
            <dt>{t('邮箱', 'Email')}</dt><dd>{item.email}</dd>
            {item.wca_id && <><dt>WCA ID</dt><dd>{item.wca_id}</dd></>}
            {item.cube_average && <><dt>{t('三阶魔方平均还原时间', 'Average 3×3 solve time')}</dt><dd>{item.cube_average}</dd></>}
            {item.education && <><dt>{t('最高学历', 'Education')}</dt><dd>{item.education}</dd></>}
            {item.experience && <><dt>{t('工作经历', 'Experience')}</dt><dd>{item.experience}</dd></>}
            {item.computer && <><dt>{t('电脑系统与型号', 'Computer OS and model')}</dt><dd>{item.computer}</dd></>}
            {item.mobile && <><dt>{t('手机系统与型号', 'Phone OS and model')}</dt><dd>{item.mobile}</dd></>}
            {item.ai_tools && <><dt>{t('使用的 AI 模型或工具', 'AI models or tools used')}</dt><dd>{item.ai_tools}</dd></>}
            {item.ai_subscription_cost && <><dt>{t('套餐总费用', 'Total subscription cost')}</dt><dd>{item.ai_subscription_cost}</dd></>}
            {item.github && <><dt>{t('GitHub 仓库', 'GitHub repository')}</dt><dd><ApplicationExternalLink value={item.github} /></dd></>}
            {item.website && <><dt>{t('个人网站', 'Personal website')}</dt><dd><ApplicationExternalLink value={item.website} /></dd></>}
            {item.channel && <><dt>{t('招聘渠道', 'Source')}</dt><dd>{item.channel}</dd></>}
          </dl>
          <div className="careers-admin-files"><MoreToggle className="careers-admin-action" type="button" expanded={previewId === item.id} onClick={() => setPreviewId(previewId === item.id ? null : item.id)}>{previewId === item.id ? t('收起预览', 'Close preview') : t('预览简历', 'Preview resume')}</MoreToggle><button className="careers-admin-action" type="button" onClick={() => void download(item.id, 'resume', item.resume_name)}>{t('下载简历', 'Download resume')}: <span className="careers-admin-filename">{item.resume_name}</span></button>{item.photo_name && <button className="careers-admin-action" type="button" onClick={() => void download(item.id, 'photo', item.photo_name!)}>{t('下载照片', 'Download photo')}: <span className="careers-admin-filename">{item.photo_name}</span></button>}<button type="button" className="careers-admin-action careers-admin-delete" disabled={deleting !== null} onClick={() => void remove(item.id)}>{deleting === item.id ? t('正在删除…', 'Deleting…') : t('删除申请', 'Delete application')}</button></div>
          {previewId === item.id && <ResumePreview key={item.id} application={item} />}
        </article>)}
        <nav className="careers-admin-pages" aria-label={t('申请分页', 'Application pages')}><button className="careers-admin-page-button" type="button" disabled={offset === 0} onClick={() => setOffset(value => Math.max(0, value - 50))}>{t('上一页', 'Previous')}</button><button className="careers-admin-page-button" type="button" disabled={!hasMore} onClick={() => setOffset(value => value + 50)}>{t('下一页', 'Next')}</button></nav>
      </>}
  </div>;
}
