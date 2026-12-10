'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Check, Eye, PanelTop, PanelBottom, PanelLeft, PanelRight, Pencil, Plus, Smartphone, SquareDashed, Trash2, Undo2 } from '@app-foundation/icons/lucide';
import {
  TEACHER_MEDIA_POSITIONS, TEACHER_VERTICAL_ALIGNS, teacherCardImageIds, TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS, TEACHER_PROFILE_BLOCK_LIMIT, TEACHER_CARD_TONES, TEACHER_SURFACE_TONES, TEACHER_IDENTITY_VARIANTS, isTeacherProfileCustomBlock, teacherProfileBlockId, teacherWidgetSource, identityPhotoAspect, withoutDuplicateTeacherAbout, withoutTeacherIdentityPhoto,
  type ActiveIdentityPhotoSlot, type TeacherCardTone, type TeacherProfileLayout, type TeacherProfileBlock, type TeacherProfileCustomBlock, type ProfileGridRect,
} from '@cuberoot/shared/platform';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n/i18n-client';
import { CompactSelect } from '@/components/CompactSelect';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { tr, type Lang } from '@/i18n/tr';
import { addSlot, identityVariant, identityLayoutSpec, applyGrid, contentHeight, moveGridItem, overlap, profileGrid, fitTeacherGrid, isCourseFeed, recommendedSizes, sameTileComposition, settleGridItems, tileSize, withoutLayoutJoins, type BentoItem, type GridColumns } from '@/lib/teacher-bento-layout';
import { defaultTeacherMediaPosition, effectiveTeacherMediaPosition, formatPhotoRatio, photoAspects, type PhotoAspect } from '@/lib/teacher-bento-media';
import { pruneTeacherProfilePhotoMeta, teacherIdentityStylePhoto, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { type EmbedAutomaticTitles, type TeacherEmbedDraft, teacherEmbedPrefill } from '@/lib/teacher-embed-input';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import { getTeacherProfileResources } from '@/lib/teacher-profile-data';
import { groups } from './teacher-profile-blocks';
import { TeacherProfilePage } from './TeacherProfilePage';
import { TeacherPhotoPicker } from './TeacherPhotoPicker';
import { TeacherEmbedEditor, type EmbedBlock } from './TeacherEmbedEditor';
import { CourseCardEditor } from './TeacherDirectoryCardEditor';
import type { IdentityTextEditor } from './TeacherIdentityFace';
import { SpecialtyTagEditor } from './SpecialtyTagEditor';
import { TeacherInlinePhotoControls } from './TeacherCardEditor';
import { blockLabel } from './teacher-profile-blocks';
import type { BentoSizing } from './TeacherBentoGrid';
import './teacher-profile-builder.css';

const CANVAS_CONTROLS = '.teacher-bento-tile, .studio-tools, [role="listbox"], [role="menu"], [aria-modal="true"], dialog, button, a, input, textarea, select';

export function TeacherBentoStudio({ profile, layout: storedLayout, selected, onSelect, onLayout, actions, modeControl, language, languageControl, validationMessage, onUploadImage, onIdentityPhoto, onRemoveImage, identityFields, biographyRef, undoAction }: {
  profile: TeacherDirectoryEntry; layout: TeacherProfileLayout; selected: string; onSelect: (id: string) => void;
  onLayout: (layout: TeacherProfileLayout, group?: string) => void; onUploadImage?: (aspect: PhotoAspect, replaceId?: number) => void;
  onIdentityPhoto?: (slot: ActiveIdentityPhotoSlot, aspect: PhotoAspect) => void;
  identityFields: IdentityTextEditor; biographyRef?: Ref<HTMLTextAreaElement>;
  undoAction?: () => void;
  onRemoveImage: (id: number) => void;
  validationMessage: string; actions: ReactNode; modeControl: ReactNode; languageControl: ReactNode; language: Lang;
}) {
  const t = useT();
  const layout = withoutDuplicateTeacherAbout(storedLayout);
  const hiddenAbout = storedLayout.blocks.find(block => block.kind === 'about' && !layout.blocks.includes(block));
  const canvas = useRef<HTMLDivElement>(null);
  const focusHost = useRef<HTMLDivElement>(null);
  const blankPointer = useRef(false);
  const workspace = useRef<HTMLDivElement>(null);
  const insertion = useRef<{ cols: GridColumns; target: ProfileGridRect } | null>(null);
  const [sizing, setSizing] = useState<BentoSizing>({ cols: 4, heights: new Map() });
  const [phone, setPhone] = useState(false);
  const [replacePhotoId, setReplacePhotoId] = useState<number>();
  const [assetsFor, setAssetsFor] = useState('');
  const [focusChoice, setFocusChoice] = useState<{ id: string; open: boolean }>();
  const [replacingId, setReplacingId] = useState<string>();
  const [embedRevision, setEmbedRevision] = useState(0);
  const automaticEmbedTitles = useRef(new Map<string, EmbedAutomaticTitles>());
  const embedDrafts = useRef(new Map<string, TeacherEmbedDraft>());
  const [removedName, setRemovedName] = useState('');
  const [resources, setResources] = useState<Awaited<ReturnType<typeof getTeacherProfileResources>>>();
  useEffect(() => {
    let current = true;
    if (profile.id) void getTeacherProfileResources(profile.id).then(data => { if (current) setResources(data); });
    return () => { current = false; };
  }, [profile.id]);
  const seamless = layout.pageStyle?.surface === 'seamless';
  const preview = selected === 'preview', library = selected === 'library';
  const active = layout.blocks.find(block => teacherProfileBlockId(block) === selected);
  const identity = active?.kind === 'identity' ? active : undefined;
  const editingId = active ? selected : undefined;
  const previewI18n = useMemo(() => i18n.cloneInstance({ lng: language }), [language]);
  const custom = active && isTeacherProfileCustomBlock(active) ? active : undefined;
  const full = layout.blocks.filter(block => block.kind !== 'identity').length >= TEACHER_PROFILE_BLOCK_LIMIT;
  const hasIdentity = layout.blocks.some(block => block.kind === 'identity');
  const canAdd = !full || !hasIdentity;
  const libraryItems = [...(full ? [] : ['card', 'embed'] as const), ...(hasIdentity ? [] : ['identity'] as const)];
  const source = custom?.kind === 'embed' ? teacherWidgetSource(custom.source ?? '') : null;
  const heading = custom?.kind === 'section' || custom?.variant === 'heading';
  const appearance = active && assetsFor === 'appearance';
  const { cols: editCols, heights } = sizing;
  const items = fitTeacherGrid(layout.blocks, editCols, heights);
  const activeSize = items.find(item => item.id === selected);
  const footprint = tileSize(activeSize ?? { w: 2, h: 2 });
  const replacing = custom?.kind === 'embed' && replacingId === selected;
  const configuring = custom?.kind === 'embed' && (!source || replacing);
  const automaticFocus = configuring && (footprint.h <= 1 || footprint.shape === 'strip' || footprint.shape === 'compact');
  const focused = Boolean(active && (focusChoice?.id === selected ? focusChoice.open : automaticFocus));
  const previouslyFocused = useRef<string>(undefined);
  const setFocused = (open: boolean, immediate = false) => {
    const apply = () => {
      if (!open && replacing && custom) {
        embedDrafts.current.delete(custom.id);
        setReplacingId(undefined);
        setEmbedRevision(value => value + 1);
      }
      setFocusChoice({ id: selected, open });
    };
    const layer = focusHost.current?.firstElementChild;
    if (open || immediate || !(layer instanceof HTMLElement) || !layer.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    if (layer.dataset.closing) return;
    layer.dataset.closing = 'true';
    void layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 115, easing: 'ease-out', fill: 'forwards' })
      .finished.then(() => { if (focusHost.current?.firstElementChild === layer) apply(); }, () => {});
  };
  const fallbackEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
      document.querySelector('dialog[open], [aria-modal="true"], .compact-select-popup [role="option"]')) return;
    event.preventDefault();
    if (assetsFor) setAssetsFor('');
    else setFocused(false, true);
  });
  useEffect(() => {
    if (!focused) return;
    const dismiss = (event: globalThis.KeyboardEvent) => fallbackEscape(event);
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [focused]);
  useLayoutEffect(() => {
    const previous = previouslyFocused.current;
    previouslyFocused.current = focused ? selected : undefined;
    if (focused) {
      focusHost.current?.querySelector<HTMLElement>('.teacher-focus-collapse')?.focus({ preventScroll: true });
    } else if (previous === editingId) {
      (document.getElementById(previous ?? '')?.querySelector<HTMLElement>('.bento-read-more') ??
        workspace.current?.querySelector<HTMLElement>('.studio-replace-embed, .studio-done'))?.focus({ preventScroll: true });
    }
  }, [focused, selected, editingId]);
  useLayoutEffect(() => {
    if (!editingId || focusHost.current?.firstElementChild) return;
    const frame = requestAnimationFrame(() => document.getElementById(editingId)
      ?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, [editingId, phone]);
  const mediaKind = custom?.kind === 'embed' ? 'embed' : 'card';
  const audioArtwork = source?.type === 'audio' || source?.type === 'embed' && source.media === 'audio';
  const photoAspect: PhotoAspect = audioArtwork ? [1, 1] : photoAspects(footprint, mediaKind, active && 'variant' in active && active.variant === 'cover')[0];
  const uploadPhoto = onUploadImage && (() => onUploadImage(photoAspect));
  const close = () => { setAssetsFor(''); setFocusChoice(undefined); setReplacingId(undefined); onSelect('canvas'); };
  const selectCard = (id: string) => {
    const keyboard = Boolean(document.activeElement?.matches(':focus-visible'));
    setRemovedName(''); setAssetsFor(''); setFocusChoice(undefined); setReplacingId(undefined); onSelect(id);
    if (keyboard) requestAnimationFrame(() => {
      if (focusHost.current?.firstElementChild) return;
      document.getElementById(id)?.querySelector<HTMLElement>('.teacher-bento-face input, .bento-read-more, .teacher-bento-grip')
        ?.focus({ preventScroll: true });
    });
  };
  const commit = (blocks: TeacherProfileBlock[], group?: string, patch?: Partial<Omit<TeacherProfileLayout, 'blocks'>>) => {
    const retained = hiddenAbout && !blocks.includes(hiddenAbout) ? [...blocks, hiddenAbout] : blocks;
    const next = pruneTeacherProfilePhotoMeta(withoutLayoutJoins({ ...layout, blocks: retained, ...patch }), profile.images);
    setRemovedName('');
    onLayout(next, group);
  };
  const update = (block: TeacherProfileCustomBlock) => {
    const changes = Object.keys(block).filter(key => block[key as keyof TeacherProfileCustomBlock] !== custom?.[key as keyof TeacherProfileCustomBlock]);
    if (!changes.length) return;
    const field = changes.length === 1 ? changes[0] : '';
    const group = /^(title|body|eyebrow|label)(Zh|En)$|^(href|source|metric)$/.test(field) ? `${selected}:${field}` : undefined;
    commit(layout.blocks.map(item => teacherProfileBlockId(item) === selected ? block : item), group);
  };
  const occupiedSlots = (cols: GridColumns) => {
    const authored = profileGrid(layout.blocks, cols);
    return cols === editCols ? [...authored, ...items] : authored;
  };
  const chooseLibrary = () => {
    const el = canvas.current?.querySelector('.teacher-bento-grid');
    const cols = el && getComputedStyle(el).getPropertyValue('--bento-columns').trim() === '2' ? 2 : 4;
    insertion.current = { cols, target: addSlot(occupiedSlots(cols), cols) };
    onSelect(library ? 'canvas' : 'library');
  };
  const add = (kind: 'card' | 'embed' | 'identity') => {
    if (kind === 'identity' ? hasIdentity : full) return;
    const slotFor = (cols: GridColumns) => {
      const occupied = occupiedSlots(cols);
      const pending = insertion.current;
      return pending?.cols === cols && !occupied.some(item => overlap(item, pending.target))
        ? pending.target : addSlot(occupied, cols);
    };
    const block: TeacherProfileBlock = kind === 'identity' ? { kind }
      : { kind, id: crypto.randomUUID(), titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
    const id = teacherProfileBlockId(block);
    const blocks = [...layout.blocks, { ...block, grid: slotFor(4), mobileGrid: slotFor(2) }];
    commit(blocks, undefined, kind === 'identity' ? { identityHidden: undefined } : undefined);
    insertion.current = null;
    selectCard(id);
  };
  const remove = () => {
    if (custom?.kind === 'embed') embedDrafts.current.delete(custom.id);
    let blocks = layout.blocks.filter(block => teacherProfileBlockId(block) !== selected);
    for (const cols of [4, 2] as const) {
      const previous = profileGrid(layout.blocks, cols);
      const remaining = previous.filter(item => item.id !== selected);
      blocks = applyGrid(blocks, settleGridItems(remaining, []), cols);
    }
    commit(blocks, undefined, active?.kind === 'identity' ? { identityHidden: true } : undefined);
    setRemovedName(custom ? blockLabel(custom) : active ? tr(groups[active.kind].label) : '');
    close();
  };
  const setTone = (tone: TeacherCardTone) => commit(layout.blocks.map(block => {
    if (teacherProfileBlockId(block) !== selected) return block;
    return tone !== 'ghost' || block.kind === 'card' ? { ...block, tone } as TeacherProfileBlock : block;
  }));
  const applyEditedGrid = (nextItems: BentoItem[], previous: BentoItem[], cols: GridColumns, explicitSize?: string) => {
    const stored = new Map(profileGrid(layout.blocks, cols).map(item => [item.id, item.h]));
    const fitted = new Map(previous.map(item => [item.id, item.h]));
    const courseIds = new Set(layout.blocks.filter(isCourseFeed).map(teacherProfileBlockId));
    return applyGrid(layout.blocks, nextItems.map(item => {
      // Leave automatic course growth out of the saved layout when only its position changed.
      const authoredHeight = stored.get(item.id);
      return item.id !== explicitSize && courseIds.has(item.id) && fitted.get(item.id) === item.h && authoredHeight !== undefined
        ? { ...item, h: authoredHeight } : item;
    }), cols);
  };
  const courseFeed = Boolean(active && isCourseFeed(active));
  const setSize = (size: Pick<ProfileGridRect, 'w' | 'h'>) => {
    const item = items.find(item => item.id === selected);
    if (!item || !courseFeed && sameTileComposition(item, size) && size.h < contentHeight(heights, selected, size.w)) return;
    if (size.w === item.w && size.h === item.h) return;
    commit(applyEditedGrid(moveGridItem(items, selected, size, editCols), items, editCols, selected));
  };
  const replaceIdentity = (patch: Partial<NonNullable<typeof identity>>) => layout.blocks.map(block => block.kind === 'identity' ? { ...block, ...patch } : block);
  const updateIdentity = (patch: Partial<NonNullable<typeof identity>>) => {
    if (!identity || Object.entries(patch).every(([key, value]) => identity[key as keyof typeof identity] === value)) return;
    commit(replaceIdentity(patch));
  };
  const restore = () => { setRemovedName(''); undoAction?.(); };
  const identitySlot = identity && identityLayoutSpec(footprint, identity).photo.slot;
  const identityProfile = { ...profile, profileLayout: layout };
  const portrait = identitySlot && teacherIdentityStylePhoto(identityProfile, identitySlot);
  const removePortrait = identity && identitySlot ? () => updateIdentity(withoutTeacherIdentityPhoto(identity, identitySlot)) : undefined;
  const otherPortraits = identitySlot ? TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS.filter(slot =>
    slot !== identitySlot && teacherIdentityStylePhoto(identityProfile, slot)).length : 0;
  const toggleShelf = (shelf: string) => {
    setReplacePhotoId(undefined);
    setAssetsFor(assetsFor === shelf ? '' : shelf);
  };
  const openPhotos = (replaceId?: number) => {
    setReplacePhotoId(replaceId);
    setAssetsFor('photos');
  };
  const replaceEmbed = () => {
    if (custom?.kind !== 'embed' || !source) return;
    const saved = custom.source ?? '';
    setFocusChoice(undefined);
    setReplacingId(selected);
    embedDrafts.current.set(custom.id, { source: saved, replacing: true,
      ...teacherEmbedPrefill(source, saved, language === 'zh' ? custom.titleZh : custom.titleEn) });
    setAssetsFor('');
    setEmbedRevision(value => value + 1);
  };
  const photos = custom ? teacherCardImageIds(custom) : [];
  const hasCover = custom?.kind === 'embed' && source && ['video', 'audio', 'embed', 'link'].includes(source.type);
  const coverCard = custom?.kind === 'card' && custom.variant === 'cover';
  const coverId = coverCard && custom.coverImageId !== undefined ? custom.coverImageId : photos[0];
  const selectedPhotos = replacePhotoId !== undefined ? photos.filter(id => id === replacePhotoId) : coverCard ? coverId == null ? [] : [coverId] : custom?.kind === 'embed' ? photos.slice(0, 1) : photos;
  const photoPicker = custom && <TeacherPhotoPicker photos={profile.images} selected={selectedPhotos}
    limit={replacePhotoId !== undefined || coverCard || custom.kind === 'embed' ? 1 : 8} label={t('配图', 'Photos')}
    recommendation="" photoMeta={layout.photoMeta} onUpload={onUploadImage && (() => onUploadImage(photoAspect, replacePhotoId))} onRemove={onRemoveImage}
    onChange={ids => {
      if (replacePhotoId !== undefined) {
        update({ ...custom, imageId: undefined, imageIds: photos.flatMap(id => id === replacePhotoId ? ids : [id]) });
        setReplacePhotoId(undefined);
        setAssetsFor('');
      } else if (coverCard) update({ ...custom, coverImageId: ids[0] ?? null });
      else update({ ...custom, imageId: undefined, imageIds: custom.kind === 'embed' ? ids.slice(0, 1) : ids });
    }} />;
  const done = (keyboard = false) => {
    if (document.activeElement instanceof HTMLElement && workspace.current?.contains(document.activeElement)) document.activeElement.blur();
    close();
    if (keyboard) requestAnimationFrame(() => document.getElementById(selected)?.querySelector<HTMLElement>('.teacher-bento-hit')?.focus({ preventScroll: true }));
  };
  const tones = { surface: t('默认', 'Surface'), tinted: t('浅染', 'Tinted'), inverted: t('反色', 'Inverted'), ghost: t('透明', 'Ghost') };
  const display = <I18nextProvider i18n={previewI18n}><TeacherProfilePage profile={{ ...profile, profileLayout: layout }} {...resources}
    preview={preview ? { language } : {
      language,
      identity: identity && {
        fields: identityFields,
        onPhoto: onIdentityPhoto,
        onRemovePhoto: removePortrait,
        onSpecialties: () => toggleShelf('specialties'),
        specialtiesOpen: assetsFor === 'specialties',
        biographyRef,
        onHide: field => updateIdentity(field === 'intro' ? { showIntro: false } : { showSpecialties: false }),
        onShow: field => updateIdentity(field === 'intro' ? { showIntro: true } : { showSpecialties: true }),
      },
      custom: custom && {
        change: update,
        configureEmbed: custom.kind === 'embed' ? face => <TeacherEmbedEditor key={`${selected}:${embedRevision}`}
          block={custom as EmbedBlock} language={language} cities={[profile.locationZh, profile.locationEn]}
          courses={resources?.courses} scriptsAvailable={Boolean(resources?.scripts.length)}
          automaticTitles={automaticEmbedTitles.current} drafts={embedDrafts.current} onChange={update} onFinish={() => setReplacingId(undefined)}>{face}</TeacherEmbedEditor> : undefined,
        needsSpace: configuring,
        onPhotos: custom.kind === 'card' ? openPhotos : undefined,
        onAddPhoto: uploadPhoto,
      },
      legacy: active?.kind === 'courses' ? <CourseCardEditor courses={resources?.courses} courseId={active.courseId}
        onChange={courseId => commit(layout.blocks.map(block => block === active ? { ...active, courseId } : block))} /> : active?.kind === 'contact'
        ? <p className="studio-legacy-hint">{t('在「经典表单」修改旧版联系方式，或使用「智能卡片 → 联系」单独展示。', 'Edit these contact details in Classic form, or use Smart card → Contact for an individual channel.')}</p> : undefined,
      bento: { selectedId: selected, focused, focusHost, onFocusEditor: setFocused, edit: selectCard,
        onSizing: setSizing, change: (nextItems, cols) => {
          const previous = fitTeacherGrid(layout.blocks, cols, heights);
          commit(applyEditedGrid(nextItems, previous, cols));
        } },
    }} /></I18nextProvider>;
  const identityVariants = { auto: t('标准', 'Standard'), cover: t('封面', 'Cover'), editorial: t('编辑风格', 'Editorial') };
  const cardVariants = { ...identityVariants, editorial: t('引言', 'Quote'), heading: t('标题', 'Heading') };
  const sizes = active ? recommendedSizes(active, editCols) : [];
  const currentSize = activeSize && `${activeSize.w} × ${activeSize.h}`;
  const specialtiesKey = language === 'zh' ? 'specialtiesZh' : 'specialtiesEn';
  const alignLabel = t('内容对齐', 'Content alignment');
  const alignments = [{ value: 'start', label: t('左对齐', 'Align left') }, { value: 'center', label: t('居中', 'Center') },
    { value: 'end', label: t('右对齐', 'Align right') }] as const;
  const verticalLabels = { start: t('顶部', 'Top'), center: t('居中', 'Middle'), end: t('底部', 'Bottom') };
  const positions = {
    top: { Icon: PanelTop, title: t('图上', 'Image above') }, bottom: { Icon: PanelBottom, title: t('图下', 'Image below') },
    left: { Icon: PanelLeft, title: t('图左', 'Image left') }, right: { Icon: PanelRight, title: t('图右', 'Image right') },
  };
  const positionChoices = TEACHER_MEDIA_POSITIONS.map(value => {
    const { Icon, title } = positions[value];
    return { value, title, iconOnly: true, label: <Icon size={17} aria-hidden /> };
  });
  const identityEdge = identity && identityVariant(identity) === 'auto' ? identityLayoutSpec(footprint, identity).photo.edge : undefined;
  const identityPositions = identityEdge === 'top' ? ['top', 'bottom'] as const : ['left', 'right'] as const;
  const emptyCard = custom && ![custom.titleZh, custom.titleEn, custom.bodyZh, custom.bodyEn, custom.metric, custom.href, custom.icon,
    custom.eyebrowZh, custom.eyebrowEn].some(value => value?.trim());
  const canPositionMedia = custom?.kind === 'card' && (!custom.variant || custom.variant === 'auto') &&
    (photos.length > 0 || custom.illustration || emptyCard || teacherWidgetSource(custom.source ?? ''))
    || custom?.kind === 'embed' && source && !replacing && !custom.hideCaption &&
      ['map', 'video', 'image', 'link', 'github', 'embed'].includes(source.type);
  const activeTileWidth = focused ? Math.min(custom?.kind === 'card' && photos.length > 1 ? 640 : 560, (sizing.pitch ?? 560) * editCols - 32)
    : sizing.pitch ? sizing.pitch * footprint.w - (sizing.gap ?? 0) - 2 : 560;
  const currentPosition = effectiveTeacherMediaPosition(custom?.mediaPosition ??
    (custom?.kind === 'embed' && footprint.h > 1 ? 'top' : defaultTeacherMediaPosition(focused ? undefined : footprint)),
    footprint.shape === 'compact' && !focused ? 0 : activeTileWidth);
  const identityAligns = identity && identityVariant(identity) !== 'auto';
  const verticalAlign = custom?.kind === 'card' && !heading && custom.variant !== 'metric' || identityAligns;
  const verticalValue = custom?.verticalAlign ?? identity?.verticalAlign ??
    (coverCard || identity && identityVariant(identity) === 'cover' ? 'end'
      : custom?.variant === 'editorial' || currentPosition === 'left' || currentPosition === 'right' ? 'center' : 'start');
  const setVariant = (variant: keyof typeof cardVariants) => {
    if (!custom) return;
    const next = { ...custom, variant };
    if (!activeSize || variant !== 'heading' && variant !== 'cover') { update(next); return; }
    const headingHeight = localDirectoryText(custom.bodyZh, custom.bodyEn, language).length > 80 ? 1 : .5;
    let blocks = layout.blocks.map(block => block === custom ? next : block);
    for (const columns of [4, 2] as const) {
      const base = columns === editCols ? items : profileGrid(layout.blocks, columns);
      const position = base.find(item => item.id === selected);
      if (!position) continue;
      const size = variant === 'heading' ? { w: Math.max(2, position.w), h: headingHeight }
        : { w: position.w, h: Math.max(1, position.h) };
      blocks = applyGrid(blocks, moveGridItem(base, selected, size, columns), columns);
    }
    commit(blocks);
  };
  const settings = active && appearance && <div className="studio-shelf studio-settings" aria-label={t('组件样式', 'Block style')}>
    {!heading && <LiquidGlassChips ariaLabel={t('色调', 'Tone')} value={seamless && active.tone === 'ghost' ? 'surface' : active.tone ?? 'surface'}
      onChange={setTone} items={(active.kind === 'card' && !seamless ? TEACHER_CARD_TONES : TEACHER_SURFACE_TONES).map(value => ({ value, label: tones[value] }))} />}
    {identity && <LiquidGlassChips ariaLabel={t('名片样式', 'Profile card style')} value={identityVariant(identity)}
      onChange={variant => updateIdentity({ variant })} items={TEACHER_IDENTITY_VARIANTS.map(value => ({ value, label: identityVariants[value] }))} />}
    {custom?.kind === 'card' && <LiquidGlassChips ariaLabel={t('图文形态', 'Photo and text layout')} value={custom.variant === 'metric' ? undefined : custom.variant ?? 'auto'}
      onChange={setVariant} items={(Object.keys(cardVariants) as (keyof typeof cardVariants)[]).map(value => ({ value, label: cardVariants[value] }))} />}
    {canPositionMedia && custom && <LiquidGlassChips ariaLabel={t('图片方位', 'Image position')} value={currentPosition}
      onChange={mediaPosition => update({ ...custom, mediaPosition })} items={positionChoices} />}
    {identity && (identityEdge === 'top' || identityEdge === 'left') && <LiquidGlassChips
      ariaLabel={t('名片照片方位', 'Profile photo position')} value={identityPositions[identity.photoPosition === 'end' ? 1 : 0]}
      onChange={value => updateIdentity({ photoPosition: value === identityPositions[0] ? 'start' : 'end' })}
      items={positionChoices.filter(item => identityPositions.some(value => value === item.value))} />}
    {(custom && custom.kind !== 'embed' || identityAligns) && <LiquidGlassChips ariaLabel={alignLabel}
      value={custom?.align ?? identity?.align ?? 'start'}
      onChange={align => custom ? update({ ...custom, align }) : updateIdentity({ align })}
      items={custom?.kind === 'section' ? alignments.slice(0, 2) : alignments} />}
    {verticalAlign && <LiquidGlassChips ariaLabel={t('文字垂直位置', 'Vertical text position')} value={verticalValue}
      onChange={verticalAlign => custom ? update({ ...custom, verticalAlign }) : updateIdentity({ verticalAlign })}
      items={TEACHER_VERTICAL_ALIGNS.map(value => ({ value, label: verticalLabels[value] }))} />}
    {heading && custom && <BoolToggle label={t('分隔线', 'Divider')} value={Boolean(custom.divider)} onChange={divider => update({ ...custom, divider })} />}
  </div>;
  return <div className="bento-studio" onKeyDown={e => {
    if (preview || selected === 'canvas' || e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229 ||
      document.querySelector('dialog[open], [aria-modal="true"]') ||
      canvas.current?.querySelector('[data-resizing], [data-moving], [data-reading]')) return;
    if (e.key === 'Escape' && focused) return;
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      if (e.key === 'Escape' && assetsFor) setAssetsFor('');
      else done(true);
    }
  }}>
    <div className="profile-builder-toolbar">
      <div className="profile-builder-heading"><h2>{t('个人主页', 'Personal profile')}</h2>{languageControl}{modeControl}</div>
      {actions}
    </div>
    {validationMessage && <p role="alert" className="directory-form-error studio-validation">{validationMessage}</p>}
    {/* allow-static-onclick: only a press that starts on blank workspace can dismiss editing. */}
    <div className="studio-workspace" data-phone={phone || undefined} ref={workspace}
      onPointerDownCapture={event => {
        const target = event.target;
        blankPointer.current = event.button === 0 && target instanceof Element && event.currentTarget.contains(target) && !target.closest(CANVAS_CONTROLS);
      }}
      onClick={event => {
        const target = event.target;
        if (blankPointer.current && !focused && (active || library) && target instanceof Element && !target.closest(CANVAS_CONTROLS)) done();
        blankPointer.current = false;
      }}>
      <div ref={canvas} className="profile-builder-preview bento-studio-canvas" data-phone={phone || undefined}>{display}</div>
      <div ref={focusHost} />
      <div className="studio-tools" aria-label={t('主页编辑工具', 'Page tools')}>
        {removedName && undoAction && <div className="studio-shelf studio-undo-notice" data-site-surface="popover" role="status">
      <span>{t(`已删除「${removedName}」`, `Deleted “${removedName}”`)}</span>
      <button type="button" className="platform-text-button" onClick={restore}>{t('撤销', 'Undo')}</button>
    </div>}
        {library && <div className="studio-shelf studio-library" data-site-surface="popover" aria-label={t('添加到主页', 'Add to profile')}>
          {libraryItems.map(kind => {
            const { Icon, label } = groups[kind];
            return <button key={kind} type="button" className="studio-library-button" onClick={() => add(kind)}>
              <Icon size={18} aria-hidden />{tr(label)}
            </button>;
          })}
        </div>}
        {settings}
        {identity && assetsFor === 'specialties' && <div className="studio-shelf" data-site-surface="popover">
          <SpecialtyTagEditor key={language} value={identityFields.values[specialtiesKey]} showSelected={false} language={language}
            change={value => identityFields.change(specialtiesKey, value)} />
        </div>}
        {custom && assetsFor === 'photos' && <div className="studio-shelf" data-site-surface="popover">{photoPicker}</div>}
        <div className="studio-tool-row" role="toolbar" aria-label={t('主页编辑工具', 'Page tools')}>
          {active ? <>
            <CompactSelect unstyledTrigger showArrow triggerClassName="platform-button"
              ariaLabel={t('推荐尺寸', 'Recommended sizes')} label={currentSize ?? t('推荐尺寸', 'Recommended sizes')} value={currentSize}
              items={sizes.map(({ w, h }) => ({ value: `${w} × ${h}`, label: `${w} × ${h}`,
                disabled: Boolean(!courseFeed && activeSize && sameTileComposition(activeSize, { w, h }) && h < contentHeight(heights, selected, w)) }))}
              onChange={value => { const [w, h] = value.split(' × ').map(Number); setSize({ w, h }); }} />
            <button type="button" className="platform-button" aria-expanded={Boolean(appearance)} onClick={() => toggleShelf('appearance')}>{t('样式', 'Style')}</button>
            {identity && identitySlot && <TeacherInlinePhotoControls
              label={t(`当前比例照片 ${formatPhotoRatio(identityPhotoAspect(footprint, identity))}`, `Current photo ratio ${formatPhotoRatio(identityPhotoAspect(footprint, identity))}`)}
              onAdd={onIdentityPhoto && (() => onIdentityPhoto(identitySlot, identityPhotoAspect(footprint, identity)))}
              onRemove={portrait ? removePortrait : undefined} otherCount={otherPortraits} />}
            {custom?.kind === 'card' && !heading && custom.variant !== 'editorial' && <button type="button" className="platform-button"
              aria-expanded={assetsFor === 'photos'} onClick={() => toggleShelf('photos')}><Plus size={15} aria-hidden />{t('照片', 'Photos')}</button>}
            {source && !replacing && <button type="button" className="platform-button studio-replace-embed" onClick={replaceEmbed}>{t('更换', 'Replace')}</button>}
            {custom && source && !replacing && (['map', 'video', 'github'].includes(source.type) || source.type === 'embed' && source.media === 'video') &&
              <button type="button" className="platform-button" aria-pressed={Boolean(custom.hideCaption)}
                onClick={() => update({ ...custom, hideCaption: !custom.hideCaption })}>{t('只看画面', 'Media only')}</button>}
            {hasCover && !replacing && <button type="button" className="platform-button" aria-expanded={assetsFor === 'photos'}
              onClick={() => toggleShelf('photos')}>{t('封面', 'Cover')}</button>}
            <button type="button" className="platform-button studio-delete-block" onClick={remove}><Trash2 size={15} aria-hidden />{t('删除', 'Delete')}</button>
            <button className="platform-button platform-button-primary studio-done" type="button" onClick={() => done()}><Check size={15} aria-hidden />{t('完成', 'Done')}</button>
          </> : <>
            {!preview && <>
              <button className="platform-button" type="button" disabled={!canAdd} aria-expanded={library} onClick={chooseLibrary}>
                <Plus size={16} aria-hidden />{t('添加', 'Add')}
              </button>
              <button className="platform-button" type="button" aria-pressed={seamless}
                onClick={() => commit(layout.blocks, undefined, { pageStyle: seamless ? undefined : { surface: 'seamless' } })}>
                <SquareDashed size={15} aria-hidden />{t('无边框', 'Borderless')}
              </button>
              <button className="platform-button" type="button" disabled={!undoAction} onClick={restore}>
                <Undo2 size={15} aria-hidden />{t('撤销', 'Undo')}
              </button>
            </>}
            <button className="platform-button studio-device" type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>
              <Smartphone size={15} aria-hidden />{t('手机预览', 'Phone preview')}
            </button>
            <button className="platform-button" type="button" aria-pressed={preview} onClick={() => onSelect(preview ? 'canvas' : 'preview')}>
              {preview ? <Pencil size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
              {preview ? t('返回编辑', 'Back to editing') : t('访客预览', 'Visitor preview')}
            </button>
          </>}
        </div>
      </div>
    </div>
  </div>;
}
