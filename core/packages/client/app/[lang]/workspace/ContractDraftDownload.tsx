'use client';
import type { EmployeeProfile } from '@cuberoot/shared/workspace-contracts';

import { useState } from 'react';
import type { JSONContent } from '@tiptap/react';
import { useT } from '@/hooks/useT';
import { extractChineseName } from '@/lib/cuber-name-display';
import { prepareInternshipDraft } from './contract-template-fields';
import { WorkspaceButton as Button } from './WorkspaceControls';

export type Draft = { id: string; userId: number; title: string; version: number; content: JSONContent; profile?: EmployeeProfile | null };
type Snapshot = Pick<Draft, 'title' | 'content'>;

export function draftEditorContent(draft: Draft, name = '') {
  if (draft.version !== 1) return draft.content;
  return prepareInternshipDraft(draft.content, extractChineseName(name) ?? name, draft.title, draft.profile);
}

export default function ContractDraftDownload({snapshot, disabled}: {
  snapshot: () => Snapshot | Promise<Snapshot>;
  disabled?: boolean;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const {title, content} = await snapshot();
      const {exportDocumentDocx} = await import('@/lib/document-export');
      await exportDocumentDocx(title.trim(), content);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Button action="download" variant="secondary" disabled={disabled || busy} onClick={() => void download()}>
      {busy ? t('正在导出…', 'Exporting…') : t('下载 DOCX', 'Download DOCX')}
    </Button>
    {failed && <span role="alert">{t('下载失败，请重试', 'Download failed. Try again.')}</span>}
  </>;
}
