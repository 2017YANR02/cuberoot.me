'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { driveUsage, formatBytes } from '@/lib/format-bytes';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
import '@cuberoot/timer-ui/compact-select.css';

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import {
  Copy,
  Download,
  Eye,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo2,
  Folder,
  FolderPlus,
  FolderInput,
  HardDrive,
  Link2,
  Loader2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  Shrink,
  Trash2,
  Upload,
  Users,
} from '@app-foundation/icons/lucide';
import { parseAsString, parseAsStringEnum, useQueryState } from 'nuqs';
import {
  DRIVE_CHUNK_BYTES,
  isDrivePreviewableMime,
  type DriveCompression,
  type DriveCompressionResolution,
  type DriveNode,
  type DriveSnapshot,
} from '@cuberoot/shared/drive';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import { ClearButton } from '@/components/ClearButton';
import { useCopy } from '@/hooks/useCopy';
import { useModalBackdrop, useModalDismiss } from '@/hooks/useModalDismiss';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { useAuthUser, authActions } from '@/lib/auth-store';
import {
  cancelDriveCompression,
  cancelDriveUpload,
  compressDriveVideo,
  createDriveAccess,
  createDriveFolder,
  createDriveShare,
  createDriveUpload,
  deleteDriveNode,
  downloadDriveFile,
  fetchDrive,
  revokeDriveShare,
  restoreDriveNode,
  trashDriveNode,
  updateDriveNode,
  uploadDriveChunk,
} from '@/lib/drive-api';
import './drive.css';

type DriveView = 'files' | 'members' | 'all' | 'trash';
type UploadState = 'queued' | 'uploading' | 'paused' | 'done' | 'error';
type DownloadState = 'downloading' | 'pausing' | 'paused' | 'done' | 'error';

interface UploadTask {
  id: string;
  file: File;
  parentId: string | null;
  uploadId: string | null;
  offset: number;
  inFlightBytes: number;
  speedBytesPerSecond: number | null;
  state: UploadState;
  error: string | null;
}

interface DownloadTask {
  id: string;
  node: DriveNode;
  handle: DriveSaveFileHandle;
  downloadedBytes: number;
  speedBytesPerSecond: number | null;
  state: DownloadState;
  error: string | null;
}

interface DriveSaveFileHandle {
  createWritable(options?: { keepExistingData?: boolean }): Promise<FileSystemWritableFileStream>;
}

type DriveWindow = Window & {
  showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<DriveSaveFileHandle>;
};

interface PreviewState {
  node: DriveNode;
  url: string;
}

interface DriveShareDialogProps {
  node: DriveNode;
  url: string | null;
  busy: boolean;
  onVisibilityChange: (shared: boolean) => void;
  onClose: () => void;
}

function DriveShareDialog({ node, url, busy, onVisibilityChange, onClose }: DriveShareDialogProps) {
  const t = useT();
  const { copied, copy } = useCopy();
  useModalDismiss(onClose, busy);
  const folder = node.kind === 'folder';
  const legacy = folder && node.memberShared && !node.membershipShared;

  return (
    <div
      className="drive-preview-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}
    >
      <div className="drive-preview drive-share-dialog" role="dialog" aria-modal="true" aria-label={folder ? t('文件夹共享', 'Folder sharing') : t('分享下载链接', 'Share download link')}>
        <div className="drive-preview-head">
          <strong>{node.name}</strong>
          <ClearButton variant="standalone" ariaLabel={t('关闭分享设置', 'Close sharing settings')} onClick={onClose} />
        </div>
        <div className="drive-share-body">
          <div className="drive-share-mode">
            <span>{t('访问权限', 'Access')}</span>
            <select
              disabled={busy}
              value={legacy ? 'legacy' : String(folder ? node.membershipShared === true : node.shared)}
              onChange={event => onVisibilityChange(event.currentTarget.value === 'true')}
              aria-label={folder ? t('文件夹共享权限', 'Folder sharing access') : t('文件分享权限', 'File sharing access')}
              className="native-select"
            >
              {legacy && <option value="legacy" disabled>{t('原受邀范围', 'Original invite list')}</option>}
              <option value="true">{folder ? t('全体 Pro', 'All Pro members') : t('任何获得链接的人', 'Anyone with the link')}</option>
              <option value="false">{folder ? t('不单独共享', 'No direct sharing') : t('关闭公开链接', 'Public link off')}</option>
            </select>
          </div>
          <p>
            {folder
              ? legacy
                ? t('这个文件夹仍按原受邀范围共享。选择「全体 Pro」并确认后，才会扩大到所有有效 Pro。', 'This folder keeps its original invite list. Choose and confirm All Pro members to extend access to every active Pro member.')
                : t('选择「全体 Pro」后，有效 Pro 和管理员可查看、预览和下载此文件夹的内容。上传和管理仍由你操作。', 'Choose “All Pro members” to let active Pro members and admins browse, preview, and download files in this folder. You still control uploads and manage the folder’s contents.')
              : node.shared
              ? t('无需登录即可下载，也支持断点续传。链接不会出现在公开目录或搜索页。', 'No sign-in is required, and resumable downloads are supported. The link is not listed in a public directory or search page.')
              : t('不提供公开下载链接；所在文件夹的成员共享权限仍然有效。', 'No public download link is enabled. Member access inherited from the folder still applies.')}
          </p>
          {!folder && node.shared && url && (
            <div className="drive-share-link">
              <input className="drive-text-control" value={url} readOnly aria-label={t('公开下载链接', 'Public download link')} />
              <button type="button" className="drive-control" disabled={busy} onClick={() => copy(url)}>
                {copied ? <CopySuccessIcon size={24} /> : <Copy aria-hidden="true" />}
                {copied ? t('已复制', 'Copied') : t('复制链接', 'Copy link')}
              </button>
            </div>
          )}
          {!folder && node.shared && !url && <div className="drive-loading drive-share-loading"><Loader2 className="drive-spin" />{t('正在生成链接…', 'Preparing link…')}</div>}
          <small>{folder
            ? t('成员可在“共享”中找到此文件夹。关闭共享不影响其他文件夹的独立共享、文件公开链接或从上级文件夹继承的权限。移入回收站会关闭此文件夹及其内容的共享，恢复后需重新开启。', 'Members can find this folder under Shared. Turning off sharing here leaves other shared folders, public file links, and access through parent folders unchanged. Moving this folder to Trash stops sharing it and everything inside it. Restoring the folder won’t turn sharing back on.')
            : t('停止分享后旧链接立即失效；重新公开会生成新链接。移入回收站也会停止分享。', 'Stopping sharing invalidates the old link immediately. Enabling it again creates a new link. Moving the file to Trash also stops sharing.')}</small>
        </div>
      </div>
    </div>
  );
}

function compressionStatus(job: DriveCompression, t: ReturnType<typeof useT>): string {
  switch (job.status) {
    case 'queued': return t('等待云端处理', 'Waiting for cloud processing');
    case 'encoding': return `${t('正在压缩', 'Compressing')} ${job.progress}%`;
    case 'validating': return t('正在检查画质和帧率', 'Checking quality and frame timing');
    case 'ready': return t('压缩副本已保存', 'Compressed copy saved');
    case 'failed': return job.error === 'compression-cancelled'
      ? t('已取消压缩，原片已保留', 'Compression cancelled; original retained')
      : t('压缩未完成，原片已保留', 'Compression failed; original retained');
  }
}

function DriveCompressionDialog({ node, onQueued, onClose }: {
  node: DriveNode; onQueued: () => Promise<void>; onClose: () => void;
}) {
  const t = useT();
  const [resolution, setResolution] = useState<DriveCompressionResolution>('original');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const job = node.compressions?.find((item) => item.resolution === resolution);
  const pending = job && !['ready', 'failed'].includes(job.status);
  useModalDismiss(onClose, busy);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await compressDriveVideo(node.id, resolution);
      await onQueued();
    } catch {
      setError(t('无法开始压缩，请检查剩余容量并稍后重试。', 'Could not start compression. Check available storage and try again.'));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!job || !pending) return;
    setBusy(true);
    setError(null);
    try {
      await cancelDriveCompression(job.id);
      await onQueued();
    } catch {
      setError(t('取消失败，请稍后重试。', 'Could not cancel compression. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="drive-preview-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="drive-preview drive-share-dialog" role="dialog" aria-modal="true" aria-label={t('压缩视频', 'Compress video')}>
        <div className="drive-preview-head">
          <strong>{node.name}</strong>
          <ClearButton variant="standalone" ariaLabel={t('关闭压缩设置', 'Close compression settings')} onClick={onClose} />
        </div>
        <div className="drive-share-body">
          <div className="drive-share-mode">
            <span>{t('分辨率', 'Resolution')}</span>
            <select
              disabled={busy}
              value={String(resolution === 'original')}
              onChange={event => { const original = event.currentTarget.value === 'true'; setResolution(original ? 'original' : '1080p'); }}
              aria-label={t('保持原分辨率，关闭则压缩到 1080P', 'Keep original resolution; turn off to limit to 1080p')}
              className="native-select"
            >
              <option value="true">{t('保持原分辨率', 'Keep original resolution')}</option>
              <option value="false">{t('压缩到 1080P', 'Limit to 1080p')}</option>
            </select>
          </div>
          <p>{resolution === 'original'
            ? t('保留原分辨率和原帧率，压缩完成后另存一份视频。', 'Keep the original resolution and frame timing, and save a separate compressed video.')
            : t('按比例缩至最高 1080P，保留原帧率；较小的视频不会放大。压缩后另存一份，原片保留。', 'Scale proportionally to at most 1080p and keep the original frame timing. Smaller videos are not enlarged. The original is retained alongside the new copy.')}</p>
          <small>{t('在云端处理，关闭页面也会继续。画质检查通过且文件变小后才保存副本。部分设备无法播放 AV1，可继续使用原片。', 'Processing continues in the cloud after you close the page. A copy is saved only after quality checks pass and its size decreases. Devices without AV1 playback can use the original.')}</small>
          {job && <p role="status">{compressionStatus(job, t)}</p>}
          {job?.status === 'failed' && job.error !== 'compression-cancelled' && <small>{t('该视频可能不适合继续压缩，或转码暂时失败。可以重试。', 'This video may not benefit from further compression, or processing failed temporarily. You can retry.')}</small>}
          {error && <p className="drive-error" role="alert">{error}</p>}
          <div className="drive-share-mode">
            {pending ? <button type="button" className="drive-control" disabled={busy} onClick={() => void cancel()}>
              {busy && <Loader2 className="drive-spin" aria-hidden="true" />}
              {t('取消压缩', 'Cancel compression')}
            </button> : <button type="button" className="drive-control" disabled={busy || (job?.status === 'ready' && !!job.outputNodeId)} onClick={() => void start()}>
              {busy ? <Loader2 className="drive-spin" aria-hidden="true" /> : <Shrink size={16} aria-hidden="true" />}
              {job?.status === 'failed' ? t('重试压缩', 'Retry compression') : t('开始云端压缩', 'Start cloud compression')}
            </button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function FileKindIcon({ node }: { node: DriveNode }) {
  if (node.kind === 'folder') return <Folder aria-hidden="true" />;
  const mime = node.mimeType ?? '';
  if (mime.startsWith('image/')) return <FileImage aria-hidden="true" />;
  if (mime.startsWith('video/')) return <FileVideo2 aria-hidden="true" />;
  if (mime.startsWith('audio/')) return <FileAudio aria-hidden="true" />;
  if (mime === 'application/pdf' || mime.startsWith('text/')) return <FileText aria-hidden="true" />;
  if (/zip|rar|7z|tar|gzip/.test(mime)) return <FileArchive aria-hidden="true" />;
  return <File aria-hidden="true" />;
}

function DrivePageContent() {
  const communityDisabled = useInstalledCommunityDisabled();
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const login = authActions.login;
  const [mounted, setMounted] = useState(false);
  const [folderId] = useQueryState('folder', parseAsString);
  const [view] = useQueryState(
    'view',
    parseAsStringEnum<DriveView>(['files', 'members', 'all', 'trash']).withDefault('files').withOptions({ history: 'push' }),
  );
  const [previewId, setPreviewId] = useQueryState(
    'preview',
    parseAsString.withOptions({ history: 'push', scroll: false }),
  );
  const [snapshot, setSnapshot] = useState<DriveSnapshot | null>(null);
  const previewBackdropProps = useModalBackdrop(() => void setPreviewId(null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [movingNode, setMovingNode] = useState<DriveNode | null>(null);
  const [moveBusy, setMoveBusy] = useState(false);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [downloadTasks, setDownloadTasks] = useState<DownloadTask[]>([]);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [shareNode, setShareNode] = useState<DriveNode | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [compressionNodeId, setCompressionNodeId] = useState<string | null>(null);
  const compressionNode = snapshot?.nodes.find((node) => node.id === compressionNodeId);
  const inputRef = useRef<HTMLInputElement>(null);
  const tasksRef = useRef(tasks);
  const downloadTasksRef = useRef(downloadTasks);
  const activeRef = useRef(new Set<string>());
  const controllersRef = useRef(new Map<string, AbortController>());
  const downloadControllersRef = useRef(new Map<string, AbortController>());
  const discardedDownloadsRef = useRef(new Set<string>());

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);

  const updateTask = useCallback((id: string, changes: Partial<UploadTask>) => {
    setTasks((current) => {
      const next = current.map((item) => item.id === id ? { ...item, ...changes } : item);
      tasksRef.current = next;
      return next;
    });
  }, []);

  const updateDownloadTask = useCallback((id: string, changes: Partial<DownloadTask>) => {
    downloadTasksRef.current = downloadTasksRef.current.map((item) => item.id === id ? { ...item, ...changes } : item);
    setDownloadTasks(downloadTasksRef.current);
  }, []);

  // Uploads can finish after navigation. Their refresh must target the active folder.
  const reloadRef = useRef<(() => Promise<void>) | null>(null);
  const load = useCallback(async () => { await reloadRef.current?.(); }, []);

  useLayoutEffect(() => {
    setSnapshot(null);
    if (!mounted || !user) return;
    let active: AbortController | undefined;
    reloadRef.current = async () => {
      active?.abort();
      active = new AbortController();
      const { signal } = active;
      setLoading(true);
      setError(null);
      try {
        const next = await fetchDrive(view === 'trash' ? null : folderId, view === 'trash', view === 'members', view === 'all', signal);
        if (!signal.aborted) setSnapshot(next);
      } catch {
        if (signal.aborted) return;
        setSnapshot(null);
        setError(t('网盘加载失败，请稍后重试。', 'Could not load Drive. Try again later.'));
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => {
      reloadRef.current = null;
      active?.abort();
    };
  }, [folderId, load, mounted, t, user, view]);

  useEffect(() => {
    if (loading || !user || !snapshot?.nodes.some((node) => node.compressions?.some((job) => !['ready', 'failed'].includes(job.status)))) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(() => {
      fetchDrive(view === 'trash' ? null : folderId, view === 'trash', view === 'members', view === 'all', signal)
        .then((next) => { if (!signal.aborted) setSnapshot(next); })
        .catch(() => { if (!signal.aborted) setError(t('压缩进度暂时无法刷新，请重新加载页面。', 'Could not refresh compression progress. Reload the page.')); });
    }, 5000);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [folderId, loading, snapshot, t, user, view]);

  const runUpload = useCallback(async (taskId: string) => {
    let current = tasksRef.current.find((task) => task.id === taskId);
    if (!current) return;
    const controller = new AbortController();
    controllersRef.current.set(taskId, controller);
    updateTask(taskId, {
      state: 'uploading',
      error: null,
      inFlightBytes: 0,
      speedBytesPerSecond: null,
    });
    try {
      const session = await createDriveUpload(current.file, current.parentId);
      current = tasksRef.current.find((task) => task.id === taskId);
      if (!current) {
        await cancelDriveUpload(session.id).catch(() => {});
        return;
      }
      updateTask(taskId, {
        uploadId: session.id,
        offset: session.receivedBytes,
        inFlightBytes: 0,
      });
      let offset = session.receivedBytes;
      const speedSamples = [{ at: performance.now(), bytes: offset }];
      let lastProgressRender = 0;
      while (offset < current.file.size) {
        const latest = tasksRef.current.find((task) => task.id === taskId);
        if (!latest || latest.state !== 'uploading') return;
        const end = Math.min(offset + DRIVE_CHUNK_BYTES, current.file.size);
        const chunkOffset = offset;
        const chunk = current.file.slice(chunkOffset, end);
        const result = await uploadDriveChunk(
          session.id,
          chunkOffset,
          chunk,
          controller.signal,
          (uploadedBytes) => {
            const now = performance.now();
            const totalUploaded = chunkOffset + uploadedBytes;
            speedSamples.push({ at: now, bytes: totalUploaded });
            const cutoff = now - 3_000;
            while (speedSamples.length > 2 && speedSamples[1].at < cutoff) speedSamples.shift();
            const oldest = speedSamples[0];
            const elapsedSeconds = (now - oldest.at) / 1_000;
            const speedBytesPerSecond = elapsedSeconds > 0
              ? Math.max(0, (totalUploaded - oldest.bytes) / elapsedSeconds)
              : null;
            if (now - lastProgressRender >= 100 || uploadedBytes === chunk.size) {
              lastProgressRender = now;
              updateTask(taskId, { inFlightBytes: uploadedBytes, speedBytesPerSecond });
            }
          },
        );
        offset = result.offset;
        updateTask(taskId, { offset, inFlightBytes: 0 });
        if (result.complete) break;
      }
      updateTask(taskId, {
        state: 'done',
        offset: current.file.size,
        inFlightBytes: 0,
        speedBytesPerSecond: null,
      });
      await load();
    } catch (cause) {
      if ((cause as Error).name !== 'AbortError') {
        updateTask(taskId, {
          state: 'error',
          inFlightBytes: 0,
          speedBytesPerSecond: null,
          error: t('上传中断，可点继续或重新选择同一文件续传。', 'Upload interrupted. Continue here or reselect the same file to resume.'),
        });
      } else {
        updateTask(taskId, { inFlightBytes: 0, speedBytesPerSecond: null });
      }
    } finally {
      controllersRef.current.delete(taskId);
      activeRef.current.delete(taskId);
      setTasks((currentTasks) => [...currentTasks]);
    }
  }, [load, t, updateTask]);

  useEffect(() => {
    const available = Math.max(0, 2 - activeRef.current.size);
    if (!available) return;
    const queued = tasks.filter((task) => task.state === 'queued' && !activeRef.current.has(task.id)).slice(0, available);
    queued.forEach((task) => {
      activeRef.current.add(task.id);
      void runUpload(task.id);
    });
  }, [runUpload, tasks]);

  const enqueueFiles = useCallback((files: FileList | File[]) => {
    const additions = Array.from(files)
      .filter((file) => file.size > 0)
      .map<UploadTask>((file) => ({
        id: crypto.randomUUID(),
        file,
        parentId: view === 'trash' ? null : folderId,
        uploadId: null,
        offset: 0,
        inFlightBytes: 0,
        speedBytesPerSecond: null,
        state: 'queued',
        error: null,
      }));
    if (!additions.length) {
      setError(t('不能上传空文件。', 'Empty files cannot be uploaded.'));
      return;
    }
    setTasks((current) => [...current, ...additions]);
  }, [folderId, t, view]);

  const onFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) enqueueFiles(event.target.files);
    event.target.value = '';
  };

  const pauseTask = (task: UploadTask) => {
    updateTask(task.id, { state: 'paused' });
    controllersRef.current.get(task.id)?.abort();
  };

  const resumeTask = (task: UploadTask) => updateTask(task.id, { state: 'queued', error: null });

  const removeTask = async (task: UploadTask) => {
    controllersRef.current.get(task.id)?.abort();
    setTasks((current) => {
      const next = current.filter((item) => item.id !== task.id);
      tasksRef.current = next;
      return next;
    });
    if (task.uploadId && task.state !== 'done') await cancelDriveUpload(task.uploadId).catch(() => {});
  };

  const createFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    setError(null);
    try {
      await createDriveFolder(folderId, name);
      setNewFolderName('');
      setNewFolderOpen(false);
      await load();
    } catch {
      setError(t('新建文件夹失败，名称可能已存在或不合法。', 'Could not create the folder. The name may already exist or be invalid.'));
    }
  };

  const renameNode = async (node: DriveNode) => {
    const name = window.prompt(t('输入新名称', 'Enter a new name'), node.name)?.trim();
    if (!name || name === node.name) return;
    try {
      await updateDriveNode(node.id, { name });
      await load();
    } catch {
      setError(t('重命名失败，名称可能已存在或不合法。', 'Could not rename this item. The name may already exist or be invalid.'));
    }
  };

  const moveHere = async () => {
    if (!movingNode || moveBusy || view !== 'files') return;
    if (!window.confirm(t(
      `将“${movingNode.name}”移动到当前目录？如果目标文件夹已共享，这一项会继承它的共享范围。`,
      `Move “${movingNode.name}” here? If the destination is shared, this item will inherit its sharing scope.`,
    ))) return;
    setMoveBusy(true);
    try {
      await updateDriveNode(movingNode.id, { parentId: folderId });
      setMovingNode(null);
      await load();
    } catch {
      setError(t('移动失败。请检查同名项目，且不能移入自身或子目录。', 'Move failed. Check for duplicate names; a folder cannot be moved into itself or a descendant.'));
    } finally {
      setMoveBusy(false);
    }
  };

  const replaceNode = (node: DriveNode) => {
    setSnapshot((current) => current ? {
      ...current,
      nodes: current.nodes.map((item) => item.id === node.id ? node : item),
    } : current);
    setShareNode((current) => current?.id === node.id ? node : current);
  };

  const openShare = async (node: DriveNode) => {
    if (installedCommunityDisabled()) return;
    setShareNode(node);
    setShareUrl(null);
    if (node.kind === 'folder' || !node.shared) return;
    setShareBusy(true);
    try {
      const share = await createDriveShare(node.id);
      setShareUrl(share.url);
    } catch {
      setError(t('分享链接加载失败。', 'Could not load the share link.'));
    } finally {
      setShareBusy(false);
    }
  };

  const changeShareVisibility = async (shared: boolean) => {
    if (!shareNode || shareBusy || installedCommunityDisabled()) return;
    setShareBusy(true);
    try {
      if (shareNode.kind === 'folder') {
        if (shared && !window.confirm(t('把此文件夹及其内容共享给全体有效 Pro？', 'Share this folder and all its contents with every active Pro member?'))) return;
        const { node } = await updateDriveNode(shareNode.id, { membershipShared: shared });
        replaceNode({ ...shareNode, memberShared: node.memberShared, membershipShared: node.membershipShared });
      } else if (shared) {
        const share = await createDriveShare(shareNode.id);
        replaceNode({ ...shareNode, shared: true });
        setShareUrl(share.url);
      } else {
        await revokeDriveShare(shareNode.id);
        replaceNode({ ...shareNode, shared: false });
        setShareUrl(null);
      }
    } catch {
      setError(t('分享设置保存失败。', 'Could not save the sharing setting.'));
    } finally {
      setShareBusy(false);
    }
  };

  const moveToTrash = async (node: DriveNode) => {
    if ((node.shared || node.kind === 'folder') && !window.confirm(t(
      `将“${node.name}”移入回收站？其中的公开下载链接会立即失效。`,
      `Move “${node.name}” to Trash? Public download links inside it will stop working immediately.`,
    ))) return;
    try {
      await trashDriveNode(node.id);
      if (shareNode?.id === node.id) {
        setShareNode(null);
        setShareUrl(null);
      }
      await load();
    } catch {
      setError(t('移入回收站失败；如果其中有上传任务，请先取消上传。', 'Could not move this item to Trash. Cancel any uploads inside it first.'));
    }
  };

  const restoreNode = async (node: DriveNode) => {
    try {
      await restoreDriveNode(node.id);
      await load();
    } catch {
      setError(t('恢复失败，原位置可能已有同名项目。', 'Could not restore this item. Its original location may contain an item with the same name.'));
    }
  };

  const permanentlyDelete = async (node: DriveNode) => {
    if (!window.confirm(t(`永久删除“${node.name}”？此操作无法撤销。`, `Permanently delete “${node.name}”? This cannot be undone.`))) return;
    try {
      await deleteDriveNode(node.id);
      await load();
    } catch {
      setError(t('永久删除失败。', 'Could not permanently delete this item.'));
    }
  };

  const runDownload = useCallback(async (taskId: string) => {
    if (downloadControllersRef.current.has(taskId)) return;
    const current = downloadTasksRef.current.find((task) => task.id === taskId);
    if (!current || current.state === 'done') return;
    const controller = new AbortController();
    downloadControllersRef.current.set(taskId, controller);
    discardedDownloadsRef.current.delete(taskId);
    updateDownloadTask(taskId, { state: 'downloading', speedBytesPerSecond: null, error: null });

    const offset = current.downloadedBytes;
    const speedSamples = [{ at: performance.now(), bytes: offset }];
    let lastProgressRender = 0;
    let latestDownloadedBytes = offset;
    try {
      const access = await createDriveAccess(current.node.id, false);
      const writable = await current.handle.createWritable({ keepExistingData: offset > 0 });
      if (offset > 0) await writable.seek(offset);
      await downloadDriveFile(access.url, current.node.sizeBytes, writable, {
        offset,
        signal: controller.signal,
        keepPartialOnError: () => !discardedDownloadsRef.current.has(taskId),
        onProgress: (downloadedBytes) => {
          latestDownloadedBytes = downloadedBytes;
          const now = performance.now();
          speedSamples.push({ at: now, bytes: downloadedBytes });
          const cutoff = now - 3_000;
          while (speedSamples.length > 2 && speedSamples[1].at < cutoff) speedSamples.shift();
          const oldest = speedSamples[0];
          const elapsedSeconds = (now - oldest.at) / 1_000;
          const speedBytesPerSecond = elapsedSeconds > 0
            ? Math.max(0, (downloadedBytes - oldest.bytes) / elapsedSeconds)
            : null;
          if (now - lastProgressRender >= 100 || downloadedBytes === current.node.sizeBytes) {
            lastProgressRender = now;
            updateDownloadTask(taskId, { downloadedBytes, speedBytesPerSecond });
          }
        },
      });
      updateDownloadTask(taskId, {
        downloadedBytes: current.node.sizeBytes,
        speedBytesPerSecond: null,
        state: 'done',
      });
    } catch (cause) {
      if (!discardedDownloadsRef.current.has(taskId)) {
        updateDownloadTask(taskId, {
          downloadedBytes: latestDownloadedBytes,
          speedBytesPerSecond: null,
          state: (cause as Error).name === 'AbortError' ? 'paused' : 'error',
          error: (cause as Error).name === 'AbortError'
            ? null
            : t('下载中断，可从当前进度继续。', 'Download interrupted. You can continue from the current progress.'),
        });
      }
    } finally {
      downloadControllersRef.current.delete(taskId);
      discardedDownloadsRef.current.delete(taskId);
    }
  }, [t, updateDownloadTask]);

  const downloadNode = async (node: DriveNode) => {
    const picker = (window as DriveWindow).showSaveFilePicker;
    if (!picker) {
      try {
        const access = await createDriveAccess(node.id, false);
        const anchor = document.createElement('a');
        anchor.href = access.url;
        anchor.download = node.name;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
      } catch {
        setError(t('下载链接生成失败。', 'Could not prepare the download.'));
      }
      return;
    }

    let handle: DriveSaveFileHandle;
    try {
      handle = await picker.call(window, { suggestedName: node.name });
    } catch (cause) {
      if ((cause as Error).name !== 'AbortError') {
        setError(t('无法打开文件保存位置。', 'Could not open a file save location.'));
      }
      return;
    }

    const taskId = crypto.randomUUID();
    const task: DownloadTask = {
      id: taskId,
      node,
      handle,
      downloadedBytes: 0,
      speedBytesPerSecond: null,
      state: 'downloading',
      error: null,
    };
    // Register synchronously: React may defer state updaters until after runDownload.
    downloadTasksRef.current = [...downloadTasksRef.current, task];
    setDownloadTasks(downloadTasksRef.current);
    void runDownload(taskId);
  };

  const pauseDownloadTask = (task: DownloadTask) => {
    updateDownloadTask(task.id, { state: 'pausing', speedBytesPerSecond: null });
    downloadControllersRef.current.get(task.id)?.abort();
  };

  const resumeDownloadTask = (task: DownloadTask) => void runDownload(task.id);

  const removeDownloadTask = (task: DownloadTask) => {
    discardedDownloadsRef.current.add(task.id);
    downloadControllersRef.current.get(task.id)?.abort();
    downloadTasksRef.current = downloadTasksRef.current.filter((item) => item.id !== task.id);
    setDownloadTasks(downloadTasksRef.current);
  };

  useEffect(() => {
    if (!previewId || !snapshot) { setPreview(null); return; }
    const node = snapshot.nodes.find((item) => item.id === previewId && item.kind === 'file');
    if (!node) {
      setPreview(null);
      void setPreviewId(null);
      return;
    }
    if (preview?.node.id === node.id) return;
    setPreview(null);
    let cancelled = false;
    createDriveAccess(node.id, true)
      .then((access) => {
        if (!cancelled) setPreview({ node, url: access.url });
      })
      .catch(() => {
        if (!cancelled) {
          setError(t('预览链接生成失败。', 'Could not prepare the preview.'));
          void setPreviewId(null);
        }
      });
    return () => { cancelled = true; };
  }, [previewId, preview?.node.id, setPreviewId, snapshot, t]);

  const quota = snapshot?.quota;
  const {occupied,quotaPercent} = driveUsage(quota);
  const visibleRemoteUploads = snapshot?.uploads.filter((upload) => !tasks.some((task) => task.uploadId === upload.id)) ?? [];
  const breadcrumbs = useMemo(() => snapshot?.breadcrumbs ?? [], [snapshot?.breadcrumbs]);

  if (!mounted) return <ClientLoadStatus />;

  if (!user) {
    return (
      <main className="drive-page">
        <div className="drive-topbar"><BackHome /></div>
        <section className="drive-gate">
          <HardDrive aria-hidden="true" />
          <h1>{t('CubeRoot 网盘', 'CubeRoot Drive')}</h1>
          <p>{t('登录后可使用 Pro 网盘。', 'Sign in to access Drive with Pro.')}</p>
          <button type="button" className="drive-primary" onClick={login}>{t('登录', 'Sign in')}</button>
        </section>
      </main>
    );
  }

  if (!loading && snapshot && !snapshot.allowed) {
    return (
      <main className="drive-page">
        <div className="drive-topbar"><BackHome /></div>
        <section className="drive-gate">
          <HardDrive aria-hidden="true" />
          <h1>{t('CubeRoot 网盘', 'CubeRoot Drive')}</h1>
          <p>{t('使用网盘需要有效的 CubeRoot Pro 资格。', 'CubeRoot Drive requires an active Pro subscription.')}</p>
          <AppLink href="/membership" className="drive-primary" prefetch={false}>{t('查看 Pro 方案', 'View Pro plans')}</AppLink>
        </section>
      </main>
    );
  }

  return (
    <main
      className={`drive-page${dragging ? ' is-dragging' : ''}`}
      onDragEnter={(event: DragEvent<HTMLElement>) => { event.preventDefault(); setDragging(true); }}
      onDragOver={(event: DragEvent<HTMLElement>) => event.preventDefault()}
      onDragLeave={(event: DragEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as globalThis.Node | null)) setDragging(false);
      }}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        setDragging(false);
        if (view === 'files' && event.dataTransfer.files.length) enqueueFiles(event.dataTransfer.files);
      }}
    >
      <div className="drive-topbar"><BackHome /></div>

      <header className="drive-header">
        <div>
          <div className="drive-title-line"><HardDrive aria-hidden="true" /><h1>{t('网盘', 'Drive')}</h1></div>
        </div>
        {quota && (
          <div className="drive-quota" aria-label={t('存储空间用量', 'Storage usage')}>
            <div><span>{formatBytes(occupied)} / {formatBytes(quota.limitBytes)}</span><span>{quotaPercent.toFixed(1)}%</span></div>
            <div className="drive-quota-track"><span style={{ width: `${quotaPercent}%` }} /></div>
            {quota.reservedBytes > 0 && <small>{t('上传中预留', 'Reserved for uploads')} {formatBytes(quota.reservedBytes)}</small>}
          </div>
        )}
      </header>

      <nav className="drive-view-tabs" aria-label={t('网盘视图', 'Drive views')}>
        <AppLink href="/drive" className={view === 'files' ? 'is-active' : ''} prefetch={false}>{t('文件', 'Files')}</AppLink>
        <AppLink href="/drive?view=members" className={view === 'members' ? 'is-active' : ''} prefetch={false}><Users aria-hidden="true" />{t('共享', 'Shared')}</AppLink>
        {snapshot?.isSuperAdmin && <AppLink href="/drive?view=all" className={view === 'all' ? 'is-active' : ''} prefetch={false}>{t('全部文件', 'All files')}</AppLink>}
        <AppLink href="/drive?view=trash" className={view === 'trash' ? 'is-active' : ''} prefetch={false} aria-label={t('回收站', 'Trash')} title={t('回收站', 'Trash')}><Trash2 aria-hidden="true" /></AppLink>
      </nav>

      {view === 'files' && (
        <div className="drive-toolbar">
          <input ref={inputRef} className="drive-file-input" type="file" multiple onChange={onFilesSelected} />
          <button type="button" className="drive-control drive-primary" onClick={() => inputRef.current?.click()}><Upload aria-hidden="true" />{t('上传文件', 'Upload files')}</button>
          <button type="button" className="drive-control" onClick={() => setNewFolderOpen(true)}><FolderPlus aria-hidden="true" />{t('新建文件夹', 'New folder')}</button>
        </div>
      )}

      {newFolderOpen && view === 'files' && (
        <form className="drive-inline-form" onSubmit={(event) => { event.preventDefault(); void createFolder(); }}>
          <input autoComplete="off" className="drive-text-control drive-inline-control" autoFocus value={newFolderName} maxLength={255} onChange={(event) => setNewFolderName(event.target.value)} placeholder={t('文件夹名称', 'Folder name')} aria-label={t('文件夹名称', 'Folder name')} />
          <button type="submit" className="drive-control drive-primary" disabled={!newFolderName.trim()}>{t('创建', 'Create')}</button>
          <ClearButton variant="standalone" ariaLabel={t('取消新建文件夹', 'Cancel new folder')} onClick={() => { setNewFolderOpen(false); setNewFolderName(''); }} />
        </form>
      )}

      {view === 'files' && movingNode && (
        <div className="drive-inline-form">
          <span>{t(`正在移动“${movingNode.name}”：请打开目标文件夹。`, `Moving “${movingNode.name}”: open the destination folder.`)}</span>
          <button type="button" className="drive-control" disabled={moveBusy || folderId === movingNode.id || folderId === movingNode.parentId} onClick={() => void moveHere()}>{t('移动到这里', 'Move here')}</button>
          <ClearButton variant="standalone" ariaLabel={t('取消移动', 'Cancel move')} onClick={() => setMovingNode(null)} />
        </div>
      )}

      {error && <div className="drive-error" role="alert"><span>{error}</span><ClearButton variant="standalone" ariaLabel={t('关闭错误提示', 'Dismiss error')} onClick={() => setError(null)} /></div>}

      {(tasks.length > 0 || visibleRemoteUploads.length > 0) && (
        <section className="drive-uploads" aria-labelledby="drive-uploads-title">
          <div className="drive-section-title"><h2 id="drive-uploads-title">{t('上传任务', 'Uploads')}</h2><span>{tasks.length + visibleRemoteUploads.length}</span></div>
          {tasks.map((task) => {
            const displayedBytes = Math.min(task.file.size, task.offset + task.inFlightBytes);
            const progress = task.file.size ? Math.min(100, displayedBytes / task.file.size * 100) : 0;
            return (
              <div className="drive-upload-row" key={task.id}>
                <div className="drive-upload-main">
                  <strong>{task.file.name}</strong>
                  <span>
                    {formatBytes(displayedBytes)} / {formatBytes(task.file.size)}{' '}
                    {task.state === 'done' ? t('已完成', 'Complete') : `${progress.toFixed(0)}%`}
                    {task.state === 'uploading' && <> {' '}{task.speedBytesPerSecond == null ? t('测速中…', 'Measuring…') : `${formatBytes(task.speedBytesPerSecond)}/s`}</>}
                  </span>
                  <div className="drive-upload-track"><span style={{ width: `${progress}%` }} /></div>
                  {task.error && <small className="drive-danger-text">{task.error}</small>}
                </div>
                <div className="drive-upload-actions">
                  {(task.state === 'uploading' || task.state === 'queued') && <button type="button" className="drive-icon-action" onClick={() => pauseTask(task)} aria-label={t(`暂停 ${task.file.name}`, `Pause ${task.file.name}`)}><Pause aria-hidden="true" /></button>}
                  {(task.state === 'paused' || task.state === 'error') && <button type="button" className="drive-icon-action" onClick={() => resumeTask(task)} aria-label={t(`继续 ${task.file.name}`, `Resume ${task.file.name}`)}><Play aria-hidden="true" /></button>}
                  <ClearButton variant="standalone" ariaLabel={task.state === 'done' ? t('移除已完成任务', 'Dismiss completed upload') : t(`取消 ${task.file.name}`, `Cancel ${task.file.name}`)} onClick={() => void removeTask(task)} />
                </div>
              </div>
            );
          })}
          {visibleRemoteUploads.map((upload) => (
            <div className="drive-upload-row" key={upload.id}>
              <div className="drive-upload-main"><strong>{upload.name}</strong><span>{formatBytes(upload.receivedBytes)} / {formatBytes(upload.expectedBytes)}</span><div className="drive-upload-track"><span style={{ width: `${Math.min(100, upload.receivedBytes / upload.expectedBytes * 100)}%` }} /></div><small>{t('重新选择这个文件即可从当前进度继续。', 'Reselect this file to continue from the current offset.')}</small></div>
              <ClearButton variant="standalone" ariaLabel={t(`取消 ${upload.name}`, `Cancel ${upload.name}`)} onClick={() => void cancelDriveUpload(upload.id).then(load).catch(() => setError(t('取消上传失败。', 'Could not cancel the upload.')))} />
            </div>
          ))}
        </section>
      )}

      {downloadTasks.length > 0 && (
        <section className="drive-downloads" aria-labelledby="drive-downloads-title">
          <div className="drive-section-title"><h2 id="drive-downloads-title">{t('下载任务', 'Downloads')}</h2><span>{downloadTasks.length}</span></div>
          {downloadTasks.map((task) => {
            const progress = task.node.sizeBytes ? Math.min(100, task.downloadedBytes / task.node.sizeBytes * 100) : 100;
            return (
              <div className="drive-upload-row" key={task.id}>
                <div className="drive-upload-main">
                  <strong>{task.node.name}</strong>
                  <span>
                    {formatBytes(task.downloadedBytes)} / {formatBytes(task.node.sizeBytes)}{' '}
                    {task.state === 'done' ? t('已完成', 'Complete') : `${progress.toFixed(0)}%`}
                    {task.state === 'downloading' && <> {' '}{task.speedBytesPerSecond == null ? t('测速中…', 'Measuring…') : `${formatBytes(task.speedBytesPerSecond)}/s`}</>}
                  </span>
                  <div className="drive-upload-track"><span style={{ width: `${progress}%` }} /></div>
                  {task.error && <small className="drive-danger-text">{task.error}</small>}
                </div>
                <div className="drive-upload-actions">
                  {task.state === 'downloading' && <button type="button" className="drive-icon-action" onClick={() => pauseDownloadTask(task)} aria-label={t(`暂停下载 ${task.node.name}`, `Pause download of ${task.node.name}`)}><Pause aria-hidden="true" /></button>}
                  {(task.state === 'paused' || task.state === 'error') && <button type="button" className="drive-icon-action" onClick={() => resumeDownloadTask(task)} aria-label={t(`继续下载 ${task.node.name}`, `Resume download of ${task.node.name}`)}><Play aria-hidden="true" /></button>}
                  <ClearButton variant="standalone" ariaLabel={task.state === 'downloading' || task.state === 'pausing' ? t(`取消下载 ${task.node.name}`, `Cancel download of ${task.node.name}`) : t('移除下载任务', 'Dismiss download')} onClick={() => removeDownloadTask(task)} />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {view !== 'trash' && (
        <nav className="drive-breadcrumbs" aria-label={t('当前文件夹路径', 'Current folder path')}>
          <AppLink href={`/drive?view=${view}`} prefetch={false}>{view === 'all' ? t('全部文件', 'All files') : view === 'members' ? t('共享', 'Shared') : t('我的文件', 'My files')}</AppLink>
          {breadcrumbs.map((crumb) => <span key={crumb.id}><span aria-hidden="true">/</span><AppLink href={`/drive?folder=${encodeURIComponent(crumb.id)}&view=${view}`} prefetch={false}>{crumb.name}</AppLink></span>)}
        </nav>
      )}

      <section className={`drive-files${view === 'members' || view === 'all' ? ' drive-files-with-owner' : ''}`} aria-label={view === 'trash' ? t('回收站项目', 'Trash items') : t('文件和文件夹', 'Files and folders')}>
        <div className="drive-file-head">{(view === 'members' || view === 'all') && <span>{t('所有者', 'Owner')}</span>}<span>{t('名称', 'Name')}</span><span>{t('大小', 'Size')}</span><span>{t('更新时间', 'Updated')}</span><span>{t('操作', 'Actions')}</span></div>
        {loading && <div className="drive-loading"><Loader2 className="drive-spin" />{t('正在加载…', 'Loading…')}</div>}
        {!loading && snapshot?.nodes.length === 0 && <div className="drive-empty">{view === 'trash' ? t('回收站是空的。', 'Trash is empty.') : view === 'members' ? t('这里还没有共享内容。', 'No shared items here yet.') : view === 'all' ? t('这里还没有文件。', 'No files here yet.') : t('这里还没有文件。可拖入文件或点击上传。', 'No files here yet. Drop files here or use Upload.')}</div>}
        {!loading && snapshot?.nodes.map((node) => (
          <div className="drive-file-row" key={node.id}>
            {(view === 'members' || view === 'all') && <span className="drive-file-owner" title={node.ownerName ?? undefined}>{node.ownerName || '—'}</span>}
            <div className="drive-file-name"><FileKindIcon node={node} />{node.kind === 'folder' && view !== 'trash' ? <AppLink href={`/drive?folder=${encodeURIComponent(node.id)}&view=${view}`} prefetch={false}>{node.name}</AppLink> : <strong>{node.name}</strong>}</div>
            <span className="drive-file-size">{node.kind === 'file' ? formatBytes(node.sizeBytes) : '—'}</span>
            <time dateTime={node.updatedAt}>{new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(node.updatedAt))}</time>
            <div className="drive-file-actions">
              {node.canCompress && <button type="button" className="drive-icon-action" onClick={() => setCompressionNodeId(node.id)} title={t('云端压缩，可选 1080P', 'Cloud compression, with optional 1080p')} aria-label={t(`压缩视频 ${node.name}`, `Compress video ${node.name}`)}>{node.compressions?.some((job) => !['ready', 'failed'].includes(job.status)) ? <Loader2 className="drive-spin" aria-hidden="true" /> : <Shrink aria-hidden="true" />}</button>}
              {view !== 'trash' && node.kind === 'file' && isDrivePreviewableMime(node.mimeType) && <button type="button" className="drive-icon-action" onClick={() => void setPreviewId(node.id)} aria-label={t(`预览 ${node.name}`, `Preview ${node.name}`)}><Eye aria-hidden="true" /></button>}
              {!communityDisabled && view === 'files' && node.kind === 'file' && <button type="button" className="drive-icon-action" onClick={() => void openShare(node)} aria-label={node.shared ? t(`管理 ${node.name} 的公开链接`, `Manage the public link for ${node.name}`) : t(`分享 ${node.name}`, `Share ${node.name}`)}>{node.shared ? <Link2 aria-hidden="true" /> : <Share2 aria-hidden="true" />}</button>}
              {view !== 'trash' && node.kind === 'file' && <button type="button" className="drive-icon-action" onClick={() => void downloadNode(node)} aria-label={t(`下载 ${node.name}`, `Download ${node.name}`)}><Download aria-hidden="true" /></button>}
              {!communityDisabled && view === 'files' && node.kind === 'folder' && <button type="button" className="drive-icon-action" onClick={() => void openShare(node)} aria-label={t(`共享文件夹 ${node.name}`, `Share folder ${node.name}`)}>{node.memberShared ? <Users aria-hidden="true" /> : <Share2 aria-hidden="true" />}</button>}
              {view === 'files' && <button type="button" className="drive-icon-action" onClick={() => setMovingNode(node)} aria-label={t(`移动 ${node.name}`, `Move ${node.name}`)}><FolderInput aria-hidden="true" /></button>}
              {view === 'files' && <button type="button" className="drive-icon-action" onClick={() => void renameNode(node)} aria-label={t(`重命名 ${node.name}`, `Rename ${node.name}`)}><Pencil aria-hidden="true" /></button>}
              {view === 'files' && <button type="button" className="drive-icon-action drive-danger" onClick={() => void moveToTrash(node)} aria-label={t(`移入回收站 ${node.name}`, `Move ${node.name} to Trash`)}><Trash2 aria-hidden="true" /></button>}
              {view === 'trash' && <button type="button" className="drive-icon-action" onClick={() => void restoreNode(node)} aria-label={t(`恢复 ${node.name}`, `Restore ${node.name}`)}><RotateCcw aria-hidden="true" /></button>}
              {view === 'trash' && <button type="button" className="drive-icon-action drive-danger" onClick={() => void permanentlyDelete(node)} aria-label={t(`永久删除 ${node.name}`, `Permanently delete ${node.name}`)}><Trash2 aria-hidden="true" /></button>}
            </div>
          </div>
        ))}
      </section>

      {dragging && view === 'files' && <div className="drive-drop-overlay"><Upload aria-hidden="true" /><strong>{t('松开即可上传', 'Drop to upload')}</strong></div>}

      {previewId && (
        <div className="drive-preview-backdrop" {...previewBackdropProps} role="dialog" aria-modal="true" aria-label={t('文件预览', 'File preview')}>
          <div className="drive-preview">
            <div className="drive-preview-head"><strong>{preview?.node.name ?? t('正在准备预览…', 'Preparing preview…')}</strong><ClearButton variant="standalone" ariaLabel={t('关闭预览', 'Close preview')} onClick={() => void setPreviewId(null)} /></div>
            <div className="drive-preview-body">
              {!preview && <Loader2 className="drive-spin" />}
              {preview?.node.mimeType?.startsWith('image/') && <img src={preview.url} alt={preview.node.name} />}
              {preview?.node.mimeType?.startsWith('video/') && <video src={preview.url} controls autoPlay />}
              {preview?.node.mimeType?.startsWith('audio/') && <audio src={preview.url} controls autoPlay />}
              {preview && !/^(image|video|audio)\//.test(preview.node.mimeType ?? '') && <iframe src={preview.url} title={preview.node.name} sandbox="allow-same-origin" />}
            </div>
          </div>
        </div>
      )}

      {compressionNode && <DriveCompressionDialog key={compressionNode.id} node={compressionNode} onQueued={load} onClose={() => setCompressionNodeId(null)} />}

      {!communityDisabled && shareNode && (
        <DriveShareDialog
          node={shareNode}
          url={shareUrl}
          busy={shareBusy}
          onVisibilityChange={(shared) => void changeShareVisibility(shared)}
          onClose={() => { if (!shareBusy) { setShareNode(null); setShareUrl(null); } }}
        />
      )}
    </main>
  );
}

export default function DrivePage() {
  return <Suspense fallback={<ClientLoadStatus />}><DrivePageContent /></Suspense>;
}
