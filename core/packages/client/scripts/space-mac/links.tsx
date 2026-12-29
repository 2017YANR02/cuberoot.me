import type { ComponentProps } from 'react';
import { ChevronLeft, Globe2 } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { localNavigation } from '@/app/[lang]/space/atlas/map-regions';

export default function LocalLink({
  href = '',
  prefetch: _,
  ...props
}: ComponentProps<'a'> & { prefetch?: boolean }) {
  const prefix = location.pathname.startsWith('/zh/') ? '/zh' : '';
  const inside = /^\/(?:zh\/)?space(?:[/?#]|$)/.test(href);
  const target = href.startsWith('/zh/') ? href : prefix + href;
  return <a {...props} href={inside ? target : 'https://cuberoot.me' + target} />;
}

export function Back({ fallback }: { fallback?: string }) {
  const label = fallback
    ? tr({ zh: '返回魔方空间', en: 'Return to Cube Space' })
    : tr({ zh: '世界地图', en: 'World map' });
  return (
    <LocalLink className="atlas-back" href={fallback ?? '/space/atlas'} aria-label={label} title={label}
      onClick={event => {
        if (fallback || !localNavigation(event)) return;
        // Match Cmd-2. Only a ready city can keep the current vehicle and pose.
        const visit = new CustomEvent('space:visit', { detail: '/atlas', cancelable: true });
        if (!window.dispatchEvent(visit)) event.preventDefault();
      }}>
      {fallback ? <ChevronLeft size={18} /> : <Globe2 size={21} />}
    </LocalLink>
  );
}
