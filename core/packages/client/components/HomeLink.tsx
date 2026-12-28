'use client';

// HomeLink — drop-in replacement for `<Link href="/">` or `<a href="/">` that
// resolves to the current locale's home (`/zh` or `/en`). Without this, a
// bare `/` link triggers a proxy 308 redirect (cookie-tracked) — works but
// flashes the URL bar and adds a network hop. Use HomeLink for any
// user-facing nav link that should land on the lang-prefixed landing.

import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mayUseMiniProgramBridge, openMiniProgramHome } from '@/lib/miniprogram-bridge';
import { restoreInstalledToolsHome } from '@/lib/installed-tools-home';
import { installedWebsiteSurface } from '@/lib/installed-content';
import { navigateIsolatedToolDocument } from '@/lib/entry-navigation';
import { useTranslation } from 'react-i18next';
import { useSyncExternalStore, type ReactNode, type AnchorHTMLAttributes, type ComponentProps } from 'react';

const subscribe = () => () => {};

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  children?: ReactNode;
  miniProgramTarget?: 'tools' | 'account';
  // Home links appear across the site; only prefetch when explicitly requested.
  prefetch?: ComponentProps<typeof Link>['prefetch'];
};

export default function HomeLink({ children, prefetch = false, onClick, miniProgramTarget = 'tools', ...rest }: Props) {
  const router = useRouter();
  const { i18n } = useTranslation();
  const installed = useSyncExternalStore(subscribe, installedWebsiteSurface, () => null);
  const explicitEnglish = useExplicitEnglishPath();
  const home = i18n.language.startsWith('zh') ? '/zh' : (explicitEnglish || installed === 'tools') ? '/en' : '/';
  return <Link href={home} data-entry-navigation="none" data-mini-program-target={miniProgramTarget} {...rest} prefetch={installed === 'tools' || prefetch} replace={installed === 'tools'}
    onNavigate={event => {
      if (restoreInstalledToolsHome(home) || navigateIsolatedToolDocument(home)) event.preventDefault();
    }} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
      || event.shiftKey || event.altKey || (rest.target && rest.target !== '_self')
      || !mayUseMiniProgramBridge()) return;
    event.preventDefault();
    void openMiniProgramHome(miniProgramTarget).then((handled) => {
      if (!handled && !navigateIsolatedToolDocument(home)) router.push(home);
    }).catch(() => { /* Keep the native-container page available for retry. */ });
  }}>{children}</Link>;
}
