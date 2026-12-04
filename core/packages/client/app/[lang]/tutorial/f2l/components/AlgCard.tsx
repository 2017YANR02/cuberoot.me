import type { ReactNode } from 'react';
import { Play } from '@app-foundation/icons/lucide';
import { AlgFormulaReadRow } from '@/components/AlgFormulaRow';
import { tr } from '@/i18n/tr';

export default function AlgCard({ name, alg, diagram, onOpen }: {
  name: string;
  alg: string;
  diagram: ReactNode;
  onOpen: () => void;
}) {
  return <li data-site-surface="panel">
    <button type="button" className="f2l-alg-card-preview" aria-haspopup="dialog" onClick={onOpen}>
      {diagram}
      <span>{name}</span>
    </button>
    <AlgFormulaReadRow selected actions={<button type="button" className="f2l-alg-card-play" aria-haspopup="dialog"
      aria-label={tr({ zh: '演示公式', en: 'Play algorithm' }) + ' ' + name} onClick={onOpen}>
      <Play size="1em" aria-hidden="true" />
    </button>}><code>{alg}</code></AlgFormulaReadRow>
  </li>;
}
