import type { useT } from '@/hooks/useT';
import type { TeachingPackageProduct } from '@/lib/teaching-saas-api';

export function packageCredits(
  { creditUnit, totalCredits }: { creditUnit: TeachingPackageProduct['creditUnit']; totalCredits: number | string },
  t: ReturnType<typeof useT>,
) {
  const singular = Number(totalCredits) === 1;
  const unit = creditUnit === 'minute'
    ? t('分钟', singular ? 'minute' : 'minutes')
    : t('课时', singular ? 'lesson' : 'lessons');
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
