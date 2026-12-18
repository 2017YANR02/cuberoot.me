'use client';

import { useEffect, useState } from 'react';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import { T, tr } from '@/i18n/tr';
import type { CourseRenderers } from '../components/course-template/CourseExtras';
import styles from './cross-practice.module.css';

// Both stickers of an edge share one answer, even when viewed from opposite sides.
const edges = [
  { stickers: ['U5', 'R1'], name: { zh: '白红', en: 'Red' } },
  { stickers: ['U7', 'F1'], name: { zh: '白绿', en: 'Green' } },
  { stickers: ['U3', 'L1'], name: { zh: '白橙', en: 'Orange' } },
  { stickers: ['U1', 'B1'], name: { zh: '白蓝', en: 'Blue' } },
];

function randomPosition() {
  const axes = ['RL', 'UD', 'FB'];
  const pick = <T,>(options: T[]) => options[Math.floor(Math.random() * options.length)];
  let previous = '';
  const turns = Array.from({ length: 20 }, () => {
    previous = pick(axes.filter(axis => axis !== previous));
    return pick([...previous]) + pick(['', "'", '2']);
  });
  return ['z2', ...turns].join(' ');
}

function FindWhiteEdges({ language }: { language: 'zh' | 'en' }) {
  const [setup, setSetup] = useState('');
  const [found, setFound] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'again' | 'miss' | null>(null);
  const complete = found.length === edges.length;

  function restart() {
    setFound([]);
    setFeedback(null);
    setSetup(randomPosition());
  }
  useEffect(() => { restart(); }, []);

  function select(stickerId?: string) {
    if (complete) return;
    const index = edges.findIndex(edge => stickerId && edge.stickers.includes(stickerId));
    if (index < 0) return setFeedback('miss');
    if (found.includes(index)) return setFeedback('again');
    setFeedback(null);
    setFound(current => current.includes(index) ? current : [...current, index]);
  }

  return <div className={styles.exercise}>
    <div className={styles.board} role="group" aria-label={tr({ zh: '拖动观察，点选白棱', en: 'Drag to look around and tap white edges' }, language)}>
      {setup && <AlgPlayer key={setup} engine="sim" puzzle="3x3" alg="" set="" setup={setup}
        interactionMode="view" controlMode="none" fillPane hideResetView
        highlightedStickers={found.flatMap(i => edges[i].stickers)}
        onCubeletTap={({ stickerId }) => select(stickerId)} />}
    </div>
    <div className={styles.answers}>
      <div role="status">
        <strong>{complete ? <T zh="四条白棱都找到了！" en="You found all four!" /> :
          <><T zh="已找到" en="Found" /> {found.length} / 4</>}</strong>
        <div className={styles.found}>
          {feedback === 'miss' ? <T zh="白棱有两种颜色，其中一种是白色" en="Find white plus one color" />
            : feedback === 'again' ? <T zh="这条找过了，换一条试试" en="Already found. Try another edge" />
              : found.map(i => <span key={i}>{tr(edges[i].name, language)}</span>)}
        </div>
      </div>
      <button className={styles.restart} type="button" onClick={restart}><T zh="换个打乱" en="New scramble" /></button>
    </div>
  </div>;
}

export const crossRenderers: CourseRenderers = {
  'find-white-edges': FindWhiteEdges,
  'grip-reminder': () => <span className={styles.reminder} hidden />,
};
