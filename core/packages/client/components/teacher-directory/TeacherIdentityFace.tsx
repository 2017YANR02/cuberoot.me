'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { BadgeCheck, Ellipsis, ImagePlus } from '@app-foundation/icons/lucide';
import { TEACHER_IDENTITY_PRESETS, type TeacherSurfaceTone, type IdentityPreset } from '@cuberoot/shared/platform';
import SettingsDialog from '@/components/SettingsDialog';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import type { DirectoryImage } from '@/lib/teacher-directory-api';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import { formatPhotoRatio } from '@/lib/teacher-bento-media';
import './teacher-identity-sizes.css';

export function ClassicIdentityFrame({ preset, tone, children }: { preset: IdentityPreset; tone?: TeacherSurfaceTone; children: ReactNode }) {
  const { w, h } = TEACHER_IDENTITY_PRESETS[preset];
  return <div className="teacher-bento-tile identity-fixed" data-profile-kind="identity" data-identity-preset={preset} data-tone={tone}
    style={{ '--fixed-cols': w, '--fixed-rows': h } as CSSProperties}>
    <div className="teacher-bento-face">{children}</div>
  </div>;
}

export function TeacherIdentityFace({ name, alternate, portrait, showPhoto, verified, facts, intro, specialties, editing, fitContent, gallery, openPortrait, renderSpecialty, photoAspect, uploadPortrait }: {
  name: string; alternate: string; portrait?: DirectoryImage; showPhoto: boolean; verified: boolean; facts: ReactNode;
  intro: string; specialties: string[]; editing: boolean; fitContent: boolean;
  photoAspect?: readonly [number, number]; uploadPortrait?: () => void;
  gallery?: ReactNode; openPortrait?: () => void; renderSpecialty?: (tag: string) => ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const [failed, setFailed] = useState('');
  const [expanded, setExpanded] = useState(false);
  const photo = portrait && portrait.url !== failed ? portrait : undefined;
  const label = t('认证讲师', 'Verified instructor');
  const badge = verified && <span className="identity-byline" role="img" aria-label={label}><BadgeCheck size={15} aria-hidden /><span>{label}</span></span>;
  const photoClass = 'identity-card-photo teacher-profile-portrait';
  const ratio = photoAspect && formatPhotoRatio(photoAspect);
  const style = photoAspect && { '--identity-photo-aspect': photoAspect.join(' / ') } as CSSProperties;
  const image = photo && <img src={photo.url} alt={localDirectoryText(photo.captionZh, photo.captionEn, lang) || name} onError={() => setFailed(photo.url)} />;
  return <div className="identity-card-frame identity-card-read" data-portrait={showPhoto && (photo || editing) ? 'true' : undefined} style={style}>
    {showPhoto && (openPortrait && photo
      ? <button type="button" className={photoClass} data-photo-id={photo.id} onClick={openPortrait}
        aria-label={t(`放大${name}的照片`, `Enlarge photo of ${name}`)}>{image}</button>
      : !photo && editing
        ? <button type="button" className={`${photoClass} identity-photo-placeholder`} onClick={uploadPortrait} disabled={!uploadPortrait}
          aria-label={t(`上传 ${ratio} 名片照片`, `Upload ${ratio} profile photo`)}><ImagePlus size={18} aria-hidden /><small>{ratio}</small></button>
        : <div className={photoClass} data-photo-id={photo?.id}>{image || <span aria-hidden>{Array.from(name)[0]}</span>}</div>)}
    <div className="identity-card-copy" inert={editing || undefined}>
      <header className="identity-heading">
        {badge}
        <h1>{name}</h1>
        {alternate && alternate !== name && <p className="identity-alternate">{alternate}</p>}
      </header>
      {(intro || specialties.length > 0) && <div className="identity-story">
        {intro && <p className="identity-intro">{intro}</p>}
        {!!specialties.length && <ul className="identity-specialties" aria-label={t('擅长方向', 'Specialties')}>
          {(fitContent ? specialties : specialties.slice(0, 3)).map(tag => <li key={tag}>{renderSpecialty ? renderSpecialty(tag) : tag}</li>)}
        </ul>}
      </div>}
      <footer className="identity-footer">
        <ul className="identity-facts">{facts}</ul>
        {!fitContent && !editing && <button className="identity-expand" type="button" aria-haspopup="dialog" aria-label={t('查看完整名片', 'View full profile card')}
          onClick={() => setExpanded(true)}><Ellipsis size={17} aria-hidden /></button>}
      </footer>
      {gallery && <div className="identity-card-gallery">{gallery}</div>}
    </div>
    {expanded && <SettingsDialog label={t('个人名片', 'Profile card')} heading onClose={() => setExpanded(false)}>
      <div className="identity-full">
        {showPhoto && photo && <img src={photo.url} alt={localDirectoryText(photo.captionZh, photo.captionEn, lang) || name} />}
        {badge}<h3>{name}</h3>{alternate && alternate !== name && <p>{alternate}</p>}
        <ul className="identity-facts">{facts}</ul>
        {intro && <p>{intro}</p>}
        {!!specialties.length && <ul className="identity-specialties">{specialties.map(tag => <li key={tag}>{tag}</li>)}</ul>}
      </div>
    </SettingsDialog>}
  </div>;
}
