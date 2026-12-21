'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState, type FormEvent } from 'react';
import { ChevronRight, Package } from '@app-foundation/icons/lucide';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { createTeachingPackageProduct, listTeachingPackageProducts, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import OrgCodeField from '../../_components/OrgCodeField';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import {
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
} from '../../_components/OrgUi';

const PAGE_SIZE = 25;

function formatMoney(amountMinor: number, currency: string): string {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

export default function OrganizationPackagesPage() {
  const params = useParams<{ orgSlug: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => <PackagesContent orgSlug={params.orgSlug} page={page} organization={organization} />}
    </OrgWorkspace>
  );
}

function PackagesContent({ orgSlug, page, organization }: { orgSlug: string; page: number; organization: TeachingOrganizationAccess }) {
  const { role } = organization;
  const t = useT();
  const canManage = organization.status === 'active' && hasTeachingPermission(role, 'package:manage');
  const creation = useOrgCreation(canManage, t('新建课包产品', 'New package product'));
  const loader = useCallback(() => listTeachingPackageProducts(orgSlug, page, PAGE_SIZE), [orgSlug, page]);
  const products = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!creation.visible || submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const code = String(data.get('code') ?? '').trim().toLowerCase();
    const name = String(data.get('name') ?? '').trim();
    const creditType = String(data.get('creditType') ?? '').trim().toLowerCase();
    const totalCredits = Number(data.get('totalCredits'));
    const rawValidityDays = String(data.get('validityDays') ?? '').trim();
    const validityDays = rawValidityDays ? Number(rawValidityDays) : null;
    const price = Number(data.get('price'));
    const priceAmountMinor = Math.round(price * 100);
    const currency = String(data.get('currency') ?? '').trim().toUpperCase();
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(code) || !name || name.length > 160 || !/^[a-z][a-z0-9_-]{0,63}$/.test(creditType)) {
      setMutationError(t('请填写有效的产品代码、名称和课时类型。', 'Enter a valid product code, name, and credit type.'));
      return;
    }
    if (!Number.isInteger(totalCredits) || totalCredits < 1 || totalCredits > 1_000_000
      || (validityDays !== null && (!Number.isInteger(validityDays) || validityDays < 1 || validityDays > 36_500))
      || !Number.isFinite(price) || price < 0 || !Number.isSafeInteger(priceAmountMinor)
      || !/^[A-Z]{3}$/.test(currency)) {
      setMutationError(t('请检查课时数、有效期、价格和币种。', 'Check the credit count, validity, price, and currency.'));
      return;
    }
    setSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingPackageProduct(orgSlug, {
        code,
        name,
        creditUnit: data.get('creditUnit') === 'minute' ? 'minute' : 'lesson',
        creditType,
        totalCredits,
        validityDays,
        priceAmountMinor,
        currency,
      }, operationKey.get());
      form.reset();
      operationKey.reset();
      products.reload();
      setMessage(t('课包产品已创建。', 'Package product created.'));
      creation.close();
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  const categoryInput = <input autoComplete="off" className="org-form-control" name="creditType" required defaultValue="lesson" maxLength={64} pattern="[a-z][a-z0-9_\-]{0,63}" autoCapitalize="none" />;

  return (
    <>
      <OrgListHeading creation={creation} title={t('课包管理', 'Packages')} legacyTitle={t('课包', 'Packages')}
        lead={t('在这里设置课包。要查看剩余课时，请打开学员的课包明细。', 'Create packages here. Check a student’s package for remaining credit.')}
        message={message} />
      {creation.platform && <div className="org-list-toolbar">
        <h2>{t('课包产品', 'Package products')}</h2>
        {hasTeachingPermission(role, 'operations:read') && hasTeachingPermission(role, 'finance:read') && (
          <AppLink href={`/org/${orgSlug}/operations#credit-adjustments`} prefetch={false}>
            {t('课时调整记录', 'Credit adjustments')}<ChevronRight size={16} aria-hidden />
          </AppLink>
        )}
      </div>}

      {products.loading ? <ClientLoadStatus /> : products.error ? (
        <MutationMessage message={products.error} error retry={products.reload} />
      ) : !products.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="packages"
          title={t('暂无课包产品', 'No package products yet')}
          detail={canManage ? t('按课时或分钟设置额度，填写售价。长期有效的课包无需填写有效天数。', 'Set credits in lessons or minutes and enter a price. Leave the validity blank for packages that never expire.') : undefined}
        /> :
        <p className="org-empty">{t('还没有课包产品。', 'No package products yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {products.result.items.map((product) => (
            <div className="org-row" key={product.id}>
              {creation.platform && <Package className="org-directory-icon" size={20} aria-hidden />}
              <div className="org-row-main">
                <div className="org-row-title">{product.name}</div>
                {creation.platform ? <div className="org-row-meta org-product-facts">
                  <span>{product.code}</span>
                  <span>{product.totalCredits} {product.creditUnit === 'minute' ? t('分钟', 'minutes') : t('课时', 'lessons')}</span>
                  <span>{product.validityDays ? t(`${product.validityDays} 天有效`, `${product.validityDays} days valid`) : t('长期有效', 'No expiry')}</span>
                  <span>{formatMoney(product.priceAmountMinor, product.currency)}</span>
                </div> : <div className="org-row-meta">
                  {product.code} / {product.totalCredits} {product.creditUnit === 'minute' ? t('分钟', 'minutes') : t('课时', 'lessons')} / {formatMoney(product.priceAmountMinor, product.currency)}
                  {product.validityDays ? ` / ${product.validityDays} ${t('天有效', 'days valid')}` : ` / ${t('长期有效', 'no expiry')}`}
                </div>}
              </div>
              <span className="org-status">{entityStatusLabel(product.status, t)}</span>
            </div>
          ))}
        </div>
      )}
      {products.result && <TeachingPagination page={products.result.page} pageSize={products.result.pageSize} total={products.result.total} baseHref={`/org/${orgSlug}/packages`} />}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit}
        legacyTitle={t('新建课包产品', 'Create package product')}
        submitLabel={t('新建课包', 'Create package')}
        onChange={() => { operationKey.reset(); setMessage(''); }}
        onCancel={() => { operationKey.reset(); setMutationError(''); }}
        error={mutationError} message={message}>
        {creation.platform ? <OrgCodeField label={t('产品代码', 'Product code')} required /> :
          <label>{t('产品代码', 'Product code')}<input autoComplete="off" className="org-form-control" name="code" required maxLength={64} pattern="[a-z0-9][a-z0-9_\-]{0,63}" autoCapitalize="none" /></label>}
        <label>{t('产品名称', 'Product name')}<input autoComplete="off" className="org-form-control" name="name" required maxLength={160} /></label>
        <label>{t('计量单位', 'Credit unit')}
          <select className="org-form-control" name="creditUnit" defaultValue="lesson">
            <option value="lesson">{t('课时', 'Lesson')}</option>
            <option value="minute">{t('分钟', 'Minute')}</option>
          </select>
        </label>
        {!creation.platform && <label>{t('课时类型', 'Credit type')}{categoryInput}</label>}
        <label>{t('总额度', 'Total credits')}<input className="org-form-control" name="totalCredits" type="number" required min={1} max={1_000_000} step={1} /></label>
        <label>{t('有效天数（留空为长期）', 'Validity days (blank for none)')}<input className="org-form-control" name="validityDays" type="number" min={1} max={36_500} step={1} /></label>
        <label>{t('售价', 'Price')}<input className="org-form-control" name="price" type="number" required min={0} max={9_000_000_000_000} step="0.01" /></label>
        <label>{t('币种', 'Currency')}<input autoComplete="off" className="org-form-control" name="currency" required defaultValue="CNY" minLength={3} maxLength={3} pattern="[A-Za-z]{3}" autoCapitalize="characters" /></label>
        {creation.platform && <details className="org-field-wide">
          <MoreToggle as="summary">{t('自定义课时分类', 'Customize lesson category')}</MoreToggle>
          <p className="org-help">{t('通常保留默认分类即可。自定义名称请用小写字母开头，后面可加数字、短横线或下划线。', 'Keep the default unless you track separate lesson categories. Start with a lowercase letter and use only lowercase letters, digits, hyphens or underscores.')}</p>
          <label>{t('分类名称', 'Category name')}{categoryInput}</label>
        </details>}
      </OrgCreationForm>
    </>
  );
}
