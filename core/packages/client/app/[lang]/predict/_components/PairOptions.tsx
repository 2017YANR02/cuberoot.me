import { useMemo } from 'react';
import { Check, X } from '@app-foundation/icons/lucide';
import { VisualCube } from '@/components/VisualCube';
import { tr } from '@/i18n/tr';
import { CUBE_COLOR_NAMES, type CubeFace } from '@/lib/cube-colors';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { useStageDimming, displayStageMask } from '@/lib/sim-stage-dimming';
import { stageStickerColors } from '@/lib/sim-stage-thumbnail';
import { stickers, type PairQuiz } from '../_lib/pair-quiz';

const letters = ['A', 'B', 'C', 'D'];

function result(quiz: PairQuiz, selected: number) {
  if (selected === quiz.correct) return tr({ zh: '答对了', en: 'Correct' });
  const choice = quiz.options[selected];
  const answer = quiz.options[quiz.correct];
  const errors = (['corner', 'edge'] as const).flatMap(kind => {
    const actual = answer[kind];
    if (actual.every((v, i) => v === choice[kind][i])) return [];
    if (actual.includes(choice[kind][0])) {
      return kind === 'corner' ? tr({ zh: '角块的色向', en: 'corner orientation' }) : tr({ zh: '棱块的色向', en: 'edge orientation' });
    }
    return kind === 'corner' ? tr({ zh: '角块位置', en: 'corner position' }) : tr({ zh: '棱块位置', en: 'edge position' });
  });
  const label = letters[quiz.correct];
  return tr({ zh: `答案是 ${label}，留意${errors.join('和')}`, en: `Answer ${label}. Check ${errors.join(' and ')}.` });
}

export default function PairOptions({ quiz, orientation, selected, onSelect }: {
  quiz: PairQuiz;
  orientation: string;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  const dim = useStageDimming();
  const colors = useMemo(() => orientedCubeFaceColors(orientation), [orientation]);
  const options = useMemo(() => {
    const base = stageStickerColors(3, displayStageMask(quiz.baseMask, dim), colors);
    return quiz.options.map(pair => {
      const painted = [...base];
      stickers(pair).forEach((index, k) => { painted[index] = colors[quiz.colors[k]]; });
      return painted;
    });
  }, [quiz, colors, dim]);
  const slot = (name: string) => (
    <b className="predict-slot">
      {[...name].map(face => <i aria-hidden="true" key={face} style={{ background: colors[face as CubeFace] }} />)}
      {name}
    </b>
  );
  return (
    <div className="predict-prompt predict-pairs">
      <p>{tr({ zh: '做完', en: 'After solving' })} {slot(quiz.first)}
        {tr({ zh: '后，', en: 'where will' })} {slot(quiz.target)}
        {tr({ zh: '是哪一种？', en: 'be?' })}</p>
      <div className="predict-options">
        {options.map((painted, i) => {
          const description = stickers(quiz.options[i]).map((index, k) => {
            const color = tr(CUBE_COLOR_NAMES[quiz.colors[k]]);
            return color + ' ' + 'URFDLB'[Math.floor(index / 9)] + (index % 9 + 1);
          }).join(', ');
          const correct = selected !== null && i === quiz.correct;
          const wrong = !correct && selected === i;
          return (
            <button key={i} type="button" disabled={selected !== null} aria-pressed={selected === i}
              className={correct ? 'predict-option is-correct' : wrong ? 'predict-option is-wrong' : 'predict-option'}
              onClick={() => onSelect(i)}>
              <span>{letters[i]}{correct && <Check size={18} />}{wrong && <X size={18} />}</span>
              <VisualCube local loading="lazy" view="iso" stickerColors={painted} size={126} alt={description} />
            </button>
          );
        })}
      </div>
      <div role="status" className={selected === quiz.correct ? 'predict-done' : undefined}>
        {selected === null ? tr({ zh: '跟踪描边的角块和棱块', en: 'Track the outlined corner and edge' }) : result(quiz, selected)}
      </div>
    </div>
  );
}
