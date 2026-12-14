'use client';

import { Glass } from '@cuberoot/app-ui/appearance';

// Glisse uses the same surface for Menu and Combobox. Keep it behind the
// scroller so the glass stays fixed while custom grouped results move.
const materials = {
  menu: 'lg-menu-surface',
  modal: 'lg-modal-card lg-dialog-card',
};

export function SiteGlassLayer({ kind }: { kind: keyof typeof materials }) {
  return <Glass aria-hidden="true" className={`site-glass-layer ${materials[kind]}`} />;
}
