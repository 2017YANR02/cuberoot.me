import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, ClipboardList, Play, Target, Timer } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { loadPlatformLessonMedia, platformMediaBrowserUrl } from '@/lib/platform-gateway';
import type { TodayTask } from '@/lib/platform-today';

function TodayTaskRow({ task, onToggle, current, preview }: { task: TodayTask; onToggle(id: string): void; current: boolean; preview: boolean }) {
  const t = useT();
  const [poster, setPoster] = useState<string>();
  const lessonId = task.thumbnail?.lessonId;
  useEffect(() => {
    if (!lessonId) return;
    const controller = new AbortController();
    void loadPlatformLessonMedia(lessonId, controller.signal).then(media => {
      if (!controller.signal.aborted && media.posterUrl) setPoster(platformMediaBrowserUrl(media.posterUrl));
    }).catch(() => {});
    return () => controller.abort();
  }, [lessonId]);
  const kind = task.kind === 'lesson' ? t('上课', 'Lesson') : task.kind === 'practice' ? t('练习', 'Practice')
    : task.kind === 'assessment' ? t('检验', 'Check') : t('作业', 'Homework');
  const Icon = task.kind === 'lesson' ? Play : task.kind === 'practice' ? Target : task.kind === 'assessment' ? Timer : ClipboardList;
  const title = typeof task.title === 'string' ? task.title : t(task.title.zh, task.title.en);
  const meta = typeof task.meta === 'string' ? task.meta : task.meta && t(task.meta.zh, task.meta.en);
  const action = task.kind === 'lesson' ? task.done ? t('再看一次', 'Watch again') : t('去上课', 'Open lesson')
    : task.kind === 'assessment' ? task.done ? t('再测一次', 'Test again') : t('去测试', 'Take test')
    : task.kind === 'practice' ? t('去练', 'Practise') : t('查看', 'Open');
  const readOnly = preview || task.completion === 'auto';
  const condition = preview ? t('预览中的任务不可勾选', 'Tasks are read-only in preview')
    : task.kind === 'lesson' ? t('看完本课后自动完成', 'Completes after watching the lesson') : t('测完五把后自动完成', 'Completes after five timed solves');
  return <li className="study-task" data-current={current || undefined} data-done={task.done || undefined}>
    <Tooltip content={condition} disabled={!readOnly}>{tip => <button {...tip} type="button" className="study-task-check"
      aria-pressed={task.done} aria-disabled={readOnly || undefined} aria-label={title}
      onClick={() => { if (!readOnly) onToggle(task.id); }}>
      <span>{task.done && <Check size={12} aria-hidden />}</span>
    </button>}</Tooltip>
    <span className="study-task-thumb">
      <Icon size={19} aria-hidden />
      {poster && <Image src={poster} alt="" fill sizes="56px" unoptimized onError={() => setPoster(undefined)} />}
      {task.progressBps !== undefined && <progress value={task.progressBps} max={10000} aria-label={t('课时进度', 'Lesson progress')} />}
    </span>
    <span className="study-task-copy"><span><small>{kind}</small> <strong>{title}</strong></span>{meta && <small>{meta}</small>}</span>
    {preview ? <span /> : <AppLink className={current ? 'platform-button platform-button-primary' : 'platform-home-secondary'} href={task.href}>{action}<ArrowRight size={15} aria-hidden /></AppLink>}
  </li>;
}

export function TodayTraining({ tasks, loading, preview, source, minutes, failed, trialOnly, status, onToggle, onClearPreview }: {
  tasks: TodayTask[]; loading: boolean; preview?: string; source: string; minutes: string; failed: boolean; trialOnly: boolean;
  status?: string; onToggle(id: string): void; onClearPreview(): void;
}) {
  const t = useT();
  const first = tasks.find(task => !task.done);
  return <section className="study-training" aria-labelledby="study-training-title" aria-busy={loading || undefined}>
    {preview && <div className="study-preview" role="status">
      {t(`正在预览「${preview}」· 不会改变你的阶段`, `Previewing ${preview}. Your stage stays the same.`)}
      <button type="button" className="platform-home-secondary" onClick={onClearPreview}>{t('回到我的阶段', 'Back to my stage')}</button>
    </div>}
    <div className="study-heading">
      <h2 id="study-training-title">{t('今日训练', "Today's training")}</h2>
      {!preview && !loading && (first
        ? <AppLink className="platform-button platform-button-primary" href={first.href}>{t('开始', 'Start')}<ArrowRight aria-hidden /></AppLink>
        : <button type="button" className="platform-button" disabled>{t('今日已完成', 'Done for today')}<Check size={16} aria-hidden /></button>)}
    </div>
    {!loading && <p className="study-source">{source} · {t(`建议 ${minutes} 分钟`, `About ${minutes} min`)}</p>}
    {failed && <p className="study-source" role="status">{t('学习进度暂时无法读取，先按阶段安排', 'Your learning progress is temporarily unavailable. Here is a plan for your stage.')}</p>}
    <ol className="study-task-list">
      {loading ? Array.from({ length: 3 }, (_, index) => <li className="study-task" key={index}><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></li>)
        : tasks.map(task => <TodayTaskRow key={task.id} task={task} onToggle={onToggle} current={!preview && first?.id === task.id} preview={Boolean(preview)} />)}
    </ol>
    {status && !preview && <p className="study-source" role="status">{status}</p>}
    {trialOnly && !preview && <AppLink className="platform-home-secondary" href="/platform/account/invites">{t('有兑换码？解锁完整课程', 'Have a code? Unlock the full course')}</AppLink>}
  </section>;
}
