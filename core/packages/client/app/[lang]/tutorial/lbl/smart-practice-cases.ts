import { activeChapters, practiceExampleOrder } from './curriculum';
import type { LblExample } from './content';

export type SmartPracticeCase = number | 'white-edge';
type CaseEntry = { id: SmartPracticeCase; value: string; example: LblExample };

export function smartPracticeCases(stage: string): CaseEntry[] {
  if (stage === 'daisy') return [];
  const chapter = activeChapters.find(chapter => chapter.id === stage);
  if (!chapter) return [];
  const order = practiceExampleOrder(chapter);
  return chapter.lessons.flatMap<CaseEntry>(lesson => {
    if (lesson.id === 'white-edge' && lesson.example) {
      return [{ id: 'white-edge' as const, value: 'white-edge', example: lesson.example }];
    }
    if (lesson.kind !== 'example') return [];
    return (lesson.practiceIndices ?? []).map(id => ({ id, value: String(order.indexOf(id) + 1), example: chapter.examples[id] }));
  });
}

export function drawSmartPracticeCase(stage: string, random = Math.random): CaseEntry | undefined {
  const cases = smartPracticeCases(stage);
  return cases.length > 1 ? cases[Math.floor(random() * cases.length)] : undefined;
}

export function smartPracticeHref(stage: string) {
  return `/tutorial/lbl/smart-practice?${new URLSearchParams({ step: stage })}`;
}
