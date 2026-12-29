'use client';

import { useCallback, useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  TeachingConversationMessage,
  TeachingConversationSummary,
} from '@cuberoot/shared/teaching';
import { PlatformOrganizationContext } from '@/lib/platform-navigation-context';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { refreshNotificationsUnread } from '@/lib/notifications-unread';
import { useTeachingContinuation } from './useTeachingSession';
import {
  getTeachingConversation,
  listTeachingConversationMessages,
  markTeachingConversationRead,
  replyTeachingConversation,
} from '@/lib/teaching-saas-api';
import {
  MutationMessage,
  teachingConversationActorLabel,
  teachingDateTime,
  teachingErrorMessage,
  useOperationKey,
} from './TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const MESSAGE_PAGE_SIZE = 100;

interface Props {
  orgSlug: string;
  studentId: string;
  conversationId: string;
  baseHref: string;
  canReply: boolean;
  canMarkRead?: boolean;
}

function mergeMessages(
  current: TeachingConversationMessage[],
  incoming: TeachingConversationMessage[],
): TeachingConversationMessage[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((left, right) => left.sequence - right.sequence);
}

export default function TeachingConversationThread({
  orgSlug,
  studentId,
  conversationId,
  baseHref,
  canReply,
  canMarkRead = true,
}: Props) {
  const t = useT();
  const hosted = useContext(PlatformOrganizationContext)?.slug === orgSlug;
  const { get: getReplyKey, reset: resetReplyKey } = useOperationKey();
  const { get: getReadKey, reset: resetReadKey } = useOperationKey();
  const readAttemptSequence = useRef(0);
  const latestReadSequence = useRef(0);
  const [conversation, setConversation] = useState<TeachingConversationSummary | null>(null);
  const [messages, setMessages] = useState<TeachingConversationMessage[]>([]);
  const [nextAfterSequence, setNextAfterSequence] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [readError, setReadError] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [replyError, setReplyError] = useState('');
  const begin = useTeachingContinuation(`${orgSlug}/${studentId}/${conversationId}`);

  const markLoadedRead = useCallback(async (sequence: number) => {
    if (!canMarkRead || sequence <= 0 || sequence <= latestReadSequence.current) return;
    const isCurrent = begin();
    if (readAttemptSequence.current !== sequence) {
      resetReadKey();
      readAttemptSequence.current = sequence;
    }
    try {
      const response = await markTeachingConversationRead(
        orgSlug,
        studentId,
        conversationId,
        { lastReadSequence: sequence },
        getReadKey(),
      );
      if (!isCurrent()) return;
      latestReadSequence.current = Math.max(latestReadSequence.current, response.read.lastReadSequence);
      setConversation((current) => current ? {
        ...current,
        lastReadSequence: latestReadSequence.current,
        unreadCount: Math.max(0, current.lastMessageSequence - latestReadSequence.current),
      } : current);
      if (readAttemptSequence.current === sequence) {
        setReadError('');
        resetReadKey();
        readAttemptSequence.current = 0;
      }
      void refreshNotificationsUnread();
    } catch (reason) {
      if (readAttemptSequence.current === sequence) {
        setReadError(teachingErrorMessage(reason, t));
      }
    }
  }, [begin, canMarkRead, conversationId, getReadKey, orgSlug, resetReadKey, studentId, t]);

  useEffect(() => {
    let cancelled = false;
    const isCurrent = begin();
    setLoading(true);
    setError('');
    setConversation(null);
    setMessages([]);
    setNextAfterSequence(0);
    setHasMore(false);
    void Promise.all([
      getTeachingConversation(orgSlug, studentId, conversationId),
      listTeachingConversationMessages(orgSlug, studentId, conversationId, 0, MESSAGE_PAGE_SIZE),
    ]).then(([detail, messagePage]) => {
      if (cancelled || !isCurrent()) return;
      setConversation(detail.conversation);
      latestReadSequence.current = detail.conversation.lastReadSequence;
      setMessages(messagePage.messages);
      setNextAfterSequence(messagePage.nextAfterSequence);
      setHasMore(messagePage.hasMore);
      void markLoadedRead(messagePage.nextAfterSequence);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [begin, conversationId, markLoadedRead, orgSlug, studentId, t]);

  async function loadMore() {
    const isCurrent = begin();
    setLoadingMore(true);
    setError('');
    try {
      const response = await listTeachingConversationMessages(
        orgSlug,
        studentId,
        conversationId,
        nextAfterSequence,
        MESSAGE_PAGE_SIZE,
      );
      if (!isCurrent()) return;
      setMessages((current) => mergeMessages(current, response.messages));
      setNextAfterSequence(response.nextAfterSequence);
      setHasMore(response.hasMore);
      void markLoadedRead(response.nextAfterSequence);
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setLoadingMore(false);
    }
  }

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canReply || replying) return;
    const body = replyBody.trim();
    if (!body) {
      setReplyError(t('请填写回复内容。', 'Enter a reply.'));
      return;
    }
    setReplying(true);
    setReplyMessage('');
    setReplyError('');
    try {
      const response = await replyTeachingConversation(
        orgSlug,
        studentId,
        conversationId,
        { body },
        getReplyKey(),
      );
      setMessages((current) => mergeMessages(current, [response.message]));
      setConversation((current) => current ? { ...current, ...response.conversation } : current);
      latestReadSequence.current = Math.max(latestReadSequence.current, response.conversation.lastReadSequence);
      setReplyBody('');
      resetReplyKey();
      setReplyMessage(t('回复已发送。', 'Reply sent.'));
    } catch (reason) {
      setReplyError(teachingErrorMessage(reason, t));
    } finally {
      setReplying(false);
    }
  }

  if (loading) return <ContentSkeleton variant="feed" label={t('正在加载消息…', 'Loading messages…')} />;
  if (error && !conversation) return <MutationMessage message={error} error />;
  if (!conversation) return null;

  return (
    <>
      <AppLink className="teaching-eyebrow" href={baseHref} prefetch={false}>
        {hosted ? t('家校沟通', 'Family communication') : t('消息主题', 'Conversations')}
      </AppLink>
      {hosted && <span className="org-topic-student">{conversation.student.displayName}</span>}
      {hosted ? <h1 className="org-section-title">{conversation.subject}</h1> : <h2>{conversation.subject}</h2>}
      <p className="teaching-help work-facts">
        <span>{t('发起人：', 'Started by: ')}{teachingConversationActorLabel(conversation.createdBy, t)}</span>
        <time dateTime={conversation.createdAt}>{teachingDateTime(conversation.createdAt)}</time>
      </p>

      {error && <MutationMessage message={error} error />}
      {canMarkRead && readError && (
        <div className="teaching-conversation-read-error">
          <MutationMessage message={readError} error />
          <button
            className="teaching-text-button"
            type="button"
            onClick={() => { void markLoadedRead(nextAfterSequence); }}
          >
            {t('重试更新已读状态', 'Retry read status')}
          </button>
        </div>
      )}

      <ol className="teaching-conversation-thread">
        {messages.map((message) => (
          <li className="teaching-conversation-entry" value={message.sequence} key={message.id}>
            <span className="teaching-conversation-sequence" aria-label={t(`第 ${message.sequence} 条`, `Message ${message.sequence}`)}>
              #{message.sequence}
            </span>
            <div className="teaching-conversation-author">
              <strong>{teachingConversationActorLabel(message.author, t)}</strong>
              <span>{teachingDateTime(message.createdAt)}</span>
            </div>
            <p className="teaching-conversation-body">{message.body}</p>
          </li>
        ))}
      </ol>
      {!messages.length && <p className="teaching-empty">{t('还没有消息。', 'No messages yet.')}</p>}
      {hasMore && (
        <button className="teaching-secondary-button" type="button" disabled={loadingMore} onClick={() => { void loadMore(); }}>
          {loadingMore ? <LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator> : t('加载后续消息', 'Load later messages')}
        </button>
      )}

      {canReply && (
        <section className="teaching-section">
          {!hosted && <h2>{t('回复', 'Reply')}</h2>}
          <form
            className="teaching-form"
            data-org-dirty={!!replyBody}
            onSubmit={submitReply}
            onChange={() => { resetReplyKey(); setReplyMessage(''); setReplyError(''); }}
          >
            <fieldset disabled={replying}>
              <label className="teaching-field-wide">
                {t('回复内容', 'Your message')}
                <textarea
                  autoComplete="off"
                  className="teaching-form-control teaching-form-textarea teaching-conversation-compose"
                  value={replyBody}
                  onChange={(event) => setReplyBody(event.target.value)}
                  maxLength={10_000}
                  required
                />
              </label>
              <div className="teaching-form-actions">
                <button className="teaching-form-button" type="submit">
                  {replying ? t('发送中…', 'Sending…') : t('发送回复', 'Send reply')}
                </button>
              </div>
            </fieldset>
            <MutationMessage message={replyError || replyMessage} error={!!replyError} />
          </form>
        </section>
      )}
    </>
  );
}
