'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Bold,
  Code,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Redo2,
  Strikethrough,
  Undo2,
  Unlink,
} from '@app-foundation/icons/lucide';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import type { WorkspaceProgressInputProps } from '@app-foundation/workspace-ui';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import {
  isSafeProgressHref,
  normalizeProgressHref,
  progressMarkdownToTipTap,
  resolveProgressHref,
  tipTapToProgressMarkdown,
} from './report-progress-markdown';
import './report-progress.css';

type LinkDraft = {
  from: number;
  to: number;
  wasLink: boolean;
  text: string;
  url: string;
};

function ToolbarIconButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip content={label}>
      {tip => (
        <button
          {...tip}
          type="button"
          className={`workspace-progress-tool${active ? ' is-active' : ''}`}
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onMouseDown={event => event.preventDefault()}
          onClick={onClick}
        >
          {children}
        </button>
      )}
    </Tooltip>
  );
}

function getLinkRangeAndText(editor: Editor): LinkDraft {
  const { from, to } = editor.state.selection;
  const activeHref = typeof editor.getAttributes('link').href === 'string'
    ? editor.getAttributes('link').href
    : '';
  const wasLink = editor.isActive('link') && Boolean(activeHref);

  if (wasLink) {
    // Compute full link mark range around current selection without mutating focus.
    const { doc } = editor.state;
    const linkMarkType = editor.schema.marks.link;
    let start = from;
    let end = to;
    const $pos = doc.resolve(from);
    const parentStart = $pos.start();
    const parentEnd = $pos.end();

    const matchesHref = (pos: number) => {
      if (pos < parentStart || pos >= parentEnd) return false;
      const node = doc.nodeAt(pos);
      if (!node || !node.isText) return false;
      return node.marks.some(m => m.type === linkMarkType && m.attrs.href === activeHref);
    };

    if (from === to) {
      let probe = from;
      if (!matchesHref(probe) && probe > parentStart && matchesHref(probe - 1)) probe--;
      start = probe;
      end = probe;
      while (start > parentStart && matchesHref(start - 1)) start--;
      while (end < parentEnd && matchesHref(end)) end++;
    } else {
      while (start > parentStart && matchesHref(start - 1)) start--;
      while (end < parentEnd && matchesHref(end)) end++;
    }

    const text = doc.textBetween(start, end, '');
    return { from: start, to: end, wasLink: true, text, url: activeHref };
  }

  const text = from < to ? editor.state.doc.textBetween(from, to, ' ') : '';
  return { from, to, wasLink: false, text, url: '' };
}

export function ReportProgressEditor({
  name,
  defaultValue = '',
  maxLength = 5000,
  placeholder,
  labelledBy,
}: WorkspaceProgressInputProps) {
  const t = useT();
  const lang = useLang();
  const [markdown, setMarkdown] = useState(defaultValue);
  const [linkDraft, setLinkDraft] = useState<LinkDraft | null>(null);
  const [linkError, setLinkError] = useState('');
  const editorRef = useRef<Editor | null>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const initialDoc = useMemo(() => progressMarkdownToTipTap(defaultValue), [defaultValue]);
  const resolvedPlaceholder = placeholder || t('完成了什么，取得了什么结果？', 'What did you complete and achieve?');

  const openLinkBar = useCallback(() => {
    const activeEditor = editorRef.current;
    if (!activeEditor) return;
    setLinkError('');
    setLinkDraft(getLinkRangeAndText(activeEditor));
  }, []);

  const closeLinkBar = useCallback(() => {
    setLinkDraft(null);
    setLinkError('');
    editorRef.current?.commands.focus();
  }, []);

  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: false,
      horizontalRule: false,
      codeBlock: false,
      underline: false,
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        markdownLinks: true,
        defaultProtocol: 'https',
        protocols: ['http', 'https', 'mailto'],
        HTMLAttributes: {
          class: 'workspace-progress-link',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
        isAllowedUri: url => isSafeProgressHref(url),
      },
    }),
    Placeholder.configure({ placeholder: resolvedPlaceholder }),
  ], [resolvedPlaceholder]);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions,
    content: initialDoc,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        ...(labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': t('今日进展', 'Progress') }),
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          openLinkBar();
          return true;
        }
        return false;
      },
      handleClick: (_view, _pos, event) => {
        const target = event.target instanceof HTMLElement ? event.target.closest('a[href]') : null;
        if (!target) return false;
        const href = target.getAttribute('href') ?? '';
        if ((event.metaKey || event.ctrlKey) && isSafeProgressHref(href)) {
          event.preventDefault();
          window.open(resolveProgressHref(href, lang), '_blank', 'noopener,noreferrer');
          return true;
        }
        return false;
      },
      handlePaste: (view, event) => {
        const { from, to } = view.state.selection;
        if (from === to) return false;
        const pasted = event.clipboardData?.getData('text/plain')?.trim() ?? '';
        if (!pasted || /\s/.test(pasted)) return false;
        // TipTap linkOnPaste handles full http(s) URLs; also support pasting site paths like /timer onto selected text.
        if (pasted.startsWith('/') && isSafeProgressHref(pasted)) {
          event.preventDefault();
          editorRef.current?.chain().focus().setLink({ href: pasted }).run();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: updated }) => {
      setMarkdown(tipTapToProgressMarkdown(updated.getJSON()));
    },
  }, [extensions]);
  editorRef.current = editor;

  const linkBarOpen = linkDraft !== null;
  const linkHasInitialText = Boolean(linkDraft?.text.trim());
  useEffect(() => {
    if (!linkBarOpen) return;
    // Focus URL directly when text is already present; focus display text when inserting from an empty selection.
    const target = linkHasInitialText ? urlInputRef.current : textInputRef.current;
    target?.focus();
    target?.select();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeLinkBar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [linkBarOpen, linkHasInitialText, closeLinkBar]);

  function applyLink() {
    if (!editor || !linkDraft) return;
    const normalized = normalizeProgressHref(linkDraft.url);
    if (!normalized) {
      setLinkError(t(
        '请输入有效的页面路径（如 /timer）或网址（如 https://...）',
        'Enter a valid site path (e.g. /timer) or URL (e.g. https://...)',
      ));
      urlInputRef.current?.focus();
      return;
    }

    const displayText = linkDraft.text.trim() || normalized;
    const { from, to, wasLink } = linkDraft;
    const chain = editor.chain().focus();

    if (from === to && !wasLink) {
      chain
        .insertContentAt(from, {
          type: 'text',
          text: displayText,
          marks: [{ type: 'link', attrs: { href: normalized } }],
        })
        .unsetMark('link')
        .run();
    } else {
      const existingText = editor.state.doc.textBetween(from, to, ' ');
      if (displayText === existingText) {
        chain.setTextSelection({ from, to }).setLink({ href: normalized }).setTextSelection(to).unsetMark('link').run();
      } else {
        chain
          .insertContentAt({ from, to }, {
            type: 'text',
            text: displayText,
            marks: [{ type: 'link', attrs: { href: normalized } }],
          })
          .unsetMark('link')
          .run();
      }
    }

    setLinkDraft(null);
    setLinkError('');
  }

  function removeLink() {
    if (!editor) return;
    if (linkDraft) {
      editor.chain().focus().setTextSelection({ from: linkDraft.from, to: linkDraft.to }).unsetLink().run();
      setLinkDraft(null);
      setLinkError('');
      return;
    }
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
  }

  const activeLinkHref = editor?.isActive('link') && typeof editor.getAttributes('link').href === 'string'
    ? editor.getAttributes('link').href
    : '';
  const showActiveLinkPreview = Boolean(!linkDraft && activeLinkHref && isSafeProgressHref(activeLinkHref));
  const charCount = markdown.length;
  const nearLimit = maxLength > 0 && charCount >= Math.floor(maxLength * 0.85);
  const overLimit = maxLength > 0 && charCount > maxLength;

  return (
    <div className={`workspace-progress-editor${overLimit ? ' is-over-limit' : ''}`}>
      <input type="hidden" name={name} value={markdown} />
      <div
        className="workspace-progress-toolbar"
        role="toolbar"
        aria-label={t('格式工具栏', 'Formatting toolbar')}
      >
        <button
          type="button"
          className={`workspace-progress-tool workspace-progress-tool-link${linkDraft || activeLinkHref ? ' is-active' : ''}`}
          aria-pressed={Boolean(linkDraft || activeLinkHref)}
          disabled={!editor}
          onMouseDown={event => event.preventDefault()}
          onClick={() => (linkDraft ? closeLinkBar() : openLinkBar())}
        >
          <Link2 size={16} aria-hidden="true" />
          <span>{activeLinkHref ? t('编辑链接', 'Edit link') : t('插入链接', 'Link')}</span>
        </button>

        <span className="workspace-progress-tool-group">
          <ToolbarIconButton
            label={t('粗体', 'Bold')}
            active={editor?.isActive('bold')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold size={16} aria-hidden="true" />
          </ToolbarIconButton>
          <ToolbarIconButton
            label={t('斜体', 'Italic')}
            active={editor?.isActive('italic')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic size={16} aria-hidden="true" />
          </ToolbarIconButton>
          <ToolbarIconButton
            label={t('删除线', 'Strikethrough')}
            active={editor?.isActive('strike')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <Strikethrough size={16} aria-hidden="true" />
          </ToolbarIconButton>
          <ToolbarIconButton
            label={t('行内代码', 'Inline code')}
            active={editor?.isActive('code')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <Code size={16} aria-hidden="true" />
          </ToolbarIconButton>
        </span>

        <span className="workspace-progress-tool-group">
          <ToolbarIconButton
            label={t('无序列表', 'Bullet list')}
            active={editor?.isActive('bulletList')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List size={16} aria-hidden="true" />
          </ToolbarIconButton>
          <ToolbarIconButton
            label={t('有序列表', 'Numbered list')}
            active={editor?.isActive('orderedList')}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={16} aria-hidden="true" />
          </ToolbarIconButton>
        </span>

        <span className="workspace-progress-tool-group">
          <ToolbarIconButton
            label={t('撤销', 'Undo')}
            disabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 size={16} aria-hidden="true" />
          </ToolbarIconButton>
          <ToolbarIconButton
            label={t('重做', 'Redo')}
            disabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 size={16} aria-hidden="true" />
          </ToolbarIconButton>
        </span>
      </div>

      {linkDraft && (
        <div
          className="workspace-progress-link-bar"
          role="dialog"
          aria-label={linkDraft.wasLink ? t('编辑链接', 'Edit link') : t('插入链接', 'Insert link')}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closeLinkBar();
            }
          }}
        >
          <div className="workspace-progress-link-fields">
            <label className="workspace-progress-link-field">
              <span>{t('显示文字', 'Link text')}</span>
              <input className="workspace-progress-link-input"
                ref={textInputRef}
                type="text"
                autoComplete="off"
                value={linkDraft.text}
                placeholder={t('留空则显示链接地址', 'Defaults to URL if empty')}
                onChange={event => setLinkDraft(prev => (prev ? { ...prev, text: event.target.value } : prev))}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    event.stopPropagation();
                    if (linkDraft.url.trim()) applyLink();
                    else urlInputRef.current?.focus();
                  }
                }}
              />
            </label>
            <label className="workspace-progress-link-field">
              <span>{t('页面路径或网址', 'Page path or URL')}</span>
              <input className="workspace-progress-link-input"
                ref={urlInputRef}
                type="text"
                inputMode="url"
                autoComplete="off"
                value={linkDraft.url}
                placeholder={t('/timer 或 https://...', '/timer or https://...')}
                onChange={event => {
                  setLinkError('');
                  setLinkDraft(prev => (prev ? { ...prev, url: event.target.value } : prev));
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    event.stopPropagation();
                    applyLink();
                  }
                }}
              />
            </label>
          </div>
          {linkError && <p className="workspace-progress-link-error" role="alert">{linkError}</p>}
          <div className="workspace-progress-link-actions">
            {linkDraft.wasLink && (
              <button
                type="button"
                className="workspace-progress-link-remove"
                onClick={removeLink}
              >
                {t('移除链接', 'Remove link')}
              </button>
            )}
            <button
              type="button"
              className="workspace-progress-link-cancel"
              onClick={closeLinkBar}
            >
              {t('取消', 'Cancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary workspace-progress-link-apply"
              onClick={applyLink}
            >
              {linkDraft.wasLink ? t('更新链接', 'Update link') : t('插入', 'Insert')}
            </button>
          </div>
        </div>
      )}

      {showActiveLinkPreview && (
        <div className="workspace-progress-link-preview">
          <a
            className="workspace-progress-link-preview-url"
            href={resolveProgressHref(activeLinkHref, lang)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{activeLinkHref}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          <div className="workspace-progress-link-preview-actions">
            <Tooltip content={t('编辑链接', 'Edit link')}>
              {tip => (
                <button
                  {...tip}
                  type="button"
                  className="workspace-progress-tool"
                  aria-label={t('编辑链接', 'Edit link')}
                  onMouseDown={event => event.preventDefault()}
                  onClick={openLinkBar}
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
              )}
            </Tooltip>
            <Tooltip content={t('移除链接', 'Remove link')}>
              {tip => (
                <button
                  {...tip}
                  type="button"
                  className="workspace-progress-tool"
                  aria-label={t('移除链接', 'Remove link')}
                  onMouseDown={event => event.preventDefault()}
                  onClick={removeLink}
                >
                  <Unlink size={14} aria-hidden="true" />
                </button>
              )}
            </Tooltip>
          </div>
        </div>
      )}

      <EditorContent editor={editor} className="workspace-progress-editor-content" />

      {nearLimit && (
        <div className="workspace-progress-editor-foot" role={overLimit ? 'alert' : undefined}>
          <span>{charCount} / {maxLength}</span>
        </div>
      )}
    </div>
  );
}
