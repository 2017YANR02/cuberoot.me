'use client';

import { useQueryState } from 'nuqs';
import EditableTutorial from '../components/course-template/EditableTutorial';
import { OpeningRightGrip } from '@/components/AlgPlayer/AlgSimPlayer';
import { crossRenderers } from './CrossPractice';
import { grip } from './linked-demos';
import { crossDocumentForStep } from './collection';

// Restrict hand playback to the two grip examples, including their previews.
function gripForExample(setup: string | undefined, alg: string) {
  const card = grip.diagrams?.find(item => item.setup === setup && item.explanation?.moves === alg);
  if (card?.id === 'technique-291') return 'up';
  if (card?.id === 'technique-293') return 'down';
}

export default function Page() {
  const [step] = useQueryState('step');
  const source = crossDocumentForStep(step);
  return <OpeningRightGrip.Provider value={gripForExample}>
    <EditableTutorial course="3x3-cross" source={source} renderers={crossRenderers} />
  </OpeningRightGrip.Provider>;
}
