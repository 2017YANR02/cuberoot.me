'use client';

import { togglePageFullscreen } from '@/lib/page-fullscreen';
import { userErrorMessage } from '@/lib/user-error';
import { copyClipboardText } from '@/lib/clipboard';
import PageBackLink from '@/components/PageBackLink';
import { restrictDocumentOutput } from '@/lib/document-output';
import { getWebAccessToken } from '@/lib/web-session';
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { Download, FileDown, Share2 } from '@app-foundation/icons/lucide';
import { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';
import { CollaborativeComments } from '@/components/collaboration/CollaborativeComments';
import AppLink from '@/components/AppLink';
import { CollaborativeAccessState, type CollaborativeLoadState } from '@/components/collaboration/CollaborativeAccessState';
import { CollaborativeSharePanel } from '@/components/collaboration/CollaborativeSharePanel';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
import WcaAuth from '@/components/WcaAuth';
import { T, tr, useLang } from '@/i18n/tr';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { websocketApiUrl } from '@/lib/api-base';
import { getAuthUser, getSessionToken, getWcaToken, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { normalizeDocumentId, DocumentApiError, fetchDocument, updateDocumentTitle, type DocumentDetails } from '@/lib/document-api';
import { buildSpreadsheetPdf, exportSpreadsheetCsv, exportSpreadsheetPdf, exportSpreadsheetXlsx } from '@/lib/spreadsheet-export';
import { snapshot, SpreadsheetGrid, type SheetMap } from '@app-foundation/collaborative-documents/spreadsheet-grid';
import { repairSpreadsheetSheets } from '@/lib/spreadsheet-yjs';
import './spreadsheet.css';
type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';
type EditorSession = { ydoc: Y.Doc; provider: HocuspocusProvider; undo: Y.UndoManager };
export default function SpreadsheetEditorPage() {
  const [rawId] = useQueryState('id', parseAsString.withDefault(''));
  const id = normalizeDocumentId(rawId);
  const viewer = useOwnerKey();
  return <Editor key={JSON.stringify([id, viewer])} id={id} />;
}

function Editor({ id }: { id: string }) {
  const lang = useLang();
  const user = useAuthUser();
  const [details, setDetails] = useState<DocumentDetails | null>(null);
  const [loadState, setLoadState] = useState<CollaborativeLoadState>({ status: 'loading' });
  const communityDisabled = useInstalledCommunityDisabled();
  const publicSheetReadOnly = communityDisabled && details?.sharing?.access === 'anyone';
  const [session, setSession] = useState<EditorSession | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [peopleOnline, setPeopleOnline] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [activeSheetId, setActiveSheetId] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [formulaError, setFormulaError] = useState('');
  const detailsRef = useRef<DocumentDetails | null>(null);
  detailsRef.current = details;
  const returnPath = `${lang === 'zh' ? '/zh' : ''}/sheets/edit${id ? `?id=${encodeURIComponent(id)}` : ''}`;
  const loadRevision = useRef(0);
  const load = useCallback(async () => {
    if (!id) {
      setDetails(null);
      setError('');
      setLoadState({ status: 'missing-id' });
      return;
    }
    const revision = ++loadRevision.current;
    if (!detailsRef.current) setLoadState({ status: 'loading' });
    try {
      const next = await fetchDocument(id);
      if (revision !== loadRevision.current) return;
      if (next.document.kind !== 'spreadsheet') {
        setDetails(null);
        setError('');
        setLoadState({ status: 'wrong-kind', actualKind: next.document.kind });
        return;
      }
      setDetails(next); setTitle(next.document.title); setError('');
    } catch (cause) {
      if (revision !== loadRevision.current) return;
      setDetails(null);
      setError('');
      if (cause instanceof DocumentApiError && (cause.status === 401 || cause.status === 403 || cause.status === 404)) {
        setLoadState(getAuthUser() ? { status: 'no-access' } : { status: 'auth-needed' });
      } else {
        setLoadState({ status: 'error', message: cause instanceof Error ? cause.message : '' });
      }
    }
  }, [id, user]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!id || !details) return;
    let disposed = false;
    setStatus('connecting');
    const sessionToken = getSessionToken() || getWcaToken();
    const ydoc = new Y.Doc();
    const provider = new HocuspocusProvider({
      url: websocketApiUrl('/v1/documents/realtime'), name: `document.${id}`, document: ydoc, token: () => getWebAccessToken(sessionToken),
      onStatus: ({ status: next }) => { setStatus(next); if (!disposed && next === 'disconnected') void load(); },
      onSynced: ({ state }) => {
        if (state && !(installedCommunityDisabled() && details.sharing?.access === 'anyone')
          && (details.document.role === 'owner' || details.document.role === 'editor')) repairSpreadsheetSheets(ydoc);
      },
      onAuthenticationFailed: ({ reason }) => setError(reason || tr({ zh: '表格认证失败', en: 'Spreadsheet authentication failed' })),
      onAwarenessChange: ({ states }) => setPeopleOnline(states.map((state) => typeof state.user === 'object' && state.user && typeof state.user.name === 'string' ? state.user.name : '').filter((name, index, all) => name && all.indexOf(name) === index)),
    });
    const undo = new Y.UndoManager(ydoc.getArray('sheets'));
    setSession({ ydoc, provider, undo });
    return () => { disposed = true; undo.destroy(); provider.destroy(); ydoc.destroy(); setSession(null); setPeopleOnline([]); };
  }, [details?.document.role, details?.sharing?.access, id, user]);
  useEffect(() => restrictDocumentOutput('.sheet-workspace', details?.canExport === false), [details?.canExport]);
  const saveTitle = async () => {
    if (installedCommunityDisabled() && details?.sharing?.access === 'anyone') return;
    const cleaned = title.trim(); if (details?.document.role !== 'owner' || !cleaned || cleaned === details.document.title) { if (!cleaned && details) setTitle(details.document.title); return; }
    try { await updateDocumentTitle(details.document.id, cleaned); setDetails(current => current && { ...current, document: { ...current.document, title: cleaned } }); }
    catch (cause) { setError((cause as Error).message); }
  };
  const exportFile = async (format: 'xlsx' | 'csv' | 'pdf') => {
    if (!session || details?.canExport === false) return;
    setExporting(true); setError(''); setExportOpen(false);
    try {
      const sheets = session.ydoc.getArray<SheetMap>('sheets').toArray().map(snapshot);
      const active = sheets.find((sheet) => sheet.id === activeSheetId) || sheets[0];
      if (format === 'xlsx') await exportSpreadsheetXlsx(title, sheets);
      else if (format === 'csv') await exportSpreadsheetCsv(title, active, sheets);
      else await exportSpreadsheetPdf(title, active, sheets);
    } catch (cause) { setError(userErrorMessage(cause, { zh: '导出失败，请重试。', en: 'Export failed. Please try again.' })); }
    finally { setExporting(false); }
  };
  const printFile = async () => {
    if (!session || details?.canExport === false) return;
    const preview = window.open('', '_blank');
    setExporting(true); setError('');
    try {
      const sheets = session.ydoc.getArray<SheetMap>('sheets').toArray().map(snapshot);
      const active = sheets.find((sheet) => sheet.id === activeSheetId) || sheets[0];
      const blob = await buildSpreadsheetPdf(title, active, sheets);
      const url = URL.createObjectURL(blob);
      if (preview) preview.location.href = url;
      else {
        const link = document.createElement('a'); link.href = url; link.download = `${title || 'spreadsheet'}.pdf`; link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (cause) {
      preview?.close();
      setError(userErrorMessage(cause, { zh: '打印预览失败，请重试。', en: 'Print preview failed. Please try again.' }));
    } finally { setExporting(false); }
  };
  return <main className={`sheet-workspace${details ? '' : ' is-gate'}`}>
    <header className="sheet-topbar">
      <PageBackLink fallback="/docs" prefetch={false} className="sheet-back" />
      {details && <>
        <input autoComplete="off" className="sheet-title-input" value={title} readOnly={publicSheetReadOnly || details.document.role !== 'owner'} onChange={(event) => setTitle(event.target.value)} onBlur={() => void saveTitle()} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} aria-label={tr({ zh: '表格标题', en: 'Spreadsheet title' })} />
        <div className={`sheet-sync is-${status}`}><span />{status === 'connected' ? <T zh="已同步" en="Synced" /> : status === 'connecting' ? <T zh="连接中" en="Connecting" /> : <T zh="离线，等待重连" en="Offline, retrying" />}</div>
        {status === 'connected' && peopleOnline.length > 0 && <span className="sheet-presence" title={peopleOnline.join(', ')}>{peopleOnline.length}<T zh=" 人在线" en=" online" /></span>}
      </>}
      <div className="sheet-topbar-actions">
        {details && <div className="sheet-export-wrap"><button type="button" className="sheet-action" onClick={() => setExportOpen((open) => !open)} disabled={exporting || details.canExport === false}><Download size={16} /><T zh="导出" en="Export" /></button>{exportOpen && <div className="sheet-export-menu"><button type="button" className="sheet-export-option" onClick={() => void exportFile('xlsx')}><Download size={15} />Excel (.xlsx)</button><button type="button" className="sheet-export-option" onClick={() => void exportFile('csv')}><Download size={15} />CSV</button><button type="button" className="sheet-export-option" onClick={() => void exportFile('pdf')}><FileDown size={15} />PDF</button></div>}</div>}
        {details?.canManage && <button type="button" className="sheet-action" onClick={() => setShareOpen(true)}><Share2 size={16} /><T zh="共享" en="Share" /></button>}
        <WcaAuth returnTo={returnPath} />
      </div>
    </header>
    {details ? <>
      {(error || formulaError) && <p className="sheet-page-error" role="alert">{error || formulaError}</p>}
      {session
        ? <>
            <SpreadsheetGrid host={{ user, tr, copyClipboardText, togglePageFullscreen, usePanelClamp,
              listLink: (path, children) => <AppLink href={path} prefetch={false} className="sheet-menu-item">{children}</AppLink> }} session={session} readOnly={publicSheetReadOnly || (details.document.role !== 'owner' && details.document.role !== 'editor')} canExport={details.canExport !== false} activeSheetId={activeSheetId} onActiveSheet={setActiveSheetId} onError={setError} onFormulaError={setFormulaError} onExport={(format) => { void exportFile(format); }} onPrint={() => { void printFile(); }} />
            <section className="sheet-comments" aria-label={tr({ zh: '表格批注', en: 'Spreadsheet comments' })}><CollaborativeComments ydoc={session.ydoc} canComment={!publicSheetReadOnly && details.document.role !== 'viewer'} /></section>
          </>
        : <CollaborativeAccessState kind="spreadsheet" id={id} returnPath={returnPath} state={{ status: 'loading' }} />}
      {shareOpen && details.canManage && <CollaborativeSharePanel id={id} kind="spreadsheet" details={details} reload={load} close={() => setShareOpen(false)} />}
    </> : (
      <CollaborativeAccessState
        kind="spreadsheet"
        id={id}
        returnPath={returnPath}
        state={loadState}
        accountLabel={user?.name || user?.wcaId || undefined}
        onRetry={() => void load()}
      />
    )}
  </main>;
}
