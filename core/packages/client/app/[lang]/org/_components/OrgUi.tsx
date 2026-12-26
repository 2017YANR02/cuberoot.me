import type { useT } from '@/hooks/useT';
import type { TeachingPackageProduct } from '@/lib/teaching-saas-api';

export function packageCredits({ creditUnit, totalCredits }: TeachingPackageProduct, t: ReturnType<typeof useT>) {
  const unit = creditUnit === 'minute'
    ? t('分钟', totalCredits === 1 ? 'minute' : 'minutes')
    : t('课时', totalCredits === 1 ? 'lesson' : 'lessons');
  return `${totalCredits} ${unit}`;
}

export { schoolZoneLabel } from '@/lib/teaching/lesson-time';
export {
  creditLedgerEntryLabel,
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  teachingRoleLabel,
  useOperationKey,
  useTeachingPage,
} from '@/components/teaching/TeachingUi';
