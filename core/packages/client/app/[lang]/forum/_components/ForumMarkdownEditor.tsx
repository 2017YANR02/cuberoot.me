'use client';

/**
 * ForumMarkdownEditor — rich markdown + directive editor for long-form forum threads.
 *
 * Ported from the retired /article ArticleEditor when the article system was folded into
 * the forum. Split pane = CodeMirror markdown source (left) + LIVE PREVIEW (right). The preview
 * reuses renderForumMarkdown — the ONE sanitizer of record — inside .forum-post-body, so the
 * author sees exactly what a posted thread renders (same remark-directive → sanitize → leaf pipeline).
 *
 * CodeMirror loads via next/dynamic({ ssr:false }) so its chunk never enters the SSG / server
 * bundle. The live EditorView is captured through onCreateEditor; toolbar edits dispatch on it.
 * Toolbar inserts the directive syntax (:red / :blue / :::figrow / :alg / :cube). Images go through
 * uploadImageBlob (base64 channel) via button / drag-drop / paste; the returned markdown image is
 * inserted at the cursor.
 *
 * Controlled value/onChange only — title, forum picker and submit stay in the page (/forum/new).
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { userErrorMessage } from '@/lib/user-error';
import dynamic from 'next/dynamic';
import {
  AtSign, Bold, Heading, Highlighter, Info, Image as ImageIcon, Rows3, Play, Box,
  Video as VideoIcon, X,
} from '@app-foundation/icons/lucide';
import type { EditorView } from '@codemirror/view';
import { forumImageUrls } from '@cuberoot/shared/forum-attachments';
import { FORUM_VIDEO_MAX_DURATION_SECONDS, formatForumMention } from '@cuberoot/shared/forum';
import { ForumVideoPlayer } from '@/components/forum/ForumVideoPlayer';
import { Spinner } from '@/components/Spinner/Spinner';
import { renderForumMarkdown } from '@/components/forum/ForumPostBody';
import { checkForumMedia, type MediaCheck } from '@/lib/forum-media-check';
import { searchFriendUsers } from '@/lib/friends-api';
import { uploadImageBlob } from '@/lib/image-upload';
import {
  deleteForumVideo,
  uploadForumVideo,
  type ForumVideoDraft,
} from '@/lib/forum-api';
import { useT } from '@/hooks/useT';
import './forum_editor.css';
import { ContentSkeleton } from '@/components/ContentSkeleton';

// CodeMirror chunk stays out of the server / SSG bundle. ssr:false → only mounts client-side.
const CodeMirror = dynamic(() => import('@uiw/react-codemirror'), {
  ssr: false,
  loading: () => <div className="forum-editor-cm-loading"><ContentSkeleton variant="text" /></div>,
});

// markdown() + a class-based highlight style, loaded lazily alongside the editor. basicSetup's
// default (light-only) highlighting is disabled; our classes live in forum_editor.css → auto light/dark.
const markdownExt = () =>
  Promise.all([
    import('@codemirror/lang-markdown'),
    import('@codemirror/language'),
    import('@lezer/highlight'),
    import('@codemirror/view'),
  ]).then(([md, lang, hl, view]) => {
    const t = hl.tags;
    const style = lang.HighlightStyle.define([
      { tag: t.heading, class: 'cm-md-heading' },
      { tag: t.strong, class: 'cm-md-strong' },
      { tag: t.emphasis, class: 'cm-md-em' },
      { tag: t.strikethrough, class: 'cm-md-strike' },
      { tag: [t.link, t.url], class: 'cm-md-link' },
      { tag: t.monospace, class: 'cm-md-code' },
      { tag: [t.list, t.quote], class: 'cm-md-muted' },
      { tag: [t.processingInstruction, t.meta, t.contentSeparator], class: 'cm-md-punct' },
    ]);
    return [md.markdown(), lang.syntaxHighlighting(style), view.EditorView.lineWrapping];
  });

// File → base64 (strip the `data:<mime>;base64,` prefix; backend wants raw b64).
function fileToBase64(file: File): Promise<{ dataB64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve({ dataB64: comma >= 0 ? result.slice(comma + 1) : result, mime: file.type });
    };
    reader.readAsDataURL(file);
  });
}

const ACCEPTED_IMAGE = /^image\/(png|jpeg|webp)$/;
const ACCEPTED_VIDEO = /^video\/(mp4|webm|quicktime)$/;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

function mergeMediaCheck(local: MediaCheck, server?: MediaCheck): MediaCheck {
  if (local === 'marked' || server === 'marked') return 'marked';
  if (local === 'unreadable' || server === 'unreadable') return 'unreadable';
  return 'none';
}

function probeVideo(file: File): Promise<{ durationMs: number; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file);
    const media = document.createElement('video');
    const cleanup = () => {
      media.onloadedmetadata = null;
      media.onerror = null;
      media.removeAttribute('src');
      media.load();
    };
    media.preload = 'metadata';
    media.onloadedmetadata = () => {
      const durationMs = Math.round(media.duration * 1000);
      cleanup();
      if (!Number.isFinite(durationMs) || durationMs <= 0) {
        URL.revokeObjectURL(previewUrl);
        reject(new Error('duration unavailable'));
        return;
      }
      resolve({ durationMs, previewUrl });
    };
    media.onerror = () => {
      cleanup();
      URL.revokeObjectURL(previewUrl);
      reject(new Error('duration unavailable'));
    };
    media.src = previewUrl;
  });
}

export interface ForumEditorHandle {
  focus: () => void;
}

export interface ForumMentionCandidate {
  userId: number;
  name: string;
  wcaId?: string | null;
}

interface MentionTrigger {
  from: number;
  to: number;
  query: string;
}

function activeMentionAt(doc: string, pos: number): MentionTrigger | null {
  const start = Math.max(0, pos - 34);
  const slice = doc.slice(start, pos);
  const atOffset = slice.lastIndexOf('@');
  if (atOffset < 0) return null;
  const from = start + atOffset;
  if (from > 0 && !/[\s([{\u3000，。、：；！？]/.test(doc[from - 1])) return null;
  const query = doc.slice(from + 1, pos);
  if (/[\r\n[\]{}@]/.test(query)) return null;
  if ((query.match(/\s/g)?.length ?? 0) > 1) return null;
  return { from, to: pos, query };
}

interface ForumMarkdownEditorProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  video?: ForumVideoDraft | null;
  onVideoChange?: (video: ForumVideoDraft | null) => void;
  onUploadStateChange?: (busy: boolean) => void;
  canDeclare?: boolean;
  compact?: boolean;
  mentionCandidates?: readonly ForumMentionCandidate[];
}

export const ForumMarkdownEditor = forwardRef<ForumEditorHandle, ForumMarkdownEditorProps>(function ForumMarkdownEditor({
  value, onChange, placeholder, video = null, onVideoChange, onUploadStateChange, canDeclare = true, compact = false,
  mentionCandidates = [],
}, ref) {
  const tt = useT();

  const [pendingBatches, setPendingBatches] = useState(0);
  const uploading = pendingBatches > 0;
  const [imageChecks, setImageChecks] = useState<Map<string, MediaCheck>>(() => new Map());
  // Keep results for undo, but only prompt for media still attached to this draft.
  const checks = useMemo(() => {
    const active = new Set<MediaCheck>();
    if (imageChecks.size) {
      for (const url of forumImageUrls(value)) {
        const result = imageChecks.get(url);
        if (result) active.add(result);
      }
    }
    if (video?.aiCheck && video.aiCheck !== 'none') active.add(video.aiCheck);
    return active;
  }, [value, imageChecks, video?.aiCheck]);
  const [videoUploading, setVideoUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [mentionTrigger, setMentionTrigger] = useState<MentionTrigger | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [remoteMentions, setRemoteMentions] = useState<ForumMentionCandidate[]>([]);
  const [mentionSearching, setMentionSearching] = useState(false);

  // A cancelled edit may be followed immediately by an edit of another post.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const viewRef = useRef<EditorView | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const videoUploadingRef = useRef(false);
  const [cmExtensions, setCmExtensions] = useState<unknown[]>([]);

  // Quote injection (from the thread page) focuses the editor and drops the caret
  // at the end so the appended quote block is in view.
  useImperativeHandle(ref, () => ({
    focus: () => {
      const view = viewRef.current;
      if (view) {
        view.focus();
        view.dispatch({ selection: { anchor: view.state.doc.length } });
      }
      rootRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
  }), []);

  useEffect(() => {
    let alive = true;
    markdownExt().then((ext) => { if (alive) setCmExtensions(ext); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    onUploadStateChange?.(uploading || videoUploading);
  }, [onUploadStateChange, uploading, videoUploading]);

  const preview = useMemo(() => renderForumMarkdown(value), [value]);

  const mentionQuery = mentionTrigger?.query.trim() ?? '';
  useEffect(() => {
    if (!mentionTrigger) {
      setRemoteMentions([]);
      setMentionSearching(false);
      return;
    }
    if (mentionQuery.length < 2 && !/^\d+$/.test(mentionQuery)) {
      setRemoteMentions([]);
      setMentionSearching(false);
      return;
    }
    let active = true;
    setMentionSearching(true);
    const timer = window.setTimeout(() => {
      void searchFriendUsers(mentionQuery)
        .then((users) => {
          if (!active) return;
          setRemoteMentions(users.map((u) => ({ userId: u.userId, name: u.name, wcaId: u.wcaId })));
        })
        .catch(() => {
          if (active) setRemoteMentions([]);
        })
        .finally(() => {
          if (active) setMentionSearching(false);
        });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mentionTrigger, mentionQuery]);

  const mentionOptions = useMemo(() => {
    if (!mentionTrigger) return [];
    const q = mentionQuery.toLowerCase();
    const out: ForumMentionCandidate[] = [];
    const seen = new Set<number>();
    const matches = (item: ForumMentionCandidate) => !q
      || item.name.toLowerCase().includes(q)
      || (item.wcaId?.toLowerCase().includes(q) ?? false)
      || String(item.userId) === q;
    for (const item of mentionCandidates) {
      if (seen.has(item.userId) || !matches(item)) continue;
      seen.add(item.userId);
      out.push(item);
      if (out.length >= 8) return out;
    }
    for (const item of remoteMentions) {
      if (seen.has(item.userId)) continue;
      seen.add(item.userId);
      out.push(item);
      if (out.length >= 8) return out;
    }
    return out;
  }, [mentionTrigger, mentionQuery, mentionCandidates, remoteMentions]);

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionQuery, mentionOptions.length]);

  const insertMention = useCallback((candidate: ForumMentionCandidate) => {
    const view = viewRef.current;
    const trigger = mentionTrigger;
    if (!view || !trigger) return;
    const insert = `${formatForumMention(candidate.name, candidate.userId)} `;
    view.dispatch({
      changes: { from: trigger.from, to: trigger.to, insert },
      selection: { anchor: trigger.from + insert.length },
    });
    view.focus();
    setMentionTrigger(null);
    onChange(view.state.doc.toString());
  }, [mentionTrigger, onChange]);

  const openMentionPrompt = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const prev = from > 0 ? view.state.sliceDoc(from - 1, from) : '';
    const prefix = prev && !/[\s([{\u3000，。、：；！？]/.test(prev) ? ' ' : '';
    const insert = `${prefix}@`;
    const anchor = from + insert.length;
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor },
    });
    view.focus();
    const nextDoc = view.state.doc.toString();
    onChange(nextDoc);
    setMentionTrigger(activeMentionAt(nextDoc, anchor));
  }, [onChange]);

  // ── CodeMirror dispatch helpers ─────────────────────────────────────────────
  const dispatchReplace = useCallback(
    (build: (sel: string) => { insert: string; selFrom?: number; selTo?: number }) => {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      const selected = view.state.sliceDoc(from, to);
      const { insert, selFrom, selTo } = build(selected);
      view.dispatch({
        changes: { from, to, insert },
        selection: {
          anchor: from + (selFrom ?? insert.length),
          head: from + (selTo ?? insert.length),
        },
      });
      view.focus();
      onChange(view.state.doc.toString());
    },
    [onChange],
  );

  // Wrap selection with prefix/suffix; if empty, place cursor between and select placeholder.
  const wrap = useCallback(
    (prefix: string, suffix: string, ph: string) => {
      dispatchReplace((sel) => {
        const inner = sel || ph;
        const insert = prefix + inner + suffix;
        return { insert, selFrom: prefix.length, selTo: prefix.length + inner.length };
      });
    },
    [dispatchReplace],
  );

  // Insert a block at the start of the current line (heading / fenced block).
  const insertBlock = useCallback(
    (text: string, selOffset?: [number, number]) => {
      const view = viewRef.current;
      if (!view) return;
      const { from } = view.state.selection.main;
      const line = view.state.doc.lineAt(from);
      const atLineStart = from === line.from;
      const insert = (atLineStart ? '' : '\n') + text;
      const base = from + (atLineStart ? 0 : 1);
      view.dispatch({
        changes: { from, to: from, insert },
        selection: selOffset
          ? { anchor: base + selOffset[0], head: base + selOffset[1] }
          : { anchor: from + insert.length },
      });
      view.focus();
      onChange(view.state.doc.toString());
    },
    [onChange],
  );

  const insertImageMarkdown = useCallback(
    (url: string, alt: string) => {
      dispatchReplace(() => ({ insert: `![${alt}](${url})` }));
    },
    [dispatchReplace],
  );

  const handleVideo = useCallback(async (file: File) => {
    if (!onVideoChange) return;
    if (videoUploadingRef.current) {
      setError(tt('已有视频正在上传', 'A video is already uploading'));
      return;
    }
    if (!ACCEPTED_VIDEO.test(file.type)) {
      setError(tt('仅支持 MP4 / WebM / MOV 视频', 'Only MP4 / WebM / MOV videos are supported'));
      return;
    }
    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      setError(tt('视频不能超过 200MB', 'Video cannot exceed 200MB'));
      return;
    }
    setError(null);
    videoUploadingRef.current = true;
    setVideoUploading(true);
    let previewUrl = '';
    try {
      const probe = await probeVideo(file);
      previewUrl = probe.previewUrl;
      if (probe.durationMs > FORUM_VIDEO_MAX_DURATION_SECONDS * 1000) {
        throw new Error(tt(
          `视频不能超过 ${FORUM_VIDEO_MAX_DURATION_SECONDS} 秒`,
          `Video cannot exceed ${FORUM_VIDEO_MAX_DURATION_SECONDS} seconds`,
        ));
      }
      const result = await checkForumMedia(file);
      if (!mounted.current) return;
      const uploaded = await uploadForumVideo(file);
      if (!mounted.current) {
        void deleteForumVideo(uploaded.id).catch(() => {});
        return;
      }
      if (video) {
        URL.revokeObjectURL(video.previewUrl);
        void deleteForumVideo(video.id).catch(() => {});
      }
      onVideoChange({ ...uploaded, aiCheck: mergeMediaCheck(result, uploaded.aiCheck), fileName: file.name, previewUrl });
      previewUrl = '';
    } catch (e) {
      setError(e instanceof Error && e.message !== 'duration unavailable'
        ? e.message
        : tt('无法读取视频时长', 'Could not read the video duration'));
    } finally {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      videoUploadingRef.current = false;
      setVideoUploading(false);
    }
  }, [onVideoChange, tt, video]);

  const removeVideo = useCallback(() => {
    if (!video || !onVideoChange) return;
    URL.revokeObjectURL(video.previewUrl);
    onVideoChange(null);
    void deleteForumVideo(video.id).catch(() => {});
  }, [onVideoChange, video]);

  // ── media upload (button / drop / paste) ────────────────────────────────────
  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const all = Array.from(files);
      const images = all.filter((f) => ACCEPTED_IMAGE.test(f.type));
      const videos = onVideoChange ? all.filter((f) => ACCEPTED_VIDEO.test(f.type)) : [];
      if (images.length === 0 && videos.length === 0) {
        if (all.length > 0) setError(onVideoChange
          ? tt('仅支持 PNG / JPEG / WebP 图片和 MP4 / WebM / MOV 视频', 'Only PNG / JPEG / WebP images and MP4 / WebM / MOV videos are supported')
          : tt('仅支持 PNG / JPEG / WebP 图片', 'Only PNG / JPEG / WebP images'));
        return;
      }
      setError(null);
      // Reserve the video slot synchronously, before any image reads yield.
      const videoTask = videos.length ? handleVideo(videos[0]) : undefined;
      if (images.length > 0) {
        setPendingBatches(n => n + 1);
        try {
          for (const file of images) {
            if (file.size > 8 * 1024 * 1024) {
              throw new Error(tt('图片不能超过 8 MB', 'Images cannot exceed 8 MB'));
            }
            const result = await checkForumMedia(file);
            const { dataB64, mime } = await fileToBase64(file);
            if (!mounted.current) return;
            const img = await uploadImageBlob(dataB64, mime);
            if (!mounted.current) return;
            const alt = file.name.replace(/\.[^.]+$/, '');
            const check = mergeMediaCheck(result, img.aiCheck);
            if (check !== 'none') setImageChecks(prev => new Map(prev).set(img.url, check));
            insertImageMarkdown(img.url, alt);
          }
        } catch (e) {
          setError(userErrorMessage(e, { zh: '操作失败，请重试。', en: 'Action failed. Please try again.' }));
        } finally {
          setPendingBatches(n => n - 1);
        }
      }
      await videoTask;
      if (videos.length > 1) {
        setError(tt('每个主题最多上传一个视频', 'Each thread can have one video'));
      }
    },
    [handleVideo, insertImageMarkdown, onVideoChange, tt],
  );

  const onPaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const media: File[] = [];
      for (const it of Array.from(items)) {
        if (it.kind === 'file' && (ACCEPTED_IMAGE.test(it.type) || (onVideoChange && ACCEPTED_VIDEO.test(it.type)))) {
          const f = it.getAsFile();
          if (f) media.push(f);
        }
      }
      if (media.length > 0) {
        e.preventDefault();
        void handleFiles(media);
      }
    },
    [handleFiles, onVideoChange],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) void handleFiles(files);
    },
    [handleFiles],
  );

  const toolbarBtn = (
    key: string, label: string, Icon: typeof Bold, onClick: () => void,
  ) => (
    <button
      key={key} type="button" className="forum-editor-tool"
      title={label} aria-label={label} onClick={onClick}
    >
      <Icon size={16} />
    </button>
  );

  return (
    <div className={`forum-editor${compact ? ' is-compact' : ''}`} ref={rootRef}>
      <div className="forum-editor-toolbar">
        {toolbarBtn('bold', tt('加粗', 'Bold'), Bold, () => wrap('**', '**', tt('粗体', 'bold')))}
        {toolbarBtn('heading', tt('小标题', 'Heading'), Heading, () => insertBlock('## ', [3, 3]))}
        {toolbarBtn('red', tt('标红 (重点)', 'Red (key point)'), Highlighter, () =>
          wrap(':red[', ']', tt('重点', 'key point')))}
        {toolbarBtn('blue', tt('标蓝 (背景知识)', 'Blue (background)'), Info, () =>
          wrap(':blue[', ']', tt('背景知识', 'background')))}
        {toolbarBtn('figrow', tt('图网格', 'Figure grid'), Rows3, () =>
          insertBlock(':::figrow\n\n![](url1)\n![](url2)\n\n:::\n'))}
        {toolbarBtn('alg', tt('活动画 (alg)', 'Alg player'), Play, () =>
          wrap(':alg[', ']{puzzle=3x3x3}', "R U R' U'"))}
        {toolbarBtn('cube', tt('魔方图', 'Cube image'), Box, () => wrap(':cube[', ']{view=oll}', ''))}
        {toolbarBtn('mention', tt('提及用户 (@)', 'Mention user (@)'), AtSign, openMentionPrompt)}
        <span className="forum-editor-tool-sep" aria-hidden="true" />
        <button
          type="button" className="forum-editor-tool"
          title={tt('插入图片', 'Insert image')} aria-label={tt('插入图片', 'Insert image')}
          onClick={() => fileInputRef.current?.click()} disabled={uploading}
        >
          {uploading ? <Spinner size={16} /> : <ImageIcon size={16} />}
        </button>
        <input
          ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden
          onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); e.target.value = ''; }}
        />
        {onVideoChange && (
          <>
            <button
              type="button" className="forum-editor-tool"
              title={tt('上传短视频', 'Upload short video')} aria-label={tt('上传短视频', 'Upload short video')}
              onClick={() => videoInputRef.current?.click()} disabled={videoUploading}
            >
              {videoUploading ? <Spinner size={16} /> : <VideoIcon size={16} />}
            </button>
            <input
              ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime,.mov" hidden
              onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleVideo(file); e.target.value = ''; }}
            />
          </>
        )}
        <span className="forum-editor-tool-hint">
          {onVideoChange
            ? tt(`图片 + 最长 ${FORUM_VIDEO_MAX_DURATION_SECONDS} 秒视频，输入 @ 可提及用户`, `Add images or a video up to ${FORUM_VIDEO_MAX_DURATION_SECONDS}s. Type @ to mention someone.`)
            : tt('支持 Markdown、指令与 @提及', 'Markdown, directives & @mentions')}
        </span>
      </div>

      {mentionTrigger && (
        <div
          className="forum-mention-menu"
          data-site-surface="popover"
          role="listbox"
          aria-label={tt('提及用户', 'Mention user')}
        >
          {mentionOptions.length > 0 ? mentionOptions.map((item, idx) => (
            <button
              key={item.userId}
              type="button"
              role="option"
              aria-selected={idx === mentionIndex}
              className={`forum-mention-option${idx === mentionIndex ? ' is-active' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); insertMention(item); }}
            >
              <span className="forum-mention-name">{item.name}</span>
              <span className="forum-mention-meta">{item.wcaId ?? `ID ${item.userId}`}</span>
            </button>
          )) : (
            <div className="forum-mention-empty">
              {mentionSearching
                ? tt('正在查找用户…', 'Searching users…')
                : mentionQuery.length < 2 && !/^\d+$/.test(mentionQuery)
                  ? tt('输入至少 2 个字符或账号 ID 查找用户', 'Type at least 2 characters or a user ID to search')
                  : tt('没有找到匹配的用户', 'No matching users found')}
            </div>
          )}
        </div>
      )}

      <div className="forum-editor-split">
        <div
          className={'forum-editor-source' + (dragOver ? ' forum-editor-source-drag' : '')}
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onPaste={onPaste}
          onKeyDownCapture={(e) => {
            if (!mentionTrigger) return;
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              setMentionTrigger(null);
            } else if (e.key === 'ArrowDown' && mentionOptions.length > 0) {
              e.preventDefault();
              e.stopPropagation();
              setMentionIndex((i) => (i + 1) % mentionOptions.length);
            } else if (e.key === 'ArrowUp' && mentionOptions.length > 0) {
              e.preventDefault();
              e.stopPropagation();
              setMentionIndex((i) => (i - 1 + mentionOptions.length) % mentionOptions.length);
            } else if ((e.key === 'Enter' || e.key === 'Tab') && mentionOptions.length > 0 && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.stopPropagation();
              insertMention(mentionOptions[mentionIndex] ?? mentionOptions[0]);
            }
          }}
        >
          <CodeMirror
            value={value}
            theme="none"
            height="100%"
            placeholder={placeholder ?? tt(
              '在这里写 markdown… 工具栏可插入标红 / 标蓝 / 活动画 / @提及',
              'Write markdown here… use the toolbar for highlights / alg players / @mentions',
            )}
            extensions={cmExtensions as never}
            basicSetup={{
              lineNumbers: false,
              foldGutter: false,
              highlightActiveLine: false,
              highlightActiveLineGutter: false,
              syntaxHighlighting: false,
            }}
            onChange={(v, viewUpdate) => {
              onChange(v);
              const head = viewUpdate?.state.selection.main.head ?? v.length;
              setMentionTrigger(activeMentionAt(v, head));
            }}
            onUpdate={(viewUpdate) => {
              if (!viewUpdate.selectionSet) return;
              const { head, empty } = viewUpdate.state.selection.main;
              setMentionTrigger(empty ? activeMentionAt(viewUpdate.state.doc.toString(), head) : null);
            }}
            onCreateEditor={(view) => { viewRef.current = view; }}
          />
          {dragOver && (
            <div className="forum-editor-drop-hint">
              {onVideoChange ? tt('松开上传图片或视频', 'Drop to upload image or video') : tt('松开上传图片', 'Drop to upload image')}
            </div>
          )}
        </div>

        <div className="forum-editor-preview">
          <div className="forum-post-body forum-editor-preview-body">
            {value.trim()
              ? preview
              : <p className="forum-editor-preview-empty">{tt('预览会显示在这里', 'Preview appears here')}</p>}
          </div>
        </div>
      </div>

      {video && (
        <div className="forum-editor-video-preview">
          <div className="forum-editor-video-heading">
            <span>{video.fileName}</span>
            <button className="forum-editor-video-remove" type="button" onClick={removeVideo} aria-label={tt('移除视频', 'Remove video')}>
              <X size={15} aria-hidden="true" />
              {tt('移除', 'Remove')}
            </button>
          </div>
          <ForumVideoPlayer video={video} src={video.previewUrl} />
        </div>
      )}

      {checks.size > 0 && <div className="forum-editor-ai" role="status">
        {checks.has('marked') && <div>{tt(
          '在附件中检测到 AI 生成合成标识。',
          'An attachment contains an AI generation or synthesis marker.',
        )}</div>}
        {checks.has('unreadable') && <div>{tt(
          '未能完整检查部分附件的 AI 标识，请手动核对来源。',
          'Could not fully check some attachments for AI markers. Check their origin manually.',
        )}</div>}
        {canDeclare
          ? tt('请核对内容，如含 AI 生成或合成内容，请勾选下方声明。', 'Review the content and check the box below if it includes AI-generated or synthesized material.')
          : tt('仅原作者可修改 AI 声明。', 'Only the original author can change the AI disclosure.')}
      </div>}
      {error && <div className="forum-editor-error">{error}</div>}
    </div>
  );
});
