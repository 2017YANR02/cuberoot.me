'use client';

import { useRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { BadgeCheck, Eye, EyeOff, ImagePlus, Plus, X } from '@app-foundation/icons/lucide';
import { tr, type Lang } from '@/i18n/tr';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import type { DirectoryImage } from '@/lib/teacher-directory-api';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import { splitDirectoryTags } from '@/lib/teacher-directory-presentation';
import { identityPhotoAspect, type IdentityLayoutSpec, type TeacherIdentityCard, type TileSize } from '@cuberoot/shared/platform';
import { useIdentityFill } from './useIdentityFill';
import { formatPhotoRatio } from '@/lib/teacher-bento-media';
import './teacher-identity-sizes.css';

export const identityFieldLabels = {
  name: { zh: '名称', en: 'Name' },
  alternate: { zh: '另一语言名称', en: 'Alternate name' },
  verified: { zh: '认证标志', en: 'Verification badge' },
  location: { zh: '所在城市', en: 'City' },
  teachingMode: { zh: '授课方式', en: 'Teaching mode' },
  wcaId: { zh: 'WCA ID', en: 'WCA ID' },
  intro: { zh: '简介', en: 'Biography' },
  specialties: { zh: '擅长方向', en: 'Specialties' },
};

export type IdentityTextKey = 'nameZh' | 'nameEn' | 'locationZh' | 'locationEn' | 'descriptionZh' | 'descriptionEn' | 'specialtiesZh' | 'specialtiesEn' | 'teachingMode' | 'wcaId';
export type IdentityTextEditor = {
  values: Record<IdentityTextKey, string>;
  change: (key: IdentityTextKey, value: string) => void;
  wcaIdReadOnly?: boolean;
  singleCopy?: boolean;
};

export function IdentityInput({ value, label, placeholder, change, maxLength = 160, ...inputProps }: {
  value: string; label: string; placeholder: string; change: (value: string) => void;
} & Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'maxLength' | 'autoComplete' | 'autoCapitalize'>) {
  const finish = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    event.currentTarget.blur();
  };
  return <input {...inputProps} className="identity-inline-input" value={value} aria-label={label} placeholder={placeholder}
    maxLength={maxLength} onChange={event => change(event.target.value)} onKeyDown={finish} />;
}

function IdentityBiographyInput({ value, excerpt, label, placeholder, lines, change, onRowsChange, inputRef }: {
  value: string; excerpt: string; label: string; placeholder: string; lines: number;
  inputRef?: Ref<HTMLTextAreaElement>; change: (value: string) => void; onRowsChange: (rows?: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const startingSize = useRef({ rows: 1, lineCount: 1 });
  return <textarea ref={inputRef} className="identity-intro identity-bio-input"
    aria-label={label} placeholder={placeholder} value={editing ? value : excerpt} rows={lines}
    maxLength={2000} style={{ '--identity-lines': lines } as CSSProperties} onFocus={() => {
      startingSize.current = { rows: lines, lineCount: value.split('\n').length };
      setEditing(true);
      onRowsChange(lines);
    }}
    onBlur={event => {
      event.currentTarget.scrollTop = 0;
      setEditing(false);
      onRowsChange();
    }}
    onChange={event => {
      const next = event.target.value;
      const { rows, lineCount } = startingSize.current;
      onRowsChange(Math.max(1, rows + next.split('\n').length - lineCount));
      change(next);
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || event.nativeEvent.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      event.currentTarget.blur();
    }} />;
}

export function TeacherIdentityFace({ language: lang, spec, size, block, name, alternate, portrait, verified, facts, lead, specialties,
  openPortrait, renderSpecialty, uploadPortrait, removePortrait, fields, showIntro, showSpecialties, onHide, onShow, onSpecialties, specialtiesOpen, biographyRef, expanded }: {
  language: Lang; spec: IdentityLayoutSpec; size: TileSize; block?: TeacherIdentityCard;
  name: string; alternate: string; portrait?: DirectoryImage;
  verified: boolean; facts: ReactNode; lead: string; specialties: string[];
  uploadPortrait?: (ratio: readonly [number, number]) => void;
  removePortrait?: () => void; onSpecialties?: () => void; specialtiesOpen?: boolean; biographyRef?: Ref<HTMLTextAreaElement>; expanded?: boolean;
  openPortrait?: () => void; renderSpecialty?: (tag: string) => ReactNode;
  fields?: IdentityTextEditor & { alternateVisible: boolean };
  showIntro: boolean; showSpecialties: boolean; onHide?: (field: 'intro' | 'specialties') => void; onShow?: (field: 'intro' | 'specialties') => void;
}) {
  const t = useT();
  const [failed, setFailed] = useState('');
  const [activeRows, setActiveRows] = useState<number>();
  const photo = portrait && portrait.url !== failed ? portrait : undefined;
  const label = t('认证讲师', 'Verified instructor');
  const badge = verified && spec.badge !== 'none' &&
    <span className="identity-byline" data-identity-field="verified" role="img" aria-label={label}>
      <BadgeCheck aria-hidden />{spec.badge === 'label' && <span>{label}</span>}
    </span>;
  const keys = tr({ zh: { name: 'nameZh', alternate: 'nameEn', intro: 'descriptionZh', specialties: 'specialtiesZh' },
    en: { name: 'nameEn', alternate: 'nameZh', intro: 'descriptionEn', specialties: 'specialtiesEn' } } as const, lang);
  const primaryLabel = fields?.singleCopy ? t('姓名', 'Name') : tr({ zh: t('中文名称', 'Chinese name'), en: t('英文名称', 'English name') }, lang);
  const secondaryLabel = tr({ zh: t('英文名称', 'English name'), en: t('中文名称', 'Chinese name') }, lang);
  const introLabel = tr(identityFieldLabels.intro, lang);
  const specialtiesLabel = tr(identityFieldLabels.specialties, lang);
  const editIntro = Boolean(fields && showIntro);
  const editSpecialties = Boolean(fields && showSpecialties);
  const addIntro = t('添加简介', 'Add a biography');
  const addSpecialties = t('添加擅长方向', 'Add specialties');
  const restoreIntro = Boolean(onShow && block?.showIntro === false && (expanded || spec.leadLines > 0));
  const restoreSpecialties = Boolean(onShow && block?.showSpecialties === false && (expanded || spec.fill.includes('specialties')));
  const displayLead = !editIntro && spec.leadLines <= 3 ? lead.replace(/\r?\n(?:[^\S\r\n]*\r?\n)+/g, '\n') : lead;
  const leadText = displayLead || (restoreIntro ? introLabel : editIntro ? addIntro : '');
  const contentKey = JSON.stringify([size.w, size.h, spec.style, leadText, specialties, editIntro, editSpecialties, restoreSpecialties, Boolean(photo), lang]);
  const { fill, probe, fit } = useIdentityFill(spec, contentKey, specialties.length, editIntro && !lead, activeRows);
  const leadLines = expanded ? Math.max(4, lead.split(/\r?\n/).length) : fit?.lead ?? spec.leadLines;
  const visibleTags = expanded ? 8 : fit?.specialties ?? 1;
  const hide = (field: 'intro' | 'specialties') => onHide && <button type="button" className="identity-hide-field" onClick={() => onHide(field)}
    aria-label={field === 'intro' ? t('隐藏简介', 'Hide biography') : t('隐藏擅长方向', 'Hide specialties')}><EyeOff size={14} aria-hidden /></button>;
  const restore = (field: 'intro' | 'specialties') => <button type="button" className="identity-inline-button identity-restore-field" onClick={() => onShow?.(field)}>
    <Eye size={14} aria-hidden />{field === 'intro' ? t('恢复简介', 'Show biography') : t('恢复擅长方向', 'Show specialties')}
  </button>;
  const count = Math.max(0, Math.min(specialties.length, visibleTags));
  const tags = (all: boolean) => <>
    {specialties.slice(0, all ? specialties.length : count).map(tag => <span key={tag} data-chip="true">{renderSpecialty?.(tag) ?? tag}</span>)}
    {all ? <span data-more="true">{'+' + specialties.length}</span>
      : specialties.length > count && <span aria-label={t(`还有 ${specialties.length - count} 项擅长方向`, `${specialties.length - count} more specialties`)}>{'+' + (specialties.length - count)}</span>}
  </>;
  const intro = leadText && leadLines > 0 && (restoreIntro ? restore('intro') : editIntro ? <div className="identity-edit-story" data-identity-field="intro">
    <IdentityBiographyInput inputRef={biographyRef} value={fields?.values[keys.intro] ?? ''} excerpt={lead} lines={leadLines}
      label={introLabel} placeholder={addIntro} change={value => fields?.change(keys.intro, value)}
      onRowsChange={setActiveRows} />
    {hide('intro')}
  </div> : <p className="identity-intro" data-identity-field="intro" style={{ '--identity-lines': leadLines } as CSSProperties}>{displayLead}</p>);
  const editableTags = fields ? splitDirectoryTags(fields.values[keys.specialties]) : [];
  const constrained = Boolean(fields && !expanded && (
    (editIntro || restoreIntro) && leadLines === 0 || (editSpecialties || restoreSpecialties) && visibleTags === 0));
  const specialtyList = visibleTags === 0 ? null : restoreSpecialties ? restore('specialties') : fields && editSpecialties
    ? <div className="identity-edit-story identity-edit-specialties" data-identity-field="specialties">
      <div className="identity-specialties" aria-label={specialtiesLabel}>
        {editableTags.map((tag, index) => <span key={tag} data-chip="true">{renderSpecialty?.(tag) ?? tag}
          <button type="button" className="identity-inline-button" aria-label={t(`移除 ${tag}`, `Remove ${tag}`)}
            onClick={event => {
              event.stopPropagation();
              const tagChip = event.currentTarget.parentElement;
              const next = tagChip?.nextElementSibling?.querySelector<HTMLButtonElement>('button')
                ?? tagChip?.closest('.identity-edit-specialties')?.querySelector<HTMLButtonElement>('.identity-add-specialty');
              next?.focus({ preventScroll: true });
              fields.change(keys.specialties, editableTags.filter((_, i) => i !== index).join(', '));
            }}><X size={12} aria-hidden /></button>
        </span>)}
      </div>
      <button type="button" className="identity-inline-button identity-add-specialty" onClick={onSpecialties}
        aria-label={addSpecialties} aria-expanded={specialtiesOpen}>
        <Plus size={14} aria-hidden /><span>{addSpecialties}</span>
      </button>
      {hide('specialties')}
    </div> : visibleTags !== 0 && specialties.length > 0 && <div className="identity-specialties" data-identity-field="specialties" aria-label={specialtiesLabel}>{tags(false)}</div>;
  const photoClass = 'identity-card-photo teacher-profile-portrait';
  const aspect = identityPhotoAspect(size, block);
  const ratio = formatPhotoRatio(aspect);
  const image = photo && <img src={photo.url} alt={localDirectoryText(photo.captionZh, photo.captionEn, lang) || name} onError={() => setFailed(photo.url)} />;
  const mark = <span className="identity-photo-monogram" aria-hidden>{Array.from(name)[0]}</span>;
  const uploadLabel = t(`上传 ${ratio} 照片`, `Upload a ${ratio} photo`);
  const photoLabel = photo ? t('更换此比例照片', 'Replace photo for this ratio') : uploadLabel;
  const uploadPlaceholder = <span className="identity-photo-upload-label" aria-hidden>
    <ImagePlus size={22} /><span>{uploadLabel}</span>
  </span>;
  return <div className="identity-card-frame identity-card-read" data-photo-edge={spec.photo.edge}
    data-arrangement={spec.arrangement} data-photo-position={block?.photoPosition}
    data-text-align={block?.align} data-vertical-align={block?.verticalAlign} data-has-photo={Boolean(photo) || undefined} data-inline-expanded={expanded || undefined} data-inline-constrained={constrained || undefined} data-badge={spec.badge} data-editing-fields={Boolean(fields) || undefined}
    data-story={Boolean(leadText || specialties.length || editSpecialties || restoreSpecialties) || undefined}
    data-fit-ready={Boolean(fit) || undefined} style={{ '--identity-edit-ratio': aspect.join(' / '), '--identity-photo-part': `${spec.photo.fraction * 100}%`, '--identity-name-min': `${spec.nameScale[0]}px`, '--identity-name-max': `${spec.nameScale[1]}px` } as CSSProperties}>
    {fields && uploadPortrait
      ? photo ? <Tooltip content={photoLabel}>{trigger =>
        <button {...trigger} type="button" className={photoClass} data-identity-field="photo" data-photo-id={photo.id}
          onClick={() => uploadPortrait(aspect)} aria-label={photoLabel}>{image}</button>
      }</Tooltip> : <button type="button" className={photoClass} data-identity-field="photo" data-empty
        onClick={() => uploadPortrait(aspect)} aria-label={uploadLabel}>{uploadPlaceholder}</button>
      : openPortrait && photo
        ? <button type="button" className={photoClass} data-identity-field="photo" data-photo-id={photo.id} onClick={openPortrait}
          aria-label={t(`放大${name}的照片`, `Enlarge photo of ${name}`)}>{image}</button>
        : <div className={photoClass} data-identity-field="photo" data-photo-id={photo?.id}
          data-empty={photo ? undefined : true}>{image || (fields ? uploadPlaceholder : mark)}</div>}
    {fields && photo && removePortrait && <Tooltip content={t('移除此比例照片', 'Remove photo for this ratio')}>
      {trigger => <button {...trigger} type="button" className="identity-photo-remove platform-button"
        aria-label={t('移除此比例照片', 'Remove photo for this ratio')} onClick={event => { event.stopPropagation(); removePortrait(); }}><X size={14} aria-hidden /></button>}
    </Tooltip>}
    <div className="identity-card-copy">
      <header className="identity-heading">
        {spec.badge === 'label' && badge}
        <div className="identity-name-line">
          <h1 data-identity-field="name">{fields ? <IdentityInput value={fields.values[keys.name]} label={primaryLabel} placeholder={t('添加名称', 'Add name')}
            change={value => fields.change(keys.name, value)} /> : name}</h1>
          {spec.badge === 'icon' && badge}
        </div>
        {!fields?.singleCopy && (fields && fields.alternateVisible ? <p className="identity-alternate" data-identity-field="alternate"><IdentityInput value={fields.values[keys.alternate]} label={secondaryLabel}
          placeholder={tr({ zh: t('添加英文名', 'Add English name'), en: t('添加中文名', 'Add Chinese name') }, lang)}
          change={value => fields.change(keys.alternate, value)} /></p>
          : alternate && alternate !== name && <p className="identity-alternate" data-identity-field="alternate">{alternate}</p>)}
      </header>
      <div ref={fill} className="identity-fill" data-card-excerpt={Boolean(fields) || undefined}>{intro}{specialtyList}</div>
      <footer className="identity-footer"><ul className="identity-facts">{facts}</ul></footer>
    </div>
    <div ref={probe} className="identity-fill-probe" aria-hidden="true" inert>
      {leadText && <span className="identity-intro" data-probe="lead" data-editable={editIntro || undefined}>{leadText}</span>}
      {(specialties.length > 0 || editSpecialties || restoreSpecialties) && <div className="identity-specialties" data-probe="specialties">
        {specialties.length ? tags(true) : restoreSpecialties ? t('恢复擅长方向', 'Show specialties') : addSpecialties}</div>}
    </div>
  </div>;
}
