'use client';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SolutionView as SharedSolutionView, type SolutionViewProps } from '@cuberoot/timer-ui/recon/SolutionView';
import { useReconLineDiagrams } from './ReconLineDiagrams';
import Link from '@/components/ReconCaseLink';
import { tr } from '@/i18n/tr';
import { computeStm } from '@/lib/recon-stats';
import { reconPlaybackTokenPositions, syncReconPlayerCursorFromText, reconInspectionOrientations, reconWasteBrackets, showReconInspectionColors } from '@/lib/recon-alg-utils';

export default function SolutionView(props: SolutionViewProps) {
  const { t } = useTranslation();
  const { text, event, scramble = '', sourceText = text } = props;
  const normalized = useMemo(() => text.replace(/\r\n?/g, '\n'), [text]);
  const enabled = ['3x3', '333', 'oh', '333oh'].includes(event ?? '');
  const decorations = useReconLineDiagrams(scramble, sourceText, enabled);
  const inspectionColors = useMemo(() => new Map((showReconInspectionColors(event) ? reconInspectionOrientations(normalized) : [])
    .map(item => [item.line, item.colors])), [normalized, event]);
  const wasteBrackets = useMemo(() => props.autoWaste && enabled ? reconWasteBrackets(normalized, scramble) : undefined,
    [props.autoWaste, enabled, normalized, scramble]);
  return <SharedSolutionView {...props} tr={tr} decorations={decorations} inspectionColors={inspectionColors} wasteBrackets={wasteBrackets}
    countMoves={computeStm} playbackTokens={reconPlaybackTokenPositions} syncPlayer={syncReconPlayerCursorFromText}
    toggleLabel={t(props.crossNormalized ? 'recon.showOriginal' : 'recon.normalizeCross')}
    renderLink={(href, children) => <Link href={href} prefetch={false} className="recon-comment-link">{children}</Link>} />;
}
