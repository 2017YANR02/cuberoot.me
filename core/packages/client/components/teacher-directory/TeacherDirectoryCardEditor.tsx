'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus } from '@app-foundation/icons/lucide';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import type { DirectoryContactKey, DirectoryContacts, DirectoryImage, DirectoryImageKind } from '@/lib/teacher-directory-api';
import type { TeacherProfileCourse } from '@/lib/teacher-profile-data';
import { CONTACT_FIELDS, localDirectoryText } from '@/lib/teacher-directory-presentation';

export function CourseCardEditor({ courses, courseId, onChange }: {
  courses?: TeacherProfileCourse[];
  courseId?: string;
  onChange: (courseId?: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const all = { value: '', label: t('全部已发布课程', 'All published courses') };
  const items = [all, ...(courses ?? []).map(course => ({
    value: course.id, label: localDirectoryText(course.titleZh, course.titleEn, lang),
  }))];
  const picked = items.find(item => item.value === (courseId ?? ''));
  return <div className="studio-course-controls">
    {courses === undefined ? <p role="status">{t('正在加载课程…', 'Loading courses…')}</p> : <>
      <CompactSelect ariaLabel={t('展示课程', 'Courses to show')} value={courseId ?? ''}
        label={picked?.label ?? t('所选课程暂不可展示', 'Selected course is unavailable')}
        items={items} onChange={value => onChange(value || undefined)} showArrow />
      {!picked ? <p>{t('可重新选择要展示的课程。', 'Choose another course to display.')}</p>
        : !courses.length && <p>{t('课程发布后会出现在这里。', 'Your courses will appear here after publication.')}</p>}
    </>}
  </div>;
}

export function ContactCardEditor({ contacts, website, update, inline = false }: {
  contacts: DirectoryContacts; website: string; inline?: boolean; update: (key: DirectoryContactKey | 'website', value: string) => void;
}) {
  const t = useT();
  const [field, setField] = useState<DirectoryContactKey | 'website'>(() => CONTACT_FIELDS.find(item => contacts[item.key])?.key ?? (website ? 'website' : 'email'));
  const items = [...CONTACT_FIELDS.map(item => ({ value: item.key, label: tr(item.label) })),
    { value: 'website' as const, label: t('个人网站', 'Website') }];
  const label = items.find(item => item.value === field)!.label;
  return <div className="card-writing-profile">
    {inline
      ? <label><span>{t('选择联系方式', 'Choose contact method')}</span>
        <select className="directory-field-control" value={field} onChange={event => setField(event.target.value as typeof field)}>
          {items.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select>
      </label>
      : <CompactSelect ariaLabel={t('联系方式', 'Contact method')} label={label} value={field} items={items} onChange={setField} showArrow />}
    <label><span>{label}</span><input className="directory-field-control" aria-label={label} value={field === 'website' ? website : contacts[field] ?? ''}
      maxLength={field === 'website' ? 2000 : 500} onChange={e => update(field, e.target.value)} /></label>
  </div>;
}

export function AlbumCardEditor({ images, language, kinds, update, remove, move, upload }: {
  images: DirectoryImage[]; language: 'zh' | 'en'; kinds: { value: DirectoryImageKind; label: { zh: string; en: string } }[];
  update: (index: number, patch: Partial<DirectoryImage>) => void; remove: (id: number) => void;
  move: (index: number, offset: -1 | 1) => void; upload?: () => void;
}) {
  const t = useT();
  const [picked, setPicked] = useState<number>();
  const photo = images.find(item => item.id === picked) ?? images.find(item => item.kind !== 'portrait') ?? images[0];
  const index = photo ? images.indexOf(photo) : -1;
  const key = language === 'zh' ? 'captionZh' : 'captionEn';
  const options = kinds.map(item => ({ value: item.value, label: tr(item.label) }));
  return <div className="card-writing-profile">
    <div className="card-photo-strip">
      <button type="button" className="card-photo-upload" disabled={!upload} onClick={upload}><ImagePlus size={18}/>{t('添加照片', 'Add photos')}</button>
      {images.map((item, n) => <button type="button" key={item.id} className="card-photo-choice" aria-pressed={item.id === photo?.id}
        aria-label={localDirectoryText(item.captionZh, item.captionEn) || t(`照片 ${n + 1}`, `Photo ${n + 1}`)} onClick={() => setPicked(item.id)}>
        <img src={item.url} alt="" /></button>)}
    </div>
    {photo && <>
      <CompactSelect ariaLabel={t('照片类型', 'Photo type')} label={options.find(item => item.value === photo.kind)!.label}
        value={photo.kind} items={options} onChange={kind => update(index, {kind: kind as DirectoryImageKind})} showArrow />
      <label><span>{t('照片说明', 'Caption')}</span><input className="directory-field-control" value={photo[key]} maxLength={160} onChange={e => update(index, { [key]: e.target.value })} /></label>
      <div className="album-card-actions">
        <button className="platform-text-button" type="button" aria-label={t('照片前移', 'Move photo earlier')} disabled={index === 0} onClick={() => move(index, -1)}><ArrowLeft size={16}/></button>
        <button className="platform-text-button" type="button" aria-label={t('照片后移', 'Move photo later')} disabled={index === images.length - 1} onClick={() => move(index, 1)}><ArrowRight size={16}/></button>
        <button className="platform-text-button" type="button" onClick={() => remove(photo.id)}>{t('移除照片', 'Remove photo')}</button>
      </div>
    </>}
  </div>;
}
