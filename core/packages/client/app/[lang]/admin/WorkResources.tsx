'use client';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import AdminSectionNavigation from './AdminSectionNavigation';
import CareersManagement from './careers/CareersManagement';
import InterviewPreparation from './interview/InterviewPreparation';
import TaxFiling from './TaxFiling';
export default function WorkResources({ initialTab = 'careers' }: { initialTab?: 'careers' | 'interview' | 'tax' }) {
  const [tab] = useQueryState('tab', parseAsStringEnum(['careers', 'interview', 'tax']).withDefault(initialTab));
  return <main className="admin-hub admin-hub--dashboard"><AdminSectionNavigation group="work" active={tab} />
    <div className="admin-section-body" key={tab}>{tab === 'interview' ? <InterviewPreparation /> : tab === 'tax' ? <TaxFiling /> : <CareersManagement />}</div>
  </main>;
}
