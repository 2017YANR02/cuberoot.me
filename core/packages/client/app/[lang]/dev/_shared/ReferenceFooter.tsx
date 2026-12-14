'use client';

import { useId, useState, type ReactNode } from 'react';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';

/**
 * Reference-page footer whose disclosure panel expands above the link row so
 * clicking the toggle never shifts the button horizontally or vertically.
 */
export default function ReferenceFooter({
  links,
  noteLabel,
  children,
}: {
  links: ReactNode;
  noteLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <footer className="dev-reference-page-footer dev-reference-page-footer--anchored">
      <MoreTogglePanel id={panelId} expanded={open}>
        <div className="dev-reference-maintenance-body">{children}</div>
      </MoreTogglePanel>
      <div className="dev-reference-footer-row">
        {links}
        <MoreToggle
          className="dev-reference-maintenance-toggle"
          expanded={open}
          aria-controls={panelId}
          onToggle={() => setOpen(prev => !prev)}
        >
          {noteLabel}
        </MoreToggle>
      </div>
    </footer>
  );
}
