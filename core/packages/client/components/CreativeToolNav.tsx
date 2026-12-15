'use client';

import { Grid2x2, Sparkles, Type as TypeIcon } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { tr } from '@/i18n/tr';
import './creative-tool-nav.css';

export type CreativeToolId = 'mosaic' | 'lettering' | 'pattern';

const ITEMS = [
  { id: 'mosaic', href: '/mosaic', Icon: Grid2x2, label: { zh: '马赛克', en: 'Mosaic' } },
  { id: 'lettering', href: '/lettering', Icon: TypeIcon, label: { zh: '拼字', en: 'Lettering' } },
  { id: 'pattern', href: '/scramble/pattern', Icon: Sparkles, label: { zh: '花式', en: 'Patterns' } },
] as const;

export default function CreativeToolNav({ current }: { current: CreativeToolId }) {
  return (
    <nav className="creative-tool-nav" aria-label={tr({ zh: '魔方创意工具', en: 'Cube creative tools' })}>
      {ITEMS.map(({ id, href, Icon, label }) => {
        const active = id === current;
        return (
          <AppLink
            key={id}
            href={href}
            prefetch={false}
            className={`creative-tool-nav-link${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{tr(label)}</span>
          </AppLink>
        );
      })}
    </nav>
  );
}
