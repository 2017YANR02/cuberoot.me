'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Eye, GripVertical, Monitor, Pencil, Plus, Smartphone, Square, SquareDashed, Trash2, Undo2 } from '@app-foundation/icons/lucide';
import {
  TEACHER_PROFILE_BUILTINS, TEACHER_PROFILE_BLOCK_LIMIT, TEACHER_CARD_TONES, TEACHER_SURFACE_TONES, TEACHER_CARD_VARIANTS, TEACHER_IDENTITY_VARIANTS, isTeacherProfileCustomBlock, teacherProfileBlockId, teacherWidgetSource,
  type IdentityPhotoSlot, type TeacherCardTone, type TeacherProfileLayout, type TeacherProfileBlock, type TeacherProfileCustomBlock, type TeacherProfileBuiltin, type ProfileGridRect,
} from '@cuberoot/shared/platform';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n/i18n-client';
import { CompactSelect } from '@/components/CompactSelect';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Tooltip } from '@/components/Tooltip';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { useT } from '@/hooks/useT';
import { tr, type Lang } from '@/i18n/tr';
import { addSlot, identityVariant, applyGrid, contentHeight, defaultBlockSize, moveGridItem, profileGrid, fitGridContent, recommendedSizes, sameTileComposition, settleGridItems, tilePhotoDimensions, tileSize, withoutLayoutJoins, type GridColumns } from '@/lib/teacher-bento-layout';
import { formatPhotoRatio, photoAspects, photoOrientation, type PhotoAspect } from '@/lib/teacher-bento-media';
import { pruneTeacherProfilePhotoMeta, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { isPlainTeacherEditorEnter, teacherEmbedReplacementSize, type EmbedAutomaticTitles, type TeacherEmbedDraft, type TeacherEmbedMode } from '@/lib/teacher-embed-input';
import { getTeacherProfileResources } from '@/lib/teacher-profile-data';
import { bentoLibrary, cardIcons, groups } from './teacher-profile-blocks';
import { TeacherProfilePage } from './TeacherProfilePage';
import { TeacherCardEditor, TeacherCardAssets } from './TeacherCardEditor';
import { TeacherEmbedEditor, type EmbedBlock } from './TeacherEmbedEditor';
import { CourseCardEditor } from './TeacherDirectoryCardEditor';
import type { IdentityTextEditor } from './TeacherIdentityFace';
import type { BentoSizing } from './TeacherBentoGrid';
import './teacher-profile-builder.css';

const INSPECTOR_GAP = 10;

export function TeacherBentoStudio({ profile, layout, selected, onSelect, onLayout, actions, modeControl, language, languageControl, validationMessage, onUploadImage, onIdentityPhoto, directoryCard, identityFields, undoImport }: {
  profile: TeacherDirectoryEntry; layout: TeacherProfileLayout; selected: string; onSelect: (id: string) => void;
  onLayout: (layout: TeacherProfileLayout) => void; onUploadImage?: (aspect: PhotoAspect) => void;
  onIdentityPhoto?: (slot: IdentityPhotoSlot, aspect: PhotoAspect) => void;
  identityFields: IdentityTextEditor;
  undoImport?: () => void;
  directoryCard: (kind: TeacherProfileBuiltin, language: 'zh' | 'en') => ReactNode;
  validationMessage: string; actions: ReactNode; modeControl: ReactNode; languageControl: ReactNode; language: Lang;
}) {
  const t = useT();
  const canvas = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const inspectorLayer = useRef<HTMLDivElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const inspectorId = useId();
  const insertion = useRef<{ cols: GridColumns; target: ProfileGridRect } | null>(null);
  const [sizing, setSizing] = useState<BentoSizing>({ cols: 4, heights: new Map() });
  const [phone, setPhone] = useState(false);
  const [inspectorSide, setInspectorSide] = useState<'left' | 'right' | 'above' | 'below'>('right');
  const [assetsFor, setAssetsFor] = useState('');
  const [embedStart, setEmbedStart] = useState<{ id: string; mode?: TeacherEmbedMode }>();
  const manuallySizedEmbeds = useRef(new Set<string>());
  const automaticEmbedTitles = useRef(new Map<string, EmbedAutomaticTitles>());
  const embedDrafts = useRef(new Map<string, TeacherEmbedDraft>());
  const [undo, setUndo] = useState<{ before: TeacherProfileLayout; after: TeacherProfileLayout; editing?: string }>();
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
  const editingId = active && !identity ? selected : undefined;
  const previewI18n = useMemo(() => i18n.cloneInstance({ lng: language }), [language]);
  const identitySelected = Boolean(identity);
  useLayoutEffect(() => {
    if (identitySelected) canvas.current?.querySelector<HTMLElement>('#identity')?.focus({ preventScroll: true });
  }, [identitySelected]);
  const placeInspector = useCallback(() => {
    const card = editingId && document.getElementById(editingId);
    const stage = workspace.current?.getBoundingClientRect();
    const layer = inspectorLayer.current;
    if (!card || !stage || !layer || !canvas.current?.contains(card)) return;
    const panel = layer.getBoundingClientRect();
    if (!panel.width || !stage.width) return;
    const bounds = card.getBoundingClientRect();
    const leftSpace = bounds.left - stage.left - INSPECTOR_GAP;
    const rightSpace = stage.right - bounds.right - INSPECTOR_GAP;
    const aboveSpace = bounds.top - Math.max(stage.top, 84) - INSPECTOR_GAP;
    const belowSpace = window.innerHeight - bounds.bottom - INSPECTOR_GAP;
    const side = rightSpace >= panel.width ? 'right' : leftSpace >= panel.width ? 'left'
      : aboveSpace >= panel.height && belowSpace < panel.height ? 'above' : 'below';
    const x = side === 'right' ? bounds.right - stage.left + INSPECTOR_GAP
      : side === 'left' ? leftSpace - panel.width
      : Math.max(0, Math.min(bounds.left - stage.left, stage.width - panel.width));
    const y = side === 'above' ? bounds.top - stage.top - panel.height - INSPECTOR_GAP
      : side === 'below' ? bounds.bottom - stage.top + INSPECTOR_GAP : bounds.top - stage.top;
    for (const [property, value] of [['--studio-inspector-x', `${x}px`], ['--studio-inspector-y', `${y}px`]]) {
      if (layer.style.getPropertyValue(property) !== value) layer.style.setProperty(property, value);
    }
    setInspectorSide(side);
    return side;
  }, [editingId]);

  useLayoutEffect(() => {
    if (!editingId) return;
    const card = document.getElementById(editingId);
    const editor = inspector.current;
    const layer = inspectorLayer.current;
    const stage = workspace.current;
    if (!card || !editor || !layer || !stage || !canvas.current?.contains(card)) return;
    editor.scrollTop = 0;
    editor.focus({ preventScroll: true });
    const side = placeInspector();
    const bounds = card.getBoundingClientRect();
    if (bounds.top < 84 || (side === 'below' && bounds.bottom > window.innerHeight - 116)) {
      card.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      placeInspector();
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(placeInspector);
    [card, editor, stage].forEach(element => observer?.observe(element));
    window.addEventListener('resize', placeInspector);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', placeInspector);
      layer.style.removeProperty('--studio-inspector-x');
      layer.style.removeProperty('--studio-inspector-y');
    };
  }, [editingId, placeInspector]);
  useLayoutEffect(() => { placeInspector(); }, [layout, phone, placeInspector]);
  const custom = active && isTeacherProfileCustomBlock(active) ? active : undefined;
  const missingField = !active && TEACHER_PROFILE_BUILTINS.find(kind => kind === selected);
  const full = layout.blocks.filter(block => block.kind !== 'identity').length >= TEACHER_PROFILE_BLOCK_LIMIT;
  const hasIdentity = layout.blocks.some(block => block.kind === 'identity');
  const canAdd = !full || !hasIdentity;
  const libraryItems = [
    ...(full ? [] : bentoLibrary),
    ...TEACHER_PROFILE_BUILTINS.filter(kind => (kind === 'identity' || !full) && !layout.blocks.some(block => block.kind === kind)),
  ];
  const hasAssets = custom?.kind === 'card';
  const appearance = active && assetsFor === 'appearance';
  const { cols: editCols, heights } = sizing;
  const items = fitGridContent(profileGrid(layout.blocks, editCols), editCols, heights);
  const activeSize = items.find(item => item.id === selected);
  const footprint = tileSize(activeSize ?? { w: 2, h: 2 });
  const mediaKind = custom?.kind === 'embed' ? 'embed' : 'card';
  const audioArtwork = mediaKind === 'embed' && teacherWidgetSource(custom?.source ?? '')?.type === 'audio';
  const photoAspect: PhotoAspect = audioArtwork ? [1, 1] : photoAspects(footprint, mediaKind, active && 'variant' in active && active.variant === 'cover')[0];
  const photoSize = tilePhotoDimensions(photoAspect);
  const orientation = photoOrientation({ w: photoAspect[0], h: photoAspect[1] });
  const orientationLabels = { portrait: t('竖图', 'portrait'), square: t('方图', 'square'), landscape: t('横图', 'landscape') };
  const photoSpec = t(
    `当前适合 ${formatPhotoRatio(photoAspect)} ${orientationLabels[orientation]}（如 ${photoSize[0]} × ${photoSize[1]} 像素）。上传不同比例的照片后，缩放时会自动选图。`,
    `Use a ${formatPhotoRatio(photoAspect)} ${orientationLabels[orientation]} photo at this size, for example ${photoSize[0]} × ${photoSize[1]} px. Add other ratios for automatic matching when you resize.`,
  );
  const uploadPhoto = onUploadImage && (() => onUploadImage(photoAspect));
  const sourceOpen = hasAssets && (assetsFor === selected || Boolean(validationMessage));

  const endUndoGroup = () => setUndo(prev => prev?.editing ? { ...prev, editing: undefined } : prev);
  const close = () => { endUndoGroup(); setAssetsFor(''); onSelect('canvas'); };
  const selectCard = (id: string) => {
    endUndoGroup(); setAssetsFor(''); setEmbedStart(undefined); onSelect(id);
  };
  const commit = (blocks: TeacherProfileBlock[], editing?: string, patch?: Partial<Omit<TeacherProfileLayout, 'blocks'>>) => {
    const next = pruneTeacherProfilePhotoMeta(withoutLayoutJoins({ ...layout, blocks, ...patch }), profile.images);
    setUndo(prev => ({
      before: editing && prev?.after === layout && prev.editing === editing ? prev.before : withoutLayoutJoins(layout),
      after: next, editing,
    }));
    onLayout(next);
  };
  const update = (block: TeacherProfileCustomBlock) => {
    commit(layout.blocks.map(item => teacherProfileBlockId(item) === selected ? block : item), selected);
  };
  const updateEmbed = (block: EmbedBlock) => {
    const size = custom && teacherEmbedReplacementSize(custom, block, manuallySizedEmbeds.current.has(selected));
    if (!size) { update(block); return; }
    let blocks = layout.blocks.map(item => teacherProfileBlockId(item) === selected ? block : item);
    for (const cols of [4, 2] as const) {
      blocks = applyGrid(blocks, moveGridItem(profileGrid(blocks, cols), selected, size, cols), cols);
    }
    commit(blocks, selected);
  };
  const openLibrary = (cols: GridColumns, target: ProfileGridRect) => {
    insertion.current = { cols, target };
    onSelect(library ? 'canvas' : 'library');
  };
  const chooseLibrary = () => {
    const el = canvas.current?.querySelector('.teacher-bento-grid');
    const cols = el && getComputedStyle(el).getPropertyValue('--bento-columns').trim() === '2' ? 2 : 4;
    openLibrary(cols, addSlot(cols === editCols ? items : profileGrid(layout.blocks, cols), cols));
  };
  const add = (kind: TeacherProfileBlock['kind'], variant?: TeacherProfileCustomBlock['variant'],
    dimensions?: Pick<ProfileGridRect, 'w' | 'h'>, embedMode?: TeacherEmbedMode, media = false) => {
    if (kind === 'identity' ? hasIdentity : full) return;
    const block: TeacherProfileBlock = kind === 'card' || kind === 'embed' || kind === 'section'
      ? { kind, id: crypto.randomUUID(), titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', ...(variant && { variant }) } : { kind };
    const id = teacherProfileBlockId(block);
    let blocks = [...layout.blocks, block];
    for (const cols of [4, 2] as const) {
      const base = cols === editCols ? items : profileGrid(layout.blocks, cols);
      const size = dimensions ? { ...dimensions, w: Math.min(cols, dimensions.w) }
        : kind === 'embed' ? { w: 2, h: 1 } : defaultBlockSize(block, cols);
      const slot = insertion.current?.cols === cols ? insertion.current.target : addSlot(base, cols, size);
      const placed = moveGridItem([...base, { ...slot, ...size, id }], id, size, cols);
      blocks = applyGrid(blocks, placed, cols);
    }
    commit(blocks, undefined, kind === 'identity' ? { identityHidden: undefined } : undefined);
    insertion.current = null;
    selectCard(id);
    if (kind === 'embed') setEmbedStart({ id, mode: embedMode });
    else if (media) setAssetsFor(id);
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
    close();
    requestAnimationFrame(() => undoButton.current?.focus({ preventScroll: true }));
  };
  const setTone = (tone: TeacherCardTone) => commit(layout.blocks.map(block => {
    if (teacherProfileBlockId(block) !== selected) return block;
    return tone !== 'ghost' || block.kind === 'card' ? { ...block, tone } as TeacherProfileBlock : block;
  }));
  const setSize = (size: Pick<ProfileGridRect, 'w' | 'h'>) => {
    const item = items.find(item => item.id === selected);
    if (!item || sameTileComposition(item, size) && size.h < contentHeight(heights, selected, size.w)) return;
    if (size.w === item.w && size.h === item.h) return;
    if (custom?.kind === 'embed') manuallySizedEmbeds.current.add(selected);
    const blocks = identity && (size.w < 2 || size.h < 1) && identityVariant(identity) !== 'auto'
      ? layout.blocks.map(block => block === identity ? { ...identity, variant: 'auto' as const } : block) : layout.blocks;
    commit(applyGrid(blocks, moveGridItem(items, selected, size, editCols), editCols));
  };
  const replaceIdentity = (patch: Partial<NonNullable<typeof identity>>) => layout.blocks.map(block => block.kind === 'identity' ? { ...block, ...patch } : block);
  const updateIdentity = (patch: Partial<NonNullable<typeof identity>>) => {
    if (!identity || Object.entries(patch).every(([key, value]) => identity[key as keyof typeof identity] === value)) return;
    commit(replaceIdentity(patch));
  };
  const restore = () => {
    if (undo?.after !== layout) { undoImport?.(); return; }
    onLayout(undo.before);
    setUndo(undefined);
  };
  const editor = active?.kind === 'courses'
    ? <CourseCardEditor courses={profile.id ? resources?.courses : []} courseId={active.courseId}
        onChange={courseId => commit(layout.blocks.map(block => block === active ? { ...active, courseId } : block))} />
    : custom?.kind === 'embed' ? <TeacherEmbedEditor key={selected} block={{ ...custom, kind: 'embed' }} language={language}
      initialMode={embedStart?.id === selected ? embedStart.mode : undefined} cities={[profile.locationZh, profile.locationEn]}
      images={profile.images} photoMeta={layout.photoMeta} automaticTitles={automaticEmbedTitles.current} drafts={embedDrafts.current} onChange={updateEmbed} onUpload={uploadPhoto} />
    : custom ? <TeacherCardEditor key={selected} block={custom} images={profile.images} language={language} onChange={update} onMedia={() => setAssetsFor(selected)} />
      : active && active.kind !== 'identity' && !isTeacherProfileCustomBlock(active) ? directoryCard(active.kind, language) : null;
  const done = () => {
    close();
    requestAnimationFrame(() => document.getElementById(selected)?.querySelector<HTMLElement>('.teacher-bento-hit')?.focus({ preventScroll: true }));
  };
  const assetLabel = t('内容与素材', 'Content and media');
  const tones = { surface: t('默认', 'Surface'), tinted: t('浅染', 'Tinted'), inverted: t('反色', 'Inverted'), ghost: t('透明', 'Ghost') };
  const display = <I18nextProvider i18n={previewI18n}><TeacherProfilePage profile={{ ...profile, profileLayout: layout }} {...resources}
    preview={preview ? {} : {
      identity: identity && {
        fields: identityFields,
        onPhoto: onIdentityPhoto,
        onHide: field => updateIdentity(field === 'intro' ? { showIntro: false } : { showSpecialties: false }),
        onShow: field => updateIdentity(field === 'intro' ? { showIntro: true } : { showSpecialties: true }),
      },
      bento: { selectedId: selected, previewSelected: Boolean(active), editor: null, edit: selectCard, add: canAdd ? openLibrary : undefined,
        onSizing: setSizing, change: (nextItems, cols) => {
          const previous = fitGridContent(profileGrid(layout.blocks, cols), cols, heights);
          for (const block of layout.blocks) {
            if (block.kind !== 'embed') continue;
            const id = teacherProfileBlockId(block);
            const before = previous.find(item => item.id === id);
            const after = nextItems.find(item => item.id === id);
            if (before && after && (before.w !== after.w || before.h !== after.h)) manuallySizedEmbeds.current.add(id);
          }
          commit(applyGrid(layout.blocks, nextItems, cols));
        } },
    }} /></I18nextProvider>;
  const variants = { auto: t('标准', 'Auto'), cover: t('封面', 'Cover'), editorial: t('编辑风格', 'Editorial'), metric: t('指标', 'Metric') };
  const alignLabel = t('内容对齐', 'Content alignment');
  const alignments = [{ value: 'start', label: t('起始', 'Start') }, { value: 'center', label: t('居中', 'Center') }, { value: 'end', label: t('末尾', 'End') }] as const;
  const quickStarts = [
    { Icon: cardIcons.image, label: t('图文卡片', 'Photo and text'), run: () => add('card', 'auto', undefined, undefined, true) },
    { Icon: cardIcons.image, label: t('满图封面', 'Photo cover'), run: () => add('card', 'cover', undefined, undefined, true) },
    { Icon: cardIcons.link, label: t('跳转链接', 'Link'), run: () => add('card', 'auto', { w: 2, h: .5 }, undefined, true) },
    { Icon: cardIcons.quote, label: t('金句引言', 'Quote'), run: () => add('card', 'editorial') },
    { Icon: cardIcons.metric, label: t('核心指标', 'Metric'), run: () => add('card', 'metric', { w: 1, h: 1 }, undefined, true) },
    { Icon: cardIcons.map, label: t('地图', 'Map'), run: () => add('embed', undefined, { w: 2, h: 2 }, 'map') },
    { Icon: cardIcons.music, label: t('音乐', 'Music'), run: () => add('embed', undefined, { w: 2, h: .5 }, 'music') },
    { Icon: cardIcons.video, label: t('视频', 'Video'), run: () => add('embed', undefined, { w: 2, h: 1.5 }, 'video') },
  ];
  const inspectorActions = <div className="profile-builder-actions">
    <button type="button" className="platform-text-button studio-delete-block" onClick={remove}>
      <Trash2 size={15} aria-hidden />{t('删除组件', 'Delete block')}
    </button>
    <button className="platform-button platform-button-primary" type="button" onClick={done}><Check size={15} />{t('完成', 'Done')}</button>
  </div>;
  return <div className="bento-studio" onKeyDown={e => {
    if (e.target instanceof Element && e.target.closest('[aria-modal="true"], dialog')) return;
    if (selected === 'canvas' || e.defaultPrevented || (e.nativeEvent.isComposing || e.keyCode === 229) || canvas.current?.querySelector('[data-resizing], [data-moving]')) return;
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !e.metaKey && !e.ctrlKey) {
      e.preventDefault(); return;
    }
    if (e.key === 'Escape' && document.querySelector('.identity-field-popover:popover-open')) return;
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); done(); }
  }}>
    <div className="profile-builder-toolbar">
      <div className="profile-builder-heading"><h2>{t('个人主页', 'Personal profile')}</h2>{languageControl}{modeControl}</div>
      {actions}
    </div>
    {missingField && <section className="card-profile-record">{directoryCard(missingField, language)}<button type="button" className="platform-button" onClick={done}>{t('完成', 'Done')}</button></section>}
    <div className="studio-workspace" data-identity-selected={identitySelected || undefined} data-inspecting={Boolean(editingId) || undefined} ref={workspace}>
      {/* allow-static-onclick: blank canvas dismisses editing; Done and Escape provide keyboard dismissal. */}
      <div ref={canvas} className="profile-builder-preview bento-studio-canvas" data-phone={phone || undefined} onClick={event => {
        const target = event.target;
        if (identity && target instanceof Element && event.currentTarget.contains(target) &&
          !target.closest('.teacher-bento-tile, button, a, input, textarea, select')) close();
      }}>
        {display}
      </div>
      {identity && <aside className="studio-tools studio-identity-tools" data-site-surface="popover" aria-label={t('名片编辑', 'Profile card editing')}>
        {appearance && <section className="studio-shelf studio-settings" aria-label={t('组件外观', 'Block appearance')}>
          <div><h3>{t('色调', 'Tone')}</h3>
            <LiquidGlassChips ariaLabel={t('色调', 'Tone')} value={identity.tone ?? 'surface'} onChange={setTone}
              items={TEACHER_SURFACE_TONES.map(value => ({ value, label: tones[value] }))} />
          </div>
          <div><h3>{t('卡片变体', 'Card variant')}</h3>
            <LiquidGlassChips ariaLabel={t('卡片变体', 'Card variant')} value={activeSize && activeSize.w === 2 && activeSize.h >= 1 ? identityVariant(identity) : 'auto'}
              onChange={variant => {
                const size = activeSize;
                if (variant === 'auto' || !size || size.w === 2 && size.h >= 1) { updateIdentity({ variant }); return; }
                const resized = moveGridItem(items, selected, { w: 2, h: Math.max(1, size.h) }, editCols);
                commit(applyGrid(replaceIdentity({ variant }), resized, editCols));
              }} items={TEACHER_IDENTITY_VARIANTS.map(value => ({ value, label: variants[value] }))} />
          </div>
        </section>}
        {validationMessage && <p role="alert" className="directory-form-error">{validationMessage}</p>}
        <div className="studio-tool-row" role="toolbar" aria-label={t('名片编辑', 'Profile card editing')}>
          <CompactSelect unstyledTrigger showArrow triggerClassName="platform-button"
            ariaLabel={t('推荐尺寸', 'Recommended sizes')} label={activeSize ? `${activeSize.w} × ${activeSize.h}` : t('尺寸', 'Size')}
            value={activeSize && `${activeSize.w} × ${activeSize.h}`}
            items={recommendedSizes(identity, editCols).map(({ w, h }) => ({ value: `${w} × ${h}`, label: `${w} × ${h}` }))}
            onChange={value => { const [w, h] = value.split(' × ').map(Number); setSize({ w, h }); }} />
          <button className="platform-button" type="button" aria-expanded={Boolean(appearance)}
            onClick={() => setAssetsFor(appearance ? '' : 'appearance')}>{t('外观', 'Appearance')}</button>
          <button className="platform-button studio-device" type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>
            {phone ? <Monitor size={15} /> : <Smartphone size={15} />} {phone ? t('桌面宽度', 'Desktop width') : t('手机宽度', 'Phone width')}
          </button>
          <button className="platform-button platform-button-primary" type="button" onClick={done}><Check size={15} aria-hidden />{t('完成', 'Done')}</button>
        </div>
      </aside>}
      {!identity && <div className="studio-inspector-layer" data-side={inspectorSide} ref={inspectorLayer}>
        {active && <ResizeDivider className="studio-inspector-divider" direction={inspectorSide === 'left' ? 1 : -1}
          label={t('调整编辑面板宽度', 'Resize the component editor')} aria-controls={inspectorId}
          getSize={() => inspector.current?.getBoundingClientRect().width ?? 0}
          onResize={(handle, width) => {
            const anchor = editingId && document.getElementById(editingId)?.getBoundingClientRect();
            const stage = workspace.current?.getBoundingClientRect();
            if (!anchor || !stage) return;
            const available = (inspectorSide === 'left' ? anchor.left - stage.left : stage.right - anchor.right)
              - INSPECTOR_GAP - handle.getBoundingClientRect().width;
            workspace.current?.style.setProperty('--studio-inspector-width', `${Math.min(width, available, 420)}px`);
            placeInspector();
            return inspector.current?.getBoundingClientRect().width;
          }}><GripVertical size={15} aria-hidden /></ResizeDivider>}
        <aside ref={inspector} id={inspectorId} data-embed-editor={custom?.kind === 'embed' || undefined}
          className={active ? 'studio-tools studio-inspector' : 'studio-tools'} data-site-surface="popover"
          onKeyDownCapture={event => {
            if (active && event.target instanceof HTMLInputElement && isPlainTeacherEditorEnter(event)) event.preventDefault();
          }}
          tabIndex={active ? -1 : undefined} aria-label={active ? t('组件编辑', 'Component editor') : t('主页编辑工具', 'Page tools')}>
          {active && <>
            <header className="studio-inspector-heading">
              <h3>{tr(groups[active.kind].label)}</h3>
              {custom?.kind !== 'embed' && inspectorActions}
            </header>
            {editor && <div className="studio-inspector-fields">{editor}</div>}
          </>}
          {library && <section className="studio-shelf" aria-label={t('组件库', 'Block library')}>
            <h3>{t('添加到主页', 'Add to profile')}</h3>
            <div className="studio-library">{libraryItems.map(kind => {
              const { Icon, label } = groups[kind];
              return <button key={kind} type="button" className="studio-library-button" onClick={() => add(kind)}><Icon size={19} /><span>{tr(label)}</span></button>;
            })}</div>
            {!full && <><h3 className="studio-quick-heading">{t('快捷起手式', 'Quick starts')}</h3>
            <div className="studio-quick-starts">{quickStarts.map(({ Icon, label, run }) => <button type="button" className="studio-quick-start-button" key={label} onClick={run}><Icon size={15} />{label}</button>)}</div></>}
          </section>}
          {appearance && <section className="studio-shelf studio-settings" aria-label={t('组件外观', 'Block appearance')}>
            {active.kind !== 'section' && <>
              <div><h3>{t('色调', 'Tone')}</h3>
                <LiquidGlassChips ariaLabel={t('色调', 'Tone')} value={seamless && active.tone === 'ghost' ? 'surface' : active.tone ?? 'surface'}
                  onChange={setTone} items={(active.kind === 'card' && !seamless ? TEACHER_CARD_TONES : TEACHER_SURFACE_TONES)
                    .map(value => ({ value, label: tones[value] }))} />
              </div>
            </>}
            {custom?.kind === 'card' && <div><h3>{t('卡片变体', 'Card variant')}</h3>
              <LiquidGlassChips ariaLabel={t('卡片变体', 'Card variant')} value={custom.variant ?? 'auto'} onChange={variant => update({ ...custom, variant })}
                items={TEACHER_CARD_VARIANTS.map(value => ({ value, label: variants[value] }))} /></div>}
            {custom && custom.kind !== 'embed' && <div><h3>{alignLabel}</h3>
              <LiquidGlassChips ariaLabel={alignLabel} value={custom.align ?? 'start'} onChange={align => update({ ...custom, align })}
                items={alignments.filter(item => custom.kind === 'card' || item.value !== 'end')} /></div>}
            {custom?.kind === 'section' && <BoolToggle label={t('显示分隔线', 'Show divider')} value={Boolean(custom.divider)} onChange={divider => update({ ...custom, divider })} />}
          </section>}
          {sourceOpen && <section className="studio-shelf" aria-label={assetLabel}>
            <TeacherCardAssets block={custom} onChange={update} images={profile.images} onUpload={uploadPhoto} language={language}
              photoSpec={photoSpec} photoMeta={layout.photoMeta} />
          </section>}
          {active && validationMessage && <p role="alert" className="directory-form-error">{validationMessage}</p>}
          <div className="studio-tool-row" role="toolbar" aria-label={active ? t('组件编辑', 'Card editing') : t('主页编辑工具', 'Page tools')}>
            {active ? <>
              <div className="studio-sizes">
                <LiquidGlassChips ariaLabel={t('推荐尺寸', 'Recommended sizes')} value={activeSize && (activeSize.w + ' × ' + activeSize.h)}
                  onChange={value => { const [w, h] = value.split(' × ').map(Number); setSize({ w, h }); }}
                  items={recommendedSizes(active, editCols).map(({ w, h }) => ({
                    value: w + ' × ' + h, label: w + ' × ' + h,
                    disabled: Boolean(activeSize && sameTileComposition(activeSize, { w, h }) && h < contentHeight(heights, selected, w)),
                  }))} />
              </div>
              <button className="platform-button" type="button" aria-expanded={Boolean(appearance)}
                onClick={() => setAssetsFor(appearance ? '' : 'appearance')}>{t('外观', 'Appearance')}</button>
              {hasAssets && <button className="platform-button" type="button" aria-expanded={Boolean(sourceOpen)} onClick={() => setAssetsFor(assetsFor === selected ? '' : selected)}>{assetLabel}</button>}
              {custom?.kind === 'embed' && inspectorActions}
            </> : <>
              {!preview && <>
                {!canAdd ? <Tooltip content={t(`最多添加 ${TEACHER_PROFILE_BLOCK_LIMIT} 个组件`, `Up to ${TEACHER_PROFILE_BLOCK_LIMIT} blocks`)}>{trigger =>
                  <span {...trigger} className="studio-add-limit" tabIndex={0}><button className="platform-button" type="button" disabled><Plus size={16}/>{t('添加组件', 'Add block')}</button></span>}</Tooltip>
                  : <button className="platform-button" type="button" aria-expanded={library} onClick={chooseLibrary}><Plus size={16}/>{t('添加组件', 'Add block')}</button>}
                <button className="platform-button" type="button" aria-pressed={seamless} aria-label={t('无边框网页模式', 'Borderless canvas')}
                  onClick={() => commit(layout.blocks, undefined, { pageStyle: seamless ? undefined : { surface: 'seamless' } })}>
                  {seamless ? <Square size={15} aria-hidden /> : <SquareDashed size={15} aria-hidden />}
                  {seamless ? t('显示边框', 'Show borders') : t('无边框', 'Borderless')}
                </button>
                <button ref={undoButton} className="platform-button" type="button" disabled={(!undo || undo.after !== layout) && !undoImport}
                  onClick={restore}><Undo2 size={15}/>{t('撤销', 'Undo')}</button>
              </>}
              <button className="platform-button studio-device" type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>
                {phone ? <Monitor size={15}/> : <Smartphone size={15}/>} {phone ? t('桌面宽度','Desktop width') : t('手机宽度','Phone width')}</button>
              <button className="platform-button" type="button" aria-pressed={preview} onClick={() => onSelect(preview ? 'canvas' : 'preview')}>
                {preview ? <Pencil size={15}/> : <Eye size={15}/>} {preview ? t('返回编辑','Back to editing') : t('访客预览','Visitor preview')}</button>
            </>}
          </div>
        </aside>
      </div>}
    </div>
  </div>;
}
