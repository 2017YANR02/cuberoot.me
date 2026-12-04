import { notFound } from 'next/navigation';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';
import Practice from './Practice';
import { activeChapters, practiceExampleOrder } from './curriculum';

export default function PracticeRoute() {
  const [stepHints, setStepHints] = useState(false);
  const [route, setRoute] = useQueryStates({ view: parseAsString, step: parseAsString, case: parseAsString, section: parseAsString });
  const requested = Number(route.case ?? 1);
  if (Number.isNaN(requested)) notFound();

  const chapters = activeChapters.map(chapter => {
    const order = practiceExampleOrder(chapter);
    const extra = chapter.lessons.find(lesson => lesson.id === 'white-edge')?.example;
    return { chapter, order, extra, count: order.length + Number(Boolean(extra)) };
  }).filter(({ count }) => count > 0);
  const chapterIndex = Math.max(0, chapters.findIndex(({ chapter }) => chapter.id === route.step));
  const { chapter, order, extra, count } = chapters[chapterIndex];
  const position = Number.isInteger(requested) && requested >= 1 && requested <= count ? requested - 1 : 0;
  const moveChapter = (direction: number) => {
    const next = chapters[chapterIndex + direction];
    void setRoute({ step: next.chapter.id, case: String(direction > 0 ? 1 : next.count) });
  };
  const reviewLesson = () => {
    const whiteEdge = Boolean(extra) && position === 0;
    void setRoute({ view: null, step: chapter.id, case: whiteEdge ? null : String(position + 1),
      section: whiteEdge ? 'white-edge' : null }, { history: 'push' });
  };
  return <Practice key={`${chapter.id}/${position}`} step={chapter} exampleOrder={order}
    stepHints={stepHints} setStepHints={setStepHints}
    initialIndex={position} extraExample={extra}
    onIndexChange={index => void setRoute({ step: chapter.id, case: String(index + 1) })}
    onPreviousChapter={chapterIndex > 0 ? () => moveChapter(-1) : undefined}
    onNextChapter={chapterIndex < chapters.length - 1 ? () => moveChapter(1) : undefined}
    onClose={reviewLesson} />;
}
