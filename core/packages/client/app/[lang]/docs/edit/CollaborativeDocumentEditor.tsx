'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Bell, BellOff, Check, CheckSquare, Clock3, Image as ImageIcon, Link2, MessageSquare,
  MessageSquarePlus, PanelRight, Pilcrow, Printer, Search, Table2,
} from '@app-foundation/icons/lucide';
import { useEditor, type Editor } from '@tiptap/react';
import { DocumentCanvas, DocumentFormattingToolbar, DocumentTool as Tool } from '@/components/collaboration/DocumentFormattingToolbar';
import { SearchInput } from '@/components/SearchInput';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCaret from '@tiptap/extension-collaboration-caret';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TableKit } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import type { ProsemirrorBinding } from 'y-prosemirror';
import { CollaborativeComments } from '@/components/collaboration/CollaborativeComments';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { Spinner } from '@/components/Spinner/Spinner';
import { UserContactLink } from '@/components/UserIdLabel';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { togglePageFullscreen } from '@/lib/page-fullscreen';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { T, tr, useLang, type Lang } from '@/i18n/tr';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';
import {
  countDocumentText, createDocumentAnchor, mapValues, nextDocumentRecordId,
  resolveDocumentAnchor, sortByCreatedAt, type DocumentActivity, type DocumentComment,
  type DocumentMode, type DocumentSuggestion,
} from '@/lib/document-collaboration';
import type { DocumentDetails } from '@/lib/document-api';
import { exportDocumentDocx, exportDocumentPdf } from '@/lib/document-export';
import {
  DocumentImageDialog,
  extractPastedImageFiles,
  formatDocumentImageError,
  uploadDocumentImages,
  type InsertedImage,
} from './DocumentImageDialog';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';

export type DocumentEditorSession = { ydoc: Y.Doc; provider: HocuspocusProvider };
type SideTab = 'comments' | 'suggestions' | 'activity';
type MenuName = 'file' | 'edit' | 'view' | 'insert' | 'format' | 'tools' | 'help';

function isImageNodeSelection(selection: Editor['state']['selection']): boolean {
  return 'node' in selection && (selection as { node?: { type?: { name?: string } } }).node?.type?.name === 'image';
}

function mappingFor(editor: Editor): ProsemirrorBinding['mapping'] | null {
  const syncPlugin = editor.state.plugins.find((plugin) => (plugin as { key?: string }).key?.startsWith('y-sync$'));
  const syncState = syncPlugin?.getState(editor.state) as { binding?: ProsemirrorBinding } | undefined;
  return syncState?.binding?.mapping ?? null;
}

function editorRanges(editor: Editor, query: string): Array<{ from: number; to: number }> {
  const ranges: Array<{ from: number; to: number }> = [];
  if (!query) return ranges;
  editor.state.doc.descendants((node, position) => {
    if (!node.isText || !node.text) return;
    let offset = 0;
    while (offset <= node.text.length - query.length) {
      const index = node.text.indexOf(query, offset);
      if (index < 0) break;
      ranges.push({ from: position + index, to: position + index + query.length });
      offset = index + Math.max(1, query.length);
    }
  });
  return ranges;
}

function MenuItem({ disabled, shortcut, onSelect, children }: {
  disabled?: boolean; shortcut?: string; onSelect: () => void; children: ReactNode;
}) {
  return <button type="button" className="doc-menu-item" disabled={disabled} onClick={onSelect}><span>{children}</span>{shortcut && <kbd>{shortcut}</kbd>}</button>;
}

function stamp(value: number, lang: Lang): string {
  return new Intl.DateTimeFormat({ zh: 'zh-CN', en: 'en-US' }[lang], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(value);
}

export function CollaborativeDocumentEditor({ session, details, title, onError, onShare, onSubscriptionChange }: {
  session: DocumentEditorSession;
  details: DocumentDetails;
  title: string;
  onError: (message: string) => void;
  onShare: () => void;
  onSubscriptionChange: (subscribed: boolean) => Promise<void>;
}) {
  const user = useAuthUser();
  const lang = useLang();
  const ownerKey = useOwnerKey();
  const readOnly = details.document.role === 'viewer';
  const canEditContent = details.document.role === 'owner' || details.document.role === 'editor';
  const canExport = details.canExport !== false;
  const authorName = user?.name || user?.wcaId || tr({ zh: '协作者', en: 'Collaborator' });
  const authorUserId = user?.uid;
  const [mode, setMode] = useState<DocumentMode>(canEditContent ? 'edit' : readOnly ? 'view' : 'suggest');
  const [openMenu, setOpenMenu] = useState<MenuName | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [sideTab, setSideTab] = useState<SideTab>('comments');
  const [comments, setComments] = useState<DocumentComment[]>([]);
  const [suggestions, setSuggestions] = useState<DocumentSuggestion[]>([]);
  const [activities, setActivities] = useState<DocumentActivity[]>([]);
  const [replacement, setReplacement] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [zoom, setZoom] = useState(100);
  const [widePage, setWidePage] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [pasteUploadingCount, setPasteUploadingCount] = useState(0);
  const [exporting, setExporting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const editTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const pasteImageHandlerRef = useRef<(event: ClipboardEvent) => boolean>(() => false);
  const clickImageHandlerRef = useRef<(nodeName: string, nodePos: number) => boolean>(() => false);
  const keyDownImageHandlerRef = useRef<(event: KeyboardEvent) => boolean>(() => false);

  usePanelClamp(Boolean(openMenu), menuRef);
  usePopoverDismiss(Boolean(openMenu), () => setOpenMenu(null), menuRef);

  const commentMap = useMemo(() => session.ydoc.getMap<DocumentComment>('documentComments'), [session]);
  const suggestionMap = useMemo(() => session.ydoc.getMap<DocumentSuggestion>('documentSuggestions'), [session]);
  const activityArray = useMemo(() => session.ydoc.getArray<DocumentActivity>('documentActivity'), [session]);

  const addActivity = useCallback((kind: DocumentActivity['kind'], summary: string) => {
    if (readOnly) return;
    activityArray.push([{ id: nextDocumentRecordId('activity'), authorKey: ownerKey, authorName, authorUserId, kind, summary, createdAt: Date.now() }]);
  }, [activityArray, authorName, authorUserId, ownerKey, readOnly]);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: canEditContent,
    editorProps: {
      handlePaste: (_view, event) => pasteImageHandlerRef.current(event),
      handleClickOn: (_view, _pos, node, nodePos) => clickImageHandlerRef.current(node.type.name, nodePos),
      handleKeyDown: (_view, event) => keyDownImageHandlerRef.current(event),
      handleDOMEvents: {
        mousedown: (view, event) => {
          if (!(event.target instanceof HTMLImageElement) || !view.editable) return false;
          const pos = view.posAtDOM(event.target, 0);
          if (pos >= 0 && view.state.doc.nodeAt(pos)?.type.name === 'image') {
            clickImageHandlerRef.current('image', pos);
          }
          return false;
        },
      },
    },
    extensions: [
      StarterKit.configure({ undoRedo: false, link: { openOnClick: false, autolink: true } }),
      Highlight, Image.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: tr({ zh: '开始输入，或从工具栏插入内容…', en: 'Start typing, or insert content from the toolbar…' }) }),
      Subscript, Superscript, TableKit, TaskList, TaskItem.configure({ nested: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }), TextStyleKit,
      Collaboration.configure({ document: session.ydoc }),
      CollaborationCaret.configure({ provider: session.provider, user: { name: authorName, color: 'var(--primary)' } }),
    ],
  }, [session, canEditContent, authorName]);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  useEffect(() => {
    editor?.setEditable(canEditContent && mode === 'edit');
    if (!(canEditContent && mode === 'edit')) setImageDialogOpen(false);
  }, [editor, mode, canEditContent]);
  useEffect(() => {
    const refreshComments = () => setComments(sortByCreatedAt(mapValues(commentMap)));
    const refreshSuggestions = () => setSuggestions(sortByCreatedAt(mapValues(suggestionMap)));
    const refreshActivities = () => setActivities(sortByCreatedAt(activityArray.toArray()));
    refreshComments(); refreshSuggestions(); refreshActivities();
    commentMap.observe(refreshComments); suggestionMap.observe(refreshSuggestions); activityArray.observe(refreshActivities);
    return () => { commentMap.unobserve(refreshComments); suggestionMap.unobserve(refreshSuggestions); activityArray.unobserve(refreshActivities); };
  }, [activityArray, commentMap, suggestionMap]);
  useEffect(() => {
    if (!editor || readOnly) return;
    const onUpdate = () => {
      if (!editor.isFocused || mode !== 'edit') return;
      if (editTimer.current) clearTimeout(editTimer.current);
      editTimer.current = setTimeout(() => addActivity('edit', tr({ zh: '编辑了文档', en: 'Edited the document' })), 1800);
    };
    editor.on('update', onUpdate);
    return () => { editor.off('update', onUpdate); if (editTimer.current) clearTimeout(editTimer.current); };
  }, [addActivity, editor, mode, readOnly]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === 'h') { event.preventDefault(); setSearchOpen(true); }
      if (event.shiftKey && event.key.toLowerCase() === 'c') { event.preventDefault(); setStatsOpen(true); }
      if (event.altKey && event.key.toLowerCase() === 'm' && !readOnly) { event.preventDefault(); setSideTab('comments'); setSideOpen(true); }
      if (event.key === '/') { event.preventDefault(); setShortcutsOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [readOnly]);

  useEffect(() => {
    if (!editor || !searchOpen) return;
    const range = editorRanges(editor, searchText)[0];
    // 保留搜索框焦点,用户可以继续输入;不触发任何替换。
    if (range) editor.chain().setTextSelection(range).scrollIntoView().run();
  }, [editor, searchOpen, searchText]);

  if (!editor) return <p className="doc-editor-loading"><T zh="正在打开编辑器…" en="Opening editor…" /></p>;
  const canEdit = canEditContent && mode === 'edit';
  const subscribed = details.subscription?.subscribed ?? false;
  const openComments = comments.filter((item) => !item.resolvedAt);
  const openSuggestions = suggestions.filter((item) => item.status === 'open');
  const selectedText = () => editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ');
  const openSide = (tab: SideTab) => { setSideTab(tab); setSideOpen(true); };
  const closeThen = (action: () => void) => () => { setOpenMenu(null); action(); };

  const download = async (format: 'docx' | 'pdf') => {
    if (!canExport) return;
    setExporting(true); onError('');
    try { if (format === 'docx') await exportDocumentDocx(title, editor.getJSON()); else await exportDocumentPdf(title, editor.getJSON()); }
    catch (cause) { onError(cause instanceof Error ? cause.message : tr({ zh: '导出失败', en: 'Export failed' })); }
    finally { setExporting(false); }
  };
  const setLink = () => {
    const href = window.prompt(tr({ zh: '输入链接地址', en: 'Enter link URL' }), editor.getAttributes('link').href || 'https://');
    if (href === null) return;
    if (href.trim()) editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
    else editor.chain().focus().extendMarkRange('link').unsetLink().run();
  };
  const openImageDialog = () => {
    if (!canEdit) return;
    setImageDialogOpen(true);
  };
  const insertImages = (images: InsertedImage[]) => {
    if (!canEdit || !images.length || editor.isDestroyed) return;
    editor.chain().focus().insertContent(
      images.map(({ src, alt }) => ({ type: 'image', attrs: alt ? { src, alt } : { src } })),
    ).run();
  };
  clickImageHandlerRef.current = (nodeName: string, nodePos: number) => {
    if (!canEdit || nodeName !== 'image' || editor.isDestroyed) return false;
    editor.chain().focus().setNodeSelection(nodePos).run();
    return true;
  };
  keyDownImageHandlerRef.current = (event: KeyboardEvent) => {
    if (
      !canEdit
      || editor.isDestroyed
      || event.isComposing
      || event.metaKey || event.ctrlKey || event.altKey
      || (event.key !== 'Backspace' && event.key !== 'Delete')
    ) return false;
    if (!isImageNodeSelection(editor.state.selection)) return false;
    event.preventDefault();
    editor.chain().focus().deleteSelection().run();
    return true;
  };
  pasteImageHandlerRef.current = (event: ClipboardEvent) => {
    if (!canEdit || imageDialogOpen) return false;
    const files = extractPastedImageFiles(event.clipboardData);
    if (!files.length) return false;
    event.preventDefault();
    if (!user) {
      onError(tr({ zh: '登录后才能粘贴上传本地图片。', en: 'Sign in to paste and upload local images.' }));
      return true;
    }
    onError('');
    setPasteUploadingCount((count) => count + 1);
    void uploadDocumentImages(files, { isCancelled: () => !mountedRef.current })
      .then((uploaded) => {
        if (!mountedRef.current || !uploaded.length || editor.isDestroyed || !editor.isEditable) return;
        editor.chain().focus().insertContent(
          uploaded.map(({ src, alt }) => ({ type: 'image', attrs: alt ? { src, alt } : { src } })),
        ).run();
      })
      .catch((cause) => {
        if (mountedRef.current) onError(formatDocumentImageError(cause));
      })
      .finally(() => {
        if (mountedRef.current) setPasteUploadingCount((count) => Math.max(0, count - 1));
      });
    return true;
  };
  const findNext = () => {
    const ranges = editorRanges(editor, searchText);
    const range = ranges.find((item) => item.from >= editor.state.selection.to) ?? ranges[0];
    if (range) editor.chain().focus().setTextSelection(range).run();
  };
  const replaceCurrent = () => {
    if (!canEdit || !searchText) return;
    if (selectedText() !== searchText) return findNext();
    editor.chain().focus().insertContent(replaceText).run(); findNext();
  };
  const replaceAll = () => {
    if (!canEdit || !searchText) return;
    const transaction = editor.state.tr;
    for (const range of editorRanges(editor, searchText).reverse()) transaction.insertText(replaceText, range.from, range.to);
    editor.view.dispatch(transaction);
  };
  const focusComment = (comment: DocumentComment) => {
    const mapping = mappingFor(editor); if (!comment.anchor || !mapping) return;
    const range = resolveDocumentAnchor(session.ydoc, session.ydoc.getXmlFragment('default'), mapping, comment.anchor);
    if (range) editor.chain().focus().setTextSelection(range).run();
  };
  const addSuggestion = () => {
    if (readOnly || !replacement.trim() && editor.state.selection.empty) return;
    const { from, to } = editor.state.selection; const mapping = mappingFor(editor); if (!mapping) return;
    const beforeText = selectedText(); const anchor = createDocumentAnchor(session.ydoc.getXmlFragment('default'), mapping, from, to, beforeText); if (!anchor) return;
    const item: DocumentSuggestion = {
      id: nextDocumentRecordId('suggestion'), authorKey: ownerKey, authorName, authorUserId, anchor, beforeText, replacement,
      summary: beforeText ? tr({ zh: `将“${beforeText.slice(0, 32)}”改为“${replacement.slice(0, 32)}”`, en: `Replace “${beforeText.slice(0, 32)}” with “${replacement.slice(0, 32)}”` }) : tr({ zh: `插入“${replacement.slice(0, 48)}”`, en: `Insert “${replacement.slice(0, 48)}”` }),
      createdAt: Date.now(), status: 'open',
    };
    suggestionMap.set(item.id, item); addActivity('suggestion', tr({ zh: '提出了修改建议', en: 'Proposed a change' })); setReplacement('');
  };
  const decideSuggestion = (item: DocumentSuggestion, accept: boolean) => {
    if (!canEditContent) return;
    if (accept) {
      const mapping = mappingFor(editor); const range = mapping ? resolveDocumentAnchor(session.ydoc, session.ydoc.getXmlFragment('default'), mapping, item.anchor) : null;
      if (!range) return onError(tr({ zh: '建议对应的位置已经不存在，请重新创建建议。', en: 'The suggested range no longer exists. Create a new suggestion.' }));
      if (editor.state.doc.textBetween(range.from, range.to, ' ') !== item.beforeText) return onError(tr({ zh: '原文已被其他人修改，为避免覆盖，本建议未应用。', en: 'The source text changed, so this suggestion was not applied.' }));
      if (item.replacement) editor.chain().focus().setTextSelection(range).insertContent(item.replacement).run(); else editor.chain().deleteRange(range).run();
    }
    suggestionMap.set(item.id, { ...item, status: accept ? 'accepted' : 'rejected' });
    addActivity(accept ? 'accept' : 'reject', accept ? tr({ zh: '接受了修改建议', en: 'Accepted a suggestion' }) : tr({ zh: '拒绝了修改建议', en: 'Rejected a suggestion' }));
  };

  const menuContent: Record<MenuName, ReactNode> = {
    file: <><AppLink href="/docs" prefetch={false} className="doc-menu-item"><span><T zh="打开文档列表" en="Open document list" /></span></AppLink><MenuItem onSelect={closeThen(onShare)}><T zh="共享" en="Share" /></MenuItem><div className="doc-menu-separator" /><MenuItem disabled={exporting || !canExport} onSelect={closeThen(() => void download('docx'))}><T zh="下载 Word 文档" en="Download Word document" /></MenuItem><MenuItem disabled={exporting || !canExport} onSelect={closeThen(() => void download('pdf'))}><T zh="下载 PDF" en="Download PDF" /></MenuItem><MenuItem disabled={!canExport} shortcut="Ctrl+P" onSelect={closeThen(() => window.print())}><T zh="打印" en="Print" /></MenuItem></>,
    edit: <><MenuItem shortcut="Ctrl+Z" disabled={!canEdit || !editor.can().undo()} onSelect={closeThen(() => editor.chain().focus().undo().run())}><T zh="撤销" en="Undo" /></MenuItem><MenuItem shortcut="Ctrl+Y" disabled={!canEdit || !editor.can().redo()} onSelect={closeThen(() => editor.chain().focus().redo().run())}><T zh="重做" en="Redo" /></MenuItem><div className="doc-menu-separator" /><MenuItem shortcut="Ctrl+X" disabled={!canEdit} onSelect={closeThen(() => document.execCommand('cut'))}><T zh="剪切" en="Cut" /></MenuItem><MenuItem disabled={!canExport} shortcut="Ctrl+C" onSelect={closeThen(() => document.execCommand('copy'))}><T zh="复制" en="Copy" /></MenuItem><MenuItem shortcut="Ctrl+A" onSelect={closeThen(() => editor.chain().focus().selectAll().run())}><T zh="全选" en="Select all" /></MenuItem><MenuItem shortcut="Ctrl+H" onSelect={closeThen(() => setSearchOpen(true))}><T zh="查找和替换" en="Find and replace" /></MenuItem></>,
    view: <><MenuItem disabled={!canEditContent} onSelect={closeThen(() => setMode('edit'))}>{mode === 'edit' && <Check size={14} />}<T zh="编辑模式" en="Editing mode" /></MenuItem><MenuItem disabled={readOnly} onSelect={closeThen(() => { setMode('suggest'); openSide('suggestions'); })}>{mode === 'suggest' && <Check size={14} />}<T zh="建议模式" en="Suggesting mode" /></MenuItem><MenuItem onSelect={closeThen(() => setMode('view'))}>{mode === 'view' && <Check size={14} />}<T zh="查看模式" en="Viewing mode" /></MenuItem><div className="doc-menu-separator" /><MenuItem onSelect={closeThen(() => openSide('comments'))}><T zh="批注" en="Comments" /></MenuItem><MenuItem onSelect={closeThen(() => openSide('activity'))}><T zh="修改记录" en="Activity" /></MenuItem><MenuItem onSelect={closeThen(() => setWidePage((value) => !value))}>{widePage && <Check size={14} />}<T zh="宽页面" en="Wide page" /></MenuItem><MenuItem onSelect={closeThen(() => void togglePageFullscreen(document.querySelector<HTMLElement>('.doc-workspace'), onError))}><T zh="全屏" en="Full screen" /></MenuItem></>,
    insert: <><MenuItem disabled={!canEdit} onSelect={closeThen(setLink)}><T zh="链接" en="Link" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(openImageDialog)}><T zh="图片" en="Image" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}><T zh="3×3 表格" en="3×3 table" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().setHorizontalRule().run())}><T zh="分隔线" en="Horizontal line" /></MenuItem><MenuItem disabled={readOnly} shortcut="Ctrl+Alt+M" onSelect={closeThen(() => openSide('comments'))}><T zh="批注" en="Comment" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleTaskList().run())}><T zh="任务清单" en="Checklist" /></MenuItem></>,
    format: <><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().setParagraph().run())}><T zh="普通文本" en="Normal text" /></MenuItem>{([1, 2, 3] as const).map((level) => <MenuItem key={level} disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleHeading({ level }).run())}>{tr({ zh: `标题 ${level}`, en: `Heading ${level}` })}</MenuItem>)}<div className="doc-menu-separator" /><MenuItem disabled={!canEdit} shortcut="Ctrl+B" onSelect={closeThen(() => editor.chain().focus().toggleBold().run())}><T zh="粗体" en="Bold" /></MenuItem><MenuItem disabled={!canEdit} shortcut="Ctrl+I" onSelect={closeThen(() => editor.chain().focus().toggleItalic().run())}><T zh="斜体" en="Italic" /></MenuItem><MenuItem disabled={!canEdit} shortcut="Ctrl+U" onSelect={closeThen(() => editor.chain().focus().toggleUnderline().run())}><T zh="下划线" en="Underline" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleStrike().run())}><T zh="删除线" en="Strikethrough" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleSubscript().run())}><T zh="下标" en="Subscript" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleSuperscript().run())}><T zh="上标" en="Superscript" /></MenuItem><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().toggleHighlight().run())}><T zh="高亮" en="Highlight" /></MenuItem><div className="doc-menu-separator" /><MenuItem disabled={!canEdit} onSelect={closeThen(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}><T zh="清除格式" en="Clear formatting" /></MenuItem></>,
    tools: <><MenuItem shortcut="Ctrl+Shift+C" onSelect={closeThen(() => setStatsOpen(true))}><T zh="字数统计" en="Word count" /></MenuItem><MenuItem disabled={readOnly} onSelect={closeThen(() => { setMode('suggest'); openSide('suggestions'); })}><T zh="提出修改建议" en="Propose a change" /></MenuItem><MenuItem disabled={!user} onSelect={closeThen(() => void onSubscriptionChange(!subscribed))}>{subscribed ? <T zh="取消关注修改" en="Stop following changes" /> : <T zh="关注修改" en="Follow changes" />}</MenuItem></>,
    help: <><MenuItem shortcut="Ctrl+/" onSelect={closeThen(() => setShortcutsOpen(true))}><T zh="键盘快捷键" en="Keyboard shortcuts" /></MenuItem><AppLink href="/docs" prefetch={false} className="doc-menu-item"><span><T zh="文档帮助" en="Documents help" /></span></AppLink></>,
  };
  const menuLabels: Record<MenuName, ReactNode> = { file: <T zh="文件" en="File" />, edit: <T zh="编辑" en="Edit" />, view: <T zh="查看" en="View" />, insert: <T zh="插入" en="Insert" />, format: <T zh="格式" en="Format" />, tools: <T zh="工具" en="Tools" />, help: <T zh="帮助" en="Help" /> };

  return <>
    <div className="doc-commandbar">
      <nav className="doc-menubar" aria-label={tr({ zh: '文档菜单', en: 'Document menus' })}>
        {(Object.keys(menuLabels) as MenuName[]).map((name) => <div className="doc-menu-wrap" key={name}><button type="button" className={`doc-menu-trigger${openMenu === name ? ' is-open' : ''}`} aria-expanded={openMenu === name} onClick={() => setOpenMenu((current) => current === name ? null : name)}>{menuLabels[name]}</button>{openMenu === name && <div ref={menuRef} className="doc-menu-panel">{menuContent[name]}</div>}</div>)}
      </nav>
      <div className="doc-command-actions"><button disabled={!user} type="button" className="doc-follow-button" onClick={() => void onSubscriptionChange(!subscribed)}>{subscribed ? <Bell size={16} /> : <BellOff size={16} />}{subscribed ? <T zh="已关注" en="Following" /> : <T zh="关注修改" en="Follow" />}</button><select className="doc-mode-select" value={mode} disabled={readOnly} onChange={(event) => { const next = event.target.value as DocumentMode; setMode(next); if (next === 'suggest') openSide('suggestions'); }} aria-label={tr({ zh: '编辑模式', en: 'Editing mode' })}><option value="edit" disabled={!canEditContent}>{tr({ zh: '编辑', en: 'Editing' })}</option><option value="suggest">{tr({ zh: '建议', en: 'Suggesting' })}</option><option value="view">{tr({ zh: '查看', en: 'Viewing' })}</option></select></div>
    </div>
    <DocumentFormattingToolbar editor={editor} canEdit={canEdit} zoom={zoom} onZoomChange={setZoom}
      leading={<Tool disabled={!canExport} label={tr({ zh: '打印', en: 'Print' })} onClick={() => window.print()}><Printer size={17} /></Tool>}
      insert={<><Tool label={tr({ zh: '链接', en: 'Link' })} disabled={!canEdit} active={editor.isActive('link')} onClick={setLink}><Link2 size={17} /></Tool><Tool label={tr({ zh: '批注', en: 'Comment' })} disabled={readOnly} onClick={() => openSide('comments')}><MessageSquarePlus size={17} /></Tool><Tool label={tr({ zh: '图片', en: 'Image' })} disabled={!canEdit} onClick={openImageDialog}><ImageIcon size={17} /></Tool><Tool label={tr({ zh: '表格', en: 'Table' })} disabled={!canEdit} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={17} /></Tool></>}
      extraList={<Tool label={tr({ zh: '任务清单', en: 'Checklist' })} disabled={!canEdit} active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()}><CheckSquare size={17} /></Tool>}
      trailing={<><Tool label={tr({ zh: '查找和替换', en: 'Find and replace' })} active={searchOpen} onClick={() => setSearchOpen((value) => !value)}><Search size={17} /></Tool><Tool label={tr({ zh: '协作侧栏', en: 'Collaboration sidebar' })} active={sideOpen} onClick={() => setSideOpen((value) => !value)}><PanelRight size={17} /></Tool></>} />
    {searchOpen && <div className="doc-searchbar"><Search size={16} />{/* allow-manual-search: Typing finds the first match; Enter advances to the next match. */}<SearchInput inputClassName="doc-search-input" value={searchText} onChange={setSearchText} onKeyDown={(event) => { if (event.key === 'Enter') findNext(); }} placeholder={tr({ zh: '查找', en: 'Find' })} autoFocus /><input autoComplete="off" className="doc-search-input" value={replaceText} onChange={(event) => setReplaceText(event.target.value)} placeholder={tr({ zh: '替换为', en: 'Replace with' })} /><button className="doc-search-action" type="button" onClick={findNext}><T zh="下一个" en="Next" /></button><button className="doc-search-action" type="button" disabled={!canEdit} onClick={replaceCurrent}><T zh="替换" en="Replace" /></button><button className="doc-search-action" type="button" disabled={!canEdit} onClick={replaceAll}><T zh="全部替换" en="Replace all" /></button><ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭查找', en: 'Close find' })} onClick={() => setSearchOpen(false)} /></div>}
    {pasteUploadingCount > 0 && <p className="doc-mode-notice" role="status"><Spinner size={15} /><T zh="正在上传粘贴的图片…" en="Uploading pasted image…" /></p>}
    {mode === 'suggest' && !readOnly && <p className="doc-mode-notice"><MessageSquare size={16} /><T zh="建议模式不会直接改正文。选择文字或放置光标后，在建议侧栏提交替换内容。" en="Suggesting mode does not edit directly. Select text or place the cursor, then submit a replacement in the sidebar." /></p>}
    <DocumentCanvas editor={editor} zoom={zoom} wide={widePage}>{sideOpen && <aside className="doc-sidebar">
      <div className="doc-side-head"><LiquidGlassChips ariaLabel={tr({ zh: '侧栏视图', en: 'Sidebar view' })} items={[
        { value: 'comments', label: <><MessageSquare size={16} />{openComments.length}</>, iconOnly: true, title: tr({ zh: '批注', en: 'Comments' }) },
        { value: 'suggestions', label: <><Pilcrow size={16} />{openSuggestions.length}</>, iconOnly: true, title: tr({ zh: '建议', en: 'Suggestions' }) },
        { value: 'activity', label: <Clock3 size={16} />, iconOnly: true, title: tr({ zh: '修改记录', en: 'Activity' }) },
      ] as const} value={sideTab} onChange={setSideTab} /><ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭侧栏', en: 'Close sidebar' })} onClick={() => setSideOpen(false)} /></div>
      {sideTab === 'comments' && <CollaborativeComments ydoc={session.ydoc} canComment={!readOnly} quote={selectedText()} focus={focusComment} createAnchor={() => {
        const { from, to } = editor.state.selection; const mapping = mappingFor(editor);
        return mapping && to > from ? createDocumentAnchor(session.ydoc.getXmlFragment('default'), mapping, from, to, selectedText()) : null;
      }} />}
      {sideTab === 'suggestions' && <div className="doc-side-content"><h2><T zh="修改建议" en="Suggestions" /></h2>{!readOnly && <div className="doc-side-composer"><p className="doc-composer-hint"><T zh="选择文字可建议替换；只放置光标可建议插入。" en="Select text to suggest a replacement, or place the cursor to suggest an insertion." /></p>{selectedText() && <blockquote>{selectedText().slice(0, 160)}</blockquote>}<textarea autoComplete="off" className="doc-comment-input" value={replacement} onChange={(event) => setReplacement(event.target.value)} placeholder={tr({ zh: '建议的新内容；留空可建议删除所选文字', en: 'Suggested replacement; leave empty to suggest deleting the selection' })} /><button className="doc-comment-submit" type="button" disabled={!replacement.trim() && editor.state.selection.empty} onClick={addSuggestion}><T zh="提交建议" en="Submit suggestion" /></button></div>}{!openSuggestions.length && <p className="doc-side-empty"><T zh="没有待处理的建议。" en="No open suggestions." /></p>}{openSuggestions.map((item) => <article className="doc-suggestion" key={item.id}><UserContactLink userId={item.authorUserId}><strong>{item.authorName}</strong></UserContactLink><time>{stamp(item.createdAt, lang)}</time>{item.beforeText && <p className="doc-suggestion-before">− {item.beforeText}</p>}{item.replacement && <p className="doc-suggestion-after">+ {item.replacement}</p>}{canEditContent && <div className="doc-suggestion-actions"><button className="doc-suggestion-action" type="button" onClick={() => decideSuggestion(item, false)}><T zh="拒绝" en="Reject" /></button><button className="doc-suggestion-action" type="button" onClick={() => decideSuggestion(item, true)}><T zh="接受" en="Accept" /></button></div>}</article>)}</div>}
      {sideTab === 'activity' && <div className="doc-side-content"><h2><T zh="修改记录" en="Activity" /></h2>{!activities.length && <p className="doc-side-empty"><T zh="还没有协作记录。" en="No collaboration activity yet." /></p>}<ol className="doc-activity-list">{activities.slice(0, 100).map((item) => <li key={item.id}><span /><div><UserContactLink userId={item.authorUserId}><strong>{item.authorName}</strong></UserContactLink><p>{item.summary}</p><time>{stamp(item.createdAt, lang)}</time></div></li>)}</ol></div>}
    </aside>}</DocumentCanvas>
    {imageDialogOpen && canEdit && <DocumentImageDialog canUpload={Boolean(user)} onInsert={insertImages} onClose={() => setImageDialogOpen(false)} />}
    {statsOpen && <div className="doc-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setStatsOpen(false); }}><section className="doc-dialog" data-site-surface="dialog" role="dialog" aria-modal="true"><ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭', en: 'Close' })} onClick={() => setStatsOpen(false)} /><h2><T zh="字数统计" en="Word count" /></h2><dl><div><dt><T zh="字词" en="Words" /></dt><dd>{countDocumentText(editor.getText()).words}</dd></div><div><dt><T zh="字符" en="Characters" /></dt><dd>{countDocumentText(editor.getText()).characters}</dd></div></dl></section></div>}
    {shortcutsOpen && <div className="doc-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShortcutsOpen(false); }}><section className="doc-dialog" data-site-surface="dialog" role="dialog" aria-modal="true"><ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭', en: 'Close' })} onClick={() => setShortcutsOpen(false)} /><h2><T zh="键盘快捷键" en="Keyboard shortcuts" /></h2><dl><div><dt><T zh="查找和替换" en="Find and replace" /></dt><dd>Ctrl+H</dd></div><div><dt><T zh="添加批注" en="Add comment" /></dt><dd>Ctrl+Alt+M</dd></div><div><dt><T zh="字数统计" en="Word count" /></dt><dd>Ctrl+Shift+C</dd></div></dl></section></div>}
  </>;
}
