'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { useDialogMotion, useNativeDialogBackdrop } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import type { PlatformEntity } from '@/lib/platform-types';
import type { CommonProps } from './PlatformActionTypes';
import { PlatformEditorContext, useEditorGuard } from './PlatformEditorLeave';
import { DomainForm } from './PlatformForm';
import { INSTRUCTOR_COURSE_CREATE_FIELDS, text } from './PlatformFormDefinitions';

type CourseCreateProps = Pick<CommonProps, 'definition' | 'busy' | 'runAction'> & {
  draftKey: string;
  onCreated: (course: PlatformEntity) => void;
  selectAfterCreate?: boolean;
};

function InstructorCourseCreateForm({ definition, busy, runAction, draftKey, onCreated, selectAfterCreate, submissionError }: CourseCreateProps & {
  submissionError?: string | null;
}) {
  const lang = useLang();
  const lastCreation = useRef<{ payload: string; requestKey: string; title: string } | null>(null);
  return <DomainForm courseDraftKey={draftKey} definition={definition} busy={busy} submissionError={submissionError} runAction={(action, id, payload) => {
      if (!payload) return runAction(action, id, payload);
      const serialized = JSON.stringify(payload);
      const title = String(lang === 'zh' ? payload.titleZh : payload.titleEn);
      if (lastCreation.current?.payload !== serialized) lastCreation.current = { payload: serialized, requestKey: crypto.randomUUID(), title };
      return runAction(action, id, { ...payload, requestKey: lastCreation.current.requestKey });
    }}
    spec={{ title: text('创建课程', 'Create course'), action: 'save-instructor-course', fields: INSTRUCTOR_COURSE_CREATE_FIELDS,
      submit: selectAfterCreate ? text('创建并选中课程', 'Create and select course') : text('创建课程草稿', 'Create course draft'),
      payloadBase: { status: 'draft', enrollmentMode: 'free', currency: 'CNY', baseAmountMinor: 0 } }}
    onResult={result => {
      const id = result.course?.id ?? result.courseId ?? result.id;
      if (typeof id === 'string' && id) onCreated({ id, title: lastCreation.current?.title ?? '', status: result.course?.status ?? 'draft' });
    }} />;
}

export function InstructorCourseCreateDialog({ onClose, error, ...props }: CourseCreateProps & {
  onClose: () => void;
  error?: string | null;
}) {
  const t = useT();
  const [submissionFailed, setSubmissionFailed] = useState(false);
  return <CourseManagementDialog title={t('创建课程', 'Create course')} busy={props.busy === 'save-instructor-course'}
    onClose={onClose} description={
      <p className="platform-form-action-note">{props.selectAfterCreate
        ? t('创建草稿后自动上传已选视频，发布课时将同时发布课程。', 'Your video uploads after the draft is created. Publishing the lesson also publishes the course.')
        : t('可直接发布，也可保存草稿后添加课时。付费课程需先发布一节课时。', 'Publish now or save a draft to add lessons. Paid courses need a published lesson first.')}</p>
    }>
    <InstructorCourseCreateForm {...props}
      submissionError={submissionFailed ? error || t('课程创建未完成，请重试。已填写的资料仍在。', 'Course creation was interrupted. Try again. Your entries are still here.') : null}
      runAction={async (action, id, payload) => {
        setSubmissionFailed(false);
        const result = await props.runAction(action, id, payload);
        if (!result) setSubmissionFailed(true);
        return result;
      }} />
  </CourseManagementDialog>;
}

export function CourseManagementDialog({ title, busy, onClose, description, children }: {
  title: string; busy?: boolean; onClose: () => void; description?: ReactNode; children: ReactNode;
}) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const { editor, prompt } = useEditorGuard(dialog);
  const { motionRef, close, isClosing } = useDialogMotion(onClose, { surface: true });
  const disabled = busy || isClosing;
  const dismiss = () => { if (!disabled && !prompt && !editor.intercept(close)) close(); };
  const backdrop = useNativeDialogBackdrop(dismiss, disabled);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="platform-course-create-dialog" data-site-surface="dialog"
    aria-labelledby={titleId} {...backdrop} onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="platform-course-create-dialog-panel" ref={motionRef}>
      <header>
        <div>
          <h2 id={titleId}>{title}</h2>
          {description}
        </div>
        <ClearButton variant="standalone" onClick={dismiss} disabled={disabled} ariaLabel={t('关闭', 'Close')} />
      </header>
      <PlatformEditorContext value={editor}>{children}</PlatformEditorContext>
    </div>
    {prompt}
  </dialog>;
}
