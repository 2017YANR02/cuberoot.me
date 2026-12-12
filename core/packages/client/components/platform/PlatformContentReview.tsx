'use client';

import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';
import { Check, NotebookPen } from '@app-foundation/icons/lucide';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { platformTaskGoal } from '@/lib/platform-timer-task';
import { platformLessonTasks, normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';
import MoreToggle from '@/components/MoreToggle';
import { commerceMoney, commerceRecord } from '@/lib/platform-commerce-format';
import { useT } from '@/hooks/useT';
import { loadPlatformManagedLessonMedia, platformMediaBrowserUrl, type PlatformManagedLessonMedia } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import type { RunAction } from './PlatformActionTypes';
import { PlatformCourseDetail } from './PlatformCourseDetail';
import { ActionButton } from './PlatformForm';
import { LESSON_ACCESS_OPTIONS, text } from './PlatformFormDefinitions';
import { PlatformLessonMarkdown } from './PlatformLessonMarkdown';
import { learningTime, platformLessonHasVideo } from '@/lib/platform-learning';
import { courseCatalogDetails, COURSE_LEVELS, COURSE_LEVEL_TAGS, COURSE_TOPICS, courseSummary } from '@/lib/platform-course-catalog';
import { eventDisplayName } from '@/lib/wca-events';

export function reviewPublicationLabel(status: string | null | undefined, t: ReturnType<typeof useT>) {
  if (status === 'unlisted') return t('仅凭链接访问', 'Unlisted');
  if (status === 'archived') return t('已归档', 'Archived');
  return status === 'published' ? t('已发布', 'Published') : t('未发布', 'Unpublished');
}

export function ContentReviewBadge({ entity }: { entity: PlatformEntity }) {
  const t = useT();
  const status = entity.data?.reviewStatus;
  if (status !== 'pending' && status !== 'rejected') return null;
  return <span className="platform-status" data-review-status={status}>{status === 'pending' ? t('待审核', 'Awaiting review') : t('审核未通过', 'Review rejected')}</span>;
}

function LessonPreview({ courseId, lessonId, admin, showVideo, videoFirst, changedCoverId }: {
  courseId: string; lessonId: string; admin: boolean; showVideo: boolean; videoFirst: boolean; changedCoverId?: string;
}) {
  const t = useT();
  const [media, setMedia] = useState<PlatformManagedLessonMedia | null>(null);
  const [error, setError] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void loadPlatformManagedLessonMedia(admin ? 'admin' : 'instructor', courseId, lessonId, controller.signal)
      .then(value => { if (!controller.signal.aborted) setMedia(value); }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [admin, courseId, lessonId, revision]);
  const poster = media?.posterUrl && (!changedCoverId || media.posterMediaId === changedCoverId)
    ? platformMediaBrowserUrl(media.posterUrl) : undefined;
  const failedVideo = showVideo && (error || (media && !media.accessUrl));
  const failedCover = changedCoverId && (error || coverError || (media && !poster));
  const video = showVideo && !failedVideo && (!media ? <p>{t('正在加载课时预览…', 'Loading lesson preview…')}</p>
    : media.accessUrl && <div className="platform-content-review-video"><LessonVideoPlayer lessonId={lessonId}
      src={platformMediaBrowserUrl(media.accessUrl)} poster={poster} mimeType={media.mimeType ?? undefined}
      onError={() => setError(true)} /></div>);
  return <>
    {(failedVideo || failedCover) && <div className="platform-review-preview-error" role="alert">
      {failedVideo ? t('无法加载视频预览。', 'Could not load the video preview.') : t('无法加载封面预览。', 'Could not load the cover preview.')}
      <button className="platform-text-button" type="button" onClick={() => {
        setMedia(null);
        setError(false);
        setCoverError(false);
        setRevision(value => value + 1);
      }}>{t('重新加载', 'Reload')}</button>
    </div>}
    {videoFirst && video}
    {changedCoverId && !failedCover && <div className="platform-content-review-field">
      <h4>{t('本次提交的封面', 'Submitted cover')}</h4>
      {!media ? <p>{t('正在加载封面预览…', 'Loading cover preview…')}</p>
          : <img className="platform-content-review-cover" src={poster} alt={t('本次提交的课时封面', 'Submitted lesson cover')}
            onError={() => setCoverError(true)} />}
    </div>}
    {!videoFirst && video}
  </>;
}

export function PlatformContentReview({ entity, courseId, lesson = false, quiz = false, admin, busy, runAction, preview = false, inline = false, hideHeading = false, approvalBlocked, feedbackDrafts, awaitingParent = false, remainingReviews = 0 }: {
  remainingReviews?: number;
  entity?: PlatformEntity; courseId: string; lesson?: boolean; quiz?: boolean; admin: boolean; busy: string | null; runAction: RunAction; preview?: boolean; inline?: boolean; hideHeading?: boolean; approvalBlocked?: ReactNode; feedbackDrafts?: Map<string, string>; awaitingParent?: boolean;
}) {
  const t = useT();
  const reviewId = entity?.data?.reviewId;
  const savedNote = typeof reviewId === 'string' ? feedbackDrafts?.get(reviewId) : undefined;
  const [note, setNote] = useState(savedNote ?? '');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [feedbackRequired, setFeedbackRequired] = useState(false);
  const [requestingChanges, setRequestingChanges] = useState(Boolean(savedNote));
  const feedbackId = useId();
  const blockedId = useId();
  const noteHelpId = useId();
  const noteInput = useRef<HTMLTextAreaElement>(null);
  const requestChangesButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (requestingChanges) noteInput.current?.focus();
  }, [requestingChanges]);
  const data = entity?.data;
  if (!entity || !data) return null;
  const pending = data.reviewStatus === 'pending' && typeof reviewId === 'string';
  const rejected = data.reviewStatus === 'rejected' && typeof reviewId === 'string';
  if (!pending && !rejected && !preview && !inline) return null;
  const before = admin ? commerceRecord(data.reviewBase) : {};
  const compare = Object.keys(before).length > 0;
  const candidate: Record<string, unknown> = { ...data, ...commerceRecord(data.reviewMetadata), status: data.reviewTargetStatus ?? entity.status };
  const hasVideo = lesson && platformLessonHasVideo(candidate) === true;
  const presentation = commerceRecord(candidate.presentation);
  const previousPresentation = commerceRecord(before.presentation);
  const displayText = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  const localized = (zh: string, en: string) => t(zh || en, en || zh);
  const titleZh = displayText(candidate.titleZh);
  const titleEn = displayText(candidate.titleEn);
  const subject = localized(titleZh, titleEn) || entity.title;
  const body = (value: unknown) => {
    if (typeof value === 'string') return value.trim();
    const fields = commerceRecord(value);
    return displayText(fields.markdown ?? fields.text ?? fields.content);
  };
  const visibility = (value: unknown) => value === 'unlisted' ? t('不公开列出', 'Unlisted') : value === 'published' ? t('公开发布', 'Public') : '';
  const enrollment = (row: Record<string, unknown>) => {
    switch (row.enrollmentMode) {
      case 'free': return t('免费', 'Free');
      case 'purchase': return row.baseAmountMinor == null ? t('付费', 'Paid') : commerceMoney(row.baseAmountMinor, row.currency);
      case 'invite': return t('兑换码', 'Redemption code');
      case 'admin_grant': return t('管理员授予', 'Administrator grant');
      default: return '';
    }
  };
  const accessLabel = (value: unknown) => {
    const label = LESSON_ACCESS_OPTIONS.find(option => option.value === value)?.label;
    return label ? t(label.zh, label.en) : '';
  };
  const price = (row: Record<string, unknown>) => row.enrollmentMode === 'purchase' && row.memberAmountMinor != null
    ? commerceMoney(row.memberAmountMinor, row.currency) : '';
  const courseOverview = inline && !lesson && !quiz;
  const courseBrief: ReactNode[] = [];
  const details: ReactNode[] = [];
  const changes: ReactNode[] = [];
  const essential: ReactNode[] = [];

  const field = (label: string, next: string, previous = '', kind: 'text' | 'multiline' | 'markdown' | 'cover' = 'text', important = false, overview = false) => {
    if (!next && !previous) return;
    const changed = compare && next !== previous;
    const display = (value: string) => {
      if (!value) return <span>{t('无', 'None')}</span>;
      if (kind === 'markdown') return <div className="platform-prose platform-content-review-copy"><PlatformLessonMarkdown body={value} courseId={courseId} /></div>;
      if (kind === 'cover' && /^(https?:\/\/|\/[^/])/i.test(value)) return <img className="platform-content-review-cover" src={value} alt={label} />;
      return <span className="platform-content-review-copy">{value}</span>;
    };
    const fields = admin && changed ? changes
      : admin && compare && !lesson && !quiz ? details
        : overview ? courseBrief : important ? essential : details;
    fields.push(<div key={label} className="platform-content-review-field"
      data-wide={!overview && (kind === 'markdown' || kind === 'multiline') || undefined}
      data-course-cover={overview && kind === 'cover' || undefined}>
      <h4>{label}</h4>
      {changed ? <div className="platform-content-review-comparison">
        <div><strong>{t('已发布', 'Live')}</strong>{display(previous)}</div>
        <div><strong>{!next ? t('本次移除', 'Removed') : !previous ? t('本次新增', 'Added') : t('本次提交', 'Submitted')}</strong>{display(next)}</div>
      </div> : display(next)}
    </div>);
  };

  const previousTitle = localized(displayText(before.titleZh), displayText(before.titleEn));
  if (compare && previousTitle !== subject) field(t('标题', 'Title'), subject, previousTitle, 'text', true);

  if (quiz) {
    const questions = (row: Record<string, unknown>) => Array.isArray(row.questions) ? row.questions.map(commerceRecord) : [];
    const questionText = (question: Record<string, unknown> | undefined) => {
      if (!question) return '';
      const choices = Array.isArray(question.choices) ? question.choices : [];
      const answer = Array.isArray(question.answerKey) ? question.answerKey : [question.answerKey];
      const answerText = answer.map(value => typeof value === 'boolean' ? (value ? t('正确', 'True') : t('错误', 'False'))
        : typeof value === 'number' && choices.length ? String(choices[value] ?? value + 1) : String(value ?? '')).join(', ');
      return [
        localized(displayText(question.promptZh), displayText(question.promptEn)),
        ...choices.map((choice, index) => `${index + 1}. ${String(choice)}`),
        answerText && t(`答案：${answerText}`, `Answer: ${answerText}`),
        displayText(question.explanation),
        question.points == null ? '' : t(`分值：${question.points}`, `Points: ${question.points}`),
      ].filter(Boolean).join('\n');
    };
    const next = questions(candidate);
    const previous = questions(before);
    const score = (value: unknown) => value == null ? '' : `${Number(value) / 100}%`;
    field(t('及格分', 'Passing score'), score(candidate.passingScoreBps), score(before.passingScoreBps), 'text', true);
    const attempts = (value: unknown) => value == null ? t('不限', 'Unlimited') : String(value);
    field(t('作答次数上限', 'Attempt limit'), attempts(candidate.maxAttempts), compare ? attempts(before.maxAttempts) : '');
    for (let index = 0; index < Math.max(next.length, previous.length); index++) {
      field(t(`第 ${index + 1} 题`, `Question ${index + 1}`), questionText(next[index]), questionText(previous[index]));
    }
  } else if (lesson) {
    const noteZh = body(candidate.bodyZh);
    const noteEn = body(candidate.bodyEn);
    const oldZh = body(before.bodyZh);
    const oldEn = body(before.bodyEn);
    field(t('观看权限', 'Viewing access'), accessLabel(candidate.accessScope), accessLabel(before.accessScope), 'text', true);
    const taskGoals = (row: Record<string, unknown>) => platformLessonTasks(row)
      .map((task, index) => `${index + 1}. ${platformTaskGoal(task, t('zh', 'en') === 'zh')}`).join('\n');
    field(t('计时作业', 'Timed assignments'), taskGoals(candidate), taskGoals(before), 'multiline', true);
    const mainNotes = localized(noteZh, noteEn);
    const oldNotes = localized(oldZh, oldEn);
    field(hasVideo ? t('讲义', 'Lesson notes') : t('课时内容', 'Lesson content'), mainNotes, oldNotes, 'markdown', inline || !hasVideo);
    const chapters = (value: unknown) => (normalizePlatformLessonVideoChapters(value) ?? [])
      .map(chapter => `${learningTime(chapter.startSeconds)}  ${localized(chapter.titleZh, chapter.titleEn)}`).join('\n');
    field(t('视频章节', 'Video chapters'), chapters(candidate.videoChapters), chapters(before.videoChapters));
  } else {
    field(t('发布方式', 'Publication'), visibility(candidate.status), visibility(before.status), 'text', true);
    field(t('报名与定价', 'Enrollment and pricing'), enrollment(candidate), enrollment(before), 'text', true);
    field(t('权益价格', 'Entitlement price'), price(candidate), price(before), 'text', Boolean(price(candidate) || price(before)));
    const overview = courseSummary(candidate, t('zh', 'en'));
    const previousOverview = courseSummary(before, t('zh', 'en'));
    const excerpt = (value: string) => value.length <= 220 ? value : value.slice(0, 220).trimEnd() + '…';
    field(t('课程封面', 'Course cover'), displayText(presentation.coverUrl || presentation.mobileCoverUrl),
      displayText(previousPresentation.coverUrl || previousPresentation.mobileCoverUrl), 'cover', true, courseOverview);
    field(t('课程摘要', 'Course summary'), inline ? overview : excerpt(overview), inline ? previousOverview : excerpt(previousOverview),
      'multiline', true, courseOverview);
    if (!inline && (overview.length > 220 || previousOverview.length > 220)) {
      field(t('完整摘要', 'Full summary'), overview, previousOverview);
    }
    if (admin) {
      const next = courseCatalogDetails({ ...entity, data: candidate });
      const previous = courseCatalogDetails({ ...entity, data: before });
      const puzzles = (row: typeof next) => [...new Set(row.puzzles.map(id => eventDisplayName(id, t('zh', 'en') === 'zh')))].join(', ');
      const topics = (row: typeof next) => row.topics.map(topic => t(COURSE_TOPICS[topic].zh, COURSE_TOPICS[topic].en)).join(', ');
      const difficulty = (row: typeof next) => {
        const tag = COURSE_LEVEL_TAGS.find(level => row.tags.includes(level));
        return tag ? t(COURSE_LEVELS[tag].zh, COURSE_LEVELS[tag].en) : '';
      };
      field(t('项目', 'Puzzles'), puzzles(next), puzzles(previous), 'text', true);
      field(t('学习方向', 'Learning topics'), topics(next), topics(previous), 'text', true);
      field(t('难度标签', 'Difficulty tag'), difficulty(next), difficulty(previous), 'text', true);
    }
    if (!inline || admin) {
      const outline = (row: Record<string, unknown>) => Array.isArray(row.outline)
        ? row.outline.map(commerceRecord).map(item => [displayText(item.label), displayText(item.topic)].filter(Boolean).join(' ')).join('\n') : '';
      field(t('课程大纲', 'Course outline'), outline(presentation), outline(previousPresentation));
      field(t('适合人群', 'Audience'), localized(displayText(presentation.levelZh || presentation.level), displayText(presentation.levelEn || presentation.level)),
        localized(displayText(previousPresentation.levelZh || previousPresentation.level), displayText(previousPresentation.levelEn || previousPresentation.level)));
      field(t('课程形式', 'Format'), displayText(presentation.format), displayText(previousPresentation.format));
      const highlights = (row: Record<string, unknown>) => Array.isArray(row.highlights) ? row.highlights.map(displayText).filter(Boolean).join('\n') : '';
      field(t('课程亮点', 'Highlights'), highlights(presentation), highlights(previousPresentation));
    }
  }

  const coverId = displayText(candidate.coverMediaId);
  const videoChanged = lesson && compare && displayText(candidate.mediaId) !== displayText(before.mediaId);
  const coverChanged = lesson && compare && coverId !== displayText(before.coverMediaId);
  const changedCoverId = coverChanged ? coverId : '';
  const videoFirst = !compare || (videoChanged && hasVideo);
  const lessonPreview = lesson && (hasVideo || changedCoverId) ? <LessonPreview
    key={String(reviewId ?? candidate.mediaId ?? changedCoverId)} courseId={courseId} lessonId={entity.id}
    admin={admin} showVideo={hasVideo} videoFirst={videoFirst} changedCoverId={changedCoverId || undefined} /> : null;
  const contents = <>
    {videoFirst && lessonPreview}
    {videoChanged && <p className="platform-review-byline">
      {candidate.mediaId ? t('本次提交更新了视频。', 'This submission changes the video.') : t('本次提交移除了视频。', 'This submission removes the video.')}
    </p>}
    {coverChanged && !changedCoverId && <p className="platform-review-byline">{t('本次提交移除了封面。', 'This submission removes the cover.')}</p>}
    {changes.length > 0 && <div className="platform-content-review-essential platform-review-changes">
      <h3>{t('版本对比', 'Version comparison')}</h3>
      {changes}
    </div>}
    {!videoFirst && lessonPreview}
    {courseBrief.length > 0 && <div className="platform-review-course-brief">{courseBrief}</div>}
    {essential.length > 0 && <div className="platform-content-review-essential">{essential}</div>}
    {admin && quiz && details.length > 0 && <div className="platform-content-review-details">{details}</div>}
    {!(admin && quiz) && details.length > 0 && <details className="platform-review-disclosure" open={admin && compare && !lesson && changes.length === 0 ? true : undefined}>
      <MoreToggle as="summary">{quiz ? t('查看题目与答案', 'View questions and answers')
        : changes.length > 0 ? t('查看其余资料', 'View remaining details') : t('查看完整资料', 'View full details')}</MoreToggle>
      <div className="platform-content-review-details">{details}</div>
    </details>}
  </>;

  if (!pending && !rejected && preview && hasVideo) return <div className="platform-content-review">{contents}</div>;
  if (!pending && !rejected && !inline) return <details className="platform-content-review" onToggle={event => setPreviewOpen(event.currentTarget.open)}>
    <MoreToggle as="summary">{lesson ? t('预览课时', 'Preview lesson') : t('预览课程页', 'Preview course page')}</MoreToggle>
    {previewOpen && (lesson ? contents : <PlatformCourseDetail preview
      course={{ ...entity, data: candidate, summary: courseSummary(candidate, t('zh', 'en')) }}
      lessons={Array.isArray(data.lessons) ? data.lessons.map(commerceRecord).filter(row => row.status !== 'archived') : []} />)}
  </details>;

  const reject = () => {
    if (note.trim()) {
      void runAction('decide-content-review', courseId, { reviewId, decision: 'rejected', note: note.trim() });
    } else {
      setFeedbackRequired(true);
      noteInput.current?.focus();
    }
  };
  const submittedAt = typeof data.reviewSubmittedAt === 'string' && Number.isFinite(Date.parse(data.reviewSubmittedAt))
    ? new Date(data.reviewSubmittedAt) : null;
  const objectLabel = quiz ? t('测验', 'quiz') : lesson ? t('课时', 'lesson') : t('课程', 'course');
  const submitting = busy === `decide-content-review:${courseId}`;
  const decision = admin ? <div className="platform-review-decision" aria-busy={submitting}>
    {remainingReviews > 0 && <p className="platform-review-scope">
      {t(`仅处理当前项，另有 ${remainingReviews} 项需单独审核。`,
        remainingReviews === 1 ? 'One other submission needs a separate decision.'
          : `${remainingReviews} other submissions need separate decisions.`)}
    </p>}
    {requestingChanges ? <>
      <label className="platform-review-note">
        <span>{t('退回原因', 'Reason for requesting changes')}</span>
        <textarea ref={noteInput} className="platform-field-control platform-field-textarea platform-review-note-input" rows={3} maxLength={4000}
          required disabled={Boolean(busy)} aria-invalid={feedbackRequired || undefined} aria-describedby={feedbackRequired ? feedbackId : noteHelpId}
          placeholder={t('指出具体位置，说明原因和修改建议。', 'Identify the issue, explain why it matters and suggest a change.')}
          value={note} onChange={event => {
            setNote(event.target.value);
            if (typeof reviewId === 'string') feedbackDrafts?.set(reviewId, event.target.value);
            setFeedbackRequired(false);
          }} />
      </label>
      <div className="platform-review-note-meta">
        {feedbackRequired ? <p id={feedbackId} className="platform-form-error" role="alert">{t('请填写需要修改的内容。', 'Describe the changes that are needed.')}</p>
          : <p id={noteHelpId}>{t('确认退回后，讲师会看到这条意见。', 'The instructor will see this feedback when you confirm.')}</p>}
        <span>{note.length} / 4000</span>
      </div>
      <div className="platform-write-actions platform-form-actions">
        <button type="button" className="platform-button" disabled={Boolean(busy)} onClick={() => {
          if (typeof reviewId === 'string') feedbackDrafts?.delete(reviewId);
          setNote('');
          setRequestingChanges(false);
          setFeedbackRequired(false);
          requestAnimationFrame(() => requestChangesButton.current?.focus());
        }}>{t('取消', 'Cancel')}</button>
        <button type="button" className="platform-button platform-button-primary" disabled={Boolean(busy)} onClick={reject}>
          {submitting ? t('正在退回…', 'Returning…') : t(`确认退回${objectLabel}`, `Confirm ${objectLabel} return`)}
        </button>
      </div>
    </> : <div className="platform-write-actions platform-form-actions">
      <button ref={requestChangesButton} type="button" className="platform-button" disabled={Boolean(busy)}
        onClick={() => setRequestingChanges(true)}><NotebookPen aria-hidden />{t(`退回${objectLabel}修改`, `Request ${objectLabel} changes`)}</button>
      <button type="button" className="platform-button platform-button-primary" disabled={Boolean(busy) || Boolean(approvalBlocked)}
        aria-describedby={approvalBlocked ? blockedId : undefined}
        onClick={() => void runAction('decide-content-review', courseId, { reviewId, decision: 'approved', note: '' })}>
        <Check aria-hidden />
        {submitting ? t('正在提交…', 'Approving…') : awaitingParent ? t(`通过${objectLabel}审核`, `Approve ${objectLabel}`)
          : t(`通过并发布${objectLabel}`, `Approve and publish ${objectLabel}`)}
      </button>
    </div>}
  </div> : <ActionButton action="withdraw-content-review" resourceId={courseId} payload={{ reviewId }}
    label={text('撤回审核以重新编辑', 'Withdraw review to edit')} confirm={text('确定撤回这次审核？', 'Withdraw this submission?')} secondary busy={busy} runAction={runAction} />;

  return <section id={lesson || quiz ? undefined : 'course-publication-review'} className={`platform-content-review${courseOverview ? ' platform-course-review-overview' : ''}`}
    aria-label={inline && lesson ? t('课时审核内容', 'Lesson review content') : undefined}>
    {!hideHeading && <header className="platform-review-heading">
      <div>
        {courseOverview ? <h2>{t('课程资料', 'Course details')}</h2> : <>
          <h3>{quiz ? t('测验发布审核', 'Quiz publication review')
            : lesson ? (pending ? t('课时发布审核', 'Lesson publication review') : t('课时预览', 'Lesson preview'))
            : pending ? t('课程发布审核', 'Course publication review') : t('课程资料', 'Course details')}</h3>
          {(admin || lesson || quiz) && <p className="platform-review-subject">{subject}</p>}
        </>}
      </div>
      <ContentReviewBadge entity={entity} />
    </header>}
    {admin && pending && (typeof data.reviewSubmittedBy === 'string' || submittedAt) && <p className="platform-review-byline">
      {typeof data.reviewSubmittedBy === 'string' && <span>{t(`提交人 ${data.reviewSubmittedBy}`, `Submitted by ${data.reviewSubmittedBy}`)}</span>}
      {submittedAt && <time dateTime={submittedAt.toISOString()}>{toLocalIsoDate(submittedAt)}</time>}
    </p>}
    {admin && pending && approvalBlocked && <div id={blockedId} className="platform-review-blocked platform-review-impact">{approvalBlocked}</div>}
    {typeof data.reviewNote === 'string' && data.reviewNote && <p className="platform-content-review-copy platform-review-feedback">
      <strong>{t('审核意见', 'Review feedback')}</strong>{'\n'}{data.reviewNote}
    </p>}
    {(pending || inline || (rejected && preview && hasVideo)) && contents}
    {pending && decision}
  </section>;
}

export function reviewEditableEntity(entity: PlatformEntity | undefined): PlatformEntity | undefined {
  if (!entity || !entity.data?.reviewMetadata || !['draft', 'rejected', 'withdrawn'].includes(String(entity.data.reviewStatus))) return entity;
  const status = entity.data.reviewStatus === 'draft' ? 'draft' : entity.data.reviewTargetStatus ?? entity.status;
  return { ...entity, data: { ...entity.data, ...commerceRecord(entity.data.reviewMetadata), status } };
}
