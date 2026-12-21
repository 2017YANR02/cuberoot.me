'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import MoreToggle from '@/components/MoreToggle';
import { useCallback, useContext, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import { hasTeachingPermission, type TeachingOrganizationRole } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import {
  createTeachingStudentPackage,
  getTeachingStudent,
  listTeachingPackageProducts,
  listTeachingStudentPackageLedger,
  listTeachingStudentPackages,
  refundTeachingStudentPackage,
  reverseTeachingCreditLedgerEntry,
  type TeachingPackageProduct,
  type TeachingStudent,
  type TeachingStudentPackage,
} from '@/lib/teaching-saas-api';
import { CalendarDays, Package, UserRound } from '@app-foundation/icons/lucide';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import '../../../../_components/org-creation.css';
import OrgWorkspace from '../../../../_components/OrgWorkspace';
import {
  creditLedgerEntryLabel,
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
} from '../../../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;
const PRODUCT_OPTION_LIMIT = 100;

export default function OrganizationStudentPackagesPage() {
  const t = useT();
  const params = useParams<{ orgSlug: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => hasTeachingPermission(organization.role, 'package:read')
        ? <StudentPackagesContent key={`${organization.id}:${organization.status}:${organization.role}:${params.studentId}`}
            orgSlug={params.orgSlug} studentId={params.studentId} page={page} role={organization.role}
            readOnly={organization.status !== 'active'} />
        : <MutationMessage error message={t('你没有查看课包的权限。', 'You do not have permission to view these packages.')} />}
    </OrgWorkspace>
  );
}

function StudentPackagesContent({ orgSlug, studentId, page, role, readOnly }: {
  orgSlug: string; studentId: string; page: number; role: TeachingOrganizationRole; readOnly: boolean;
}) {
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  const loader = useCallback(() => listTeachingStudentPackages(orgSlug, studentId, page, PAGE_SIZE), [orgSlug, studentId, page]);
  const packages = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const [student, setStudent] = useState<TeachingStudent | null>(null);
  const [products, setProducts] = useState<TeachingPackageProduct[]>([]);
  const [productTotal, setProductTotal] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  // Finance can reconcile a package without reading the student's profile.
  // Issuance still needs an active student confirmed by the profile endpoint.
  const canReadStudent = hasTeachingPermission(role, 'student:read');
  const canManage = !readOnly && canReadStudent && hasTeachingPermission(role, 'package:manage');
  const canManageFinance = !readOnly && hasTeachingPermission(role, 'finance:manage');

  useEffect(() => {
    if (!canReadStudent) return;
    let cancelled = false;
    void getTeachingStudent(orgSlug, studentId).then((value) => {
      if (!cancelled) setStudent(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setLoadError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [canReadStudent, orgSlug, studentId, t]);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    void listTeachingPackageProducts(orgSlug, 1, PRODUCT_OPTION_LIMIT).then((result) => {
      if (!cancelled) { setProducts(result.items); setProductTotal(result.total); }
    }).catch((reason: unknown) => {
      if (!cancelled) setLoadError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [canManage, orgSlug, t]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const sourceSystem = String(data.get('sourceSystem') ?? '').trim() || null;
    const sourceRef = String(data.get('sourceRef') ?? '').trim() || null;
    const sourceLineRef = String(data.get('sourceLineRef') ?? '').trim() || null;
    const validFromLocal = String(data.get('validFrom') ?? '').trim();
    const acquisitionTypeValue = String(data.get('acquisitionType') ?? '');
    const acquisitionType = acquisitionTypeValue === 'purchase' || acquisitionTypeValue === 'migration'
      ? acquisitionTypeValue
      : 'grant';
    if ((sourceSystem === null) !== (sourceRef === null)) {
      setMutationError(t('外部平台和单据编号必须同时填写。', 'External platform and reference number must be provided together.'));
      return;
    }
    if (sourceLineRef && !sourceSystem) {
      setMutationError(t('填写明细编号前，请先填写外部平台和单据编号。', 'Enter the external platform and reference number before adding a line number.'));
      return;
    }
    const validFrom = validFromLocal ? new Date(validFromLocal) : null;
    if (validFrom && Number.isNaN(validFrom.getTime())) {
      setMutationError(t('生效时间无效。', 'Valid-from time is invalid.'));
      return;
    }
    setSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingStudentPackage(orgSlug, studentId, {
        productId: String(data.get('productId') ?? ''),
        acquisitionType,
        ...(validFrom ? { validFrom: validFrom.toISOString() } : {}),
        sourceSystem,
        sourceRef,
        sourceLineRef,
      }, operationKey.get());
      form.reset();
      operationKey.reset();
      packages.reload();
      setMessage(t('课包已发放。', 'Package issued.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) return <MutationMessage message={loadError} error />;
  if (canReadStudent && !student) return <ClientLoadStatus label={{ zh: '正在加载学员…', en: 'Loading student…' }} />;

  const heading = student ? t(`${student.displayName}的课包`, `${student.displayName}'s packages`) : t('学员课包', 'Student packages');
  const profileLink = canReadStudent && <AppLink href={`/org/${orgSlug}/students/${studentId}`} prefetch={false}
    className={platform ? 'btn-secondary' : undefined}>
    {platform && <UserRound size={16} aria-hidden />}{t('查看学员资料', 'View student profile')}
  </AppLink>;
  const sourceFields = <>
    <label>{platform ? t('外部平台', 'External platform') : t('外部平台（可选）', 'External platform (optional)')}<input autoComplete="off" className="org-form-control" name="sourceSystem" maxLength={80} /></label>
    <label>{platform ? t('单据编号', 'Reference number') : t('单据编号（与外部平台成对）', 'Reference number (with external platform)')}<input autoComplete="off" className="org-form-control" name="sourceRef" maxLength={160} /></label>
    <label className="org-field-wide">{t('明细编号（可选）', 'Line number (optional)')}<input autoComplete="off" className="org-form-control" name="sourceLineRef" maxLength={160} /></label>
  </>;

  return (
    <>
      {platform ? <header className="org-list-heading org-credit-heading">
        <h1 className="org-section-title">{heading}</h1>
        {profileLink}
      </header> : <>
        <h2>{heading}</h2>
        <p className="org-lead">{t('打开课包明细，查看每次增加或扣除的课时。', 'Open package details to see credits added or used.')}</p>
        {profileLink}
      </>}

      {packages.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : packages.error ? (
        <MutationMessage message={packages.error} error retry={packages.reload} />
      ) : !packages.result?.items.length ? (
        <p className={platform ? 'org-credit-empty' : 'org-empty'}>
          {platform && <Package size={20} aria-hidden />}{t('该学员还没有课包。', 'This student has no packages yet.')}
        </p>
      ) : (
        <div className="org-list">
          {packages.result.items.map((item) => (
            <StudentPackageRow
              key={item.id}
              orgSlug={orgSlug}
              item={item}
              canManageFinance={canManageFinance}
              onChanged={packages.reload}
            />
          ))}
        </div>
      )}
      {packages.result && <TeachingPagination page={packages.result.page} pageSize={packages.result.pageSize} total={packages.result.total} baseHref={`/org/${orgSlug}/students/${studentId}/packages`} />}

      {canManage && student?.status === 'active' && (
        <section className={platform ? 'org-section org-credit-issue' : 'org-section'}>
          <h2>{t('发放课包', 'Issue package')}</h2>
          <form className="org-form" onSubmit={submit} onChange={() => { operationKey.reset(); setMessage(''); }}>
            <fieldset disabled={submitting}>
              <label className="org-field-wide">{t('课包产品', 'Package product')}
                <select className="org-form-control" name="productId" required defaultValue="">
                  <option value="" disabled>{t('请选择', 'Select one')}</option>
                  {products.filter((product) => product.status === 'active').map((product) => (
                    <option value={product.id} key={product.id}>{product.name} ({product.totalCredits} {product.creditUnit === 'minute' ? t('分钟', 'minutes') : t('课时', 'lessons')})</option>
                  ))}
                </select>
              </label>
              <label>{t('发放类型', 'Acquisition type')}
                <select className="org-form-control" name="acquisitionType" defaultValue="grant">
                  <option value="grant">{t('赠送 / 管理员发放', 'Grant')}</option>
                  <option value="purchase">{t('购买登记', 'Purchase')}</option>
                  <option value="migration">{t('历史迁移', 'Migration')}</option>
                </select>
              </label>
              <label>{t('生效时间（可选）', 'Valid from (optional)')}<input className="org-form-control" name="validFrom" type="datetime-local" /></label>
              {platform ? <details className="org-field-wide org-credit-source">
                <MoreToggle as="summary">{t('外部单据（可选）', 'External reference (optional)')}</MoreToggle>
                <div className="org-credit-fields">
                  <p className="org-help org-field-wide">{t('关联外部单据时，请同时填写外部平台和单据编号。', 'Enter the platform and reference number together.')}</p>
                  {sourceFields}
                </div>
              </details> : sourceFields}
              {productTotal > products.length && <p className="org-help org-field-wide">{t('这里只显示前 100 个产品。', 'Only the first 100 products are shown.')}</p>}
              <div className="org-form-actions"><button className="org-form-button" type="submit" disabled={!products.some((product) => product.status === 'active')}>{submitting ? t('发放中…', 'Issuing…') : t('发放课包', 'Issue package')}</button></div>
            </fieldset>
            <MutationMessage message={mutationError || message} error={!!mutationError} />
          </form>
        </section>
      )}
    </>
  );
}

function StudentPackageRow({
  orgSlug,
  item,
  canManageFinance,
  onChanged,
}: {
  orgSlug: string;
  item: TeachingStudentPackage;
  canManageFinance: boolean;
  onChanged: () => void;
}) {
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [reverseTargetId, setReverseTargetId] = useState<string | null>(null);
  const [reversing, setReversing] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const refundOperationKey = useOperationKey();
  const reverseOperationKey = useOperationKey();
  const refundCreditLimit = Math.min(item.remainingCredits, 1_000_000);
  const loader = useCallback(
    () => open
      ? listTeachingStudentPackageLedger(orgSlug, item.id, page, PAGE_SIZE)
      : Promise.resolve({ items: [], total: 0, page, pageSize: PAGE_SIZE }),
    [item.id, open, orgSlug, page],
  );
  const ledger = useTeachingPage(loader);

  async function submitRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const credits = Number(data.get('credits'));
    const reason = String(data.get('reason') ?? '').trim();
    const sourceSystem = String(data.get('sourceSystem') ?? '').trim();
    const sourceRef = String(data.get('sourceRef') ?? '').trim();
    const sourceLineRef = String(data.get('sourceLineRef') ?? '').trim() || null;
    if (!Number.isSafeInteger(credits) || credits < 1 || credits > refundCreditLimit) {
      setMutationError(t('退款课时必须是正整数，且不能超过当前余额。', 'Refund credits must be a positive integer no greater than the current balance.'));
      return;
    }
    if (!reason || !sourceSystem || !sourceRef) {
      setMutationError(t('请填写退款原因、外部平台和单据编号。', 'Provide the refund reason, external platform, and reference number.'));
      return;
    }
    setRefundSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      await refundTeachingStudentPackage(orgSlug, item.id, {
        credits,
        reason,
        sourceSystem,
        sourceRef,
        sourceLineRef,
      }, refundOperationKey.get());
      form.reset();
      refundOperationKey.reset();
      setRefundOpen(false);
      setOpen(true);
      ledger.reload();
      onChanged();
      setMessage(t('已登记课时退款。', 'Credit refund recorded.'));
    } catch (reasonValue) {
      setMutationError(teachingErrorMessage(reasonValue, t));
    } finally {
      setRefundSubmitting(false);
    }
  }

  async function submitReversal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reverseTargetId) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const reason = String(data.get('reason') ?? '').trim();
    if (!reason) {
      setMutationError(t('请填写撤销原因。', 'Enter a reason for undoing this change.'));
      return;
    }
    setReversing(true);
    setMessage('');
    setMutationError('');
    try {
      await reverseTeachingCreditLedgerEntry(
        orgSlug,
        item.id,
        reverseTargetId,
        { reason },
        reverseOperationKey.get(),
      );
      reverseOperationKey.reset();
      setReverseTargetId(null);
      ledger.reload();
      onChanged();
      setMessage(t('已撤销这笔课时变动。', 'Credit change undone.'));
    } catch (reasonValue) {
      setMutationError(teachingErrorMessage(reasonValue, t));
    } finally {
      setReversing(false);
    }
  }

  return (
    <div className={platform ? 'org-row org-credit-row' : 'org-row'}>
      <div className="org-row-main">
        {platform ? <>
          <div className="org-credit-title">
            <Package size={19} aria-hidden />
            <strong>{item.productName}</strong>
            <span>{entityStatusLabel(item.status, t)}</span>
          </div>
          <div className="org-credit-details">
            <span>{t('剩余', 'Remaining')} <strong>{item.remainingCredits}</strong> / {item.entitledCredits} {item.creditUnit === 'minute'
              ? t('分钟', 'min') : t('课时', item.entitledCredits === 1 ? 'lesson' : 'lessons')}</span>
            <span><CalendarDays size={16} aria-hidden />{item.validUntil
              ? <>{t('有效至', 'Valid until')} <time dateTime={item.validUntil}>{teachingDateTime(item.validUntil).slice(0, 10)}</time></>
              : t('长期有效', 'No expiry')}</span>
          </div>
        </> : <>
          <div className="org-row-title">{item.productName}</div>
          <div className="org-row-meta">
            {t(`剩余 ${item.remainingCredits} / ${item.entitledCredits}`, `${item.remainingCredits} / ${item.entitledCredits} remaining`)} / {entityStatusLabel(item.status, t)}
            {item.validUntil ? ` / ${t('有效至', 'Valid until')} ${teachingDateTime(item.validUntil).slice(0, 10)}` : ''}
          </div>
        </>}
        <MoreToggle type="button" className="org-text-button" onClick={() => setOpen((value) => !value)} expanded={open}>
          {platform ? (open ? t('收起明细', 'Hide history') : t('查看明细', 'View history'))
            : open ? t('收起流水', 'Hide ledger') : t('查看流水', 'View ledger')}
        </MoreToggle>
        {canManageFinance && item.remainingCredits > 0 && (
          <MoreToggle
            type="button"
            className="org-text-button"
            onClick={() => { setRefundOpen((value) => !value); setMessage(''); setMutationError(''); refundOperationKey.reset(); }}
            expanded={refundOpen}
          >
            {refundOpen ? t('取消课时退款', 'Cancel credit refund') : t('登记课时退款', 'Record credit refund')}
          </MoreToggle>
        )}
        {canManageFinance && item.remainingCredits > 0 && refundOpen && (
          <form className="org-form" onSubmit={submitRefund} onChange={() => { refundOperationKey.reset(); setMessage(''); }}>
            <fieldset disabled={refundSubmitting}>
              <p className="org-help org-field-wide">{t('这里只减少课时或额度；实际退款款项在线下或外部系统处理。', 'This only reduces lesson credits; the actual refund payment is handled offline or in an external system.')}</p>
              <label>{t('退回课时', 'Refund credits')}<input className="org-form-control" name="credits" type="number" min={1} max={refundCreditLimit} step={1} required /></label>
              <label className="org-field-wide">{t('退款原因', 'Refund reason')}<input autoComplete="off" className="org-form-control" name="reason" maxLength={500} required /></label>
              <label>{t('外部平台', 'External platform')}<input autoComplete="off" className="org-form-control" name="sourceSystem" maxLength={64} required /></label>
              <label>{t('单据编号', 'Reference number')}<input autoComplete="off" className="org-form-control" name="sourceRef" maxLength={160} required /></label>
              <label className="org-field-wide">{t('明细编号（可选）', 'Line number (optional)')}<input autoComplete="off" className="org-form-control" name="sourceLineRef" maxLength={160} /></label>
              <div className="org-form-actions"><button className="org-form-button" type="submit">{refundSubmitting ? t('入账中…', 'Recording…') : t('确认登记', 'Confirm entry')}</button></div>
            </fieldset>
          </form>
        )}
        {open && (
          <div className="org-stack">
            {ledger.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载明细…', 'Loading history…')}</LoadingIndicator></p> : ledger.error ? (
              <MutationMessage message={ledger.error} error retry={ledger.reload} />
            ) : !ledger.result?.items.length ? (
              <p className="org-empty">{t('暂无课包明细。', 'No package history yet.')}</p>
            ) : (
              <ol className="org-ledger">
                {ledger.result.items.map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.delta > 0 ? `+${entry.delta}` : entry.delta}</strong> {platform && entry.entryType === 'reversal' ? t('撤销变动', 'Correction') : creditLedgerEntryLabel(entry.entryType, t)}
                    {platform ? <div className="org-row-meta org-ledger-facts">
                      <time dateTime={entry.createdAt}>{teachingDateTime(entry.createdAt)}</time>
                      <span>{entry.actorDisplayName}</span>
                      {entry.reason && <span>{entry.entryType === 'consume' && entry.reason === 'Session attendance'
                        ? t('到课扣除', 'Attendance deduction')
                        : (entry.entryType === 'purchase' || entry.entryType === 'grant') && entry.reason === 'Initial entitlement'
                          ? t('发放课包', 'Package issued') : entry.reason}</span>}
                    </div> : <span className="org-row-meta"> {teachingDateTime(entry.createdAt)}{entry.reason ? ` / ${entry.reason}` : ''} / {entry.actorDisplayName}</span>}
                    {entry.reversedByLedgerId ? (
                      <span className="org-row-meta"> {t('已撤销', 'Reversed')}</span>
                    ) : canManageFinance && entry.entryType !== 'reversal' ? (
                      <MoreToggle
                        type="button"
                        className="org-text-button"
                        onClick={() => { reverseOperationKey.reset(); setReverseTargetId(entry.id); setMessage(''); setMutationError(''); }}
                        expanded={reverseTargetId === entry.id}
                      >
                        {platform ? t('撤销这笔变动', 'Undo this change') : t('冲正此笔', 'Reverse entry')}
                      </MoreToggle>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
            {canManageFinance && reverseTargetId && (
              <form className="org-form" onSubmit={submitReversal} onChange={() => { reverseOperationKey.reset(); setMessage(''); }}>
                <fieldset disabled={reversing}>
                  {platform && <p className="org-help org-field-wide">{t('撤销会调整课包余额，原记录仍会保留。此操作不会转账或退款。', 'Undoing this change adjusts the balance and keeps the original record. No money is transferred or refunded.')}</p>}
                  <label className="org-field-wide">{t('撤销原因', 'Reason for undoing this change')}<input autoComplete="off" className="org-form-control" name="reason" maxLength={500} required /></label>
                  <div className="org-form-actions">
                    <button className="org-form-button" type="submit">{reversing ? t('入账中…', 'Recording…') : platform ? t('确认撤销', 'Confirm undo') : t('确认冲正', 'Confirm reversal')}</button>
                    <button type="button" className="org-text-button" onClick={() => { setReverseTargetId(null); reverseOperationKey.reset(); }}>{t('取消', 'Cancel')}</button>
                  </div>
                </fieldset>
              </form>
            )}
            {ledger.result && Math.ceil(ledger.result.total / ledger.result.pageSize) > 1 && (
              <div className="org-compact-row">
                <button type="button" className="org-text-button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>{t('上一页', 'Previous')}</button>
                <span>{t(`第 ${page} 页`, `Page ${page}`)}</span>
                <button type="button" className="org-text-button" disabled={page * ledger.result.pageSize >= ledger.result.total} onClick={() => setPage((value) => value + 1)}>{t('下一页', 'Next')}</button>
              </div>
            )}
            <MutationMessage message={mutationError || message} error={!!mutationError} />
          </div>
        )}
        {!open && <MutationMessage message={mutationError || message} error={!!mutationError} />}
      </div>
    </div>
  );
}
