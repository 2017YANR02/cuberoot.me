'use client';

import { BadgeCheck, GraduationCap, MapPin, UserRound } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { teacherPortrait, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { catalogInstructorName, directoryModeLabel, localDirectoryTags, localDirectoryText, sortDirectoryTags } from '@/lib/teacher-directory-presentation';
import { PlatformCatalogCard } from './PlatformCatalogCard';

function CatalogInstructorCard({ teacher, heading, featured }: { teacher: TeacherDirectoryEntry; heading: 'h2' | 'h3'; featured: boolean }) {
  const t = useT();
  const name = catalogInstructorName(localDirectoryText(teacher.nameZh.trim(), teacher.nameEn.trim()), [
    ...teacher.specialtiesZh, ...teacher.specialtiesEn,
  ]);
  const initial = [...name][0]?.toLocaleUpperCase();
  const portrait = teacherPortrait(teacher);
  const teaching = teacher.images.find(item => item.kind === 'teaching');
  const photo = portrait ?? teaching;
  const tags = sortDirectoryTags(localDirectoryTags(teacher.specialtiesZh, teacher.specialtiesEn));
  const location = localDirectoryText(teacher.locationZh.trim(), teacher.locationEn.trim());
  const extra = tags.length - 3;
  const biography = !teacher.profileLayout || teacher.profileLayout.displayMode === 'classic'
    ? localDirectoryText(teacher.descriptionZh, teacher.descriptionEn).trim() : '';
  return <PlatformCatalogCard instructor={featured ? 'featured' : 'directory'} href={`/platform/teachers/${teacher.id}`} title={name} heading={heading}
    badge={teacher.instructorStatus === 'active' && <span className="platform-catalog-verified" role="img" aria-label={t('认证讲师', 'Verified instructor')}>
      <BadgeCheck size={16} aria-hidden />
    </span>}
    cover={<div className="platform-course-card-cover" data-corner-shape={featured ? 'round' : undefined} aria-hidden="true">
      <span className="platform-catalog-initial">{initial || <UserRound />}</span>
      {photo && <img key={photo.url} src={photo.url} alt="" loading="lazy" onError={event => {
        const img = event.currentTarget;
        if (teaching && img.getAttribute('src') !== teaching.url) img.src = teaching.url;
        else img.hidden = true;
      }} />}
    </div>}
    labels={<>
      {tags.slice(0, 3).map(tag => <span className="platform-course-card-label" key={tag}>{tag}</span>)}
      {extra > 0 && <span className="platform-course-card-label" aria-label={t(`另有 ${extra} 项擅长方向`, `${extra} more specialties`)}>+{extra}</span>}
    </>}
    footer={<>
      <div className="platform-catalog-instructor-facts">
        {teacher.teachingMode && <span><GraduationCap size={14} aria-hidden />{directoryModeLabel(teacher.teachingMode)}</span>}
        {location && <span><MapPin size={14} aria-hidden />{location}</span>}
      </div>
      {!featured && biography && <p className="platform-instructor-intro">{biography}</p>}
    </>}
  />;
}

export function PlatformInstructorCard({ teacher, heading: Heading = 'h3', catalog = false, featured = false }: { teacher: TeacherDirectoryEntry; heading?: 'h2' | 'h3'; catalog?: boolean; featured?: boolean }) {
  const t = useT();
  if (catalog || featured) return <CatalogInstructorCard teacher={teacher} heading={Heading} featured={featured} />;
  const photo = teacher.images.find(item => item.kind === 'teaching')
    ?? teacherPortrait(teacher) ?? teacher.images.find(image => image.kind !== 'portrait');
  const specialties = t(
    teacher.specialtiesZh.join(' · ') || teacher.specialtiesEn.join(' · '),
    teacher.specialtiesEn.join(' · ') || teacher.specialtiesZh.join(' · '),
  );
  const name = t(teacher.nameZh || teacher.nameEn, teacher.nameEn || teacher.nameZh);
  const summary = specialties || t(teacher.descriptionZh || teacher.descriptionEn, teacher.descriptionEn || teacher.descriptionZh);
  return <AppLink className="platform-instructor-card" href={`/platform/teachers/${teacher.id}`} prefetch={false}>
    <div className="platform-instructor-cover">
      <UserRound aria-hidden />
      {photo && <img src={photo.url} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
    </div>
    <div className="platform-instructor-info">
      <Heading>{name}</Heading>
      {summary && <p>{summary}</p>}
    </div>
  </AppLink>;
}
