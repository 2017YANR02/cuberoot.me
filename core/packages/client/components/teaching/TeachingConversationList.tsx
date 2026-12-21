'use client';

import { useCallback, useContext, useState, type FormEvent } from 'react';
import type { TeachingConversationSummary } from '@cuberoot/shared/teaching';
import { ChevronRight, MessageSquare, Plus } from '@app-foundation/icons/lucide';
import SettingsDialog from '@/components/SettingsDialog';
import { PlatformOrganizationContext } from '@/lib/platform-navigation-context';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import {
  createTeachingConversation,
  listTeachingConversations,
} from '@/lib/teaching-saas-api';
import {
  MutationMessage,
  TeachingPagination,
  teachingConversationActorLabel,
  teachingDateTime,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
} from './TeachingUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const PAGE_SIZE = 25;

interface Props {
  orgSlug: string;
  studentId: string;
  baseHref: string;
  page: number;
  audience: 'learner' | 'staff';
  canManage: boolean;
}

export default function TeachingConversationList({
  orgSlug,
  studentId,
  baseHref,
  page,
  audience,
  canManage,
}: Props) {
  const t = useT();
  const organization = useContext(PlatformOrganizationContext);
  const hosted = audience === 'staff' && organization?.slug === orgSlug;
  const useComposerDialog = hosted || audience === 'learner';
  const [composing, setComposing] = useState(false);
  const operationKey = useOperationKey();
  const loader = useCallback(async () => {
    const response = await listTeachingConversations(orgSlug, studentId, page, PAGE_SIZE);
    return {
      items: response.conversations,
      total: response.total,
      page: response.page,
      pageSize: response.pageSize,
    };
  }, [orgSlug, page, studentId]);
  const conversations = useTeachingPage(loader);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<TeachingConversationSummary | null>(null);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');

  function resetMutationState() {
    operationKey.reset();
    setCreated(null);
    setMessage('');
    setMutationError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedBody = body.trim();
    if (!trimmedSubject) {
      setMutationError(t('请填写主题。', 'Enter a subject.'));
      return;
    }
    if (!trimmedBody) {
      setMutationError(t('请填写消息内容。', 'Enter a message.'));
      return;
    }
    setSubmitting(true);
    setCreated(null);
    setMessage('');
    setMutationError('');
    try {
      const response = await createTeachingConversation(
        orgSlug,
        studentId,
        { subject: trimmedSubject, body: trimmedBody },
        operationKey.get(),
      );
      setCreated(response.conversation);
      if (useComposerDialog) setComposing(false);
      setSubject('');
      setBody('');
      operationKey.reset();
      conversations.reload();
      setMessage(t('消息主题已创建。', 'Conversation created.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  const student = hosted ? conversations.result?.items.find(item => item.student.id === studentId)?.student ?? created?.student : undefined;
  const feedback = <>
    <MutationMessage message={mutationError || message} error={!!mutationError} />
    {created && (
      <AppLink href={`${baseHref}/${created.id}`} prefetch={false}>
        {t('打开刚创建的主题', 'Open the new conversation')}
      </AppLink>
    )}
  </>;
  const composer = (close?: () => void) => (
    <form className="teaching-form" onSubmit={submit} onChange={resetMutationState}>
      <fieldset disabled={submitting}>
        {student && <strong className="teaching-field-wide">{student.displayName}</strong>}
        <label className="teaching-field-wide">
          {t('主题', 'Subject')}
          <input
            autoComplete="off"
            className="teaching-form-control"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={200}
            required
          />
        </label>
        <label className="teaching-field-wide">
          {t('消息内容', 'Message')}
          <textarea
            autoComplete="off"
            className="teaching-form-control teaching-form-textarea teaching-conversation-compose"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={10_000}
            required
          />
        </label>
        <div className="teaching-form-actions">
          {useComposerDialog && <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>}
          <button className="teaching-form-button" type="submit">
            {submitting ? t('发送中…', 'Sending…') : t('发起主题', 'Start conversation')}
          </button>
        </div>
      </fieldset>
      {feedback}
    </form>
  );
  const newTopic = t('发起新主题', 'Start a conversation');

  return (
    <>
      {useComposerDialog ? <header className="org-topic-heading">
        <div>
          {hosted ? <h1 className="org-section-title">{t('家校沟通', 'Family communication')}</h1>
            : <h2>{t('家校消息', 'Messages')}</h2>}
          {student && <p className="teaching-help">{student.displayName}</p>}
        </div>
        {canManage && <button type="button" className="btn-primary" aria-haspopup="dialog" onClick={() => { setCreated(null); setMessage(''); setComposing(true); }}>
          <Plus size={17} aria-hidden />{newTopic}
        </button>}
      </header> : <>
        <h2>{t('家校沟通', 'Family communication')}</h2>
        <p className="teaching-lead">{t('查看这名学员的消息，或发起新主题。', 'Read messages for this student or start a new conversation.')}</p>
      </>}

      {useComposerDialog && created && !composing && feedback}
      {conversations.loading ? <ContentSkeleton variant="list" label={t('正在加载消息…', 'Loading messages…')} /> : conversations.error ? (
        <MutationMessage message={conversations.error} error retry={conversations.reload} />
      ) : !conversations.result?.items.length ? (
        <p className="teaching-empty">{t('还没有消息主题。', 'No conversations yet.')}</p>
      ) : (
        <div className={useComposerDialog ? 'teaching-list org-topics' : 'teaching-list'}>
          {conversations.result.items.map((conversation) => (
            <AppLink
              className="teaching-row teaching-row-link"
              href={`${baseHref}/${conversation.id}`}
              prefetch={false}
              key={conversation.id}
            >
              {useComposerDialog && <MessageSquare size={20} aria-hidden />}
              <div className="teaching-row-main">
                <div className="teaching-row-title">{conversation.subject}</div>
                <div className="teaching-row-meta">
                  {t('发起人：', 'Started by: ')}{teachingConversationActorLabel(conversation.createdBy, t)}
                  {useComposerDialog ? <time>{teachingDateTime(conversation.lastMessageAt)}</time> : <> / {teachingDateTime(conversation.lastMessageAt)}</>}
                </div>
              </div>
              {conversation.unreadCount > 0 && (
                <span className="teaching-status">
                  {t(`${conversation.unreadCount} 条未读`, `${conversation.unreadCount} unread`)}
                </span>
              )}
              {useComposerDialog && <ChevronRight size={17} aria-hidden />}
            </AppLink>
          ))}
        </div>
      )}
      {conversations.result && (
        <TeachingPagination
          page={conversations.result.page}
          pageSize={conversations.result.pageSize}
          total={conversations.result.total}
          baseHref={baseHref}
        />
      )}

      {canManage && useComposerDialog && composing && <SettingsDialog label={newTopic} heading panelClassName="org-school-dialog org-topic-dialog"
        dismissDisabled={submitting} onClose={() => setComposing(false)}>
        {composer}
      </SettingsDialog>}
      {canManage && !useComposerDialog && (
        <section className="teaching-section">
          <h2>{t('发起新主题', 'Start a conversation')}</h2>
          {composer()}
        </section>
      )}
    </>
  );
}
