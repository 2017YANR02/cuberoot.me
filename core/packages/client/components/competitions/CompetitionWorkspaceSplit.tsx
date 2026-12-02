'use client';

import { useId, useRef, type ReactNode } from 'react';
import { GripVertical } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';

export function CompetitionWorkspaceSplit({ kind, primary, secondary, label }: {
  kind: 'editor' | 'review';
  primary: ReactNode;
  secondary: ReactNode;
  label: string;
}) {
  const split = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const leftId = useId();
  return <div className="competition-workspace-split" data-split={kind} ref={split}>
    <div ref={left} id={leftId} className="competition-split-primary">{primary}</div>
    <ResizeDivider className="competition-split-divider" label={label} aria-controls={leftId}
      getSize={() => left.current?.getBoundingClientRect().width ?? 0}
      onResize={(_, size) => {
        split.current?.style.setProperty('--competition-split-width', `${Math.round(size)}px`);
        return left.current?.getBoundingClientRect().width;
      }}><GripVertical size={15} aria-hidden /></ResizeDivider>
    <div className="competition-split-secondary">{secondary}</div>
  </div>;
}
