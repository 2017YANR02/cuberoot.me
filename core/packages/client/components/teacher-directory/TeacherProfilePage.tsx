'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import {
  identityContentPlan, teacherIdentityCard, withTeacherIdentity, withoutDuplicateTeacherAbout, teacherWidgetSource, isTeacherProfileCustomBlock, isTeacherProfileLink, teacherProfileBlockId, teacherCardImageIds,
  type TeacherMediaPosition, type TeacherVerticalAlign, type ActiveIdentityPhotoSlot, type GridColumns, type IdentityField, type TeacherIdentityCard, type TeacherPhotoMeta, type TeacherProfileBlock, type TeacherProfileBuiltin, type TeacherProfileCustomBlock,
} from '@cuberoot/shared/platform';
import { BrandIcon, type BrandIconName } from '@app-foundation/icons';
import {
  ArrowUpRight, BadgeCheck, Check, ChevronLeft, ChevronRight, Copy, ExternalLink, Globe,
  GraduationCap, Mail, MapPin, Phone, Share2, UserRound, ZoomIn, ImagePlus, X,
} from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { ClearButton } from '@/components/ClearButton';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import MoreToggle from '@/components/MoreToggle';
import PageBackLink from '@/components/PageBackLink';
import PersonLink from '@/components/PersonLink';
import { Tooltip } from '@/components/Tooltip';
import { PlatformCatalogCard } from '@/components/platform/PlatformCatalogCard';
import { PlatformCourseCover, PlatformCourseLabels } from '@/components/platform/PlatformCourseCatalog';
import { useCopy } from '@/hooks/useCopy';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang, type Lang } from '@/i18n/tr';
import { useOwnerKey } from '@/lib/auth-store';
import { creatorProfileHrefForWcaId } from '@/lib/creator-profile';
import { commerceMoney } from '@/lib/platform-commerce-format';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { eventDisplayName } from '@/lib/wca-events';
import { teacherPortrait, teacherIdentityStylePhoto, fetchMyTeacherDirectory, type DirectoryImage, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import {
  directoryContactGroups, directoryModeLabel, directoryProfileNames, directoryTagEvent, directoryWebsiteLabel,
  isDirectoryHttpUrl, teacherProfileLayoutForRender, localDirectoryTags, localDirectoryText, sortDirectoryTags, splitDirectoryBio,
} from '@/lib/teacher-directory-presentation';
import { teacherProfileIllustration } from '@/lib/teacher-profile-illustrations';
import type { TeacherProfileCourse, TeacherProfileScript } from '@/lib/teacher-profile-data';
import { applyTeacherPageDefaults, identityLayoutSpec, type TileSize } from '@/lib/teacher-bento-layout';
import { defaultTeacherMediaPosition, photoAspects, pickBestPhotos, useTeacherPhotoMeta, type PhotoAspect } from '@/lib/teacher-bento-media';
import { TeacherMediaSeparator } from './TeacherMediaSeparator';
import { IdentityInput, TeacherIdentityFace, identityFieldLabels, type IdentityTextEditor } from './TeacherIdentityFace';
import { TeacherWidgetContent } from './TeacherWidgetContent';
import { TeacherBentoGrid, type BentoControls } from './TeacherBentoGrid';
import { blockLabel, cardIcons, groups, hints } from './teacher-profile-blocks';
import { tr } from '@/i18n/tr';
import './teacher-profile.css';

const brandNames: Record<string, BrandIconName> = {
  wechat: 'wechat', qq: 'qq', youtube: 'youtube', bilibili: 'bilibili', douyin: 'douyin',
  kuaishou: 'kuaishou', xiaohongshu: 'xiaohongshu', wechatChannels: 'wechat-official',
};

export function ContactIcon({ kind }: { kind: string }) {
  if (brandNames[kind]) return <BrandIcon name={brandNames[kind]} size={17} aria-hidden="true" />;
  const Icon = kind === 'email' ? Mail : kind === 'phone' ? Phone : Globe;
  return <Icon size={17} aria-hidden="true" />;
}

function TeacherCourseCard({ course, size }: { course: TeacherProfileCourse; size?: TileSize }) {
  const t = useT();
  const lang = useLang();
  const title = localDirectoryText(course.titleZh || '', course.titleEn || '', lang);
  const summary = localDirectoryText(course.summaryZh || '', course.summaryEn || '', lang);
  const details = courseCatalogDetails({ id: course.id, title, data: course });
  const strip = size?.shape === 'strip';
  const small = isSmallTile(size);
  const lessons = details.lessonCount === undefined ? undefined : t(`${details.lessonCount} 课时`, `${details.lessonCount} lessons`);
  const puzzle = details.puzzles[0];
  const amount = course.baseAmountMinor == null ? NaN : Number(course.baseAmountMinor);
  const price = course.enrollmentMode === 'free' ? t('免费', 'Free')
    : course.enrollmentMode === 'invite' ? t('凭兑换码解锁', 'Redeem a code')
      : course.enrollmentMode === 'admin_grant' ? t('需授权', 'Access by grant')
        : Number.isFinite(amount) && amount >= 0 ? (amount === 0 ? t('免费', 'Free') : commerceMoney(amount, course.currency, lang)) : null;
  return <PlatformCatalogCard href={`/platform/courses/${encodeURIComponent(course.slug || course.id)}`} title={title}
    cover={!strip && <PlatformCourseCover {...details} sizes="(max-width: 600px) 100vw, 280px" lessonCountLabel={lessons}>
      {puzzle && <span className="platform-course-cover-puzzle">{eventDisplayName(puzzle, lang === 'zh')}</span>}
    </PlatformCourseCover>}
    labels={!small && <PlatformCourseLabels details={details} limit={4} />}
    byline={!small && summary && <p className="teacher-profile-course-summary">{summary}</p>}
    footer={<>{strip && lessons && <span className="teacher-profile-course-lessons">{lessons}</span>}
      {price && <span className="teacher-profile-course-price">{price}</span>}</>}
  />;
}

function CourseFeed({ courses, size }: { courses: TeacherProfileCourse[]; size?: TileSize }) {
  const items = isSmallTile(size) ? courses.slice(0, 1) : courses;
  return <div className="teacher-profile-courses" data-single={items.length === 1 || undefined}>
    {items.map(course => <TeacherCourseCard key={course.id} course={course} size={size} />)}
  </div>;
}

function TeacherBio({ body }: { body: string }) {
  const t = useT();
  const copy = useRef<HTMLDivElement>(null);
  const id = useId();
  const [canExpand, setCanExpand] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const content = copy.current;
    if (!content) return;
    const measure = () => setCanExpand(content.scrollHeight > 12 * parseFloat(getComputedStyle(content).lineHeight) + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [body]);
  return <div className="teacher-profile-bio">
    <div ref={copy} id={id} className="teacher-profile-bio-copy" data-collapsed={canExpand && !expanded}>{body}</div>
    {canExpand && <MoreToggle expanded={expanded} aria-controls={id} onToggle={() => setExpanded(value => !value)}>
      {expanded ? t('收起简介', 'Show less') : t('展开简介', 'Read full biography')}
    </MoreToggle>}
  </div>;
}

function useProfileSections(root: React.RefObject<HTMLDivElement | null>, sectionIds: string, preview: boolean) {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    if (preview) return;
    const sections = [...(root.current?.querySelectorAll<HTMLElement>('[data-profile-section]:not(#identity)') ?? [])];
    if (!sections.length) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const threshold = Math.min(220, window.innerHeight * .25);
        const scroller = document.scrollingElement;
        const atEnd = scroller && scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 8;
        const current = (atEnd ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= threshold)) ?? sections[0];
        setActive(current.id);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? null : new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target as HTMLElement;
          if (entry.boundingClientRect.top > 140) section.dataset.revealed = 'true';
          observer?.unobserve(section);
        }
      }, { threshold: .12 });
    sections.forEach(section => observer?.observe(section));
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [root, sectionIds, preview]);
  return active;
}

function PhotoLightbox({ photos, start, name, onClosed }: { photos: DirectoryImage[]; start: number; name: string; onClosed: () => void }) {
  const t = useT();
  const lang = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [index, setIndex] = useState(start);
  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>('.teacher-profile-photo-close')?.focus();
  }, []);
  const { motionRef, close } = useDialogMotion(() => {
    dialog.current?.close();
    onClosed();
  }, { surface: true });
  const backdrop = useModalDismiss(close);
  const step = (offset: number) => setIndex(value => (value + offset + photos.length) % photos.length);
  const photo = photos[index];
  const caption = localDirectoryText(photo.captionZh, photo.captionEn, lang);
  return <dialog ref={dialog} className="teacher-profile-lightbox" aria-labelledby={titleId}
    {...backdrop} onCancel={event => { event.preventDefault(); close(); }} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (photos.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
    <div className="teacher-profile-lightbox-panel" ref={motionRef}>
      <header><h2 id={titleId}>{t('教学照片', 'Teaching photos')}</h2>
        <ClearButton variant="standalone" className="teacher-profile-photo-close" ariaLabel={t('关闭照片', 'Close photo')} onClick={close} /></header>
      <figure>
        <img src={photo.url} alt={caption || name} />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
      {photos.length > 1 && <div className="teacher-profile-photo-controls">
        <button type="button" className="teacher-profile-photo-step" aria-label={t('上一张', 'Previous photo')} onClick={() => step(-1)}><ChevronLeft aria-hidden /></button>
        <span aria-live="polite">{index + 1} / {photos.length}</span>
        <button type="button" className="teacher-profile-photo-step" aria-label={t('下一张', 'Next photo')} onClick={() => step(1)}><ChevronRight aria-hidden /></button>
      </div>}
    </div>
  </dialog>;
}

type Sections = { courses?: TeacherProfileCourse[]; scripts?: TeacherProfileScript[] };
type InlineCardEditor = {
  change: (block: TeacherProfileCustomBlock) => void;
  onPhotos?: (replaceId?: number) => void;
  onAddPhoto?: () => void;
  configureEmbed?: (face: ReactNode) => ReactNode;
  needsSpace?: boolean;
};

type ProfilePreview = {
  language?: Lang;
  bento?: BentoControls;
  custom?: InlineCardEditor;
  legacy?: ReactNode;
  identity?: {
    fields?: IdentityTextEditor;
    onRemovePhoto?: () => void;
    onSpecialties?: () => void;
    specialtiesOpen?: boolean;
    biographyRef?: Ref<HTMLTextAreaElement>;
    onPhoto?: (slot: ActiveIdentityPhotoSlot, aspect: PhotoAspect) => void;
    onHide: (field: 'intro' | 'specialties') => void;
    onShow: (field: 'intro' | 'specialties') => void;
  };
};

function isSmallTile(size?: TileSize) {
  return Boolean(size && (size.shape === 'strip' || size.tier === 'xs'));
}

function isLargeTile(size?: TileSize) {
  return size?.tier === 'lg' || size?.tier === 'xl';
}

function CardGallery({ photos, name, open, aspects, captions = true, remaining = 0, editPhoto, mosaic = false }: {
  photos: DirectoryImage[]; name: string; open?: (index: number) => void; aspects?: PhotoAspect[]; captions?: boolean; remaining?: number;
  editPhoto?: (image: DirectoryImage, label: string) => ReactNode; mosaic?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const composition = photos.length > 4 ? 'multi' : photos.length > 2 ? 'feature' : photos.length === 1 ? 'single' : 'pair';
  return <div className="teacher-profile-gallery" data-layout={composition} data-mosaic={mosaic ? Math.min(photos.length, 4) : undefined}>
    {photos.map((image, index) => {
      const caption = localDirectoryText(image.captionZh, image.captionEn, lang);
      const label = caption || t(`照片 ${index + 1}`, `Photo ${index + 1}`);
      const editing = editPhoto?.(image, label);
      return <figure key={image.id} data-photo-id={image.id}
        style={aspects && { '--gallery-photo-ratio': aspects[index]?.join(' / ') } as CSSProperties}>
        {open ? <button type="button" className="teacher-profile-gallery-button" onClick={() => open(index)} aria-label={t(`放大${label}`, `Enlarge ${label}`)}>
          <img src={image.url} alt={caption || name} loading="lazy" decoding="async" />
          <ZoomIn size={17} className="teacher-profile-zoom" aria-hidden />
          {remaining > 0 && index === photos.length - 1 && <span className="teacher-profile-photo-count">+{remaining}</span>}
        </button> : <div className="teacher-profile-gallery-button"><img src={image.url} alt="" /></div>}
        {editing}
        {captions && caption && <figcaption>{caption}</figcaption>}
      </figure>;
    })}
  </div>;
}

function ProfileCard({ title, titleHidden, headingLink, children, image, eyebrow, icon: Icon, metric, anchor, supplementaryMedia, details, variant = 'auto', align = 'start', captionless, embedType, mediaLayout, photo, authored, shortcut, composition, emptyMedia, mediaPosition, mediaRatio, verticalAlign, resizeMedia }: {
  title: ReactNode; headingLink?: string; children?: ReactNode; image?: ReactNode; eyebrow?: string; icon?: typeof cardIcons.image;
  metric?: string; anchor?: ReactNode; variant?: string; align?: string; captionless?: boolean;
  embedType?: NonNullable<ReturnType<typeof teacherWidgetSource>>['type']; photo?: boolean; authored?: boolean;
  supplementaryMedia?: ReactNode; details?: ReactNode; titleHidden?: boolean;
  mediaLayout?: 'side' | 'banner' | 'audio-cover'; shortcut?: boolean;
  composition?: 'stack' | 'split' | 'compact' | 'cover' | 'text' | 'quote'; emptyMedia?: boolean;
  mediaPosition?: TeacherMediaPosition; mediaRatio?: number; verticalAlign?: TeacherVerticalAlign;
  resizeMedia?: (ratio?: number) => void;
}) {
  const copyFirst = embedType === 'audio' || embedType === 'github' || embedType === 'link' || embedType === 'cuberoot';
  const cover = variant === 'cover' && Boolean(image) && !embedType;
  const media = image && <div className="teacher-card-media">{image}</div>;
  return <div className="teacher-card" data-variant={cover ? 'cover' : variant === 'cover' ? 'auto' : variant} data-align={align}
    data-media={Boolean(image) || undefined} data-captionless={captionless || undefined} data-embed-type={embedType}
    data-authored={authored || undefined} data-photo={photo || undefined} data-shortcut={shortcut || undefined}
    data-card-composition={composition} data-slot-position={mediaPosition} data-media-ratio={mediaRatio !== undefined || undefined} data-vertical-align={verticalAlign}
    style={mediaRatio === undefined ? undefined : { '--card-media-ratio': `${Math.round(mediaRatio * 100)}%` } as CSSProperties} data-empty-media={emptyMedia || undefined} data-copy-first={copyFirst || undefined} data-media-layout={mediaLayout}>
    {!copyFirst && media}
    {!captionless && (title || children || eyebrow || Icon || metric || anchor) && <div className="teacher-card-copy" data-card-excerpt>
      {(eyebrow || Icon) && <div className="teacher-card-eyebrow">{Icon && <Icon size={12} aria-hidden />}{eyebrow && <span data-card-excerpt>{eyebrow}</span>}</div>}
      {metric && <p className="teacher-card-metric" data-card-excerpt>{metric}</p>}
      {title && <h2 className={titleHidden ? 'sr-only' : undefined} data-card-excerpt>{headingLink ? <a className="teacher-card-source-title" href={headingLink} target="_blank" rel="noreferrer">
        {embedType === 'link' && <Globe size={14} aria-hidden />}{title}{embedType !== 'link' && <> <ArrowUpRight size={14} aria-hidden /></>}
      </a> : title}</h2>}
      {children}
      {details}
      {anchor}
    </div>}
    {copyFirst && media}
    {supplementaryMedia && <div className="teacher-card-leading">{supplementaryMedia}</div>}
    {resizeMedia && <TeacherMediaSeparator onChange={resizeMedia} mediaPosition={mediaPosition} mediaRatio={mediaRatio} />}
  </div>;
}

function CustomProfileBlock({ block, title, images, name, open, empty, size, photoMeta, editor, dynamicContent }: {
  block: TeacherProfileCustomBlock; title: string; images: DirectoryImage[]; name: string;
  open: (photos: DirectoryImage[], index: number) => void; empty: boolean;
  size?: TileSize; photoMeta?: TeacherPhotoMeta; editor?: InlineCardEditor; dynamicContent?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const body = localDirectoryText(block.bodyZh, block.bodyEn, lang).trim();
  const keys = tr({ zh: { title: 'titleZh', body: 'bodyZh' }, en: { title: 'titleEn', body: 'bodyEn' } } as const, lang);
  const isHeading = block.kind === 'section' || block.variant === 'heading';
  const quote = block.variant === 'editorial';
  const titleLabel = isHeading ? t('标题', 'Heading') : quote ? t('署名或标题', 'Attribution or title') : t('标题', 'Title');
  const bodyLabel = block.kind === 'embed' ? t('补充说明', 'Description') : isHeading ? t('副标题', 'Subtitle') : quote ? t('引言', 'Quote') : t('正文', 'Text');
  const titleInput = editor && <IdentityInput value={block[keys.title]} label={titleLabel} placeholder={titleLabel}
    maxLength={120} change={value => editor.change({ ...block, [keys.title]: value })} />;
  const bodyInput = editor && (isHeading
    ? <IdentityInput value={block[keys.body]} label={bodyLabel} placeholder={bodyLabel}
        maxLength={1600} change={value => editor.change({ ...block, [keys.body]: value })} />
    : <textarea className="teacher-inline-body" rows={1} aria-label={bodyLabel} placeholder={bodyLabel}
        value={block[keys.body]} maxLength={1600} onChange={event => editor.change({ ...block, [keys.body]: event.target.value })} />);
  if (isHeading) return <header className="teacher-profile-section-heading" data-align={block.align} data-divider={block.divider || undefined}>
    {(titleInput || title || empty) && <h2 data-card-excerpt>{titleInput || title || t('分区标题', 'Section heading')}</h2>}
    {(bodyInput || body) && <p data-card-excerpt>{bodyInput || body}</p>}
  </header>;
  const href = block.href && isTeacherProfileLink(block.href) ? block.href : '';
  const label = localDirectoryText(block.labelZh ?? '', block.labelEn ?? '', lang);
  const photos = teacherCardImageIds(block).flatMap(id => images.filter(image => image.id === id));
  const source = teacherWidgetSource(block.source ?? '');
  const embedType = block.kind === 'embed' && source ? (source.type === 'embed' && source.media === 'video' ? 'video' : source.type) : undefined;
  const sourceTitle = title || (source && !['map', 'contact', 'cuberoot'].includes(source.type) ? new URL(source.href).hostname : blockLabel(block));
  const large = isLargeTile(size);
  const audioArtwork = large && embedType === 'audio' && photos.length > 0;
  const aspects = audioArtwork ? [[1, 1] as const] : size && photoAspects(size, block.kind === 'embed' ? 'embed' : 'card', block.variant === 'cover');
  const cover = block.kind === 'card' && block.variant === 'cover';
  const illustration = block.kind === 'card' && block.coverImageId !== null ? teacherProfileIllustration(block.illustration) : undefined;
  const matched = cover ? block.coverImageId === undefined ? photos.slice(0, 1) : images.filter(image => image.id === block.coverImageId) : block.kind === 'card' ? photos.slice(0, aspects?.length ?? 4) : aspects ? pickBestPhotos(photos, aspects, photoMeta) : photos;
  const galleryPhotos = matched.length || !illustration ? matched : [illustration];
  const addPhotoLabel = cover ? t('添加封面照片', 'Add a cover photo') : t('添加照片', 'Add photos');
  const movePhoto = (id: number, delta: number) => {
    const ids = teacherCardImageIds(block);
    const from = ids.indexOf(id);
    const to = from + delta;
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    editor?.change({ ...block, imageId: undefined, imageIds: ids });
  };
  const gallery = galleryPhotos.length > 0 && <CardGallery photos={galleryPhotos} name={name} aspects={aspects}
    mosaic={block.kind === 'card'} captions={block.kind !== 'card' && !audioArtwork && (!size || Boolean(large))}
    remaining={block.kind === 'card' && !cover ? Math.max(0, photos.length - galleryPhotos.length) : undefined}
    open={index => cover || !matched.length ? open(galleryPhotos, index) : open(photos, photos.findIndex(photo => photo.id === matched[index].id))}
    editPhoto={editor && block.kind === 'card' ? (image, label) => {
      const index = photos.indexOf(image);
      const remove = () => editor.change(cover ? { ...block, coverImageId: null, illustration: undefined }
        : { ...block, illustration: undefined, imageId: undefined, imageIds: photos.filter(photo => photo.id !== image.id).map(photo => photo.id) });
      return <div className="teacher-inline-photo-actions">
        {cover || galleryPhotos.length === 1
          ? <button type="button" className="platform-button" onClick={() => editor.onPhotos?.(cover || image === illustration ? undefined : image.id)}>{t('换图', 'Replace photo')}</button>
          : <>
            {index > 0 && <button type="button" className="platform-button" onClick={() => movePhoto(image.id, -1)}
              aria-label={t(`前移 ${label}`, `Move ${label} earlier`)}><ChevronLeft size={14} aria-hidden /></button>}
            {index < photos.length - 1 && <button type="button" className="platform-button" onClick={() => movePhoto(image.id, 1)}
              aria-label={t(`后移 ${label}`, `Move ${label} later`)}><ChevronRight size={14} aria-hidden /></button>}
          </>}
        <button type="button" className="platform-button" onClick={event => { event.stopPropagation(); remove(); }}
          aria-label={t(`移除 ${label}`, `Remove ${label}`)}><X size={14} aria-hidden /></button>
      </div>;
    } : undefined} />;
  const eyebrow = localDirectoryText(block.eyebrowZh ?? '', block.eyebrowEn ?? '', lang);
  const hasCaption = Boolean(title.trim() || body.trim() || eyebrow.trim() || label.trim() || block.icon || block.metric || href);
  const mediaOnly = embedType && (['video', 'map', 'github'].includes(embedType));
  const contactStrip = embedType === 'contact' && size?.shape === 'strip';
  const captionless = Boolean(embedType && (contactStrip || !editor && !hasCaption || mediaOnly && block.hideCaption));
  const media = source && (source.type === 'cuberoot' ? dynamicContent : <TeacherWidgetContent source={source} title={sourceTitle}
    captionTitle={Boolean(embedType && !captionless && title.trim())}
    customCover={embedType && !audioArtwork ? photos[0]?.url : undefined} />);
  const photoPrompt = editor?.onPhotos && !quote && !gallery && !media && (cover || empty) && <button className="teacher-inline-add-photo"
    type="button" onClick={() => (editor.onAddPhoto ?? editor.onPhotos)?.()}><ImagePlus size={20} aria-hidden />{addPhotoLabel}</button>;
  const image = embedType ? media : !quote && (gallery || media || photoPrompt);
  const composition = block.kind !== 'card' ? undefined : quote ? 'quote'
    : !image ? 'text' : cover ? 'cover' : !(editor || hasCaption) ? 'stack' : size?.shape === 'landscape' || size?.shape === 'strip' ? 'split'
    : size?.shape === 'compact' ? 'compact' : 'stack';
  const details = embedType && <>
    {source?.type === 'map' && size?.shape !== 'compact' && size?.shape !== 'strip' &&
      <div className="teacher-map-details"><span className="bento-coordinates">{source.coordinates.join(', ')}</span>
        <a className="teacher-card-link" href={source.href} target="_blank" rel="noreferrer">
          {t('打开地图', 'Open map')}<ArrowUpRight size={15} aria-hidden />
        </a></div>}
    {(!size || large) && gallery && !audioArtwork && photos.length > 1 && <div className="teacher-card-supplement">{gallery}</div>}
  </>;
  const linkText = label || title || t('打开链接', 'Open link');
  const linkCopy = label || (!title ? linkText : '');
  const link = href && (href.startsWith('/')
    ? <AppLink className="teacher-card-link" href={href} prefetch={false} aria-label={linkText}>{linkCopy && <span data-card-excerpt>{linkCopy}</span>}<ArrowUpRight size={15} aria-hidden /></AppLink>
    : <a className="teacher-card-link" href={href} target="_blank" rel="noreferrer" aria-label={linkText}>{linkCopy && <span data-card-excerpt>{linkCopy}</span>}<ArrowUpRight size={15} aria-hidden /></a>);
  const headingLink = !editor && !href && block.kind === 'embed' && source?.type !== 'contact' && source?.type !== 'cuberoot' ? source?.href : undefined;
  const sourceLink = headingLink && !title && source?.type !== 'map' && source?.type !== 'link'
    ? <a className="teacher-source-link" href={headingLink} target="_blank" rel="noreferrer" aria-label={t('打开原链接', 'Open source')}><ArrowUpRight size={15} aria-hidden /></a> : undefined;
  const anchorOnly = block.kind === 'card' && size?.shape === 'compact' && Boolean(title || block.metric || image);
  const copy = anchorOnly ? '' : block.kind !== 'embed' && isSmallTile(size) && body.includes('\n') ? body.split('\n').find(line => line.trim()) ?? body : body;
  const heading = titleInput || (empty ? blockLabel(block) : title.trim());
  const framedMedia = embedType === 'video' || embedType === 'map' || embedType === 'embed' || embedType === 'image';
  const sideMedia = size && (size.shape === 'strip' || embedType !== 'embed' && size.w >= 2 && size.h <= 1);
  const mediaLayout = framedMedia && size ? (sideMedia ? 'side' : 'banner') : undefined;
  const standard = block.kind === 'card' && (block.variant === undefined || block.variant === 'auto');
  const visualEmbed = source && ['map', 'video', 'image', 'link', 'github', 'embed'].includes(source.type);
  const arrangedMedia = image && (editor || hasCaption) && (standard || visualEmbed && !captionless && block.mediaPosition);
  const slotPosition = arrangedMedia ? block.mediaPosition ?? defaultTeacherMediaPosition(size) : undefined;
  const face = <ProfileCard authored photo={source ? source.type === 'image' && !photos.length : galleryPhotos.length > 0} composition={composition} emptyMedia={Boolean(photoPrompt)} title={heading} headingLink={headingLink || undefined} image={image} eyebrow={eyebrow}
    mediaPosition={slotPosition} mediaRatio={slotPosition ? block.mediaRatio : undefined} verticalAlign={block.verticalAlign}
    resizeMedia={standard && editor && slotPosition && size?.shape !== 'compact' && size?.shape !== 'strip'
      ? mediaRatio => editor.change({ ...block, mediaRatio }) : undefined}
    supplementaryMedia={audioArtwork && gallery} details={details} icon={block.icon && Object.hasOwn(cardIcons, block.icon) ? cardIcons[block.icon as keyof typeof cardIcons] : undefined}
    mediaLayout={audioArtwork ? 'audio-cover' : mediaLayout} shortcut={block.kind === 'card' && !empty && !body && !image}
    metric={block.metric} anchor={link || sourceLink} variant={block.variant} align={block.align} captionless={captionless} embedType={embedType}>
    {bodyInput || copy ? (quote ? <blockquote className="teacher-card-body" data-card-excerpt>{bodyInput || copy}</blockquote>
      : <p className="teacher-card-body" data-card-excerpt>{bodyInput || copy}</p>)
      : empty && !photoPrompt && <p className="teacher-bento-hint">{tr(hints[block.kind], lang)}</p>}
  </ProfileCard>;
  return editor?.configureEmbed ? editor.configureEmbed(face) : face;
}

export function TeacherProfileOwnerAction({ profileId }: { profileId: number }) {
  const t = useT();
  const ownerKey = useOwnerKey();
  const [verifiedOwner, setVerifiedOwner] = useState('');
  useEffect(() => {
    if (!ownerKey) return;
    const controller = new AbortController();
    void fetchMyTeacherDirectory(controller.signal).then(entries => {
      if (!controller.signal.aborted) setVerifiedOwner(entries.some(entry => entry.id === profileId && entry.ownerKey === ownerKey
        && entry.instructorStatus === 'active') ? ownerKey : '');
    }).catch(() => {});
    return () => controller.abort();
  }, [ownerKey, profileId]);
  return ownerKey && verifiedOwner === ownerKey
    ? <AppLink href="/platform/instructor/profile" className="teacher-profile-edit" prefetch={false}>{t('编辑主页', 'Edit profile')}</AppLink>
    : null;
}

function PublicTeacherProfile({ profile, courses = [], scripts = [], preview }: Sections & { profile: TeacherDirectoryEntry; preview?: ProfilePreview }) {
  const t = useT();
  const siteLanguage = useLang();
  const lang = preview?.language ?? siteLanguage;
  const previewing = Boolean(preview);
  const [openPhoto, setOpenPhoto] = useState<{ photos: DirectoryImage[]; index: number } | null>(null);
  const { copy, copiedKey, feedback } = useCopy({ scope: String(profile.id) });
  const content = useRef<HTMLDivElement>(null);
  const names = directoryProfileNames(profile);
  const name = t(names.zh, names.en) || t('你的名称', 'Your name');
  const storedLayout = teacherProfileLayoutForRender(profile.profileLayout, Boolean(preview), profile.kind);
  const movableIdentity = profile.kind === 'teacher';
  const layout = movableIdentity ? withoutDuplicateTeacherAbout(withTeacherIdentity(applyTeacherPageDefaults(storedLayout))) : storedLayout;
  const courseId = layout.blocks.find(block => block.kind === 'courses')?.courseId;
  const courseFromSource = (id: string) => courses.filter(course => course.id === id || course.slug === id);
  const displayedCourses = courseId ? courses.filter(course => course.id === courseId) : courses;
  const alternate = t(names.en, names.zh);
  const editingCanvas = Boolean(preview?.bento);
  const location = preview?.identity ? tr({ zh: profile.locationZh, en: profile.locationEn }, lang)
    : localDirectoryText(profile.locationZh, profile.locationEn, lang);
  const specialties = editingCanvas ? tr({ zh: profile.specialtiesZh, en: profile.specialtiesEn }, lang)
    : localDirectoryTags(profile.specialtiesZh, profile.specialtiesEn, lang);
  const tags = sortDirectoryTags(specialties);
  const biography = editingCanvas ? tr({ zh: profile.descriptionZh, en: profile.descriptionEn }, lang)
    : localDirectoryText(profile.descriptionZh, profile.descriptionEn, lang);
  const { lead, body } = splitDirectoryBio(biography);
  const portrait = teacherPortrait(profile);
  const photoMeta = useTeacherPhotoMeta(profile.images, layout.photoMeta);
  const galleryPortrait = profile.images.find(image => image.kind === 'portrait');
  const gallery = profile.images.filter(image => image.id !== galleryPortrait?.id);
  const magazineCover = layout.template === 'magazine' && gallery.find(image => image.kind === 'teaching' || image.kind === 'organization');
  const { direct, social, note } = directoryContactGroups(profile.contacts);
  const website = isDirectoryHttpUrl(profile.website) ? profile.website : '';
  const hasContact = Boolean(website || direct.length || social.length || note)
    && layout.blocks.some(block => block.kind === 'contact');
  const creator = creatorProfileHrefForWcaId(profile.wcaId);
  const builtins: Record<TeacherProfileBuiltin, { title: string; visible: boolean }> = {
    identity: { title: t('个人名片', 'Profile card'), visible: movableIdentity },
    about: { title: t('关于我', 'About'), visible: Boolean(lead || body || tags.length) },
    courses: { title: t('在线课程', 'Online courses'), visible: displayedCourses.length > 0 },
    teaching: { title: t('教学现场', 'In class'), visible: gallery.length > 0 },
    scripts: { title: t('直播话术', 'Livestream scripts'), visible: scripts.length > 0 },
    contact: { title: t('联系与关注', 'Contact and follow'), visible: hasContact },
  };
  const sections = layout.blocks.flatMap<{ id: string; title: string; block: TeacherProfileBlock; visible: boolean; content: ReactNode }>(block => {
    const id = teacherProfileBlockId(block);
    if (!isTeacherProfileCustomBlock(block)) {
      const { title, visible } = builtins[block.kind];
      return visible || preview?.bento ? [{ id, title, block, visible, content: null }] : [];
    }
    const title = localDirectoryText(block.titleZh, block.titleEn, lang);
    const body = localDirectoryText(block.bodyZh, block.bodyEn, lang);
    const source = teacherWidgetSource(block.source ?? '');
    const heading = block.kind === 'section' || block.variant === 'heading';
    const available = source?.type !== 'cuberoot' ? Boolean(source)
      : source.resource === 'scripts' ? scripts.length > 0
      : source.courseId ? courseFromSource(source.courseId).length > 0 : courses.length > 0;
    const visible = Boolean(title || body || !heading && (block.metric || isTeacherProfileLink(block.href ?? '') || block.icon
      || block.eyebrowZh || block.eyebrowEn || available || block.illustration && block.coverImageId !== null || block.coverImageId && profile.images.some(image => image.id === block.coverImageId)
      || teacherCardImageIds(block).some(imageId => profile.images.some(image => image.id === imageId))));
    return visible || preview?.bento ? [{ id, title: title || tr(groups[block.kind].label, lang), block, visible,
      content: <CustomProfileBlock block={block} title={title} images={profile.images} name={name} empty={!visible} open={(photos, index) => setOpenPhoto({ photos, index })} /> }] : [];
  });
  const indexSections = sections.filter(section => section.id !== 'identity');
  const sectionIds = indexSections.map(section => section.id).join(' ');
  const active = useProfileSections(content, sectionIds, previewing);
  const shareLabel = t('分享主页', 'Share profile');
  const share = () => {
    const path = `${lang === 'zh' ? '/zh' : ''}/platform/teachers/${profile.id}`;
    void copy(new URL(path, window.location.origin).href, 'share');
  };

  const cover = magazineCover && <div className="teacher-profile-magazine-cover"><img src={magazineCover.url} alt="" /></div>;
  const pageIndex = layout.template !== 'bento' && indexSections.length >= 3 && <nav className="teacher-profile-index" aria-label={t('页内目录', 'On this page')}>
    {indexSections.map(({ id, title }, index) => <a href={`#${id}`} key={id} aria-current={(active ?? indexSections[0]?.id) === id ? 'location' : undefined}>
      <span aria-hidden>{String(index + 1).padStart(2, '0')}</span>{title}
    </a>)}
  </nav>;
  const publicActions = !preview && <>
    <Tooltip content={shareLabel}>{trigger => <button {...trigger} type="button" className="teacher-profile-icon-button"
      onClick={share} aria-label={shareLabel}>{copiedKey === 'share' ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}</button>}</Tooltip>
    <TeacherProfileOwnerAction profileId={profile.id} />
  </>;
  const identityFacts = <>
    {location && <li><MapPin size={16} aria-hidden /><span>{location}</span></li>}
    <li><GraduationCap size={16} aria-hidden /><span>{directoryModeLabel(profile.teachingMode, lang)}</span></li>
    {profile.wcaId && <li><PersonLink wcaId={profile.wcaId}>WCA {profile.wcaId}</PersonLink></li>}
    {website && <li><Globe size={16} aria-hidden /><a href={website} target="_blank" rel="noreferrer">{directoryWebsiteLabel(website)}</a></li>}
    {creator && <li><UserRound size={16} aria-hidden /><AppLink href={creator} prefetch={false}>{t('完整个人介绍', 'Full profile')}</AppLink></li>}
  </>;
  const IdentityTag = movableIdentity ? 'div' : 'aside';
  const identity = teacherIdentityCard(layout);
  const specialty = (tag: string) => {
    const event = directoryTagEvent(tag);
    return <>{event && <EventIcon event={event} aria-hidden />}{tag}</>;
  };
  const identityPreview = preview?.identity;
  const renderIdentity = (size: TileSize, block: TeacherIdentityCard | undefined, columns: GridColumns, expanded: boolean, editing: boolean) => {
    const spec = identityLayoutSpec(size, block);
    const slot = spec.photo.slot;
    const primary = teacherIdentityStylePhoto({ ...profile, profileLayout: layout }, slot);
    const fields = editing ? identityPreview?.fields : undefined;
    const placeholder = (label: string) => <span className="identity-preview-placeholder">{label}</span>;
    const plan = identityContentPlan(size, block, { columns });
    const shown = (field: IdentityField) => plan[field].state === 'shown' || Boolean(expanded &&
      (field === 'intro' ? block?.showIntro !== false : field === 'specialties' ? block?.showSpecialties !== false : true));
    const cityKey = tr({ zh: 'locationZh', en: 'locationEn' } as const, lang);
    const wcaLabel = profile.wcaId ? `WCA ${profile.wcaId}` : t('添加 WCA ID', 'Add WCA ID');
    const editableWca = fields && !fields.wcaIdReadOnly;
    const wcaFact = shown('wcaId') && (profile.wcaId || editableWca) && <li data-identity-field="wcaId">
      {editableWca ? <IdentityInput label={tr(identityFieldLabels.wcaId, lang)} value={fields.values.wcaId}
        placeholder={t('添加 WCA ID', 'Add WCA ID')} maxLength={10} autoComplete="off" autoCapitalize="characters"
        change={value => fields.change('wcaId', value)} />
        : fields ? <span>{wcaLabel}</span> : <PersonLink wcaId={profile.wcaId}>{wcaLabel}</PersonLink>}
    </li>;
    const facts = <>
      {shown('location') && (location || fields) && <li data-identity-field="location"><MapPin size={16} aria-hidden />{fields ? <IdentityInput label={tr(identityFieldLabels.location, lang)}
        placeholder={t('添加所在城市', 'Add city')} value={fields.values[cityKey]} change={value => fields.change(cityKey, value)} /> : location ? <span>{location}</span> : placeholder(tr(identityFieldLabels.location, lang))}</li>}
      {shown('teachingMode') && <li data-identity-field="teachingMode"><GraduationCap size={16} aria-hidden />{fields ? <CompactSelect ariaLabel={tr(identityFieldLabels.teachingMode, lang)}
        label={directoryModeLabel(profile.teachingMode, lang)} value={profile.teachingMode} unstyledTrigger
        triggerClassName="identity-inline-button"
        items={(['both', 'online', 'in_person'] as const).map(value => ({ value, label: directoryModeLabel(value, lang) }))}
        onChange={value => fields.change('teachingMode', value)} />
        : <span>{directoryModeLabel(profile.teachingMode, lang)}</span>}</li>}
      {wcaFact}
    </>;
    return <TeacherIdentityFace language={lang} spec={spec} size={size} block={block} name={name} alternate={shown('alternate') ? alternate : ''}
      portrait={primary} verified={profile.instructorStatus === 'active'}
      facts={facts} fields={fields && { ...fields, alternateVisible: shown('alternate') }}
      lead={shown('intro') ? biography : ''}
      specialties={shown('specialties') ? tags : []}
      showIntro={shown('intro')} showSpecialties={shown('specialties')}
      onHide={fields ? identityPreview?.onHide : undefined} onShow={fields ? identityPreview?.onShow : undefined}
      expanded={expanded} biographyRef={identityPreview?.biographyRef}
      removePortrait={identityPreview?.onRemovePhoto} onSpecialties={identityPreview?.onSpecialties}
      specialtiesOpen={identityPreview?.specialtiesOpen}
      uploadPortrait={identityPreview?.onPhoto ? ratio => identityPreview.onPhoto?.(slot, ratio) : undefined}
      renderSpecialty={specialty}
      openPortrait={!preview?.bento && primary ? () => setOpenPhoto({ photos: [primary], index: 0 }) : undefined} />;
  };
  const identityFace = !movableIdentity && <IdentityTag className="teacher-profile-identity">
    {!movableIdentity && cover}
    <div className="teacher-profile-portrait">
      <span aria-hidden>{[...name][0]?.toLocaleUpperCase() || <UserRound />}</span>
      {portrait && <img key={portrait.url} src={portrait.url} alt={localDirectoryText(portrait.captionZh, portrait.captionEn, lang) || name}
        onError={event => { event.currentTarget.hidden = true; }} />}
    </div>
    <div className="teacher-profile-names">
      {profile.instructorStatus === 'active' && <span className="teacher-profile-verified af-glass-surface"><BadgeCheck size={15} aria-hidden />{t('认证讲师', 'Verified instructor')}</span>}
      <h1>{name}</h1>
      {alternate && alternate !== name && <p>{alternate}</p>}
    </div>
    <ul className="teacher-profile-facts">{identityFacts}</ul>
    <div className="teacher-profile-actions">
      {hasContact && <a className="teacher-profile-primary" href="#contact">{t('联系讲师', 'Contact instructor')}</a>}
      {!movableIdentity && publicActions}
    </div>
    {!movableIdentity && pageIndex}
  </IdentityTag>;

  const sectionContent: Record<TeacherProfileBuiltin, (size?: TileSize) => ReactNode> = {
    identity: () => identityFace,
    about: size => <>
      <div className="teacher-about-main">
        {(lead || isSmallTile(size) && body) && <p className="teacher-profile-lead" data-card-excerpt>{lead || body.split('\n')[0]}</p>}
        {tags.length > 0 && size?.shape !== 'strip' && <ul className="teacher-profile-tags" aria-label={t('擅长方向', 'Specialties')}>
          {(isSmallTile(size) ? tags.slice(0, 3) : tags).map(tag => <li key={tag}>{specialty(tag)}</li>)}
        </ul>}
      </div>
      {body && !isSmallTile(size) && (layout.template === 'bento' ? <div className="teacher-profile-bio-copy" data-card-excerpt>{body}</div> : <TeacherBio body={body} />)}
    </>,
    courses: size => <CourseFeed courses={displayedCourses} size={size} />,
    teaching: size => {
      const aspects = size && photoAspects(size, 'teaching', false, gallery.length);
      const slots = aspects && (isSmallTile(size) ? aspects.slice(0, 1) : aspects);
      const photos = slots ? pickBestPhotos(gallery, slots, photoMeta) : gallery;
      return <CardGallery photos={photos} name={name} aspects={slots} captions={!isSmallTile(size)} remaining={gallery.length - photos.length}
        open={index => setOpenPhoto({ photos: gallery, index: gallery.findIndex(image => image.id === photos[index].id) })} />;
    },
    scripts: size => <ul className="teacher-profile-scripts">{(isSmallTile(size) ? scripts.slice(0, 1) : scripts).map(script => <li key={script.id}>
      <AppLink href={`/teachers/scripts/${script.id}`} prefetch={false}>{localDirectoryText(script.titleZh, script.titleEn, lang)}<ArrowUpRight size={16} aria-hidden /></AppLink>
    </li>)}</ul>,
    contact: () => {
      const hasMethods = direct.length > 0 || Boolean(note);
      const hasLinks = Boolean(website) || social.length > 0;
      const showGroupTitles = hasMethods && hasLinks;
      return <>
        {hasMethods && <div className="teacher-contact-methods">
          {showGroupTitles && <h3>{t('咨询方式', 'Get in touch')}</h3>}
          {direct.length > 0 && <ul className="teacher-profile-contact-list">{direct.map(({ key, label, value, href }) => {
            const field = t(label.zh, label.en);
            const copied = copiedKey === key;
            const copyLabel = copied ? t('已复制', 'Copied') : t(`复制${field}`, `Copy ${field}`);
            return <li key={key}>
              <span className="teacher-profile-contact-label"><ContactIcon kind={key} />{field}</span>
              {href ? <a href={href} className="teacher-profile-contact-value">{value}</a> : <span className="teacher-profile-contact-value">{value}</span>}
              <Tooltip content={copyLabel}>{trigger => <button {...trigger} className="teacher-profile-icon-button teacher-profile-copy-button" type="button" aria-label={copyLabel}
                onClick={() => void copy(value, key)}>{copied ? <>{copyLabel}<Check size={14} aria-hidden /></> : <Copy size={16} aria-hidden />}</button>}</Tooltip>
            </li>;
          })}</ul>}
          {note && <p className="teacher-profile-contact-note">{note}</p>}
        </div>}
        {hasLinks && <div className="teacher-contact-links">
          {showGroupTitles && <h3>{t('关注与主页', 'Links and social profiles')}</h3>}
          <ul className="teacher-profile-social">
            {website && <li><a href={website} target="_blank" rel="noreferrer"><ContactIcon kind="website" />{t('个人网站', 'Website')}<ExternalLink size={13} aria-hidden /></a></li>}
            {social.map(({ key, label, value, href }) => <li key={key}>
              {href ? <a href={href} target="_blank" rel="noreferrer"><ContactIcon kind={key} />{t(label.zh, label.en)}<ExternalLink size={13} aria-hidden /></a>
                : <button type="button" className="teacher-profile-social-copy" onClick={() => void copy(value, key)}><ContactIcon kind={key} /><span>{t(label.zh, label.en)}</span>
                  <span className="teacher-profile-social-value">{value}</span>{copiedKey === key ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}</button>}
            </li>)}
          </ul>
        </div>}
      </>;
    },
  };

  // A tone change must not restart the grid's intrinsic measurement pass.
  const { profileLayout: _storedLayout, ...profileFields } = profile;
  const { blocks: layoutBlocks, ...layoutOptions } = layout;
  const measuredBlocks = layoutBlocks.map(({ tone: _tone, ...block }) => block);
  return <article className="teacher-profile" data-corner-shape="native" data-template={layout.template} data-surface={layout.pageStyle?.surface} data-preset={layout.pageStyle?.preset} data-density={layout.pageStyle?.density}
    data-radius={layout.pageStyle?.radius} data-accent={layout.pageStyle?.accent} data-preview={previewing ? 'true' : undefined}
    onClickCapture={preview ? event => {
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.hash && link.pathname === window.location.pathname) return;
      // Keep the draft open when trying a visitor-facing destination.
      event.preventDefault();
      event.stopPropagation();
      if (link.protocol === 'mailto:' || link.protocol === 'tel:') window.location.href = link.href;
      else window.open(link.href, '_blank', 'noopener,noreferrer');
    } : undefined}>
    {!preview && <div className="teacher-profile-back"><PageBackLink fallback="/platform/teachers" label={t('返回讲师名录', 'Back to teachers')} />
      {movableIdentity && <div className="teacher-profile-actions">{publicActions}</div>}</div>}
    {movableIdentity && layout.identityHidden && <h1 className="sr-only">{name}</h1>}
    {movableIdentity && cover}
    {movableIdentity && pageIndex}
    <div className="teacher-profile-layout" data-identity-in-canvas={movableIdentity || undefined}>
      {!movableIdentity && identityFace}
      <div className="teacher-profile-content" ref={content}>
        {layout.template === 'bento' ? <TeacherBentoGrid blocks={layout.blocks} controls={preview?.bento} surface={layout.pageStyle?.surface}
          compact={!preview?.bento && sections.filter(section => section.visible).length < layout.blocks.length}
          contentKey={JSON.stringify([lang, profileFields, layoutOptions, measuredBlocks, photoMeta, courses, scripts])} sections={sections.map(({ block, title, visible }) => {
          const hasMore = (size: TileSize) => {
            if (isTeacherProfileCustomBlock(block)) {
              const source = block.kind === 'embed' ? teacherWidgetSource(block.source ?? '') : null;
              if (source?.type === 'cuberoot' && isSmallTile(size)) {
                return source.resource === 'courses' && courses.length > 1 || source.resource === 'scripts' && scripts.length > 1;
              }
              const count = teacherCardImageIds(block).length;
              const text = localDirectoryText(block.bodyZh, block.bodyEn, lang);
              if (block.kind === 'embed' && block.hideCaption) return false;
              return count > photoAspects(size, block.kind === 'embed' ? 'embed' : 'card').length
                || block.kind === 'card' && size.shape === 'compact' && Boolean(text && (block.titleZh || block.titleEn || block.metric || block.source || count))
                || isSmallTile(size) && block.kind !== 'section' && text.includes('\n');
            }
            if (block.kind === 'identity' && size.shape === 'compact') {
              return Boolean(block.showIntro !== false && biography.trim() || block.showSpecialties !== false && tags.length ||
                alternate && alternate !== name || profile.wcaId);
            }
            if (!isSmallTile(size)) return false;
            if (block.kind === 'about') return Boolean(body || tags.length > (size.shape === 'strip' ? 0 : 3));
            if (block.kind === 'scripts') return scripts.length > 1;
            if (block.kind === 'courses') return displayedCourses.length > 1;
            if (block.kind === 'teaching') return gallery.length > 1;
            return false;
          };
          const selected = preview?.bento?.selectedId === teacherProfileBlockId(block);
          const selectedEditor = selected ? preview?.custom : undefined;
          const expandEditor = (size: TileSize) => {
            if (block.kind === 'identity') {
              const plan = identityContentPlan(size, block, { columns: size.w > 2 ? 4 : 2 });
              return Object.values(plan).some(field => field.state === 'hiddenBySize');
            }
            return Boolean(selectedEditor && (selectedEditor.needsSpace && size.h <= 1 ||
              size.shape === 'strip' && block.kind === 'embed' && teacherWidgetSource(block.source ?? '')?.type === 'contact' ||
              block.kind === 'card' && teacherCardImageIds(block).length > photoAspects(size, 'card').length));
          };
          return { block, title, empty: !visible, hasMore, expandEditor,
            content: (size, expanded, columns, editing) => {
            const editor = editing ? selectedEditor : undefined;
            if (block.kind === 'identity') return renderIdentity(size, identity, columns, expanded, Boolean(editing));
            const dimensions = expanded ? undefined : size;
            if (isTeacherProfileCustomBlock(block)) {
              const source = teacherWidgetSource(block.source ?? '');
              const dynamic = source?.type === 'cuberoot' && (source.resource === 'scripts' ? sectionContent.scripts(dimensions)
                : <CourseFeed courses={source.courseId ? courseFromSource(source.courseId) : courses} size={dimensions} />);
              return <CustomProfileBlock block={block} title={localDirectoryText(block.titleZh, block.titleEn, lang)}
                images={profile.images} photoMeta={photoMeta} size={dimensions} editor={editor}
                dynamicContent={dynamic} name={name} empty={!visible} open={(photos, index) => setOpenPhoto({ photos, index })} />;
            }
            return <ProfileCard title={title} titleHidden={visible && block.kind === 'courses' && dimensions?.shape === 'strip'}>
              {editing && preview?.legacy}
              {visible ? sectionContent[block.kind](dimensions) : <p className="teacher-bento-hint">{tr(hints[block.kind], lang)}</p>}
            </ProfileCard>;
          } };
        })} /> : sections.map(({ id, title, block, visible, content: custom }) => {
          const body = isTeacherProfileCustomBlock(block) ? custom : sectionContent[block.kind]();
          const face = movableIdentity && block.kind !== 'identity' && !isTeacherProfileCustomBlock(block)
            ? <ProfileCard title={title}>{visible ? body : <p className="teacher-bento-hint">{tr(hints[block.kind], lang)}</p>}</ProfileCard> : body;
          return <section key={id} id={id} className="teacher-profile-section" data-profile-section data-profile-kind={block.kind}
            data-tone={movableIdentity && block.kind !== 'identity' && block.kind !== 'section' ? block.tone ?? 'surface' : undefined} aria-label={title}>
            {!movableIdentity && block.kind !== 'identity' && <h2>{title}</h2>}{face}
          </section>;
        })}
      </div>
    </div>
    <p role="status" className={feedback?.copied === false ? 'teacher-profile-copy-error' : 'sr-only'}>
      {feedback && (feedback.copied
        ? feedback.target === 'share' ? t('已复制主页链接', 'Profile link copied') : t('已复制联系方式', 'Contact copied')
        : t('复制失败，请检查剪贴板权限。', 'Copy failed. Check clipboard permissions.'))}
    </p>
    {openPhoto !== null && <PhotoLightbox photos={openPhoto.photos} start={openPhoto.index} name={name} onClosed={() => setOpenPhoto(null)} />}
  </article>;
}

export function TeacherProfilePage({ profile, courses, scripts, preview }: Sections & { profile: TeacherDirectoryEntry | null; preview?: ProfilePreview }) {
  const t = useT();
  if (profile) return <PublicTeacherProfile key={profile.id} profile={profile} courses={courses} scripts={scripts} preview={preview} />;
  return <div className="teacher-profile">
    <div className="teacher-profile-back"><PageBackLink fallback="/platform/teachers" label={t('返回讲师名录', 'Back to teachers')} /></div>
    <section className="platform-teacher-empty">
      <h1>{t('找不到这位讲师', 'Teacher not found')}</h1>
      <AppLink href="/platform/teachers" prefetch={false}>{t('查看全部讲师', 'Browse all teachers')}</AppLink>
    </section>
  </div>;
}
