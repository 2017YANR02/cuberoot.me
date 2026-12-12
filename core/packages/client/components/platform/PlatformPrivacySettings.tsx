'use client';

import { ArrowRight, ShieldCheck } from '@app-foundation/icons/lucide';
import './platform-commerce.css';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import type { PlatformRouteDefinition } from '@/lib/platform-types';

export function PlatformPrivacySettings(_props: { definition: PlatformRouteDefinition }) {
  const t = useT();
  return <AppLink className="platform-privacy-link" href="/privacy" prefetch={false}>
    <ShieldCheck aria-hidden />
    <span>
      <strong>{t('隐私政策', 'Privacy policy')}</strong>
      <small>{t('了解我们收集哪些信息，以及如何使用和保护这些信息。', 'See what information we collect and how we use and protect it.')}</small>
    </span>
    <ArrowRight aria-hidden size={18} />
  </AppLink>;
}
