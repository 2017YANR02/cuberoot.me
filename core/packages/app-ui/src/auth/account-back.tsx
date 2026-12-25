import { useTimerHaptic } from '@cuberoot/timer-ui';
import { ChevronLeft } from 'lucide-react';
import type { SupportedLanguage } from '../copy';

export type LocalAccountPage = 'home' | 'sign-in' | 'recover-password' | 'guest-competition-announcements';
export type AccountPage = LocalAccountPage | 'profile' | 'security' | 'membership' | 'notifications' | 'competition-announcements';

export function AccountBack({ language, onBack, label }: { language: SupportedLanguage; label?: string; onBack: () => void }) {
  const haptic = useTimerHaptic();
  return <button className="installed-account-back" aria-label={label ?? { zh: '返回「我的」', en: 'Back to My account' }[language]}
    type="button" onClick={() => { haptic('selection'); onBack(); }}><ChevronLeft aria-hidden="true" size={22} /></button>;
}
