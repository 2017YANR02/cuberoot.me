'use client';

import { useEffect, useState } from 'react';
import { useEditor, type JSONContent } from '@tiptap/react';
import { ErrorNotice, useWorkspace } from '@app-foundation/workspace-ui';
import PageBackLink from '@/components/PageBackLink';
import { DocumentCanvas, DocumentFormattingToolbar } from '@/components/collaboration/DocumentFormattingToolbar';
import { useT } from '@/hooks/useT';
import { CONTRACT_LIST_HREF, CONTRACT_READER_PATH } from '@/lib/contract-reader-route';
import { contractExtensions } from './ContractDraftPage';
import { WorkspaceButton as Button } from './WorkspaceControls';
import { requestContract, uploadContract, asContractError, type Contract } from './contract-api';
import { readContractDocx } from './contract-docx';

export default function ContractRevisionEditor({contract}: {contract: Contract}) {
  // Pin the source version even if the list refreshes while typing.
  const [source] = useState(contract);
  const [content, setContent] = useState<JSONContent>();
  const [failed, setFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();
  const [zoom, setZoom] = useState(100);
  const {navigate} = useWorkspace();
  const t = useT();
  const editor = useEditor({
    extensions: contractExtensions, content, immediatelyRender: false,
    shouldRerenderOnTransaction: true, enableContentCheck: true,
    onContentError: () => setFailed(true),
    onUpdate: () => setDirty(true),
    editorProps: {attributes: {role:'textbox', 'aria-multiline':'true', 'aria-label':t('合同正文','Contract body')}},
  }, [content]);

  useEffect(() => {
    const abort = new AbortController();
    void (async () => {
      try {
        const response = await requestContract(`contract-file?id=${encodeURIComponent(source.id)}&version=${source.version}`, {signal:abort.signal});
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!abort.signal.aborted) setContent(readContractDocx(bytes));
      } catch (failure) {
        if (!abort.signal.aborted) {
          if (failure instanceof Error && 'status' in failure) setError(asContractError(failure));
          else setFailed(true);
        }
      }
    })();
    return () => abort.abort();
  }, [source]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    if (!editor || !content || !dirty || busy || failed || editor.isEmpty) return;
    setBusy(true);
    setError(undefined);
    editor.setEditable(false, false);
    try {
      const {buildDocumentDocx, documentExportText} = await import('@/lib/document-export');
      const snapshot = editor.getJSON();
      const file = await buildDocumentDocx(source.title, snapshot);
      if (file.size > 5 * 1024 * 1024) throw new Error(t('合同文件超过 5 MB', 'Contract exceeds 5 MB'));
      const bytes = new Uint8Array(await file.arrayBuffer());
      try {
        const reopened = readContractDocx(bytes);
        if (documentExportText(reopened) !== documentExportText(snapshot)) throw new Error('Text mismatch');
      } catch {
        throw new Error(t('新版无法完整还原正文，请简化格式后重试。', 'The revised file could not preserve the text. Simplify the formatting and retry.'));
      }
      await uploadContract(source, new File([file], source.filename, {type:file.type}));
      setDirty(false);
      navigate(`${CONTRACT_READER_PATH}?id=${encodeURIComponent(source.id)}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure : asContractError(failure));
      editor.setEditable(true, false);
      setBusy(false);
    }
  }

  return <main className="staff-workspace doc-workspace contract-draft-page">
    <div className="contract-draft-chrome">
      <header className="doc-topbar">
        <PageBackLink fallback={CONTRACT_LIST_HREF} className="doc-back" onClick={event => {
          if (busy || (dirty && !window.confirm(t('放弃未保存的更改？','Discard unsaved changes?')))) event.preventDefault();
        }} />
        <h1>{source.title}</h1>
        <span className="contract-draft-employee">{source.name} V{source.version}</span>
        <div className="contract-draft-actions">
          <Button action="save" iconOnly={false} disabled={!content || !dirty || busy || failed || !editor || editor.isEmpty} onClick={save}>
            {busy ? t('正在保存…','Saving…') : t('保存为新版本','Save as new version')}
          </Button>
        </div>
      </header>
      {content && editor && !failed && <DocumentFormattingToolbar editor={editor} canEdit={!busy} zoom={zoom} onZoomChange={setZoom} />}
      <div className="contract-draft-feedback">
        <ErrorNotice error={error} />
        {failed ? <p role="alert">{t('无法完整读取这份 Word 合同，请返回列表上传新版本。','This Word contract cannot be fully imported. Upload a revision from the list.')}</p>
          : content ? t('保存后员工可查看新版，历史版本保留。修改正文不会同步调整工资设置。','Employees can view the new version. Previous versions are kept. Payroll settings stay unchanged.')
          : !error && <p role="status">{t('正在读取正文…','Loading contract…')}</p>}
      </div>
    </div>
    {content && editor && !failed && <DocumentCanvas editor={editor} zoom={zoom} />}
  </main>;
}
