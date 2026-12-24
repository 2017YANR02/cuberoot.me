'use client';

import { Glass } from '@cuberoot/app-ui/appearance';

// Glisse uses the same surface for Menu and Combobox. Keep it behind the
// scroller so the glass stays fixed while custom grouped results move.
const materials = {
  menu: 'lg-menu-surface',
  modal: 'lg-modal-card lg-dialog-card',
};

export function SiteGlassLayer({ kind }: { kind: keyof typeof materials }) {
  const className = `site-glass-layer ${materials[kind]}`;
  // Static Glisse menu paint, without the live rim and refraction renderer.
  if (kind === 'menu') return <div aria-hidden="true" className={`lg-glass ${className}`} />;
  return <Glass aria-hidden="true" className={className} />;
}
