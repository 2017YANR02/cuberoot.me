'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { useDialogMotion, useModalBackdrop } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import type { PlatformEntity } from '@/lib/platform-types';
import type { CommonProps } from './PlatformActionTypes';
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
  const lastCreation = useRef<{ payload: string; requestKey: string; title: string; isPublic: boolean } | null>(null);
  return <DomainForm courseDraftKey={draftKey} definition={definition} busy={busy} submissionError={submissionError} runAction={(action, id, payload) => {
      if (!payload) return runAction(action, id, payload);
      const serialized = JSON.stringify(payload);
      const title = String(lang === 'zh' ? payload.titleZh : payload.titleEn);
      if (lastCreation.current?.payload !== serialized) lastCreation.current = { payload: serialized, requestKey: crypto.randomUUID(), title, isPublic: payload.status !== 'private_draft' };
      return runAction(action, id, { ...payload, requestKey: lastCreation.current.requestKey });
    }}
    spec={{ title: text('创建课程', 'Create course'), action: 'save-instructor-course', fields: INSTRUCTOR_COURSE_CREATE_FIELDS,
      submit: selectAfterCreate ? text('创建并选中课程', 'Create and select course') : text('创建课程草稿', 'Create course draft'),
      payloadBase: { status: 'draft', enrollmentMode: 'free', currency: 'CNY', baseAmountMinor: 0 } }}
    onResult={result => {
      const id = result.course?.id ?? result.courseId ?? result.id;
      if (typeof id === 'string' && id) onCreated({ id, title: lastCreation.current?.title ?? '', status: 'draft', data: { isPublic: lastCreation.current?.isPublic } });
    }} />;
}

export function InstructorCourseCreateDialog({ onClose, error, ...props }: CourseCreateProps & {
  onClose: () => void;
  error?: string | null;
}) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [submissionFailed, setSubmissionFailed] = useState(false);
  const saving = props.busy === 'save-instructor-course';
  const { motionRef, close, isClosing } = useDialogMotion(onClose, { surface: true });
  const disabled = saving || isClosing;
  const dismiss = () => { if (!disabled) close(); };
  const backdrop = useModalBackdrop(dismiss, disabled);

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
          <h2 id={titleId}>{t('创建课程', 'Create course')}</h2>
          <p className="platform-form-action-note">{props.selectAfterCreate
            ? t('创建后自动上传已选视频，课时送审时会一并提交课程资料。', 'Your video will start uploading once you create the course. Submitting the lesson also sends the course details for review.')
            : t('填写课程名称即可创建草稿。添加第一节课时后，可一起提交审核。', 'Start with a course name. You can submit the course and your first lesson together for review.')}</p>
        </div>
        <ClearButton variant="standalone" onClick={dismiss} disabled={disabled} ariaLabel={t('关闭', 'Close')} />
      </header>
      <InstructorCourseCreateForm {...props}
        submissionError={submissionFailed ? error || t('课程创建未完成，请重试。已填写的资料仍在。', 'Course creation was interrupted. Try again. Your entries are still here.') : null}
        runAction={async (action, id, payload) => {
          setSubmissionFailed(false);
          const result = await props.runAction(action, id, payload);
          if (!result) setSubmissionFailed(true);
          return result;
        }} />
    </div>
  </dialog>;
}
