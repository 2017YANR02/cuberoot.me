'use client';

// /forum/new — start a new thread. ?f= preselects the target forum.

import { ForumAiDisclosure } from '@/components/forum/ForumAiDisclosure';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useQueryState, parseAsString } from 'nuqs';
import { Key } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { tr, T, useLang } from '@/i18n/tr';
import { useAuthUser, useIsAdmin, useOwnerKey, authActions } from '@/lib/auth-store';
import {
  clearForumDraft,
  formatForumError,
  readForumDraft,
  useForumProfileStatus,
  writeForumDraft,
  type FormattedForumError,
} from '@/lib/forum-composer-helpers';
import {
  createThread,
  deleteForumVideo,
  fetchForumIndex,
  type ForumIndexData,
  type ForumVideoDraft,
} from '@/lib/forum-api';
import { ForumBreadcrumbs } from '../_components/ForumBreadcrumbs';
import { ForumMarkdownEditor } from '../_components/ForumMarkdownEditor';
import '../forum.css';
import './forum_new.css';

const MAX_TITLE_LEN = 200;
const MAX_CONTENT_LEN = 50000;

interface NewThreadDraft {
  forumSlug?: string;
  title?: string;
  content?: string;
  aiGenerated?: boolean;
}

export default function ForumNewThreadPage() {
  const ownerKey = useOwnerKey();
  return <NewThreadEditor key={ownerKey} ownerKey={ownerKey} />;
}

function NewThreadEditor({ ownerKey }: { ownerKey: string }) {
  const router = useRouter();
  const lang = useLang();
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const profileStatus = useForumProfileStatus();

  const [forumSlug, setForumSlug] = useQueryState('f', parseAsString.withDefault(''));
  const [index, setIndex] = useState<ForumIndexData | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [video, setVideo] = useState<ForumVideoDraft | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [error, setError] = useState<FormattedForumError | null>(null);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadedDraft, setLoadedDraft] = useState('');
  const [draftRestored, setDraftRestored] = useState(false);
  const videoRef = useRef<ForumVideoDraft | null>(null);
  const draftKey = ownerKey ? `cuberoot:forum-draft:new:${ownerKey}` : '';

  useEffect(() => { videoRef.current = video; }, [video]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const pending = videoRef.current;
      if (!pending) return;
      URL.revokeObjectURL(pending.previewUrl);
      void deleteForumVideo(pending.id).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!draftKey) return;
    const saved = readForumDraft<NewThreadDraft>(draftKey);
    if (saved) {
      const hasContent = Boolean(saved.title?.trim() || saved.content?.trim());
      if (typeof saved.title === 'string' && saved.title) setTitle(saved.title);
      if (typeof saved.content === 'string' && saved.content) setContent(saved.content);
      if (typeof saved.aiGenerated === 'boolean') setAiGenerated(saved.aiGenerated);
      if (!forumSlug && typeof saved.forumSlug === 'string' && saved.forumSlug) {
        void setForumSlug(saved.forumSlug);
      }
      if (hasContent) setDraftRestored(true);
    }
    setLoadedDraft(draftKey);
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || loadedDraft !== draftKey) return;
    if (!title.trim() && !content.trim() && !aiGenerated) {
      clearForumDraft(draftKey);
      return;
    }
    writeForumDraft(draftKey, { forumSlug, title, content, aiGenerated });
  }, [draftKey, loadedDraft, forumSlug, title, content, aiGenerated]);

  useEffect(() => {
    if ((!title.trim() && !content.trim() && !video) || submitting) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [title, content, video, submitting]);

  useEffect(() => {
    let cancelled = false;
    fetchForumIndex()
      .then(d => { if (!cancelled) setIndex(d); })
      .catch(e => { if (!cancelled) setError(formatForumError(e)); });
    return () => { cancelled = true; };
  }, []);

  const categories = useMemo(() => {
    if (!index) return [];
    return index.categories
      .map(c => ({ ...c, forums: c.forums.filter(f => !f.adminOnly || isAdmin) }))
      .filter(c => c.forums.length > 0);
  }, [index, isAdmin]);

  // Default to the first postable forum when ?f= is absent or invalid.
  const validSlugs = useMemo(
    () => new Set(categories.flatMap(c => c.forums.map(f => f.slug))),
    [categories],
  );
  const selected = validSlugs.has(forumSlug) ? forumSlug : '';

  const clearDraft = () => {
    if (draftKey) clearForumDraft(draftKey);
    setTitle('');
    setContent('');
    setAiGenerated(false);
    setDraftRestored(false);
    setError(null);
  };

  const handleSubmit = async () => {
    const t = title.trim();
    const body = content.trim();
    if (!selected) return setError({ message: tr({ zh: '请选择版块', en: 'Choose a board before posting.' }), needsProfile: false });
    if (!t) return setError({ message: tr({ zh: '标题不能为空', en: 'Title is required' }), needsProfile: false });
    if (!body && !video) return setError({ message: tr({ zh: '请填写文字或上传视频', en: 'Write something or upload a video' }), needsProfile: false });
    if (body.length > MAX_CONTENT_LEN) {
      return setError({
        message: tr({ zh: `内容超过 ${MAX_CONTENT_LEN} 字上限`, en: `Content exceeds ${MAX_CONTENT_LEN} characters` }),
        needsProfile: false,
      });
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await createThread(selected, t, body, video?.id, aiGenerated);
      if (!mounted.current) return;
      if (draftKey) clearForumDraft(draftKey);
      if (video) URL.revokeObjectURL(video.previewUrl);
      videoRef.current = null;
      const prefix = lang === 'zh' ? '/zh' : '';
      router.push(`${prefix}/forum/t/${res.id}`);
    } catch (e) {
      setError(formatForumError(e));
      setSubmitting(false);
    }
  };

  const canSubmit = !!selected && !!title.trim() && (!!content.trim() || !!video) && !submitting && !mediaBusy && profileStatus !== 'banned';

  return (
    <div className="forum-page forum-new-page">
      <ForumBreadcrumbs items={[{ label: tr({ zh: '发帖', en: 'New thread' }) }]} />
      <div className="forum-page-header">
        <div>
          <h1><T zh="发新主题" en="Start a new thread" /></h1>
        </div>
      </div>

      {error && (
        <div className="forum-error" role="alert">
          {error.message}
          {error.needsProfile && (
            <>
              {' '}
              <AppLink href="/account?view=signin" prefetch={false} target="_blank" rel="noopener noreferrer">
                {tr({ zh: '完善个人资料', en: 'Complete profile' })}
              </AppLink>
            </>
          )}
        </div>
      )}

      {!user ? (
        <button
          type="button"
          className="forum-login-hint"
          onClick={() => authActions.login()}
        >
          <Key size={15} aria-hidden="true" />
          <T zh="登录后发帖" en="Log in to post" />
        </button>
      ) : profileStatus === 'banned' ? (
        <p className="forum-login-hint forum-profile-hint" role="status">
          {tr({
            zh: '你的账号已被禁止在论坛发帖和评论。',
            en: 'Your account is banned from posting and commenting in the forum.',
          })}
        </p>
      ) : (
        <div className="forum-new-form">
          {draftRestored && (
            <div className="forum-new-draft-bar" role="status">
              <span>{tr({ zh: '已自动恢复上次未发布的草稿', en: 'Restored your unpublished draft' })}</span>
              <button type="button" className="forum-btn-text" onClick={clearDraft}>
                {tr({ zh: '清空草稿', en: 'Clear draft' })}
              </button>
            </div>
          )}
          <div className="forum-new-meta-row">
            <label className="forum-new-field">
              <span className="forum-new-label"><T zh="版块" en="Board" /></span>
              <select
                className="forum-sort-select"
                value={selected}
                onChange={e => setForumSlug(e.target.value || null)}
              >
                <option value="" disabled>{tr({ zh: '选择版块…', en: 'Choose a board…' })}</option>
                {categories.map(cat => (
                  <optgroup key={cat.id} label={tr({ zh: cat.nameZh, en: cat.nameEn }, lang)}>
                    {cat.forums.map(f => (
                      <option key={f.id} value={f.slug}>{tr({ zh: f.nameZh, en: f.nameEn }, lang)}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="forum-new-field">
              <span className="forum-new-label"><T zh="标题" en="Title" /></span>
              <div className="forum-new-title-wrap">
                <input
                  autoComplete="off"
                  className="forum-title-input"
                  value={title}
                  maxLength={MAX_TITLE_LEN}
                  onChange={e => setTitle(e.target.value)}
                />
                {title.length >= MAX_TITLE_LEN - 40 && (
                  <span className="forum-new-title-count">{title.length}/{MAX_TITLE_LEN}</span>
                )}
              </div>
            </label>
          </div>

          <ForumMarkdownEditor
            value={content}
            onChange={setContent}
            video={video}
            onVideoChange={setVideo}
            onUploadStateChange={setMediaBusy}
            placeholder={tr({ zh: '写点文字，或直接上传图片 / 视频…', en: 'Write something, or upload images / video…' })}
          />

          <ForumAiDisclosure checked={aiGenerated} onChange={setAiGenerated} disabled={submitting} />
          <div className="forum-new-actions">
            <button
              type="button"
              className="forum-btn-primary"
              onClick={handleSubmit}
              disabled={!canSubmit}
            >
              {submitting ? tr({ zh: '发布中…', en: 'Posting…' }) : tr({ zh: '发布主题', en: 'Post thread' })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
