'use client';

import { useState, type CSSProperties } from 'react';
import { Trash2 } from '@app-foundation/icons/lucide';
import { T, tr } from '@/i18n/tr';
import { deletePageNotice, noticeTargetKind, savePageNotice, type NoticeLevel, type NoticePlacement, type PageNotice, type PageNoticeInput } from '@/lib/page-notices-api';
import { COLOR_KEYS, colorVar, ICON_KEYS, ICONS, LEVEL_ICON } from '@/lib/page-notice-visuals';
import { regulationPostForHref } from '@/lib/regulation-posts';
import BoolToggle from './BoolToggle';
import { DateInput } from './DateInput';
import SettingsDialog from './SettingsDialog';

export interface NoticeFormState {
  id: number | null;   // null = 新建
  path: string;
  placement: NoticePlacement;
  level: NoticeLevel;
  icon: string;        // '' = 按 level 回退
  color: string;       // '' = 按 level 回退
  bodyZh: string;
  bodyEn: string;
  href: string;
  enabled: boolean;
  dismissible: boolean;
  startsAt: string;
  endsAt: string;
}

function datePart(value: string): string {
  return value.slice(0, 10);
}

function timePart(value: string): string {
  return value.slice(11, 16);
}

function withDate(value: string, date: string): string {
  return date ? `${date}T${timePart(value) || '00:00'}` : '';
}

function withTime(value: string, time: string): string {
  const date = datePart(value);
  return date && time ? `${date}T${time}` : '';
}

// 常用模板:点一下填 级别 + 图标 + 颜色 + 中英文,填完仍可自由改。
// 颜色刻意八个各不相同(红/蓝/琥珀/青/紫/赤陶/绿/粉),让通知一眼能按语义区分,不再清一色蓝。
const PRESETS: { label: { en: string; zh: string }; level: NoticeLevel; icon: string; color: string; bodyZh: string; bodyEn: string }[] = [
  { label: { en: 'Maintenance', zh: '维护中' }, level: 'maintenance', icon: 'wrench', color: 'red',
    bodyZh: '本页正在维护,稍后恢复,给你带来不便敬请谅解。',
    bodyEn: 'This page is under maintenance and will be back shortly. Sorry for the inconvenience.' },
  { label: { en: 'Work in progress', zh: '开发中' }, level: 'info', icon: 'hammer', color: 'blue',
    bodyZh: '本页仍在开发中,功能尚不完整,后续会持续完善。',
    bodyEn: 'This page is still under development; some features are incomplete and will keep improving.' },
  { label: { en: 'Known issue', zh: '已知问题' }, level: 'warning', icon: 'bug', color: 'amber',
    bodyZh: '本页存在已知问题,我们正在修复,感谢反馈与耐心。',
    bodyEn: 'This page has a known issue we are working to fix. Thanks for your patience.' },
  { label: { en: 'Data updating', zh: '数据更新中' }, level: 'info', icon: 'refresh', color: 'cyan',
    bodyZh: '数据正在更新,部分内容可能暂不准确,稍后刷新即可。',
    bodyEn: 'Data is currently updating; some content may be temporarily inaccurate. Please check back soon.' },
  { label: { en: 'Experimental', zh: '实验性功能' }, level: 'warning', icon: 'flask', color: 'purple',
    bodyZh: '实验性功能,行为可能随时变化,请谨慎使用。',
    bodyEn: 'Experimental feature — behavior may change at any time. Use with caution.' },
  { label: { en: 'Beta / preview', zh: '预览版' }, level: 'info', icon: 'eye', color: 'terracotta',
    bodyZh: '本页为预览版,仅供体验,数据与样式后续可能调整。',
    bodyEn: 'This is a preview build for early access; data and layout may still change.' },
  { label: { en: 'New feature', zh: '新功能' }, level: 'info', icon: 'sparkles', color: 'green',
    bodyZh: '本页上线了新功能,欢迎体验。',
    bodyEn: 'A new feature just landed on this page — give it a try.' },
  { label: { en: 'Retiring soon', zh: '即将退役' }, level: 'warning', icon: 'archive', color: 'pink',
    bodyZh: '本页即将退役,后续将不再维护,请尽早迁移到新页面。',
    bodyEn: 'This page is retiring soon and will no longer be maintained. Please migrate to its replacement.' },
];

export default function PageNoticeEditor({ form, setForm, onSaved, onDeleted }: {
  form: NoticeFormState;
  setForm: (value: NoticeFormState | null) => void;
  onSaved: (notice: PageNotice) => void;
  onDeleted: (id: number) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setErr(null);
    try {
      const body: PageNoticeInput = {
        id: form.id ?? undefined,
        path: form.path.trim(),
        placement: form.placement,
        level: form.level,
        icon: form.icon,
        color: form.color,
        bodyZh: form.bodyZh.trim(),
        bodyEn: form.bodyEn.trim(),
        href: form.href.trim(),
        enabled: form.enabled,
        dismissible: form.placement === 'home_featured' ? false : form.dismissible,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      };
      onSaved(await savePageNotice(body));
      setForm(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (form.id == null) return;
    const id = form.id;
    setSaving(true);
    setErr(null);
    try {
      await deletePageNotice(id);
      onDeleted(id);
      setForm(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const target = form.href.trim();
  const invalidTarget = target !== '' && !noticeTargetKind(target);
  const linkedPost = form.placement === 'home_featured' ? regulationPostForHref(target) : undefined;
  const canSave = form.path.trim() !== ''
    && (linkedPost != null || form.bodyZh.trim() !== '' || form.bodyEn.trim() !== '')
    && !invalidTarget
    && (form.placement !== 'home_featured' || target !== '');

  return (
    <SettingsDialog label={tr({ zh: '编辑公告', en: 'Edit announcement' })} heading panelClassName="page-notice-editor"
      dismissDisabled={saving} onClose={() => { setForm(null); setErr(null); }}>
      {close => <form className="page-notice-form" autoComplete="off" aria-busy={saving} onSubmit={event => { event.preventDefault(); if (canSave && !saving) void save(); }}>
        <div className="page-notice-editor-scroll">
          <fieldset className="page-notice-fields" disabled={saving}>
            <div className="page-notice-editor-grid">
              <label className="page-notice-field">
                <span><T en="Chinese text" zh="中文" /></span>
                <textarea className="page-notice-input" readOnly={!!linkedPost} value={linkedPost?.title.zh ?? form.bodyZh}
                  onChange={(e) => setForm({ ...form, bodyZh: e.target.value })} />
              </label>
              <label className="page-notice-field">
                <span><T en="English text" zh="英文" /></span>
                <textarea className="page-notice-input" readOnly={!!linkedPost} value={linkedPost?.title.en ?? form.bodyEn}
                  onChange={(e) => setForm({ ...form, bodyEn: e.target.value })} />
              </label>
            </div>
            {linkedPost && <p className="page-notice-hint"><T en="Title follows the article." zh="标题随文章同步。" /></p>}
            <label className="page-notice-field">
              <span>{form.placement === 'home_featured'
                ? <T en="Target link" zh="目标链接" />
                : <T en="Target link (optional)" zh="目标链接（可选）" />}</span>
              <input className="page-notice-input" value={form.href} aria-invalid={invalidTarget || undefined}
                onChange={(e) => setForm({ ...form, href: e.target.value })}
                autoCapitalize="none" spellCheck={false} placeholder="/math/generalized-riemann-hypothesis" />
              {invalidTarget && <span className="page-notice-err"><T en="Enter a path starting with / or an HTTP(S) URL." zh="请输入以 / 开头的站内路径或 HTTP(S) 网址。" /></span>}
            </label>

            <div className="page-notice-editor-grid">
              <label className="page-notice-field">
                <span><T en="Placement" zh="展示位" /></span>
                <select className="page-notice-input" value={form.placement}
                  onChange={(e) => {
                    const placement = e.target.value as NoticePlacement;
                    setForm({
                      ...form,
                      placement,
                      path: placement === 'home_featured' ? '/' : form.path,
                      dismissible: placement === 'home_featured' ? false : form.dismissible,
                    });
                  }}>
                  <option value="page_top">{tr({ en: 'Page top', zh: '页面顶部' })}</option>
                  <option value="home_featured">{tr({ en: 'Homepage feature', zh: '首页焦点' })}</option>
                </select>
              </label>
              <label className="page-notice-field">
                <span><T en="Page path (/* for the whole site)" zh="作用路径（/* 覆盖全站）" /></span>
                <input className="page-notice-input" value={form.path} disabled={form.placement === 'home_featured'}
                  onChange={(e) => setForm({ ...form, path: e.target.value })} placeholder="/scramble/stats" />
              </label>
            </div>

            <div className="page-notice-editor-grid">
              <div className="page-notice-field">
                <span><T en="Starts (optional)" zh="开始时间（可选）" /></span>
                <div className="page-notice-datetime">
                  <DateInput value={datePart(form.startsAt)} className="page-notice-date-input"
                    aria-label={tr({ en: 'Start date', zh: '开始日期' })}
                    onChange={(date) => setForm({ ...form, startsAt: withDate(form.startsAt, date) })} />
                  <input type="time" className="page-notice-input page-notice-time-input"
                    aria-label={tr({ en: 'Start time', zh: '开始时刻' })}
                    value={timePart(form.startsAt)} disabled={!datePart(form.startsAt)}
                    onChange={(e) => setForm({ ...form, startsAt: withTime(form.startsAt, e.target.value) })} />
                </div>
              </div>
              <div className="page-notice-field">
                <span><T en="Ends (optional)" zh="结束时间（可选）" /></span>
                <div className="page-notice-datetime">
                  <DateInput value={datePart(form.endsAt)} className="page-notice-date-input"
                    aria-label={tr({ en: 'End date', zh: '结束日期' })}
                    onChange={(date) => setForm({ ...form, endsAt: withDate(form.endsAt, date) })} />
                  <input type="time" className="page-notice-input page-notice-time-input"
                    aria-label={tr({ en: 'End time', zh: '结束时刻' })}
                    value={timePart(form.endsAt)} disabled={!datePart(form.endsAt)}
                    onChange={(e) => setForm({ ...form, endsAt: withTime(form.endsAt, e.target.value) })} />
                </div>
              </div>
            </div>

            <div className="page-notice-editor-row">
              <label className="page-notice-field">
                <span><T en="Level" zh="级别" /></span>
                <select className="page-notice-input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as NoticeLevel })}>
                  <option value="info">{tr({ en: 'Info', zh: '信息' })}</option>
                  <option value="warning">{tr({ en: 'Warning', zh: '警告' })}</option>
                  <option value="maintenance">{tr({ en: 'Maintenance', zh: '维护' })}</option>
                </select>
              </label>
              <BoolToggle value={form.enabled} onChange={(v) => setForm({ ...form, enabled: v })}
                label={<T en="Enabled" zh="启用" />} ariaLabel={tr({ en: 'Enabled', zh: '启用' })} />
              {form.placement === 'page_top' && (
                <BoolToggle value={form.dismissible} onChange={(v) => setForm({ ...form, dismissible: v })}
                  label={<T en="Dismissible" zh="可关闭" />} ariaLabel={tr({ en: 'Dismissible', zh: '可关闭' })} />
              )}
            </div>

            <div className="page-notice-field">
              <span><T en="Icon" zh="图标" /></span>
              <div className="page-notice-iconpicker">
                {(() => {
                  const AutoIcon = LEVEL_ICON[form.level];
                  return (
                    <button type="button"
                      className={`page-notice-iconbtn${form.icon === '' ? ' is-active' : ''}`}
                      onClick={() => setForm({ ...form, icon: '' })}
                      title={tr({ en: 'Auto (by level)', zh: '自动(按级别)' })}
                      aria-label={tr({ en: 'Auto icon by level', zh: '按级别自动图标' })}
                      aria-pressed={form.icon === ''}>
                      <AutoIcon size={16} aria-hidden />
                    </button>
                  );
                })()}
                {ICON_KEYS.map((k) => {
                  const KIcon = ICONS[k];
                  return (
                    <button key={k} type="button"
                      className={`page-notice-iconbtn${form.icon === k ? ' is-active' : ''}`}
                      onClick={() => setForm({ ...form, icon: k })}
                      title={k} aria-label={k} aria-pressed={form.icon === k}>
                      <KIcon size={16} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="page-notice-field">
              <span><T en="Banner color" zh="横幅颜色" /></span>
              <div className="page-notice-colorpicker">
                <button type="button"
                  className={`page-notice-swatch is-auto${form.color === '' ? ' is-active' : ''}`}
                  onClick={() => setForm({ ...form, color: '' })}
                  title={tr({ en: 'Auto (by level)', zh: '自动(按级别)' })}
                  aria-label={tr({ en: 'Auto color by level', zh: '按级别自动配色' })}
                  aria-pressed={form.color === ''} />
                {COLOR_KEYS.map((c) => (
                  <button key={c} type="button"
                    className={`page-notice-swatch${form.color === c ? ' is-active' : ''}`}
                    style={{ '--pn-swatch-c': colorVar(c) } as CSSProperties}
                    onClick={() => setForm({ ...form, color: c })}
                    title={c} aria-label={c} aria-pressed={form.color === c} />
                ))}
              </div>
            </div>

            {!linkedPost && <div className="page-notice-field">
              <span><T en="Templates" zh="模板" /></span>
              <div className="page-notice-presets">
                {PRESETS.map((p) => {
                  const PIcon = ICONS[p.icon] ?? LEVEL_ICON[p.level];
                  return (
                    <button key={p.label.en} type="button" className="page-notice-preset"
                      style={{ '--pn-preset-c': colorVar(p.color) } as CSSProperties}
                      onClick={() => setForm({ ...form, level: p.level, icon: p.icon, color: p.color, bodyZh: p.bodyZh, bodyEn: p.bodyEn })}>
                      <PIcon size={13} aria-hidden />
                      {tr(p.label)}
                    </button>
                  );
                })}
              </div>
            </div>}

          </fieldset>
        </div>

        {err && <div className="page-notice-err" role="alert">{err}</div>}
        <div className="page-notice-editor-actions">
          {form.id != null && (
            <button type="button" className="page-notice-delete" onClick={remove} disabled={saving}
              aria-label={tr({ en: 'Delete notice', zh: '删除通知' })}>
              <Trash2 size={16} aria-hidden /><T en="Delete" zh="删除" />
            </button>
          )}
          <div className="page-notice-apply">
            <button type="button" className="page-notice-cancel" disabled={saving} onClick={close}>
              <T en="Cancel" zh="取消" />
            </button>
            <button type="submit" className="page-notice-save" disabled={saving || !canSave}>
              {saving ? <T en="Working…" zh="处理中…" /> : <T en="Save" zh="保存" />}
            </button>
          </div>
        </div>
      </form>}
    </SettingsDialog>
  );
}
