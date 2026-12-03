'use client';

import { useTranslation } from 'react-i18next';
import SharedScrambleStatistics, { type ScrambleStatisticsProps } from '@cuberoot/timer-ui/ScrambleStatistics';
import AppLink from '@/components/AppLink';
import { fetchWcaScrambles } from '@/lib/wca-results-api';

export { supportsScrambleStatistics } from '@cuberoot/timer-ui/ScrambleStatistics';

export default function ScrambleStatistics({ resolveOriginal, ...props }: Omit<ScrambleStatisticsProps, 'language' | 'loadOfficial' | 'renderLink'> & { resolveOriginal?: boolean }) {
  const { i18n } = useTranslation();
  return <SharedScrambleStatistics {...props} language={i18n.language.startsWith('zh') ? 'zh' : 'en'}
    loadOfficial={resolveOriginal ? fetchWcaScrambles : undefined}
    renderLink={(href, label, content) => <AppLink href={href} aria-label={label}>{content}</AppLink>} />;
}
