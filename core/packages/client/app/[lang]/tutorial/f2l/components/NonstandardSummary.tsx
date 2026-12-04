import { Fragment, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { VisualCube } from '@/components/VisualCube';
import { tr } from '@/i18n/tr';
import type { NonstandardSummaryCube, NonstandardSummaryRow } from '../data/nonstandard-intro';
import type { LocalizedText } from '../data/chapters';
import { f2lDiagramFacelets } from '../lib/cube-preview';

function SummaryCube({ cube, facelets }: { cube: NonstandardSummaryCube; facelets: string }) {
  return <figure>
    <VisualCube local view="iso" size={104} faceletColors={facelets} alt={tr(cube.alt ?? cube.label)} />
    <figcaption>{tr(cube.label)}{cube.note && <small>{tr(cube.note)}</small>}</figcaption>
  </figure>;
}

export default function NonstandardSummary({ rows, orientation, caption }: {
  rows: readonly NonstandardSummaryRow[]; orientation: string; caption: LocalizedText;
}) {
  const diagrams = useMemo(() => rows.map(row =>
    [row.start, ...row.steps.map(step => step.result)].map(cube => f2lDiagramFacelets(cube.setup, orientation))), [rows, orientation]);
  return <div className="f2l-treatment-summary" role="group" aria-label={tr({ zh: '转化路径总结', en: 'Transformation paths: summary' })}>
    <div className="f2l-treatment-paths">{rows.map((row, rowIndex) => (
      <div className="f2l-treatment-path" data-step-count={row.steps.length} key={row.steps[0].result.label.en + row.start.label.en}>
        <SummaryCube cube={row.start} facelets={diagrams[rowIndex][0]} />
        {row.steps.map((step, stepIndex) => <Fragment key={step.action.en}>
          <div className="f2l-treatment-link" data-adjustment={step.adjustment ? true : undefined}>
            {step.adjustment && <strong>{tr(step.adjustment)}</strong>}
            <ArrowRight aria-hidden="true" /><span>{tr(step.action)}</span>
          </div>
          <SummaryCube cube={step.result} facelets={diagrams[rowIndex][stepIndex + 1]} />
        </Fragment>)}
      </div>
    ))}</div>
    <p>{tr(caption)}</p>
  </div>;
}
