'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { TEACHER_IDENTITY_PHOTO_SLOTS, TEACHER_IDENTITY_EXTRA_LIMIT, type IdentityStyleKey, type TeacherIdentityCard } from '@cuberoot/shared/platform';
import { teacherDirectoryPhoto, teacherIdentityPhotos, teacherIdentityStylePhoto, teacherPortrait, type DirectoryImage, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { CompactSelect } from '@/components/CompactSelect';
import { identityExtraAspect, identityPhotoAspect, type IdentityPhotoTarget, type TileSize } from '@/lib/teacher-bento-layout';
import { formatPhotoRatio, useTeacherPhotoMeta, type PhotoAspect } from '@/lib/teacher-bento-media';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';

export function TeacherIdentityEditor({ profile, language, busy, upload, edit }: {
  profile: TeacherDirectoryEntry; language: 'zh' | 'en'; busy: boolean;
  upload?: () => void; edit: (key: 'nameZh' | 'nameEn' | 'locationZh' | 'locationEn' | 'wcaId', value: string) => void;
}) {
  const t = useT();
  const name = language === 'zh' ? 'nameZh' : 'nameEn';
  const city = language === 'zh' ? 'locationZh' : 'locationEn';
  const [failedPhoto, setFailedPhoto] = useState('');
  const candidate = teacherPortrait(profile);
  const portrait = candidate?.url === failedPhoto ? undefined : candidate;
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { nameRef.current?.focus({ preventScroll: true }); }, []);
  return <div className="identity-writing">
    <div className="identity-writing-main identity-card-frame" data-portrait={portrait ? 'true' : undefined}>
      {upload && <button className="identity-upload identity-card-photo" type="button" disabled={busy} onClick={upload} aria-label={t('更换头像', 'Change portrait')}>
        {portrait ? <img src={portrait.url} alt="" onError={() => setFailedPhoto(portrait.url)} /> : <ImagePlus size={24} aria-hidden />}
        <span>{busy ? t('请稍候', 'Please wait') : t('换头像', 'Change')}</span>
      </button>}
      <div className="identity-writing-text identity-card-copy">
        <label><span>{language === 'zh' ? t('中文名称', 'Chinese name') : t('英文名称', 'English name')}</span>
          <input ref={nameRef} className="identity-writing-field identity-name-input" value={profile[name]} maxLength={160} onChange={event => edit(name, event.target.value)} /></label>
        <label><span>{t('所在城市', 'City')}</span><input className="identity-writing-field" value={profile[city]} maxLength={160} onChange={event => edit(city, event.target.value)} /></label>
      </div>
    </div>
  </div>;
}

export function TeacherIdentityPhotoEditor({ profile, block, size, style, onUpload, onChange }: {
  profile: TeacherDirectoryEntry;
  block: TeacherIdentityCard;
  size: TileSize;
  style: IdentityStyleKey;
  onUpload?: (slot: IdentityPhotoTarget, aspect: PhotoAspect, source?: DirectoryImage) => void;
  onChange: (block: TeacherIdentityCard) => void;
}) {
  const t = useT();
  const labels = {
    strip: t('横条', 'Strip'), compact: t('小方卡', 'Compact'), byline: t('头像横卡', 'Byline'),
    portrait: t('肖像竖卡', 'Portrait'), square: t('封面方卡', 'Square'), feature: t('人物横幅', 'Feature'),
    showcase: t('全景名片', 'Showcase'), cover: t('满图封面', 'Full cover'), essay: t('作者小传', 'Editorial'),
  };
  const [slot, setSlot] = useState<IdentityStyleKey>(style);
  const pool = [...new Map([...profile.images, ...teacherIdentityPhotos(profile)].map(photo => [photo.id, photo])).values()];
  const meta = useTeacherPhotoMeta(pool, profile.profileLayout?.photoMeta);
  const aspect = slot === 'essay' ? undefined : identityPhotoAspect(slot, size);
  const currentRatio = style === 'essay' ? undefined : formatPhotoRatio(identityPhotoAspect(style, size));
  const photo = slot !== 'essay' && aspect ? teacherIdentityStylePhoto(profile, slot, aspect, meta) : undefined;
  const extras = block.showcaseExtras ?? [];
  const reuse = (target: IdentityPhotoTarget, ratio: PhotoAspect) => onUpload && pool.length > 0 && <CompactSelect
    value="" label={t('从已有照片裁剪', 'Crop an existing photo')} ariaLabel={t('从已有照片裁剪', 'Crop an existing photo')} showArrow
    items={pool.map((image, index) => ({
      value: String(image.id), label: localDirectoryText(image.captionZh, image.captionEn) || t(`照片 ${index + 1}`, `Photo ${index + 1}`),
    }))}
    onChange={id => {
      const source = pool.find(image => String(image.id) === id);
      if (source) onUpload(target, ratio, source);
    }} />;
  return <div className="identity-photo-manager">
    <p className="card-photo-spec">{t(`当前样式 ${labels[style]}（${size.w} × ${size.h}）`, `Current style: ${labels[style]} (${size.w} × ${size.h})`)}
      {currentRatio && t(` · 固定比例 ${currentRatio}`, ` · Fixed ratio ${currentRatio}`)}</p>
    <CompactSelect value={slot} label={slot !== style && aspect ? `${labels[slot]} · ${formatPhotoRatio(aspect)}` : labels[slot]} ariaLabel={t('配图样式', 'Photo style')} showArrow
      items={[...(style === 'essay' ? [{ value: 'essay', label: labels.essay }] : []), ...TEACHER_IDENTITY_PHOTO_SLOTS.map(value => ({
        value, label: `${labels[value]} · ${formatPhotoRatio(identityPhotoAspect(value, size))}`,
      }))]} onChange={value => setSlot(value as IdentityStyleKey)} />
    {slot === 'essay' ? <p className="card-photo-spec">{t('作者小传使用纯文字排版。', 'The editorial style uses text only.')}</p> : aspect && <>
      <div className="identity-photo-preview" style={{ aspectRatio: aspect.join(' / ') }}>
        {photo ? <img src={photo.url} alt="" /> : <span>{formatPhotoRatio(aspect)}</span>}
      </div>
      <div className="identity-photo-actions">
        <button type="button" className="platform-button" disabled={!onUpload} onClick={() => onUpload?.(slot, aspect)}>
          {t('上传并裁剪', 'Upload and crop')}
        </button>
        {reuse(slot, aspect)}
        {(photo || block.stylePhotos?.[slot]) && <button type="button" className="platform-text-button" onClick={() => onChange({ ...block, stylePhotos: { ...block.stylePhotos, [slot]: null } })}>{t('移除当前样式照片', 'Remove this style’s photo')}</button>}
      </div>
    </>}
    {slot === 'showcase' && <div className="identity-photo-manager">
      <h3>{t(`全景副图（${extras.length}/${TEACHER_IDENTITY_EXTRA_LIMIT} · 4:3）`, `Showcase photos (${extras.length}/${TEACHER_IDENTITY_EXTRA_LIMIT} · 4:3)`)}</h3>
      {extras.length > 0 && <div className="identity-photo-actions">{extras.map((id, index) => <div key={id}>
        <div className="identity-photo-preview" style={{ aspectRatio: '4 / 3' }}><img src={teacherDirectoryPhoto(profile.images, id).url} alt="" /></div>
        <button type="button" className="platform-text-button" onClick={() => onChange({ ...block, showcaseExtras: extras.filter(imageId => imageId !== id) })}>
          {t(`移除副图 ${index + 1}`, `Remove photo ${index + 1}`)}
        </button>
      </div>)}</div>}
      {extras.length < TEACHER_IDENTITY_EXTRA_LIMIT && <div className="identity-photo-actions">
        <button type="button" className="platform-button" disabled={!onUpload} onClick={() => onUpload?.('showcaseExtras', identityExtraAspect)}>
          {t('上传副图', 'Upload showcase photos')}
        </button>
        {reuse('showcaseExtras', identityExtraAspect)}
      </div>}
    </div>}
  </div>;
}
