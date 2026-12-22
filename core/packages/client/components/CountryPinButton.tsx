'use client';

import { Pin, PinOff } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import AppLink from '@/components/AppLink';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { useLiveUrlSuffix } from '@/hooks/useLiveUrlSuffix';
import './country-pins.css';

// One session / return-URL subscription per menu, even for hundreds of rows.
export function useCountryPinLoginHref(enabled = true) {
  const user = useAuthUser();
  const returnTo = useLiveUrlSuffix(enabled && !user);
  return enabled && !user ? `/account${nextQuery(returnTo)}` : null;
}

export function CountryPinButton({ loginHref, name, pinned, onToggle }: {
  loginHref: string | null;
  name: string;
  pinned: boolean;
  onToggle: () => void;
}) {
  if (loginHref) {
    const loginLabel = tr({ zh: `登录后置顶 ${name}`, en: `Sign in to pin ${name}` });
    return <AppLink href={loginHref} prefetch={false}
      className="country-pin-button" aria-label={loginLabel} title={loginLabel}
      onMouseDown={event => event.preventDefault()}
      onClick={event => event.stopPropagation()}
    ><Pin size={15} aria-hidden /></AppLink>;
  }
  const label = pinned
    ? tr({ zh: `取消置顶 ${name}`, en: `Unpin ${name}` })
    : tr({ zh: `置顶 ${name}`, en: `Pin ${name}` });
  const Icon = pinned ? PinOff : Pin;
  return (
    <button type="button" className="country-pin-button" aria-label={label} title={label}
      aria-pressed={pinned}
      onMouseDown={event => event.preventDefault()}
      onClick={event => { event.stopPropagation(); onToggle(); }}
    ><Icon size={15} aria-hidden /></button>
  );
}
