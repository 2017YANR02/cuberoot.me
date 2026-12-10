'use client';

import { AlertTriangle, ArrowUpRight, FileText, LockKeyhole, LogIn, RefreshCw, Sheet } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { nextQuery } from '@/lib/auth-store';
import type { DocumentKind } from '@/lib/document-api';
import './collaborative-access-state.css';

export type CollaborativeLoadState =
  | { status: 'loading' }
  | { status: 'missing-id' }
  | { status: 'auth-needed' }
  | { status: 'no-access' }
  | { status: 'wrong-kind'; actualKind: DocumentKind }
  | { status: 'error'; message: string };

export function CollaborativeAccessState({
  kind,
  id,
  returnPath,
  state,
  accountLabel,
  onRetry,
}: {
  kind: DocumentKind;
  id: string;
  returnPath: string;
  state: CollaborativeLoadState;
  accountLabel?: string;
  onRetry?: () => void;
}) {
  const t = useT();
  const isSheet = kind === 'spreadsheet';

  if (state.status === 'loading') {
    return (
      <section className="collab-state collab-state-loading" aria-live="polite">
        <LoadingIndicator>
          {isSheet ? t('正在加载表格…', 'Loading spreadsheet…') : t('正在加载文档…', 'Loading document…')}
        </LoadingIndicator>
      </section>
    );
  }

  if (state.status === 'auth-needed') {
    const loginHref = `/account${nextQuery(returnPath)}`;
    return (
      <section className="collab-state" role="status">
        <span className="collab-state-icon" aria-hidden="true">
          <LockKeyhole size={24} />
        </span>
        <h1>{isSheet ? t('登录后打开表格', 'Sign in to open this spreadsheet') : t('登录后打开文档', 'Sign in to open this document')}</h1>
        <p>
          {isSheet
            ? t('这份表格仅对有权限的成员开放。登录你的 CubeRoot 账号后，会自动返回当前页面。', 'This spreadsheet is shared with authorized people. Sign in to your CubeRoot account and you’ll return here automatically.')
            : t('这份文档仅对有权限的成员开放。登录你的 CubeRoot 账号后，会自动返回当前页面。', 'This document is shared with authorized people. Sign in to your CubeRoot account and you’ll return here automatically.')}
        </p>
        <div className="collab-state-actions">
          <AppLink href={loginHref} prefetch={false} className="collab-state-primary">
            <LogIn size={16} aria-hidden="true" />
            <span>{t('登录并打开', 'Sign in to open')}</span>
          </AppLink>
          <AppLink href="/docs" prefetch={false} className="collab-state-secondary">
            {t('文档列表', 'Documents')}
          </AppLink>
        </div>
      </section>
    );
  }

  if (state.status === 'no-access') {
    const switchAccountHref = `/account?view=signin&next=${encodeURIComponent(returnPath)}`;
    return (
      <section className="collab-state" role="status">
        <span className="collab-state-icon" aria-hidden="true">
          <LockKeyhole size={24} />
        </span>
        <h1>{isSheet ? t('无法打开此表格', 'Can’t open this spreadsheet') : t('无法打开此文档', 'Can’t open this document')}</h1>
        <p>
          {accountLabel
            ? (isSheet
              ? t(`当前账号（${accountLabel}）没有访问权限，或表格不存在。请确认链接是否正确，或联系所有者共享给你。`, `Your account (${accountLabel}) doesn’t have access, or this spreadsheet doesn’t exist. Check the link or ask the owner to share it with you.`)
              : t(`当前账号（${accountLabel}）没有访问权限，或文档不存在。请确认链接是否正确，或联系所有者共享给你。`, `Your account (${accountLabel}) doesn’t have access, or this document doesn’t exist. Check the link or ask the owner to share it with you.`))
            : (isSheet
              ? t('当前账号没有访问权限，或表格不存在。请确认链接是否正确，或联系所有者共享给你。', 'Your account doesn’t have access, or this spreadsheet doesn’t exist. Check the link or ask the owner to share it with you.')
              : t('当前账号没有访问权限，或文档不存在。请确认链接是否正确，或联系所有者共享给你。', 'Your account doesn’t have access, or this document doesn’t exist. Check the link or ask the owner to share it with you.'))}
        </p>
        <div className="collab-state-actions">
          {onRetry && (
            <button type="button" className="collab-state-primary" onClick={onRetry}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>{t('重新检查', 'Try again')}</span>
            </button>
          )}
          <AppLink href="/docs" prefetch={false} className="collab-state-secondary">
            {t('返回文档列表', 'All documents')}
          </AppLink>
        </div>
        <AppLink href={switchAccountHref} prefetch={false} className="collab-state-link">
          {t('切换其他账号', 'Switch account')}
        </AppLink>
      </section>
    );
  }

  if (state.status === 'wrong-kind') {
    const targetIsSheet = state.actualKind === 'spreadsheet';
    const targetHref = `/${targetIsSheet ? 'sheets' : 'docs'}/edit?id=${encodeURIComponent(id)}`;
    return (
      <section className="collab-state" role="status">
        <span className="collab-state-icon" aria-hidden="true">
          {targetIsSheet ? <Sheet size={24} /> : <FileText size={24} />}
        </span>
        <h1>{targetIsSheet ? t('这是一份协作表格', 'This is a spreadsheet') : t('这是一份协作文档', 'This is a document')}</h1>
        <p>
          {targetIsSheet
            ? t('该链接指向一份表格，请使用表格编辑器打开。', 'This link points to a spreadsheet. Open it in the spreadsheet editor instead.')
            : t('该链接指向一份文档，请使用文档编辑器打开。', 'This link points to a document. Open it in the document editor instead.')}
        </p>
        <div className="collab-state-actions">
          <AppLink href={targetHref} prefetch={false} className="collab-state-primary">
            <span>{targetIsSheet ? t('在表格编辑器中打开', 'Open in Sheets') : t('在文档编辑器中打开', 'Open in Docs')}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </AppLink>
          <AppLink href="/docs" prefetch={false} className="collab-state-secondary">
            {t('文档列表', 'Documents')}
          </AppLink>
        </div>
      </section>
    );
  }

  if (state.status === 'missing-id') {
    return (
      <section className="collab-state" role="status">
        <span className="collab-state-icon" aria-hidden="true">
          {isSheet ? <Sheet size={24} /> : <FileText size={24} />}
        </span>
        <h1>{isSheet ? t('缺少表格链接参数', 'Missing spreadsheet link') : t('缺少文档链接参数', 'Missing document link')}</h1>
        <p>
          {isSheet
            ? t('当前地址不包含表格 ID，请从文档列表选择要打开的表格。', 'This URL does not include a spreadsheet ID. Choose a file from your document list.')
            : t('当前地址不包含文档 ID，请从文档列表选择要打开的文档。', 'This URL does not include a document ID. Choose a file from your document list.')}
        </p>
        <div className="collab-state-actions">
          <AppLink href="/docs" prefetch={false} className="collab-state-primary">
            {t('前往文档列表', 'Open documents')}
          </AppLink>
        </div>
      </section>
    );
  }

  return (
    <section className="collab-state" role="alert">
      <span className="collab-state-icon is-error" aria-hidden="true">
        <AlertTriangle size={24} />
      </span>
      <h1>{isSheet ? t('表格加载失败', 'Couldn’t load spreadsheet') : t('文档加载失败', 'Couldn’t load document')}</h1>
      <p>{state.message || t('网络或服务暂不可用，请稍后重试。', 'The service is temporarily unavailable. Please try again.')}</p>
      <div className="collab-state-actions">
        {onRetry && (
          <button type="button" className="collab-state-primary" onClick={onRetry}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>{t('重试', 'Retry')}</span>
          </button>
        )}
        <AppLink href="/docs" prefetch={false} className="collab-state-secondary">
          {t('返回文档列表', 'All documents')}
        </AppLink>
      </div>
    </section>
  );
}
