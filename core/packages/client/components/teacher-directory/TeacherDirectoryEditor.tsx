'use client';

import { useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type ChangeEvent } from 'react';
import { Check, ChevronDown, ChevronUp, ImagePlus, Sparkles, Trash2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { tr, useLang } from '@/i18n/tr';
import { editableCopyKey, updatedCopyPair } from '@/lib/localized-form-copy';
import { withTeacherIdentity, teacherCardImageIds, teacherWidgetSource, defaultTeacherProfileLayout, isTeacherProfileCustomBlock, normalizeTeacherProfileLayout, teacherProfileBlockId, TEACHER_IDENTITY_PHOTO_LIMIT, type MissingProfilePhoto, type ActiveIdentityPhotoSlot, type TeacherPhotoMeta, type TeacherProfileLayout } from '@cuberoot/shared/platform';
import { applyTeacherPageDefaults, withoutLayoutJoins } from '@/lib/teacher-bento-layout';
import { createInstructorProfileStarter, withoutInstructorProfileExamples } from '@/lib/teacher-profile-standard';
import { notifyTeacherProfileSaved } from '@/lib/teacher-profile-updates';
import { TeacherEditorModes, type TeacherEditorMode } from './TeacherEditorModes';
import { TeacherProfileAiDialog } from './TeacherProfileAiDialog';
import { TeacherBentoStudio } from './TeacherBentoStudio';
import { TeacherPhotoCropDialog, type TeacherPhotoUpload } from './TeacherPhotoCropDialog';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
import { prepareImageUpload, uploadImageBlob } from '@/lib/image-upload';
import {
  teacherPortrait,
  pruneTeacherProfilePhotoMeta,
  createTeacherDirectoryEntry,
  deleteTeacherDirectoryEntry,
  updateTeacherDirectoryEntry,
  type DirectoryContactKey,
  type DirectoryContacts,
  type DirectoryEntryKind,
  type DirectoryImage,
  type DirectoryImageKind,
  type DirectoryTeachingMode,
  type TeacherDirectoryDraft,
  type TeacherDirectoryEntry,
} from '@/lib/teacher-directory-api';
import {
  CONTACT_FIELDS,
  EMPTY_DIRECTORY_DRAFT,
  directoryContactError,
  directoryEntryToDraft,
  directoryKindLabel,
  directoryModeLabel,
  directorySpecialtyDraft,
  normalizeTeacherCardLink,
  normalizeTeacherCardLinks,
  teacherCardLinkHint,
  localDirectoryText,
  splitDirectoryTags,
  syncDirectorySpecialties,
} from '@/lib/teacher-directory-presentation';

const MAX_IMAGES = 8;

type Aspect = readonly [number, number];
type ProfileHistoryEntry = {
  draft: TeacherDirectoryDraft;
  layout: TeacherProfileLayout;
  specialties: { zh: string; en: string };
  notice: MissingProfilePhoto[] | null;
  group?: string;
  time: number;
};
const PROFILE_HISTORY_LIMIT = 30;
const TYPING_GROUP_MS = 850;

type PhotoRequest = { target: string; slot?: ActiveIdentityPhotoSlot; ratio?: Aspect; replaceId?: number };

function directoryMutationError(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback;
}
const IMAGE_KINDS: { value: DirectoryImageKind; label: { zh: string; en: string } }[] = [
  { value: 'portrait', label: { zh: '个人形象', en: 'Portrait' } },
  { value: 'organization', label: { zh: '机构环境', en: 'Organization' } },
  { value: 'teaching', label: { zh: '教学现场', en: 'Teaching' } },
  { value: 'other', label: { zh: '其他', en: 'Other' } },
];

function imageKindLabel(kind: DirectoryImageKind): string {
  return tr(IMAGE_KINDS.find((item) => item.value === kind)?.label ?? IMAGE_KINDS[3].label);
}

export default function TeacherDirectoryEditor({
  initial,
  isAdmin,
  defaultVisible = true,
  defaultKind = 'organization',
  onSaved,
  onDeleted,
  onCancel,
  application,
  useInstructorStarter = false,
}: {
  initial: TeacherDirectoryEntry | null;
  isAdmin: boolean;
  defaultVisible?: boolean;
  defaultKind?: DirectoryEntryKind;
  onSaved?: (entry: TeacherDirectoryEntry) => void;
  onDeleted?: () => void;
  onCancel?: () => void;
  useInstructorStarter?: boolean;
  application?: { initial: TeacherDirectoryDraft; onContinue: (draft:TeacherDirectoryDraft)=>void; onBack: (draft:TeacherDirectoryDraft)=>void; onSkip: ()=>void };
}) {
  const lang = useLang();
  const [previewLanguage, setPreviewLanguage] = useState(lang);
  const communityDisabled = useInstalledCommunityDisabled();
  const [draft, setDraft] = useState<TeacherDirectoryDraft>(() => application?application.initial:initial
    ? directoryEntryToDraft(initial)
    : { ...EMPTY_DIRECTORY_DRAFT, kind: defaultKind, contacts: {}, images: [], isCurated: isAdmin, isVisible: defaultVisible });
  const isTeacher = draft.kind === 'teacher';
  const [selected, setSelected] = useState('canvas');
  const [starterApplied] = useState(() => useInstructorStarter && isTeacher && draft.profileLayout == null);
  const [storedLayout, setLayout] = useState<TeacherProfileLayout>(() => {
    const initialLayout = applyTeacherPageDefaults(normalizeTeacherProfileLayout(draft.profileLayout) ??
      (starterApplied ? createInstructorProfileStarter() : defaultTeacherProfileLayout()));
    return { ...initialLayout, blocks: initialLayout.blocks.map(block =>
      isTeacherProfileCustomBlock(block) ? {
        ...block, coverImageId: block.coverImageId != null && !draft.images.some(image => image.id === block.coverImageId) ? null : block.coverImageId,
        imageId: draft.images.some(image => image.id === block.imageId) ? block.imageId : undefined,
        imageIds: block.imageIds?.filter(id => draft.images.some(image => image.id === id)),
      } : block,
    ) };
  });
  const layout = useMemo(() => pruneTeacherProfilePhotoMeta(
    isTeacher ? withTeacherIdentity(storedLayout) : storedLayout, draft.images,
  ), [draft.images, isTeacher, storedLayout]);
  const layoutWithoutSamples = useMemo(() => useInstructorStarter ? withoutInstructorProfileExamples(layout) : layout, [layout, useInstructorStarter]);
  const hasSampleContent = layoutWithoutSamples.blocks.some((block, index) => block !== layout.blocks[index]) ||
    layoutWithoutSamples.blocks.length !== layout.blocks.length;
  const lastSavedLayout = useRef(layout);
  const biographyRef = useRef<HTMLTextAreaElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const [specialties, setSpecialties] = useState(() => isTeacher ? directorySpecialtyDraft(draft.specialtiesZh, draft.specialtiesEn)
    : { zh: draft.specialtiesZh.join(', '), en: draft.specialtiesEn.join(', ') });
  const { zh: tagsZh, en: tagsEn } = specialties;
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<MissingProfilePhoto[] | null>(null);
  const [history, setHistory] = useState<ProfileHistoryEntry[]>([]);
  const historySnapshot = useRef({ draft, layout: storedLayout, specialties, notice: importNotice });
  useLayoutEffect(() => {
    historySnapshot.current = { draft, layout: storedLayout, specialties, notice: importNotice };
  }, [draft, storedLayout, specialties, importNotice]);
  const remember = (group?: string) => {
    const time = Date.now();
    const entry = { ...historySnapshot.current, group, time };
    setHistory(previous => {
      const last = previous.at(-1);
      if (last && group && group === last.group && time - last.time < TYPING_GROUP_MS) {
        return [...previous.slice(0, -1), { ...last, time }];
      }
      return [...previous.slice(-(PROFILE_HISTORY_LIMIT - 1)), entry];
    });
  };
  const changeSpecialties = (language: typeof lang, value: string, typing = false) => {
    if (specialties[language] === value) return;
    remember(typing ? `specialties:${language}` : undefined);
    setError('');
    setSpecialties(current => isTeacher ? syncDirectorySpecialties(current, language, value) : { ...current, [language]: value });
  };
  const [savedDraft, setSavedDraft] = useState<{ snapshot: string; mode: TeacherEditorMode } | null>(null);
  const photoRequest = useRef<PhotoRequest>({ target: 'teaching' });
  const [photoBatch, setPhotoBatch] = useState<PhotoRequest & { files: File[]; limited: boolean }>();
  const uploadInput = useRef<HTMLInputElement>(null);

  const setField = <K extends keyof TeacherDirectoryDraft>(key: K, value: TeacherDirectoryDraft[K]) => {
    if (Object.is(draft[key], value)) return;
    remember(typeof value === 'string' && key !== 'teachingMode' && key !== 'kind' ? key : undefined);
    setError('');
    setDraft(current => ({ ...current, [key]: value }));
  };
  const editProfileCopy = (key: 'nameZh' | 'nameEn' | 'locationZh' | 'locationEn' | 'descriptionZh' | 'descriptionEn', value: string) => {
    const other = (key.endsWith('Zh') ? key.slice(0, -2) + 'En' : key.slice(0, -2) + 'Zh') as typeof key;
    remember(key);
    setError('');
    setDraft(current => ({ ...current, ...updatedCopyPair(current, key, other, value) }));
  };
  const setContact = (key: DirectoryContactKey, value: string) => {
    if ((draft.contacts[key] ?? '') === value) return;
    remember(`contact:${key}`);
    setError('');
    setDraft((current) => ({ ...current, contacts: { ...current.contacts, [key]: value } }));
  };
  const removeImage = (imageId: number) => {
    setField('images', draft.images.filter(image => image.id !== imageId));
    if (isTeacher) setLayout(current => {
      return { ...current, blocks: current.blocks.map(block => {
        if (isTeacherProfileCustomBlock(block)) return {
          ...block, coverImageId: block.coverImageId === imageId ? null : block.coverImageId,
          imageId: block.imageId === imageId ? undefined : block.imageId, imageIds: block.imageIds?.filter(id => id !== imageId),
        };
        if (block.kind !== 'identity') return block;
        const photoIds = block.photoIds?.filter(id => id !== imageId);
        const stylePhotos = block.stylePhotos && Object.fromEntries(Object.entries(block.stylePhotos)
          .map(([slot, id]) => [slot, id === imageId ? null : id]));
        return { ...block, photoIds, stylePhotos, showcaseExtras: block.showcaseExtras?.filter(id => id !== imageId),
          avatarId: block.avatarId === imageId ? photoIds?.[0] ?? null : block.avatarId };
      }) };
    });
  };
  const updateImage = (index: number, patch: Partial<DirectoryImage>) => {
    remember(`photo-caption:${index}:${Object.keys(patch).join()}`);
    setDraft((current) => ({
      ...current,
      images: current.images.map((image, imageIndex) => imageIndex === index ? { ...image, ...patch } : image),
    }));
  };
  const moveImage = (index: number, delta: -1 | 1) => {
    if (index + delta < 0 || index + delta >= draft.images.length) return;
    remember();
    setDraft((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.images.length) return current;
      const images = [...current.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...current, images };
    });
  };

  const setAvatar = (avatarId: number | null, dimensions?: TeacherPhotoMeta[string]) => {
    remember();
    setLayout(current => {
      if (current.identityHidden) return current;
      const next = withTeacherIdentity(current);
      return {
        ...next,
        ...(avatarId && dimensions && { photoMeta: { ...next.photoMeta, [avatarId]: dimensions } }),
        blocks: next.blocks.map(block => block.kind === 'identity' ? {
          ...block, avatarId,
          ...(avatarId && block.photoIds && { photoIds: [...new Set([avatarId, ...block.photoIds])].slice(0, TEACHER_IDENTITY_PHOTO_LIMIT) }),
        } : block),
      };
    });
  };

  const uploadAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || uploading || saving || photoBatch) return;
    setError('');
    setPhotoBatch({ target: 'avatar', ratio: [1, 1], files: [file], limited: false });
  };

  const uploadPhotos = async (files: TeacherPhotoUpload[], { target, slot, replaceId }: PhotoRequest, limited: boolean) => {
    const isAvatar = target === 'avatar';
    setUploading(true);
    setError('');
    const uploaded: DirectoryImage[] = [];
    const dimensions: TeacherPhotoMeta = {};
    const needsPortrait = !isTeacher && !draft.images.length;
    try {
      for (const file of files) {
        const prepared = file instanceof File ? await prepareImageUpload(file, isAvatar ? 1200 : 2000) : file;
        const image = await uploadImageBlob(prepared.dataB64, prepared.mime);
        const size = { w: prepared.width, h: prepared.height };
        if (isAvatar) {
          setAvatar(image.id, size);
          return;
        }
        dimensions[image.id] = size;
        uploaded.push({
          id: image.id,
          url: image.url,
          kind: needsPortrait && !uploaded.length ? 'portrait' : 'teaching',
          captionZh: '',
          captionEn: '',
        });
      }
      if (limited) setError(tr({ zh: '只上传了剩余可用名额内的照片。', en: 'Only photos that fit in the remaining slots were uploaded.' }));
    } catch (cause) {
      setError(cause instanceof Error && cause.message === 'unsupported_image_type'
        ? tr({ zh: '仅支持 PNG、JPEG 和 WebP 图片。', en: 'Only PNG, JPEG, and WebP images are supported.' })
        : isAvatar ? tr({ zh: '头像上传失败，请重试。', en: 'The portrait upload failed. Try again.' })
          : tr({ zh: '照片上传失败，请稍后重试。', en: 'The photo upload failed. Try again.' }));
    } finally {
      if (uploaded.length) remember();
      if (uploaded.length && !slot) setDraft((current) => ({ ...current, images: [...current.images, ...uploaded].slice(0, MAX_IMAGES) }));
      if (isTeacher && uploaded.length) {
        setLayout(current => {
          const next = withTeacherIdentity(current);
          const ids = uploaded.map(image => image.id);
          return { ...next, photoMeta: { ...next.photoMeta, ...dimensions }, blocks: next.blocks.map(block => {
            if (teacherProfileBlockId(block) !== target) return block;
            if (block.kind === 'identity' && slot) return {
              ...block,
              stylePhotos: { ...block.stylePhotos, [slot]: ids[0] },
            };
            if (block.kind === 'embed') return {
              ...block, imageId: undefined, imageIds: ids.slice(0, 1),
            };
            if (block.kind === 'card' && block.variant === 'cover') return { ...block, coverImageId: ids[0] };
            if (block.kind === 'card') {
              const previous = teacherCardImageIds(block);
              if (replaceId !== undefined && previous.includes(replaceId)) {
                return { ...block, imageId: undefined, imageIds: previous.map(id => id === replaceId ? ids[0] : id) };
              }
              if (previous.length >= MAX_IMAGES) return block;
              return { ...block, imageId: undefined, imageIds: [...previous, ...ids].slice(0, MAX_IMAGES) };
            }
            return block;
          }) };
        });
      }
      setUploading(false);
    }
  };

  const requestIdentityPhoto = (slot: ActiveIdentityPhotoSlot, ratio: Aspect) => {
    if (uploading || saving || photoBatch) return;
    photoRequest.current = { target: 'identity', slot, ratio };
    uploadInput.current?.click();
  };

  const addImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length || uploading || saving || photoBatch) return;
    const target = layout.blocks.find(block => teacherProfileBlockId(block) === photoRequest.current.target);
    const slot = photoRequest.current.slot;
    const slots = slot ? 1 : Math.min(MAX_IMAGES - draft.images.length, photoRequest.current.replaceId !== undefined || target?.kind === 'embed' || target?.kind === 'card' && target.variant === 'cover' ? 1 : MAX_IMAGES);
    if (slots <= 0) {
      setError(tr({ zh: '照片已达上限。', en: 'The photo limit has been reached.' }));
      return;
    }
    const request = { ...photoRequest.current, files: files.slice(0, slots), limited: files.length > slots };
    if (isTeacher) {
      setError('');
      setPhotoBatch(request);
    } else void uploadPhotos(request.files, request, request.limited);
  };

  const collectDraft=(mode?: TeacherEditorMode):TeacherDirectoryDraft=>{
    const cleanLayout = withoutLayoutJoins(layout);
    const publicationDisabled = installedCommunityDisabled();
    const contacts = Object.fromEntries(
      Object.entries(draft.contacts).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value),
    ) as DirectoryContacts;
    return {...draft,...(isTeacher && { profileLayout: mode ? { ...cleanLayout, displayMode: mode } : cleanLayout }),isVisible:!publicationDisabled&&draft.isVisible,contacts,specialtiesZh:splitDirectoryTags(tagsZh),specialtiesEn:splitDirectoryTags(tagsEn)};
  };

  const applyTemplate = (next: TeacherDirectoryDraft, missingPhotos: MissingProfilePhoto[], showCanvas?: () => void) => {
    if (!next.profileLayout) return;
    remember('template');
    setDraft(next);
    setLayout(applyTeacherPageDefaults(next.profileLayout));
    setSpecialties(directorySpecialtyDraft(next.specialtiesZh, next.specialtiesEn));
    setSelected('canvas');
    setImportNotice(missingPhotos);
    setError('');
    showCanvas?.();
  };

  const clearCanvas = () => {
    if (!layout.blocks.length || saving || uploading || photoBatch) return;
    remember();
    setLayout({ ...withoutLayoutJoins(layout), blocks: [], identityHidden: true });
    setSelected('canvas');
    setImportNotice(null);
    setError('');
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous || saving || uploading || photoBatch) return;
    setDraft(previous.draft);
    setLayout(previous.layout);
    setSpecialties(previous.specialties);
    if (!previous.layout.blocks.some(block => teacherProfileBlockId(block) === selected)) setSelected('canvas');
    setImportNotice(previous.notice);
    setHistory(history.slice(0, -1));
    setError('');
  };

  const [initialSnapshot] = useState(() => JSON.stringify(collectDraft(draft.profileLayout?.displayMode ?? 'canvas')));

  const submit = async (event: { preventDefault(): void }, mode: TeacherEditorMode, showCanvas?: () => void) => {
    event.preventDefault();
    if (saving || uploading || photoBatch) return;
    setError('');
    if (installedCommunityDisabled() && initial?.isVisible && draft.isVisible) return setError(tr({ zh: '关闭公开显示后即可编辑。', en: 'Turn off public visibility to edit.' }));
    const payload = collectDraft(mode);
    if (payload.profileLayout) payload.profileLayout = normalizeTeacherCardLinks(payload.profileLayout);
    const draftSnapshot = JSON.stringify(payload);
    if (!(payload.nameZh.trim() || payload.nameEn.trim())) {
      setSelected('identity');
      return setError(tr({ zh: '请填写名称。', en: 'Enter a name.' }));
    }
    if ((payload.kind !== 'teacher' || payload.isVisible) && !(payload.descriptionZh.trim() || payload.descriptionEn.trim())) {
      if (isTeacher && mode === 'canvas') {
        setSelected('identity');
        requestAnimationFrame(() => {
          if (biographyRef.current) biographyRef.current.focus();
          else {
            document.querySelector<HTMLButtonElement>('#identity .bento-read-more')?.click();
            requestAnimationFrame(() => biographyRef.current?.focus());
          }
        });
      }
      return setError(tr({ zh: '请至少填写一个语言的介绍。', en: 'Add a description in at least one language.' }));
    }
    const badAction = payload.profileLayout?.blocks.find(block => isTeacherProfileCustomBlock(block) && block.href?.trim() && normalizeTeacherCardLink(block.href) === undefined);
    if (isTeacher && badAction) {
      if (mode === 'classic') showCanvas?.();
      setSelected(teacherProfileBlockId(badAction));
      return setError(tr(teacherCardLinkHint));
    }
    const invalidSource = layout.blocks.find(block => isTeacherProfileCustomBlock(block) && block.source?.trim() && !teacherWidgetSource(block.source));
    if (isTeacher && invalidSource) {
      if (mode === 'classic') showCanvas?.();
      setSelected(teacherProfileBlockId(invalidSource));
      if (invalidSource.kind === 'card') return;
      return setError(tr({ zh: '这张卡片的链接无效。请点「更换」，再选一种内容或粘贴链接。', en: 'This card’s link is invalid. Choose Replace to pick a type or paste a link.' }));
    }
    if (payload.profileLayout && !normalizeTeacherProfileLayout(payload.profileLayout)) {
      return setError(tr({ zh: '主页模块的内容或顺序无效。', en: 'A profile block or its position is invalid.' }));
    }
    if (payload.kind === 'organization' && !(Object.keys(payload.contacts).length || payload.website.trim())) return setError(tr({ zh: '请至少填写一种公开联系方式或网站。', en: 'Add at least one public contact method or website.' }));
    const fieldError = (panel: string, message: string) => { setSelected(panel); setError(message); };
    const invalidContact = [...CONTACT_FIELDS.map(({ key }) => [key, payload.contacts[key] ?? ''] as const), ['website', payload.website] as const]
      .map(([key, value]) => directoryContactError(key, value)).find(Boolean);
    if (invalidContact) {
      if (isTeacher && layout.blocks.some(block => block.kind === 'contact')) {
        if (mode === 'classic') showCanvas?.();
        setSelected('contact');
        setError(tr(invalidContact));
        return;
      }
      return fieldError('contact', tr(invalidContact));
    }
    if (payload.wcaId && !/^\d{4}[A-Z]{4}\d{2}$/.test(payload.wcaId.trim().toUpperCase())) return fieldError('identity', tr({ zh: 'WCA ID 格式不正确。', en: 'The WCA ID format is invalid.' }));
    payload.wcaId = payload.wcaId.trim().toUpperCase();
    if(application){application.onContinue(payload);return;}
    setSaving(true);
    try {
      // A form-only edit merges the chosen mode into the stored canvas atomically.
      const modeOnly = Boolean(initial && (!starterApplied || savedDraft) && isTeacher && mode === 'classic' && lastSavedLayout.current === layout
        && withoutLayoutJoins(layout) === layout
        && (!initial.profileLayout || applyTeacherPageDefaults(initial.profileLayout) === initial.profileLayout));
      const saved = initial ? await updateTeacherDirectoryEntry(initial.id, modeOnly
        ? { ...payload, profileLayout: undefined, displayMode: mode } : payload) : await createTeacherDirectoryEntry(payload);
      const stored = normalizeTeacherProfileLayout(saved.profileLayout);
      const matchingLayout = JSON.stringify(stored) === JSON.stringify(normalizeTeacherProfileLayout(payload.profileLayout));
      if (isTeacher && (stored?.displayMode !== mode || (!modeOnly && !matchingLayout))) {
        setError(tr({ zh: '当前服务未保存主页展示方式，请稍后重试。', en: 'The service did not save the selected profile format. Please try again.' }));
        return;
      }
      if (modeOnly && stored && !matchingLayout) {
        const merged = withTeacherIdentity(applyTeacherPageDefaults(stored));
        setLayout(current => current === storedLayout ? merged : current);
        lastSavedLayout.current = merged;
        setSavedDraft({ snapshot: JSON.stringify({ ...payload, profileLayout: merged }), mode });
      } else {
        const cleanLayout = normalizeTeacherCardLinks(withoutLayoutJoins(layout));
        if (cleanLayout !== layout) setLayout(current => current === storedLayout ? cleanLayout : current);
        lastSavedLayout.current = cleanLayout;
        setSavedDraft({ snapshot: draftSnapshot, mode });
      }
      setImportNotice(null);
      if (isTeacher) notifyTeacherProfileSaved(saved);
      onSaved?.(saved);
    } catch (cause) {
      setError(directoryMutationError(cause, tr({ zh: '保存失败。', en: 'Could not save.' })));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!initial || !onDeleted || !window.confirm(tr({ zh: '确定删除这条资料吗？', en: 'Delete this entry?' }))) return;
    setSaving(true);
    setError('');
    try {
      await deleteTeacherDirectoryEntry(initial.id);
      onDeleted();
    } catch (cause) {
      setError(directoryMutationError(cause, tr({ zh: '删除失败。', en: 'Could not delete.' })));
      setSaving(false);
    }
  };

  const previewName = localDirectoryText(draft.nameZh, draft.nameEn, previewLanguage) || tr(isTeacher
    ? { zh: '你的名称', en: 'Your name' }
    : { zh: '机构名称', en: 'School name' }, previewLanguage);
  const coverPlaceholder = tr(isTeacher
    ? { zh: '先上传一张形象照', en: 'Add a portrait first' }
    : { zh: '添加封面照片', en: 'Add a cover photo' }, previewLanguage);
  const previewDescription = localDirectoryText(draft.descriptionZh, draft.descriptionEn, previewLanguage).trim() || tr(isTeacher
    ? { zh: '简介会在这里形成一份清晰的教学履历。', en: 'Your introduction will become a concise teaching profile here.' }
    : { zh: '机构简介', en: 'School description' }, previewLanguage);
  const previewTags = splitDirectoryTags(tr({ zh: tagsZh, en: tagsEn }, previewLanguage));
  const previewLocation = localDirectoryText(draft.locationZh, draft.locationEn, previewLanguage);

  const previewEntry: TeacherDirectoryEntry = {
    ...collectDraft(), id: initial?.id ?? 0,
    instructorStatus: initial?.instructorStatus ?? 'active',
    createdAt: initial?.createdAt ?? '', updatedAt: initial?.updatedAt ?? '',
  };
  const cover = isTeacher ? teacherPortrait(previewEntry) : draft.images.find(image => image.kind === 'portrait') ?? draft.images[0];
  const modeField = <div className="directory-form-select"><span>{tr({ zh: '授课方式', en: 'Teaching mode' })}</span><CompactSelect value={draft.teachingMode} label={directoryModeLabel(draft.teachingMode)} ariaLabel={tr({ zh: '授课方式', en: 'Teaching mode' })} items={(['both','online','in_person'] as const).map(value=>({value,label:directoryModeLabel(value)}))} onChange={value=>setField('teachingMode',value as DirectoryTeachingMode)} showArrow /></div>;
  const visibilityToggle = <BoolToggle className="profile-builder-visibility" value={draft.isVisible && (!communityDisabled || initial?.isVisible === true)} disabled={communityDisabled && (!initial?.isVisible || !draft.isVisible)} onChange={(value) => setField('isVisible', value)} ariaLabel={tr({ zh: '公开显示', en: 'Show publicly' })} label={draft.isVisible ? tr({ zh: '公开展示', en: 'Public' }) : tr({ zh: '仅自己可见', en: 'Only visible to you' })} />;
  const visibilityFields = <>
          <label className="directory-wca-field"><span>WCA ID</span><input autoComplete="off" className="directory-field-control" value={draft.wcaId} readOnly={Boolean(application)} onChange={(event) => setField('wcaId', event.target.value.toUpperCase())} placeholder="2017YANR02" maxLength={10} /></label>
          {visibilityToggle}
          {draft.kind === 'teacher' && initial?.instructorStatus && initial.instructorStatus !== 'active' && <p className="directory-form-note">{tr({ zh: '讲师资格生效后才会在公开名录展示。', en: 'Your directory profile is public only when instructor access is active.' })}</p>}
          {!draft.isVisible && <p className="directory-form-note">{draft.kind === 'teacher' ? tr({ zh: '隐藏后不在名录展示；已发布课程仍显示公开作者姓名。', en: 'Hidden from the directory; published courses still show your public author name.' }) : tr({ zh: '隐藏后，只有你登录时能看到这条资料。', en: 'When hidden, only you can see this entry while signed in.' })}</p>}
  </>;
  const profileCopy = (zh: 'nameZh' | 'locationZh' | 'descriptionZh', en: 'nameEn' | 'locationEn' | 'descriptionEn', label: string, limit: number, multiline = false) => {
    const key = editableCopyKey(draft, lang === 'zh' ? zh : en, lang === 'zh' ? en : zh);
    const props = { autoComplete: 'off' as const, value: draft[key], maxLength: limit,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => editProfileCopy(key, event.target.value) };
    return <label><span>{label}</span>{multiline
      ? <textarea className="directory-field-control directory-textarea-control" rows={9} {...props} />
      : <input className="directory-field-control" {...props} />}</label>;
  };
  const fields = <>
        <section className="directory-form-section" aria-labelledby="directory-identity-heading">
          <div className="directory-section-heading"><span>01</span><div><h2 id="directory-identity-heading">{tr({ zh: '身份与地点', en: 'Identity and location' })}</h2></div></div>
          <div className="directory-form-grid">
            {isTeacher ? <>
              {profileCopy('nameZh', 'nameEn', tr({ zh: '姓名', en: 'Name' }), 160)}
              {profileCopy('locationZh', 'locationEn', tr({ zh: '地点', en: 'Location' }), 160)}
            </> : <>
            <label><span>{tr({ zh: '中文名称', en: 'Chinese name' })}</span><input className="directory-field-control" value={draft.nameZh} onChange={(event) => setField('nameZh', event.target.value)} maxLength={160} /></label>
            <label><span>{tr({ zh: '英文名称', en: 'English name' })}</span><input className="directory-field-control" value={draft.nameEn} onChange={(event) => setField('nameEn', event.target.value)} maxLength={160} /></label>
            <label><span>{tr({ zh: '中文地点', en: 'Location in Chinese' })}</span><input className="directory-field-control" value={draft.locationZh} onChange={(event) => setField('locationZh', event.target.value)} maxLength={160} /></label>
            <label><span>{tr({ zh: '英文地点', en: 'Location in English' })}</span><input className="directory-field-control" value={draft.locationEn} onChange={(event) => setField('locationEn', event.target.value)} maxLength={160} /></label>
            </>}
          </div>
        </section>

        <section className="directory-form-section" aria-labelledby="directory-resume-heading" >
          <div className="directory-section-heading"><span>02</span><div><h2 id="directory-resume-heading">{tr({ zh: '教学履历', en: 'Teaching profile' })}</h2></div></div>
          {modeField}
          <div className="directory-form-grid">
            {isTeacher ? <label><span>{tr({ zh: '擅长方向', en: 'Specialties' })}</span>
              <input autoComplete="off" className="directory-field-control" value={specialties[lang]}
                onChange={event => changeSpecialties(lang, event.target.value, true)}
                placeholder={tr({ zh: '逗号分隔，最多 8 项', en: 'Comma-separated, up to 8' })} />
            </label> : <>
            <label><span>{tr({ zh: '中文擅长方向', en: 'Specialties in Chinese' })}</span><input autoComplete="off" className="directory-field-control" value={tagsZh} onChange={(event) => changeSpecialties('zh', event.target.value, true)} placeholder={tr({ zh: '逗号分隔，最多 8 项', en: 'Comma-separated, up to 8' })} /></label>
            <label><span>{tr({ zh: '英文擅长方向', en: 'Specialties in English' })}</span><input autoComplete="off" className="directory-field-control" value={tagsEn} onChange={(event) => changeSpecialties('en', event.target.value, true)} placeholder={tr({ zh: '逗号分隔，最多 8 项', en: 'Comma-separated, up to 8' })} /></label>
            </>}
          </div>
          <div className="directory-form-grid">
            {isTeacher ? profileCopy('descriptionZh', 'descriptionEn', tr({ zh: '教学简介', en: 'Teaching biography' }), 2000, true) : <>
            <label><span>{tr({ zh: '中文介绍', en: 'Chinese introduction' })}</span><textarea autoComplete="off" className="directory-field-control directory-textarea-control" value={draft.descriptionZh} onChange={(event) => setField('descriptionZh', event.target.value)} rows={9} maxLength={2000} placeholder={tr({ zh: '可写教学经历、适合人群、课程方式和代表成绩。', en: 'Include teaching experience, ideal students, lesson format, and relevant achievements.' })} /></label>
            <label><span>{tr({ zh: '英文介绍', en: 'English introduction' })}</span><textarea autoComplete="off" className="directory-field-control directory-textarea-control" value={draft.descriptionEn} onChange={(event) => setField('descriptionEn', event.target.value)} rows={9} maxLength={2000} /></label>
            </>}
          </div>
        </section>

        <section className="directory-form-section" aria-labelledby="directory-photos-heading" >
          <div className="directory-section-heading"><span>03</span><div><h2 id="directory-photos-heading">{tr({ zh: '照片', en: 'Photos' })}</h2><p>{isTeacher ? tr({ zh: '最多 8 张，可为每张照片设置类型和说明。', en: 'Add up to 8 photos with a type and caption.' }) : tr({ zh: '最多 8 张。封面优先使用首张形象照，没有形象照时使用第一张照片。', en: 'Add up to 8 photos. The cover is the first portrait or, if there are none, the first photo.' })}</p></div></div>

          <button type="button" className="directory-upload-button" onClick={() => { photoRequest.current = { target: 'teaching' }; uploadInput.current?.click(); }} disabled={uploading || draft.images.length >= MAX_IMAGES}><ImagePlus size={18} />{uploading ? tr({ zh: '正在上传…', en: 'Uploading…' }) : tr({ zh: '选择照片', en: 'Choose photos' })}<span>{draft.images.length}/{MAX_IMAGES}</span></button>
          {draft.images.length > 0 && <div className="directory-photo-editor-list">
            {draft.images.map((image, index) => {
              const captionKey = editableCopyKey(image, lang === 'zh' ? 'captionZh' : 'captionEn', lang === 'zh' ? 'captionEn' : 'captionZh');
              return <div className="directory-photo-editor" key={image.id}>
              <img src={image.url} alt="" />
              <div className="directory-photo-fields">
                <div className="directory-form-select"><span>{tr({ zh: '照片类型', en: 'Photo type' })}</span><CompactSelect value={image.kind} label={imageKindLabel(image.kind)} ariaLabel={tr({ zh: `第 ${index+1} 张照片类型`, en: `Photo ${index+1} type` })} items={IMAGE_KINDS.map(option=>({value:option.value,label:tr(option.label)}))} onChange={value=>updateImage(index,{kind:value as DirectoryImageKind})} showArrow /></div>
                {isTeacher ? <label><span>{tr({ zh: '照片说明', en: 'Caption' })}</span>
                  <input autoComplete="off" className="directory-field-control" value={image[captionKey]} maxLength={160}
                    onChange={event => updateImage(index, updatedCopyPair(image, captionKey, captionKey === 'captionZh' ? 'captionEn' : 'captionZh', event.target.value))} />
                </label> : <>
                <label><span>{tr({ zh: '中文说明', en: 'Chinese caption' })}</span><input autoComplete="off" className="directory-field-control" value={image.captionZh} maxLength={160} onChange={(event) => updateImage(index, { captionZh: event.target.value })} placeholder={imageKindLabel(image.kind)} /></label>
                <label><span>{tr({ zh: '英文说明', en: 'English caption' })}</span><input autoComplete="off" className="directory-field-control" value={image.captionEn} maxLength={160} onChange={(event) => updateImage(index, { captionEn: event.target.value })} /></label>
                </>}
              </div>
              <div className="directory-photo-actions">
                <button type="button" className="directory-photo-action-button" onClick={() => moveImage(index, -1)} disabled={index === 0} aria-label={tr({ zh: '照片前移', en: 'Move photo earlier' })}><ChevronUp size={17} /></button>
                <button type="button" className="directory-photo-action-button" onClick={() => moveImage(index, 1)} disabled={index === draft.images.length - 1} aria-label={tr({ zh: '照片后移', en: 'Move photo later' })}><ChevronDown size={17} /></button>
                <button type="button" className="directory-photo-action-button directory-photo-remove-button" onClick={() => removeImage(image.id)} aria-label={tr({ zh: '移除照片', en: 'Remove photo' })}><Trash2 size={17} /></button>
              </div>
            </div>;
            })}
          </div>}
        </section>

        <section className="directory-form-section" aria-labelledby="directory-contact-heading" >
          <div className="directory-section-heading"><span>04</span><div><h2 id="directory-contact-heading">{tr({ zh: '联系与公开', en: 'Contact and visibility' })}</h2><p>{tr({ zh: '只填写愿意公开的信息，空项目不会显示。', en: 'Only add information you want to publish. Empty fields stay hidden.' })}</p></div></div>
          <fieldset className="directory-contact-fields"><legend>{tr({ zh: '公开联系方式', en: 'Public contact methods' })}</legend><div className="directory-form-grid">{CONTACT_FIELDS.map((field) => <label key={field.key}><span>{tr(field.label)}</span><input className="directory-field-control" type={field.key === 'email' ? 'email' : field.key === 'phone' ? 'tel' : 'text'} value={draft.contacts[field.key] ?? ''} onChange={(event) => setContact(field.key, event.target.value)} maxLength={500} /></label>)}</div></fieldset>
          <label><span>{tr({ zh: '个人网站或机构官网', en: 'Personal or organization website' })}</span><input className="directory-field-control" type="url" value={draft.website} onChange={(event) => setField('website', event.target.value)} placeholder="https://" maxLength={2000} /></label>
          {visibilityFields}
        </section>

  </>;
  const formActions = (mode: TeacherEditorMode, dirty = false, showCanvas?: () => void) => {
    const alignFooter = mode === 'classic' && useInstructorStarter;
    const submitButton: Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick'> =
      mode === 'canvas'
        ? { type: 'button', onClick: event => void submit(event, mode, showCanvas) }
        : { type: 'submit' };
    const cancel = onCancel ? <button type="button" className="directory-secondary-button" onClick={onCancel} disabled={saving}>{tr({ zh: '取消', en: 'Cancel' })}</button>
      : <AppLink href={draft.kind === 'teacher' ? '/platform/instructor' : '/teachers'} className="directory-secondary-button">{tr({ zh: '取消', en: 'Cancel' })}</AppLink>;
    return <>
        {mode !== 'canvas' && error && <p className="directory-form-error" role="alert">{error}</p>}
        {application ? <div className="directory-form-actions platform-admission-profile-actions">
          <button type="button" className="platform-button" disabled={uploading} onClick={() => application.onBack(collectDraft(mode))}>{tr({ zh: '上一步', en: 'Previous' })}</button>
          <button {...submitButton} className="platform-button platform-button-primary" disabled={uploading}>{tr({ zh: '下一步', en: 'Next' })}</button>
        </div> : <div className={alignFooter ? 'platform-form-actions' : 'directory-form-actions'}>
          {alignFooter && cancel}
          <button {...submitButton} className="directory-primary-button" data-dirty={dirty || undefined} disabled={saving || uploading}>
            {saving ? tr({ zh: '保存中…', en: 'Saving…' }) : tr({ zh: '保存资料', en: 'Save profile' })}
          </button>
          {!alignFooter && cancel}
          {initial?.kind === 'organization' && onDeleted && <button type="button" className="directory-delete-button" onClick={remove} disabled={saving}>{tr({ zh: '删除资料', en: 'Delete profile' })}</button>}
        </div>}
    </>;
  };

  const renderEditor = (mode: TeacherEditorMode, showCanvas?: () => void, modeControl?: React.ReactNode) => {
    const changed = starterApplied && !savedDraft || JSON.stringify(collectDraft(mode)) !== (savedDraft?.snapshot ?? initialSnapshot);
    const canUseAi = isTeacher && Boolean(initial?.id);
    const saveStatus = saving ? tr({ zh: '保存中…', en: 'Saving…' })
      : changed ? tr({ zh: '未保存', en: 'Unsaved' })
        : savedDraft ? tr({ zh: '个人主页已保存', en: 'Personal profile saved' }) : '';
    const languageControl = <LiquidGlassChips ariaLabel={tr({ zh: '预览语言', en: 'Preview language' })} value={previewLanguage}
      onChange={setPreviewLanguage} items={[{ value: 'zh', label: '中文' }, { value: 'en', label: 'EN' }]} />;
    const classicInstructor = mode === 'classic' && useInstructorStarter;
    const editorActions = <div className="profile-builder-actions">
      {mode === 'canvas' && visibilityToggle}
      {!classicInstructor && formActions(mode, changed, showCanvas)}
      {(canUseAi || mode === 'canvas' && layout.blocks.length > 0) && <details className="profile-builder-options">
        <summary className="platform-button">{tr({ zh: '更多', en: 'More' })}</summary>
        <div className="profile-builder-option-list" data-site-surface="popover">
          {canUseAi && <button type="button" className="platform-button" disabled={saving || uploading || Boolean(photoBatch)} onClick={event => {
            event.currentTarget.closest('details')?.removeAttribute('open'); setAiOpen(true);
          }}>
            <Sparkles size={16} aria-hidden />{tr({ zh: 'AI / 导入', en: 'AI / Import' })}
          </button>}
          {mode === 'canvas' && hasSampleContent && <button type="button" className="platform-button"
            disabled={saving || uploading} onClick={event => {
              event.currentTarget.closest('details')?.removeAttribute('open');
              remember('template'); setLayout(layoutWithoutSamples);
            }}>{tr({ zh: '移除示例资料', en: 'Remove sample content' })}</button>}
          {mode === 'canvas' && layout.blocks.length > 0 && <button type="button" className="platform-button"
            disabled={saving || uploading || Boolean(photoBatch)} onClick={event => {
              event.currentTarget.closest('details')?.removeAttribute('open'); clearCanvas();
            }}>
            <Trash2 size={16} aria-hidden />{tr({ zh: '清空组件', en: 'Clear all blocks' })}
          </button>}
        </div>
      </details>}
      {(mode === 'classic' || layout.blocks.some(block => teacherProfileBlockId(block) === selected)) && history.length > 0 &&
        <button type="button" className="platform-button" disabled={saving || uploading} onClick={undo}>
          {mode === 'classic' && history.at(-1)?.group === 'template' ? tr({ zh: '撤销导入', en: 'Undo import' }) : tr({ zh: '撤销', en: 'Undo' })}
        </button>}
      {application && <button type="button" className="platform-text-button" disabled={uploading} onClick={application.onSkip}>
        {tr({ zh: '以后再设置', en: 'Set up later' })}
      </button>}
      {saveStatus && !application && <span className="studio-save-status" data-saved={Boolean(savedDraft && !changed && !saving) || undefined} role="status">
        {savedDraft && !changed && !saving && <Check size={16} aria-hidden />}{saveStatus}
      </span>}
      {classicInstructor && formActions(mode, changed, showCanvas)}
    </div>;

    return (
      <>
      {mode === 'classic' && isTeacher && <div className="profile-builder-toolbar profile-builder-heading">
        <h2>{tr({ zh: '个人主页', en: 'Personal profile' })}</h2>{languageControl}{modeControl}
      </div>}
      <div className={mode === 'canvas' ? "directory-editor-layout directory-editor-layout--builder" : "directory-editor-layout"} data-directory-kind={draft.kind}>
        {mode === 'classic' && <aside className="directory-profile-preview" aria-label={tr({ zh: '资料预览', en: 'Profile preview' })}>
          <p className="directory-kicker">{tr({ zh: '资料预览', en: 'Profile preview' })}</p>
          {cover ? <img src={cover.url} alt={previewName} className="directory-preview-photo" /> : <div className="directory-preview-placeholder"><ImagePlus aria-hidden="true" /><span>{coverPlaceholder}</span></div>}
          {isTeacher && !layout.identityHidden && <div className="directory-classic-avatar-actions">
            <button type="button" className="platform-text-button" disabled={saving || uploading} onClick={() => avatarInput.current?.click()}>{tr({ zh: '更换头像', en: 'Change portrait' })}</button>
            {cover && <button type="button" className="platform-text-button" disabled={saving || uploading} onClick={() => setAvatar(null)}>{tr({ zh: '移除头像', en: 'Remove portrait' })}</button>}
          </div>}
          <p className="directory-preview-kind">{directoryKindLabel(draft.kind, previewLanguage)}　{directoryModeLabel(draft.teachingMode, previewLanguage)}</p>
          <h2>{previewName}</h2>
          {previewLocation && <p className="directory-preview-location">{previewLocation}</p>}
          <p className="directory-preview-description">{previewDescription}</p>
          {previewTags.length > 0 && <div className="directory-tags">{previewTags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        </aside>}

        <form onSubmit={event => {
          if (mode === 'canvas') {
            event.preventDefault();
            return;
          }
          void submit(event, mode, showCanvas);
        }} className="directory-form" noValidate={isTeacher}>
          <input ref={uploadInput} className="directory-file-input" type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={addImages} />
          {isTeacher && <input ref={avatarInput} type="file" className="directory-file-input" accept="image/png,image/jpeg,image/webp" onChange={uploadAvatar} />}
          {importNotice !== null && <div className="teacher-import-notice">
            <p role="status">{importNotice.length
              ? tr({ zh: `已导入模板，还差 ${importNotice.length} 处配图。点击对应卡片即可补传，确认后保存资料。`,
                en: `Template applied. Fill ${importNotice.length} photo slots by selecting their blocks, then save your profile.` })
              : tr({ zh: '已导入模板，确认后点击保存资料。', en: 'Template applied. Review your draft and save it when ready.' })}</p>
            <button type="button" className="platform-text-button" onClick={() => setImportNotice(null)}>{tr({ zh: '关闭', en: 'Dismiss' })}</button>
          </div>}
          {mode === 'canvas' ? <TeacherBentoStudio profile={previewEntry} undoAction={history.length && !saving && !uploading ? undo : undefined} validationMessage={error} modeControl={modeControl} language={previewLanguage} languageControl={languageControl} layout={layout} onLayout={(next, group) => { remember(group); setLayout(next); setError(''); }}
            biographyRef={biographyRef} identityFields={{
              values: { nameZh: draft.nameZh || draft.nameEn, nameEn: draft.nameEn || draft.nameZh,
                locationZh: draft.locationZh || draft.locationEn, locationEn: draft.locationEn || draft.locationZh,
                descriptionZh: draft.descriptionZh || draft.descriptionEn, descriptionEn: draft.descriptionEn || draft.descriptionZh,
                specialtiesZh: tagsZh, specialtiesEn: tagsEn, teachingMode: draft.teachingMode, wcaId: draft.wcaId },
              singleCopy: true,
              wcaIdReadOnly: Boolean(application),
              change: (key, value) => {
                if (key === 'specialtiesZh') changeSpecialties('zh', value);
                else if (key === 'specialtiesEn') changeSpecialties('en', value);
                else if (key === 'teachingMode') setField('teachingMode', value as DirectoryTeachingMode);
                else if (key === 'wcaId') {
                  if (!application) setField('wcaId', value.toUpperCase());
                }
                else {
                  const other = (key.endsWith('Zh') ? key.slice(0, -2) + 'En' : key.slice(0, -2) + 'Zh') as typeof key;
                  editProfileCopy(editableCopyKey(draft, key, other), value);
                }
                setError('');
              },
            }}
            onRemoveImage={removeImage}
            onIdentityPhoto={uploading || saving || photoBatch ? undefined : requestIdentityPhoto}
            onUploadImage={uploading || saving || draft.images.length >= MAX_IMAGES ? undefined : (ratio, replaceId) => {
              photoRequest.current = { target: selected, ratio, replaceId };
              uploadInput.current?.click();
            }}
            selected={selected} onSelect={setSelected} actions={editorActions} /> : <>{fields}{isTeacher ? editorActions : formActions(mode)}</>}
        </form>
      </div>
      {aiOpen && initial?.id && <TeacherProfileAiDialog teacherId={initial.id} draft={collectDraft(mode)} onClose={() => setAiOpen(false)}
        onApply={result => applyTemplate(result.draft, result.missingPhotos, showCanvas)} />}
      {photoBatch && <TeacherPhotoCropDialog files={photoBatch.files} aspect={photoBatch.ratio && photoBatch.ratio[0] / photoBatch.ratio[1]}
        lockAspect={Boolean(photoBatch.ratio)} photoRatio={photoBatch.ratio}
        maxDimension={photoBatch.target === 'avatar' ? 1200 : 2000} onCancel={() => setPhotoBatch(undefined)}
        onConfirm={photos => { setPhotoBatch(undefined); void uploadPhotos(photos, photoBatch, photoBatch.limited); }} />}
      </>
    );
  };
  return isTeacher ? <TeacherEditorModes savedMode={savedDraft?.mode ?? draft.profileLayout?.displayMode}>{renderEditor}</TeacherEditorModes> : renderEditor('classic');
}
