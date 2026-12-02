import { useId, type ReactNode } from 'react';

export default function FlowchartLines({ viewBox, children }: {
  viewBox: string;
  children: (arrow: string) => ReactNode;
}) {
  const arrowId = useId().replace(/:/g, '');
  return <svg viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true" className="two-lbl-flow-lines">
    <defs>
      <marker id={arrowId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0 0 L8 4 L0 8 Z" fill="currentColor" />
      </marker>
    </defs>
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {children(`url(#${arrowId})`)}
    </g>
  </svg>;
}
