'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Bold, ImagePlus, Italic, List, ListOrdered, Quote, Redo2, Strikethrough, Undo2 } from '@app-foundation/icons/lucide';
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type Editor, type NodeViewProps } from '@tiptap/react';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { CompactSelect } from '@/components/CompactSelect';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { prepareImageUpload } from '@/lib/image-upload';
import { uploadPlatformLessonImage } from '@/lib/platform-gateway';
import { lessonImagePath, platformLessonImageId, PlatformLessonImage, PlatformLessonMarkdown } from './PlatformLessonMarkdown';

const legacyMarkdown = /:::\s*figrow\b|:{1,2}(?:red|blue|alg|cube)\[|\[\^[^\]\n]+\]/i;
const escapeImageAlt = (value: string) => value.replace(/[\r\n]+/g, ' ').replace(/[\\[\]]/g, '\\$&');

function lessonEditorImage(courseId: string) {
  function ImageNode({ node, selected }: NodeViewProps) {
    const src = typeof node.attrs.src === 'string' ? node.attrs.src : '';
    const alt = typeof node.attrs.alt === 'string' ? node.attrs.alt : '';
    const imageId = platformLessonImageId(src);
    return <NodeViewWrapper as="figure" className="platform-lesson-editor-image" data-selected={selected || undefined}>
      {imageId ? <PlatformLessonImage courseId={courseId} imageId={imageId} alt={alt} />
        : /^(?:https?:\/\/|\/(?![/\\]))/i.test(src) && <img src={src} alt={alt} decoding="async" />}
    </NodeViewWrapper>;
  }

  return Image.extend({
    addNodeView: () => ReactNodeViewRenderer(ImageNode),
    renderMarkdown: node => {
      const src = String(node.attrs?.src ?? '');
      const alt = escapeImageAlt(String(node.attrs?.alt ?? ''));
      if (platformLessonImageId(src)) return `![${alt}](${src})`;
      const destination = /[\s()<>]/.test(src) ? `<${src.replace(/[<>\r\n]/g, encodeURIComponent)}>` : src;
      const title = String(node.attrs?.title ?? '').replace(/["\\]/g, '\\$&');
      return `![${alt}](${destination}${title ? ` "${title}"` : ''})`;
    },
  }).configure({ allowBase64: false });
}

function FormattingButton({ label, active, disabled, onClick, children }: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return <button type="button" title={label} aria-label={label} aria-pressed={active}
    className="platform-button platform-lesson-format-button" disabled={disabled}
    onMouseDown={event => event.preventDefault()} onClick={onClick}>{children}</button>;
}

function LessonFormattingToolbar({ editor, disabled, uploading, openPicker }: {
  editor: Editor | null;
  disabled: boolean;
  uploading: boolean;
  openPicker: () => void;
}) {
  const t = useT();
  const locked = disabled || !editor;
  const paragraphs = [
    { value: 'p', label: t('正文', 'Paragraph') },
    { value: '2', label: t('标题', 'Heading') },
    { value: '3', label: t('小标题', 'Subheading') },
  ];
  const heading = editor?.isActive('heading') ? String(editor.getAttributes('heading').level) : 'p';
  const paragraph = paragraphs.find(item => item.value === heading) ?? paragraphs[0]!;
  return <div className="platform-lesson-format-toolbar" role="group" aria-label={t('正文格式', 'Text formatting')}>
    <CompactSelect ariaLabel={t('段落样式', 'Paragraph style')} label={paragraph.label} items={paragraphs}
      value={paragraph.value} disabled={locked} showArrow preserveFocus onChange={style => {
        if (style === 'p') editor?.chain().focus().setParagraph().run();
        else editor?.chain().focus().setHeading({ level: style === '2' ? 2 : 3 }).run();
      }} />
    <span className="platform-lesson-format-group">
      <FormattingButton label={t('粗体', 'Bold')} active={editor?.isActive('bold')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={17} aria-hidden /></FormattingButton>
      <FormattingButton label={t('斜体', 'Italic')} active={editor?.isActive('italic')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={17} aria-hidden /></FormattingButton>
      <FormattingButton label={t('删除线', 'Strikethrough')} active={editor?.isActive('strike')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleStrike().run()}><Strikethrough size={17} aria-hidden /></FormattingButton>
    </span>
    <span className="platform-lesson-format-group">
      <FormattingButton label={t('项目列表', 'Bullet list')} active={editor?.isActive('bulletList')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={17} aria-hidden /></FormattingButton>
      <FormattingButton label={t('编号列表', 'Numbered list')} active={editor?.isActive('orderedList')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={17} aria-hidden /></FormattingButton>
      <FormattingButton label={t('引用', 'Quote')} active={editor?.isActive('blockquote')} disabled={locked}
        onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={17} aria-hidden /></FormattingButton>
    </span>
    <span className="platform-lesson-format-group">
      <FormattingButton label={t('撤销', 'Undo')} disabled={locked || !editor?.can().undo()}
        onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={17} aria-hidden /></FormattingButton>
      <FormattingButton label={t('重做', 'Redo')} disabled={locked || !editor?.can().redo()}
        onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={17} aria-hidden /></FormattingButton>
    </span>
    <button type="button" className="platform-button platform-lesson-format-insert" disabled={locked || uploading}
      onMouseDown={event => event.preventDefault()} onClick={openPicker}>
      <ImagePlus aria-hidden size={16} />{t('插入图片', 'Insert image')}
    </button>
  </div>;
}

export function PlatformLessonBodyEditor({ courseId, label, value, rows, disabled, required, onChange, onUploadPending }: {
  courseId: string;
  label: string;
  value: string;
  rows: number;
  disabled?: boolean;
  required?: boolean;
  onChange: (value: string) => void;
  onUploadPending: (pending: boolean) => void;
}) {
  const t = useT();
  const labelId = useId();
  const inputId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const sourceEditor = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const synced = useRef(value);
  const upload = useRef<AbortController | null>(null);
  const pendingChange = useRef(onUploadPending);
  pendingChange.current = onUploadPending;
  const caret = useRef<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState('');
  const [sourceMode, setSourceMode] = useState(() => legacyMarkdown.test(value));
  const placeholder = t('开始撰写课时正文…', 'Start writing your lesson…');
  const extensions = useMemo(() => [
    StarterKit.configure({ underline: false, link: { openOnClick: false } }),
    Markdown,
    TableKit, TaskList, TaskItem.configure({ nested: true }),
    Placeholder.configure({ placeholder }),
    lessonEditorImage(courseId),
  ], [courseId, placeholder]);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    contentType: 'markdown',
    content: sourceMode ? '' : value,
    extensions,
    editable: !disabled && !sourceMode,
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': labelId },
      handlePaste: (_view, event) => {
        const clipboard = event.clipboardData;
        const image = Array.from(clipboard?.files ?? []).find(file => file.type.startsWith('image/'));
        if (!image || clipboard?.getData('text/plain').trim()) return false;
        void insertImage(image);
        return true;
      },
    },
    onUpdate: ({ editor: updated }) => {
      const next = updated.isEmpty ? '' : updated.getMarkdown();
      synced.current = next;
      onChange(next);
    },
  }, [extensions]);
  editorRef.current = editor;

  useEffect(() => {
    if (!editor || value === synced.current) return;
    const needsSource = legacyMarkdown.test(value);
    setSourceMode(needsSource);
    synced.current = value;
    editor.commands.setContent(needsSource ? '' : value, { contentType: 'markdown', emitUpdate: false });
  }, [editor, value]);

  useEffect(() => { editor?.setEditable(!disabled && !sourceMode, false); }, [editor, disabled, sourceMode]);

  useEffect(() => () => {
    if (!upload.current) return;
    upload.current.abort();
    pendingChange.current(false);
  }, []);

  useLayoutEffect(() => {
    if (caret.current == null) return;
    sourceEditor.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  function insertIntoSource(src: string, alt: string) {
    const field = sourceEditor.current;
    if (!field) return;
    const at = field.selectionEnd;
    const before = field.value.slice(0, at);
    const after = field.value.slice(at);
    const image = `![${escapeImageAlt(alt)}](${src})`;
    const prefix = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    const suffix = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
    const inserted = before + prefix + image + suffix;
    caret.current = inserted.length;
    synced.current = inserted + after;
    onChange(synced.current);
    setPreviewOpen(true);
  }

  async function insertImage(file: File) {
    if (disabled || upload.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    upload.current = controller;
    setUploading(true);
    setError('');
    pendingChange.current(true);
    try {
      const prepared = await prepareImageUpload(file);
      signal.throwIfAborted();
      const blob = await (await fetch(prepared.previewUrl, { signal })).blob();
      const { imageId } = await uploadPlatformLessonImage(courseId, blob, signal);
      signal.throwIfAborted();
      const src = lessonImagePath + imageId;
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[\r\n]+/g, ' ');
      if (sourceMode) insertIntoSource(src, alt);
      else editorRef.current?.chain().focus().setImage({ src, alt }).run();
    } catch (reason) {
      if (!signal.aborted) setError(reason instanceof Error && reason.message === 'unsupported_image_type'
        ? t('请选择 PNG、JPEG 或 WebP 图片。', 'Choose a PNG, JPEG, or WebP image.')
        : t('图片上传失败，请重新选择图片。', 'Image upload failed. Choose the file again.'));
    } finally {
      upload.current = null;
      if (!signal.aborted) {
        setUploading(false);
        pendingChange.current(false);
      }
    }
  }

  const openPicker = () => picker.current?.click();

  return <div className="platform-lesson-body-editor platform-form-wide">
    <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={disabled || uploading}
      onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void insertImage(file);
      }} />
    {sourceMode ? <>
      <label htmlFor={inputId} className="platform-create-title">
        <span>{label}</span>
        <textarea id={inputId} ref={sourceEditor} className="platform-field-control platform-field-textarea"
          rows={rows} value={value} required={required} disabled={disabled}
          onChange={event => { synced.current = event.currentTarget.value; onChange(synced.current); }} />
      </label>
      <div className="platform-lesson-body-tools">
        <button type="button" className="platform-button" disabled={disabled || uploading} onClick={openPicker}>
          <ImagePlus aria-hidden size={16} />{t('插入图片', 'Insert image')}
        </button>
        <span>{t('这节课含有旧版嵌入内容，可继续编辑原文。', 'This lesson contains legacy embeds. Edit its source here.')}</span>
      </div>
      <details open={previewOpen} onToggle={event => setPreviewOpen(event.currentTarget.open)}>
        <MoreToggle as="summary">{t('预览正文', 'Preview content')}</MoreToggle>
        {previewOpen && <div className="platform-prose"><PlatformLessonMarkdown courseId={courseId} body={value} /></div>}
      </details>
    </> : <>
      <span className="platform-lesson-body-label" id={labelId}>{label}</span>
      <div className="platform-lesson-rich-frame">
        <LessonFormattingToolbar editor={editor} disabled={Boolean(disabled)} uploading={uploading} openPicker={openPicker} />
        <EditorContent editor={editor} className="platform-lesson-rich-content platform-prose" />
      </div>
    </>}
    {uploading && <span className="platform-lesson-body-status" role="status">{t('正在上传图片…', 'Uploading image…')}</span>}
    {error && <p className="platform-form-error" role="alert">{error}</p>}
  </div>;
}
