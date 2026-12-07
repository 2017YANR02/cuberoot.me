'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { BadgeCheck, Eye, EyeOff } from '@app-foundation/icons/lucide';
import { tr, useLang } from '@/i18n/tr';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import type { DirectoryImage } from '@/lib/teacher-directory-api';
import { directoryTagEvent, localDirectoryText, splitDirectoryTags } from '@/lib/teacher-directory-presentation';
import WcaEventSelector from '@/components/WcaEventSelector';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName } from '@/lib/wca-events';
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
};

export function IdentityFieldPopover({ children, label, className, render }: {
  children: ReactNode; label: string; className?: string; render: (close: () => void) => ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const position = useCallback(() => {
    const card = trigger.current?.closest('.teacher-bento-tile')?.getBoundingClientRect() ?? trigger.current?.getBoundingClientRect();
    if (!card || !panel.current) return;
    const width = Math.min(Math.max(card.width, 260), 400, window.innerWidth - 24);
    panel.current.style.width = `${width}px`;
    panel.current.style.left = `${Math.max(12, Math.min(card.left, window.innerWidth - width - 12))}px`;
    const height = panel.current.getBoundingClientRect().height;
    panel.current.style.top = `${Math.max(12, Math.min(card.bottom + 6, window.innerHeight - height - 12))}px`;
  }, []);
  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open, position]);
  return <>
    <button type="button" className={className ?? 'identity-inline-button'} ref={trigger} popoverTarget={id} aria-label={label} aria-haspopup="dialog">{children}</button>
    <div ref={panel} id={id} className="identity-field-popover" popover="auto" role="dialog" aria-label={label} data-site-surface="popover"
      onToggle={event => {
        const visible = event.newState === 'open';
        setOpen(visible);
        if (visible) position();
      }}>
      {render(() => { panel.current?.hidePopover(); trigger.current?.focus({ preventScroll: true }); })}
    </div>
  </>;
}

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

function IdentityBiographyInput({ value, excerpt, label, placeholder, lines, change, onRowsChange }: {
  value: string; excerpt: string; label: string; placeholder: string; lines: number;
  change: (value: string) => void; onRowsChange: (rows?: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const startingSize = useRef({ rows: 1, lineCount: 1 });
  return <textarea className="identity-intro identity-bio-input"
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

const specialtyEvents = new Set(ALL_EVENT_IDS.filter(id => !CANCELLED_EVENT_IDS.has(id)));

function IdentitySpecialtyOptions({ value, change }: { value: string; change: (value: string) => void }) {
  const t = useT();
  const lang = useLang();
  const tags = splitDirectoryTags(value);
  const selected = new Set(tags.flatMap(tag => {
    const event = directoryTagEvent(tag);
    return event ? [event] : [];
  }));
  return <>
    <WcaEventSelector presentation="inline" availableEvents={specialtyEvents} selectedEvents={selected}
      onlyAvailable isZh={lang === 'zh'} onToggle={id => {
        if (selected.has(id)) change(tags.filter(tag => directoryTagEvent(tag) !== id).join(', '));
        else if (tags.length < 8) change([...tags, eventDisplayName(id, lang === 'zh')].join(', '));
      }} />
    <label>{t('自定义擅长方向', 'Custom specialties')}<input value={value}
      onChange={event => change(event.target.value)} placeholder={t('逗号分隔，最多 8 项', 'Comma-separated, up to 8')} /></label>
  </>;
}

export function TeacherIdentityFace({ spec, size, block, name, alternate, portrait, verified, facts, lead, specialties,
  openPortrait, renderSpecialty, uploadPortrait, fields, showIntro, showSpecialties, onHide, onShow }: {
  spec: IdentityLayoutSpec; size: TileSize; block?: TeacherIdentityCard;
  name: string; alternate: string; portrait?: DirectoryImage;
  verified: boolean; facts: ReactNode; lead: string; specialties: string[];
  uploadPortrait?: (ratio: readonly [number, number]) => void;
  openPortrait?: () => void; renderSpecialty?: (tag: string) => ReactNode;
  fields?: IdentityTextEditor & { alternateVisible: boolean };
  showIntro: boolean; showSpecialties: boolean; onHide?: (field: 'intro' | 'specialties') => void; onShow?: (field: 'intro' | 'specialties') => void;
}) {
  const t = useT();
  const lang = useLang();
  const [failed, setFailed] = useState('');
  const [activeRows, setActiveRows] = useState<number>();
  const frame = useRef<HTMLDivElement>(null);
  const photo = portrait && portrait.url !== failed ? portrait : undefined;
  const label = t('认证讲师', 'Verified instructor');
  const badge = verified && spec.badge !== 'none' &&
    <span className="identity-byline" data-identity-field="verified" role="img" aria-label={label}>
      <BadgeCheck aria-hidden />{spec.badge === 'label' && <span>{label}</span>}
    </span>;
  const keys = tr({ zh: { name: 'nameZh', alternate: 'nameEn', intro: 'descriptionZh', specialties: 'specialtiesZh' },
    en: { name: 'nameEn', alternate: 'nameZh', intro: 'descriptionEn', specialties: 'specialtiesEn' } } as const, lang);
  const primaryLabel = tr({ zh: t('中文名称', 'Chinese name'), en: t('英文名称', 'English name') }, lang);
  const secondaryLabel = tr({ zh: t('英文名称', 'English name'), en: t('中文名称', 'Chinese name') }, lang);
  const introLabel = tr(identityFieldLabels.intro, lang);
  const specialtiesLabel = tr(identityFieldLabels.specialties, lang);
  const editIntro = Boolean(fields && showIntro);
  const editSpecialties = Boolean(fields && showSpecialties);
  const addIntro = t('添加简介', 'Add a biography');
  const addSpecialties = t('添加擅长方向', 'Add specialties');
  const restoreIntro = Boolean(onShow && block?.showIntro === false && spec.leadLines > 0);
  const restoreSpecialties = Boolean(onShow && block?.showSpecialties === false && spec.fill.includes('specialties'));
  const displayLead = !editIntro && spec.leadLines <= 3 ? lead.replace(/\r?\n(?:[^\S\r\n]*\r?\n)+/g, '\n') : lead;
  const leadText = displayLead || (restoreIntro ? introLabel : editIntro ? addIntro : '');
  const contentKey = JSON.stringify([size.w, size.h, spec.style, leadText, specialties, editIntro, editSpecialties, restoreSpecialties, Boolean(photo), lang]);
  const { fill, probe, fit } = useIdentityFill(spec, contentKey, specialties.length, editIntro && !lead, activeRows);
  const leadLines = fit?.lead ?? spec.leadLines;
  const visibleTags = fit?.specialties ?? 1;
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
    <IdentityBiographyInput value={fields?.values[keys.intro] ?? ''} excerpt={lead} lines={leadLines}
      label={introLabel} placeholder={addIntro} change={value => fields?.change(keys.intro, value)}
      onRowsChange={setActiveRows} />
    {hide('intro')}
  </div> : <p className="identity-intro" data-identity-field="intro" style={{ '--identity-lines': leadLines } as CSSProperties}>{displayLead}</p>);
  const specialtyList = visibleTags !== 0 && (restoreSpecialties ? restore('specialties') : fields && editSpecialties ? <div className="identity-edit-story" data-identity-field="specialties">
      <IdentityFieldPopover className="identity-inline-button identity-specialties-trigger" label={specialtiesLabel} render={close => <>
        <IdentitySpecialtyOptions value={fields.values[keys.specialties]} change={value => fields.change(keys.specialties, value)} />
        <button type="button" className="platform-text-button" onClick={close}>{t('收起', 'Close')}</button>
      </>}>
        {specialties.length ? <span className="identity-specialties">{tags(false)}</span> : <span data-empty="true">{addSpecialties}</span>}
      </IdentityFieldPopover>{hide('specialties')}
    </div> : specialties.length > 0 && <div className="identity-specialties" data-identity-field="specialties" aria-label={specialtiesLabel}>{tags(false)}</div>);
  const photoClass = 'identity-card-photo teacher-profile-portrait';
  const crop = () => {
    const region = frame.current?.getBoundingClientRect();
    const box = region?.width && region.height ? { w: region.width, h: region.height } : undefined;
    uploadPortrait?.(identityPhotoAspect(size, block, box));
  };
  const image = photo && <img src={photo.url} alt={localDirectoryText(photo.captionZh, photo.captionEn, lang) || name} onError={() => setFailed(photo.url)} />;
  const mark = <span className="identity-photo-monogram" aria-hidden>{Array.from(name)[0]}</span>;
  const photoLabel = photo ? t('更换名片照片', 'Change card photo') : t(`上传 ${formatPhotoRatio(identityPhotoAspect(size, block))} 名片照片`, `Upload ${formatPhotoRatio(identityPhotoAspect(size, block))} profile photo`);
  return <div ref={frame} className="identity-card-frame identity-card-read" data-photo-edge={photo ? spec.photo.edge : 'none'}
    data-arrangement={spec.arrangement} data-badge={spec.badge} data-editing-fields={Boolean(fields) || undefined}
    data-story={Boolean(leadText || specialties.length || editSpecialties || restoreSpecialties) || undefined}
    data-fit-ready={Boolean(fit) || undefined} style={{ '--identity-photo-part': `${spec.photo.fraction * 100}%`, '--identity-name-min': `${spec.nameScale[0]}px`, '--identity-name-max': `${spec.nameScale[1]}px` } as CSSProperties}>
    {fields && uploadPortrait
      ? <Tooltip content={t('为当前名片尺寸换图', 'Change photo for this card size')}>{trigger =>
        <button {...trigger} type="button" className={photoClass} data-identity-field="photo" data-photo-id={photo?.id}
          onClick={crop} aria-label={photoLabel}>{image || mark}</button>
      }</Tooltip>
      : openPortrait && photo
        ? <button type="button" className={photoClass} data-identity-field="photo" data-photo-id={photo.id} onClick={openPortrait}
          aria-label={t(`放大${name}的照片`, `Enlarge photo of ${name}`)}>{image}</button>
        : <div className={photoClass} data-identity-field="photo" data-photo-id={photo?.id}>{image || mark}</div>}
    <div className="identity-card-copy">
      <header className="identity-heading">
        {spec.badge === 'label' && badge}
        <div className="identity-name-line">
          <h1 data-identity-field="name">{fields ? <IdentityInput value={fields.values[keys.name]} label={primaryLabel} placeholder={t('添加名称', 'Add name')}
            change={value => fields.change(keys.name, value)} /> : name}</h1>
          {spec.badge === 'icon' && badge}
        </div>
        {fields && fields.alternateVisible ? <p className="identity-alternate" data-identity-field="alternate"><IdentityInput value={fields.values[keys.alternate]} label={secondaryLabel}
          placeholder={tr({ zh: t('添加英文名', 'Add English name'), en: t('添加中文名', 'Add Chinese name') }, lang)}
          change={value => fields.change(keys.alternate, value)} /></p>
          : alternate && alternate !== name && <p className="identity-alternate" data-identity-field="alternate">{alternate}</p>}
      </header>
      <div ref={fill} className="identity-fill">{intro}{specialtyList}</div>
      <footer className="identity-footer"><ul className="identity-facts">{facts}</ul></footer>
    </div>
    <div ref={probe} className="identity-fill-probe" aria-hidden="true" inert>
      {leadText && <span className="identity-intro" data-probe="lead" data-editable={editIntro || undefined}>{leadText}</span>}
      {(specialties.length > 0 || editSpecialties || restoreSpecialties) && <div className="identity-specialties" data-probe="specialties">
        {specialties.length ? tags(true) : restoreSpecialties ? t('恢复擅长方向', 'Show specialties') : addSpecialties}</div>}
    </div>
  </div>;
}
