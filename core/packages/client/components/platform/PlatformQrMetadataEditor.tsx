'use client';

import { useEffect, useMemo, useRef, useState, type MutableRefObject, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, GripVertical, ExternalLink, Plus, Trash2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { editableCopyKey, updatedCopyPair } from '@/lib/localized-form-copy';
import { getPlatformQrCard, type PlatformQrCard } from '@/lib/platform-qr-card';
import {
  PLATFORM_QR_LINK_LIMIT,
  normalizePlatformQrLinks,
  platformQrCardStudioHref,
  platformQrLinksProblem,
  platformQrTargetProblem,
  type PlatformQrLink,
} from '@/lib/platform-qr-landing';
import type { PlatformActionResult, PlatformEntity } from '@/lib/platform-types';
import { usePlatformFormDraft } from './usePlatformFormDraft';
import styles from './PlatformQrMetadataEditor.module.css';

interface QrMetadataValues {
  code: string;
  label: string;
  type: 'redirect' | 'landing';
  targetKind: 'internal_path' | 'external_url' | 'content';
  targetValue: string;
  titleZh: string;
  titleEn: string;
  intro: string;
  term: string;
  isPrinted: boolean;
  links: PlatformQrLink[];
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function valuesFromEntity(entity: PlatformEntity): QrMetadataValues {
  const data = entity.data ?? {};
  return {
    code: string(data.code) || entity.id,
    label: string(data.label),
    type: data.type === 'landing' ? 'landing' : 'redirect',
    targetKind: data.targetKind === 'external_url' || data.targetKind === 'content' ? data.targetKind : 'internal_path',
    targetValue: string(data.targetValue) || string(data.target) || '/',
    titleZh: string(data.titleZh),
    titleEn: string(data.titleEn),
    intro: string(data.intro),
    term: string(data.term),
    isPrinted: Boolean(data.isPrinted),
    links: normalizePlatformQrLinks(data.links),
  };
}

function move<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= items.length) return [...items];
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

export function PlatformQrMetadataEditor({ entity, resourceId, busy, runAction, cardDraft, saveRef }: {
  entity: PlatformEntity;
  cardDraft?: PlatformQrCard;
  saveRef?: MutableRefObject<(() => Promise<boolean>) | null>;
  resourceId: string;
  busy: string | null;
  runAction: (id: string, payload: Record<string, unknown>) => Promise<PlatformActionResult | undefined>;
}) {
  const t = useT();
  const dragIndex = useRef<number | null>(null);
  const linksRef = useRef<HTMLOListElement>(null);
  const initial = useMemo(() => valuesFromEntity(entity), [entity]);
  const [primary, alternate] = t('zh', 'en') === 'zh' ? ['titleZh', 'titleEn'] as const : ['titleEn', 'titleZh'] as const;
  const titleKey = editableCopyKey(initial, primary, alternate);
  const otherTitleKey = titleKey === primary ? alternate : primary;
  const { values, setValues, submission, isCurrent, accept } = usePlatformFormDraft(resourceId, initial);
  const requestScope = useRef<AbortController | null>(null);
  const [savingCard, setSavingCard] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestScope.current = controller;
    return () => controller.abort();
  }, [resourceId]);
  useEffect(() => {
    setMessage(null);
  }, [entity]);

  const updateLink = (index: number, key: keyof PlatformQrLink, value: string) => {
    setValues((current) => ({
      ...current,
      links: current.links.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item),
    }));
  };

  const saveChanges = async (): Promise<boolean> => {
    const signal = requestScope.current?.signal;
    if (!signal || signal.aborted) return false;
    const linkProblem = platformQrLinksProblem(values.links);
    if (linkProblem) {
      setMessage(linkProblem === 'limit'
        ? t(`一个二维码最多有 ${PLATFORM_QR_LINK_LIMIT} 个链接。`, `A QR code can have up to ${PLATFORM_QR_LINK_LIMIT} links.`)
        : linkProblem === 'label'
          ? t('每个链接都需要名称，且不能超过 160 个字符。', 'Every link needs a label of no more than 160 characters.')
          : linkProblem === 'href'
            ? t('链接必须是站内绝对路径，或不含账号密码的 http(s) 网址。', 'Links must be site-absolute paths or credential-free HTTP(S) URLs.')
            : t('链接说明不能超过 240 个字符。', 'Link notes cannot exceed 240 characters.'));
      return false;
    }
    const targetProblem = platformQrTargetProblem(values.targetKind, values.targetValue);
    if (targetProblem) {
      setMessage(targetProblem === 'required'
        ? t('请填写目标值。', 'Enter a target value.')
        : targetProblem === 'internal'
          ? t('站内目标必须是以一个斜线开头的路径。', 'An internal destination must be a path beginning with one slash.')
          : t('外部目标必须是不含账号密码的 http(s) 网址。', 'An external destination must be a credential-free HTTP(S) URL.'));
      return false;
    }
    setMessage(null);
    setSavingCard(true);
    const token = submission();
    try {
      let card = cardDraft;
      if (!card && (values.intro !== initial.intro || values.term !== initial.term)) card = (await getPlatformQrCard(entity.id, signal)).card;
      if (signal.aborted) return false;
      const result = await runAction(resourceId, {
        ...(card ? { card: { ...card, intro: values.intro !== initial.intro ? values.intro : card.intro, term: values.term !== initial.term ? values.term : card.term } } : {}),
        code: values.code.trim() || null,
        label: values.label.trim(),
        type: values.type,
        targetKind: values.targetKind,
        targetValue: values.targetValue.trim(),
        titleZh: values.titleZh.trim() || null,
        titleEn: values.titleEn.trim() || null,
        isPrinted: values.isPrinted,
        links: values.links.map((item) => ({
          label: item.label.trim(),
          href: item.href.trim(),
          ...(item.note?.trim() ? { note: item.note.trim() } : {}),
        })),
      });
      if (signal.aborted) return false;
      if (result) accept(token);
      if (result && !isCurrent(token)) {
        setMessage(t('资料已修改，请保存后重试。', 'The details changed. Save them and retry.'));
        return false;
      }
      if (result) setMessage(t('资料和设计已保存。', 'Details and design saved.'));
      return Boolean(result);
    } catch (reason) {
      if (!signal.aborted) setMessage(reason instanceof Error ? reason.message : t('保存二维码资料失败。', 'Could not save QR details.'));
      return false;
    } finally {
      if (!signal.aborted) setSavingCard(false);
    }
  };

  useEffect(() => {
    if (!saveRef) return;
    saveRef.current = saveChanges;
    return () => { saveRef.current = null; };
  });
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void saveChanges(); };

  const working = savingCard || busy === `admin-save:${resourceId}`;
  return (
    <form className="platform-domain-form" onSubmit={submit}>
      <h2>{t('维护二维码', 'Maintain QR code')}</h2>
      <div className="platform-form-grid">
        <label>
          <span>{t('编码', 'Code')}</span>
          <input autoComplete="off" className="platform-field-control" value={values.code} disabled={Boolean(entity.data?.isPrinted) || Boolean(cardDraft)} pattern="[a-z0-9][a-z0-9_-]{5,79}" minLength={6} maxLength={80} onChange={(event) => setValues((current) => ({ ...current, code: event.target.value }))} />
        </label>
        <label>
          <span>{t('内部名称', 'Internal label')}</span>
          <input autoComplete="off" className="platform-field-control" value={values.label} required maxLength={160} onChange={(event) => setValues((current) => ({ ...current, label: event.target.value }))} />
        </label>
        <label>
          <span>{t('页面行为', 'Page behavior')}</span>
          <select className="platform-field-control" value={values.type} onChange={(event) => setValues((current) => ({ ...current, type: event.target.value as QrMetadataValues['type'] }))}>
            <option value="redirect">{t('直接跳转', 'Redirect')}</option>
            <option value="landing">{t('聚合落地页', 'Landing page')}</option>
          </select>
        </label>
        <label>
          <span>{t('目标类型', 'Target kind')}</span>
          <select className="platform-field-control" value={values.targetKind} onChange={(event) => setValues((current) => ({ ...current, targetKind: event.target.value as QrMetadataValues['targetKind'] }))}>
            <option value="internal_path">{t('站内路径', 'Internal path')}</option>
            <option value="external_url">{t('外部网址', 'External URL')}</option>
            <option value="content">{t('文字内容', 'Content')}</option>
          </select>
        </label>
        <label className="platform-form-wide">
          <span>{values.targetKind === 'content' ? t('文字内容', 'Content') : t('目标值', 'Target value')}</span>
          <textarea autoComplete="off" className="platform-field-control platform-field-textarea" rows={values.targetKind === 'content' ? 4 : 2} required maxLength={4000} value={values.targetValue} onChange={(event) => setValues((current) => ({ ...current, targetValue: event.target.value }))} />
        </label>
        <label>
          <span>{t('标题', 'Title')}</span>
          <input autoComplete="off" className="platform-field-control" value={values[titleKey]} maxLength={240}
            onChange={(event) => {
              const title = event.currentTarget.value;
              setValues(current => ({ ...current, ...updatedCopyPair(current, titleKey, otherTitleKey, title) }));
            }} />
        </label>
        <label className="platform-form-wide">
          <span>{t('落地页介绍与卡片背面副文案', 'Landing introduction and card back subline')}</span>
          <textarea autoComplete="off" className="platform-field-control platform-field-textarea" rows={4} maxLength={1000} value={values.intro} onChange={(event) => setValues((current) => ({ ...current, intro: event.target.value }))} />
        </label>
        <label className="platform-form-wide">
          <span>{t('卡片术语', 'Card term')}</span>
          <input autoComplete="off" className="platform-field-control" maxLength={160} value={values.term} onChange={(event) => setValues((current) => ({ ...current, term: event.target.value }))} />
        </label>
        <BoolToggle value={values.isPrinted} onChange={(isPrinted) => setValues((current) => ({ ...current, isPrinted }))} label={t('已经印刷', 'Already printed')} />
      </div>

      <section className={styles.linksEditor} aria-labelledby="platform-qr-links-title">
        <div className={styles.linksHeading}>
          <div>
            <h3 id="platform-qr-links-title">{t('落地页链接', 'Landing links')}</h3>
            <p>{t('第一项会作为主入口。支持站内路径和 http(s) 网址。', 'The first item is the primary destination. Site paths and HTTP(S) URLs are supported.')}</p>
          </div>
          <button type="button" className="platform-button" disabled={values.links.length >= PLATFORM_QR_LINK_LIMIT} onClick={() => setValues((current) => ({ ...current, links: [...current.links, { label: '', href: '/' }] }))}><Plus aria-hidden />{t('添加链接', 'Add link')}</button>
        </div>
        {values.links.length ? (
          <ol className={styles.linkList} ref={linksRef}>
            {values.links.map((item, index) => (
              <li key={index} className={index === 0 ? styles.primaryLink : undefined}>
                <div className={styles.linkFields}>
                  <label><span>{t('名称', 'Label')}</span><input autoComplete="off" className={styles.linkField} value={item.label} maxLength={160} onChange={(event) => updateLink(index, 'label', event.target.value)} /></label>
                  <label><span>{t('链接', 'URL')}</span><input autoComplete="off" className={styles.linkField} value={item.href} maxLength={4000} inputMode="url" onChange={(event) => updateLink(index, 'href', event.target.value)} /></label>
                  <label className={styles.noteField}><span>{t('说明（可选）', 'Note (optional)')}</span><input autoComplete="off" className={styles.linkField} value={item.note ?? ''} maxLength={240} onChange={(event) => updateLink(index, 'note', event.target.value)} /></label>
                </div>
                <div className={styles.linkActions}>
                  <button type="button" className={styles.linkDrag} aria-label={t('拖动排序', 'Drag to reorder')} onPointerDown={event => { dragIndex.current = index; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => {
                    if (dragIndex.current === null) return;
                    const rows = Array.from(linksRef.current?.children ?? []);
                    const next = rows.findIndex(row => { const box = row.getBoundingClientRect(); return event.clientY >= box.top && event.clientY <= box.bottom; });
                    const previous = dragIndex.current;
                    if (next < 0 || next === previous) return;
                    dragIndex.current = next;
                    setValues(current => { const links = [...current.links]; const [item] = links.splice(previous, 1); links.splice(next, 0, item); return { ...current, links }; });
                  }} onPointerUp={event => { dragIndex.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { dragIndex.current = null; }}><GripVertical aria-hidden /></button>
                  <button className={styles.linkAction} type="button" disabled={index === 0} aria-label={t('上移链接', 'Move link up')} onClick={() => setValues((current) => ({ ...current, links: move(current.links, index, -1) }))}><ArrowUp aria-hidden /></button>
                  <button className={styles.linkAction} type="button" disabled={index === values.links.length - 1} aria-label={t('下移链接', 'Move link down')} onClick={() => setValues((current) => ({ ...current, links: move(current.links, index, 1) }))}><ArrowDown aria-hidden /></button>
                  <button className={styles.linkAction} type="button" aria-label={t('删除链接', 'Delete link')} onClick={() => setValues((current) => ({ ...current, links: current.links.filter((_, itemIndex) => itemIndex !== index) }))}><Trash2 aria-hidden /></button>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className={styles.empty}>{t('还没有自定义链接；公开页会显示默认的首页和社群入口。', 'No custom links yet; the public page will show the default home and community destinations.')}</p>}
      </section>

      {message ? <p className="platform-form-error" role="alert">{message}</p> : null}
      <div className={`${styles.footer} platform-form-actions`}>
        <AppLink href={`/platform/qr/${encodeURIComponent(values.code || resourceId)}?stay=1`} target="_blank" rel="noreferrer" prefetch={false}>{t('预览落地页', 'Preview landing page')}<ExternalLink aria-hidden /></AppLink>
        <AppLink href={platformQrCardStudioHref(values.code || resourceId)} prefetch={false}>{t('打开卡片工作室', 'Open card studio')}</AppLink>
        <button type="submit" className="platform-button platform-button-primary" disabled={working}>{working ? t('保存中…', 'Saving…') : t('保存二维码', 'Save QR code')}</button>
      </div>
    </form>
  );
}
