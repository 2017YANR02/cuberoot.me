'use client';

import PageBackLink from '@/components/PageBackLink';
import { restrictDocumentOutput } from '@/lib/document-output';
import { getWebAccessToken } from '@/lib/web-session';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { Share2 } from '@app-foundation/icons/lucide';
import { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';
import { CollaborativeAccessState, type CollaborativeLoadState } from '@/components/collaboration/CollaborativeAccessState';
import { CollaborativeSharePanel } from '@/components/collaboration/CollaborativeSharePanel';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
import WcaAuth from '@/components/WcaAuth';
import { T, tr, useLang } from '@/i18n/tr';
import { websocketApiUrl } from '@/lib/api-base';
import { getAuthUser, getSessionToken, getWcaToken, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { normalizeDocumentId, DocumentApiError, fetchDocument, markDocumentSeen, updateDocumentSubscription, updateDocumentTitle, type DocumentDetails } from '@/lib/document-api';
import { CollaborativeDocumentEditor, type DocumentEditorSession } from './CollaborativeDocumentEditor';
import './editor.css';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';
type EditorSession = DocumentEditorSession;

function websocketUrl(): string {
  return websocketApiUrl('/v1/documents/realtime');
}

export default function DocumentEditorPage() {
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
  const publicDocumentReadOnly = communityDisabled && details?.sharing?.access === 'anyone';
  const [session, setSession] = useState<EditorSession | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [peopleOnline, setPeopleOnline] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const [error, setError] = useState('');
  const detailsRef = useRef<DocumentDetails | null>(null);
  detailsRef.current = details;

  const returnPath = `${lang === 'zh' ? '/zh' : ''}/docs/edit${id ? `?id=${encodeURIComponent(id)}` : ''}`;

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
      if (next.document.kind !== 'document') {
        setDetails(null);
        setError('');
        setLoadState({ status: 'wrong-kind', actualKind: next.document.kind });
        return;
      }
      setDetails(next); setTitle(next.document.title); setError('');
    }
    catch (cause) {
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
      url: websocketUrl(), name: `document.${id}`, document: ydoc,
      token: () => getWebAccessToken(sessionToken),
      onStatus: ({ status: nextStatus }) => { setStatus(nextStatus); if (!disposed && nextStatus === 'disconnected') void load(); },
      onAuthenticationFailed: ({ reason }) => setError(reason || tr({ zh: '文档认证失败', en: 'Document authentication failed' })),
      onAwarenessChange: ({ states }) => {
        const names = states.map((state) => typeof state.user === 'object' && state.user && typeof state.user.name === 'string' ? state.user.name : '')
          .filter((name, index, all) => name && all.indexOf(name) === index);
        setPeopleOnline(names);
      },
    });
    setSession({ ydoc, provider });
    if (user) void markDocumentSeen(id).catch(() => undefined);
    return () => { disposed = true; provider.destroy(); ydoc.destroy(); setSession(null); setPeopleOnline([]); };
  }, [id, details?.document.role, user]);

  useEffect(() => restrictDocumentOutput('.doc-workspace', details?.canExport === false), [details?.canExport]);
  const saveTitle = async () => {
    if (installedCommunityDisabled() && details?.sharing?.access === 'anyone') return;
    const cleaned = title.trim();
    if (details?.document.role !== 'owner' || !cleaned || cleaned === details.document.title) {
      if (!cleaned && details) setTitle(details.document.title);
      return;
    }
    try { await updateDocumentTitle(details.document.id, cleaned); setDetails(current => current && { ...current, document: { ...current.document, title: cleaned } }); }
    catch (cause) { setError((cause as Error).message); }
  };

  const changeSubscription = async (subscribed: boolean) => {
    if (!details) return;
    try {
      const next = await updateDocumentSubscription(details.document.id, subscribed);
      setDetails(current => current && { ...current, subscription: next });
      setError('');
    } catch (cause) {
      setError((cause as Error).message);
    }
  };

  return (
    <main className={`doc-workspace${details ? '' : ' is-gate'}`}>
      <header className="doc-topbar">
        <PageBackLink fallback="/docs" prefetch={false} className="doc-back" />
        {details && <>
          <input autoComplete="off" className="doc-title-input" value={title} readOnly={publicDocumentReadOnly || details.document.role !== 'owner'} onChange={(event) => setTitle(event.target.value)}
            onBlur={() => void saveTitle()} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
            aria-label={tr({ zh: '文档标题', en: 'Document title' })} />
          <div className={`doc-sync is-${status}`}><span aria-hidden="true" />
            {status === 'connected' ? <T zh="已同步" en="Synced" /> : status === 'connecting' ? <T zh="连接中" en="Connecting" /> : <T zh="离线，等待重连" en="Offline, retrying" />}
          </div>
          {status === 'connected' && peopleOnline.length > 0 && <span className="doc-presence" title={peopleOnline.join(', ')}>{peopleOnline.length}<T zh=" 人在线" en=" online" /></span>}
        </>}
        <div className="doc-topbar-actions">
          {details?.canManage && <button type="button" className="docs-button" aria-label={tr({ zh: '共享', en: 'Share' })} onClick={() => setShareOpen(true)}><Share2 size={16} /><span><T zh="共享" en="Share" /></span></button>}
          <WcaAuth returnTo={returnPath} />
        </div>
      </header>
      {details ? <>
        {error && <p className="doc-page-error" role="alert">{error}</p>}
        {session
          ? <CollaborativeDocumentEditor session={session}
              details={publicDocumentReadOnly ? { ...details, document: { ...details.document, role: 'viewer' } } : details} title={title} onError={setError}
              onShare={() => setShareOpen(true)} onSubscriptionChange={changeSubscription} />
          : <CollaborativeAccessState kind="document" id={id} returnPath={returnPath} state={{ status: 'loading' }} />}
        {shareOpen && details.canManage && <CollaborativeSharePanel id={id} kind="document" details={details} reload={load} close={() => setShareOpen(false)} />}
      </> : (
        <CollaborativeAccessState
          kind="document"
          id={id}
          returnPath={returnPath}
          state={loadState}
          accountLabel={user?.name || user?.wcaId || undefined}
          onRetry={() => void load()}
        />
      )}
    </main>
  );
}
