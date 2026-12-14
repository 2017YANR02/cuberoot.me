'use client';

// Post/reply composer: login-gated rich markdown editor (toolbar + directives +
// image upload + live preview, shared with /forum/new). Controlled value so the
// thread page can inject quote blocks; focus() delegates to the editor.

import { ForumAiDisclosure } from '@/components/forum/ForumAiDisclosure';
import { useRef, useState, forwardRef, useImperativeHandle } from 'react';
import AppLink from '@/components/AppLink';
import { Key } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { useAuthUser, authActions } from '@/lib/auth-store';
import {
  formatForumError,
  useForumProfileStatus,
  type FormattedForumError,
} from '@/lib/forum-composer-helpers';
import {
  ForumMarkdownEditor,
  type ForumEditorHandle,
  type ForumMentionCandidate,
} from './ForumMarkdownEditor';

export interface ForumComposerHandle {
  focus: () => void;
}

export const MAX_POST_LEN = 50000;

export const ForumComposer = forwardRef<ForumComposerHandle, {
  value: string;
  onChange: (v: string) => void;
  aiGenerated: boolean;
  onAiChange: (checked: boolean) => void;
  onSubmit: () => Promise<void>;
  submitLabel: string;
  placeholder?: string;
  mentionCandidates?: readonly ForumMentionCandidate[];
  /** Extra content rendered to the left of the submit button (e.g. cancel). */
  extraActions?: React.ReactNode;
}>(function ForumComposer({
  value, onChange, aiGenerated, onAiChange, onSubmit, submitLabel, placeholder, mentionCandidates, extraActions,
}, ref) {
  const user = useAuthUser();
  const profileStatus = useForumProfileStatus();
  const [mediaBusy, setMediaBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<FormattedForumError | null>(null);
  const editorRef = useRef<ForumEditorHandle>(null);

  useImperativeHandle(ref, () => ({
    focus: () => editorRef.current?.focus(),
  }), []);

  if (!user) {
    return (
      <button
        type="button"
        className="forum-login-hint"
        onClick={() => authActions.login()}
      >
        <Key size={15} aria-hidden="true" />
        {tr({ zh: '登录后参与讨论', en: 'Log in to join the discussion' })}
      </button>
    );
  }

  if (profileStatus === 'banned') {
    return (
      <p className="forum-login-hint forum-profile-hint" role="status">
        {tr({
          zh: '你的账号已被禁止在论坛发帖和评论。',
          en: 'Your account is banned from posting and commenting in the forum.',
        })}
      </p>
    );
  }

  const handleSubmit = async () => {
    const text = value.trim();
    if (!text || submitting || mediaBusy) return;
    if (text.length > MAX_POST_LEN) {
      setError({
        message: tr({ zh: `内容超过 ${MAX_POST_LEN} 字上限`, en: `Content exceeds ${MAX_POST_LEN} characters` }),
        needsProfile: false,
      });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit();
    } catch (e) {
      setError(formatForumError(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="forum-composer">
      {profileStatus === 'needs_profile' && (
        <p className="forum-login-hint forum-profile-hint" role="status">
          {tr({
            zh: '评论前请先完整填写并保存个人资料，保存后返回本页即可直接发布（当前输入内容会自动保留）。',
            en: 'Complete and save your profile before commenting, then return to this page to post (your draft is kept automatically).',
          })}{' '}
          <AppLink href="/account?view=signin" prefetch={false} target="_blank" rel="noopener noreferrer">
            {tr({ zh: '完善个人资料', en: 'Complete profile' })}
          </AppLink>
        </p>
      )}
      <ForumMarkdownEditor
        ref={editorRef}
        value={value}
        onChange={onChange}
        onUploadStateChange={setMediaBusy}
        placeholder={placeholder}
        mentionCandidates={mentionCandidates}
      />
      <ForumAiDisclosure checked={aiGenerated} onChange={onAiChange} disabled={submitting} />
      <div className="forum-composer-actions">
        {error && (
          <span className="forum-composer-error" role="alert">
            {error.message}
            {error.needsProfile && (
              <>
                {' '}
                <AppLink href="/account?view=signin" prefetch={false} target="_blank" rel="noopener noreferrer">
                  {tr({ zh: '完善个人资料', en: 'Complete profile' })}
                </AppLink>
              </>
            )}
          </span>
        )}
        <span className="forum-composer-spacer" />
        {extraActions}
        <button
          type="button"
          className="forum-btn-primary"
          onClick={handleSubmit}
          disabled={submitting || mediaBusy || !value.trim()}
        >
          {submitting ? tr({ zh: '提交中…', en: 'Posting…' }) : submitLabel}
        </button>
      </div>
    </div>
  );
});
