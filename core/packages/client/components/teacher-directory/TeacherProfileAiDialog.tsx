'use client';

import MoreToggle from '@/components/MoreToggle';
import { Check, Copy, Download, Sparkles } from '@app-foundation/icons/lucide';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  applyPortableProfile, buildTeacherProfileAiPrompt, buildTeacherProfileMcpPrompt, exportPortableProfile,
  formatTeacherProfileMcpConfig, parsePortableProfileInput, teacherProfileBlockId,
  type MissingProfilePhoto, type TeacherProfileMcpFormat,
} from '@cuberoot/shared/platform';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import SettingsDialog from '@/components/SettingsDialog';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { apiUrl } from '@/lib/api-base';
import { writeClipboardText } from '@/lib/clipboard';
import { platformDisplayText } from '@/lib/platform-types';
import { platformLocalDateTime } from '@/lib/platform-commerce-fields';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import type { TeacherDirectoryDraft } from '@/lib/teacher-directory-api';
import { createTeacherMcpToken, listTeacherMcpTokens, revokeTeacherMcpToken, type TeacherMcpToken } from '@/lib/teacher-profile-mcp-api';
import { blockLabel } from './teacher-profile-blocks';
import './teacher-profile-ai-dialog.css';

type ImportResult = { draft: TeacherDirectoryDraft; missingPhotos: MissingProfilePhoto[]; warnings: string[] };
const MAX_JSON_SIZE = 131_072;

const validationMessagesZh: Record<string, string> = {
  'expected an object': '应为对象',
  'expected a boolean': '应为 true 或 false',
  'expected true or false': '应为 true 或 false',
  'unexpected field': '此字段不受支持',
  'required': '缺少必填字段',
  'required string (may be empty)': '缺少文本字段，可填空字符串',
  'expected an HTTP(S) URL': '应填写 HTTP(S) 地址',
  'expected an HTTP(S) or site-relative link': '应填写 HTTP(S) 地址或站内路径',
  'expected a portable public media source': '应填写受支持的公开媒体来源',
  'expected { x, y, w, h }': '应填写完整的网格坐标和尺寸 { x, y, w, h }',
  'expected a number between 0.25 and 0.75': '图片占比应在 0.25 到 0.75 之间',
  'expected a half-row from 0 to 256': '行坐标应在 0 到 256 之间，步长为 0.5',
  'expected a height from 0.5 to 4 in half-rows': '高度应在 0.5 到 4 之间，步长为 0.5',
  'expected up to 8 strings of 50 characters or fewer': '最多 8 项，每项不超过 50 个字符',
  'unsupported block type': '组件类型不受支持',
  'use 1–40 lowercase letters, digits or hyphens': '使用 1–40 个小写字母、数字或连字符',
  'expected a course UUID': '应填写课程 UUID',
  'invalid WCA ID': 'WCA ID 格式有误',
  'invalid email': '邮箱地址格式有误',
  'invalid profile layout': '主页布局有误',
  'at least one name is required': '至少填写一种语言的姓名',
  'a public profile needs a description': '公开主页需要填写简介',
};

function describeValidationError(error: string, t: ReturnType<typeof useT>) {
  const separator = error.indexOf(': ');
  const field = separator < 0 ? 'document' : error.slice(0, separator);
  const reason = separator < 0 ? error : error.slice(separator + 2);
  if (reason === 'expected valid JSON or a JSON code block') {
    return t('无法读取 JSON，请检查格式或重新粘贴 AI 回复。', 'The JSON could not be read. Check its syntax or paste the AI reply again.');
  }
  const messageZh = Object.hasOwn(validationMessagesZh, reason) ? validationMessagesZh[reason]
    : reason.replace(/^expected a string up to (\d+) characters$/, '文本不能超过 $1 个字符')
      .replace(/^expected a column from 0 to (\d+)$/, '列坐标应为 0 到 $1 的整数')
      .replace(/^width must fit inside (\d+) columns$/, '宽度不能超出 $1 列网格')
      .replace(/^expected at most (\d+) blocks plus identity$/, '最多 $1 个内容块，另加个人名片')
      .replace(/^duplicate block (.+)$/, '组件重复：$1')
      .replace(/^expected (.+)$/, '应为 $1');
  return <><code>{field}</code>{' '}{t(messageZh === reason ? '字段值有误' : messageZh, reason === 'invalid profile' ? 'Invalid value' : reason)}</>;
}

const isActive = (record: TeacherMcpToken, time: number) => !record.revokedAt && Date.parse(record.expiresAt) > time;

function Step({ number, title, children }: { number: '01' | '02'; title: string; children: ReactNode }) {
  return <section className="teacher-ai-step">
    <h3><span className="teacher-ai-step-number">{number}</span>{title}</h3>
    {children}
  </section>;
}

function CopyIcon({ copied }: { copied: boolean }) {
  return copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />;
}

export function TeacherProfileAiDialog({ teacherId, draft, onApply, onClose }: {
  teacherId: number; draft: TeacherDirectoryDraft; onApply: (result: ImportResult) => void; onClose: () => void;
}) {
  const t = useT();
  const [tab, setTab] = useState<'template' | 'mcp'>('mcp');
  const [busy, setBusy] = useState(false);
  const id = useId();
  const mcpLabel = t('连接 AI（MCP）', 'Connect AI (MCP)');
  const templateLabel = t('模板导入 / 导出', 'Templates (JSON)');

  return <SettingsDialog label={t('AI 与主页模板', 'AI and profile templates')} heading surface="dialog"
    panelClassName="teacher-ai-dialog" dismissDisabled={busy} onClose={onClose}>
    {close => <>
      <div className="teacher-ai-tabs">
        <LiquidGlassChips role="tablist" ariaLabel={t('AI 与主页模板', 'AI and profile templates')}
          controls={`${id}-${tab}`} value={tab} onChange={setTab}
          items={[{ value: 'mcp', label: mcpLabel }, { value: 'template', label: templateLabel }]} />
      </div>
      <div id={`${id}-mcp`} role="tabpanel" aria-label={mcpLabel} hidden={tab !== 'mcp'} className="teacher-ai-scroll">
        <TeacherProfileMcpKeys teacherId={teacherId} active={tab === 'mcp'} onBusyChange={setBusy} />
      </div>
      <div id={`${id}-template`} role="tabpanel" aria-label={templateLabel} hidden={tab !== 'template'} className="teacher-ai-template-panel">
        <TeacherProfileTemplates draft={draft} busy={busy} onClose={close} onApply={result => { onApply(result); close(); }} />
      </div>
    </>}
  </SettingsDialog>;
}

function TeacherProfileTemplates({ draft, busy, onApply, onClose }: {
  draft: TeacherDirectoryDraft; busy: boolean; onApply: (result: ImportResult) => void; onClose: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const fileRequest = useRef(0);
  const [raw, setRaw] = useState('');
  const [fileError, setFileError] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [includeDraft, setIncludeDraft] = useState(false);
  const [preservePhotos, setPreservePhotos] = useState(true);
  const [mergeProfile, setMergeProfile] = useState<'all' | 'layout_only'>('all');
  const { copy, copiedKey, feedback, reset } = useCopy({ scope: 'teacher-profile-template' });
  const slotLabels = {
    strip: t('横条', 'Strip'), compact: t('小方卡', 'Compact'), byline: t('头像横卡', 'Byline'),
    portrait: t('肖像竖卡', 'Portrait'), portraitShort: t('短竖卡', 'Short portrait'), portraitTall: t('长竖卡', 'Tall portrait'), square: t('封面方卡', 'Square'), feature: t('人物横幅', 'Feature'),
    showcase: t('全景名片', 'Showcase'), cover: t('满图封面', 'Full cover'), coverWide: t('宽幅封面', 'Wide cover'),
    coverStrip: t('横条封面', 'Strip cover'), coverCompact: t('小方卡封面', 'Compact cover'),
    coverPortraitShort: t('短竖卡封面', 'Short portrait cover'), coverPortraitTall: t('长竖卡封面', 'Tall portrait cover'),
    essayStrip: t('编辑风格横条', 'Editorial strip'), essayCompact: t('编辑风格小方卡', 'Editorial compact'),
    essayByline: t('编辑风格横卡', 'Editorial byline'), essayPortraitShort: t('编辑风格短竖卡', 'Editorial short portrait'),
    essayPortraitTall: t('编辑风格长竖卡', 'Editorial tall portrait'), essayFeature: t('编辑风格横幅', 'Editorial feature'),
    essaySquare: t('编辑风格方卡', 'Editorial square'),
    coverFeature: t('横幅封面', 'Landscape cover'), coverSquare: t('方形封面', 'Square cover'), showcaseExtras: t('全景副图', 'Showcase photos'),
  };
  const exported = useMemo(() => JSON.stringify(exportPortableProfile(draft), null, 2), [draft]);
  const preview = useMemo(() => {
    if (!raw.trim() || fileError || readingFile) return null;
    const parsed = parsePortableProfileInput(raw);
    if (!parsed.ok) return { errors: parsed.errors };
    try {
      return { result: applyPortableProfile(draft, parsed.document, { preservePhotos, mergeProfile }) };
    } catch (error) {
      return { errors: error instanceof Error ? error.message.split('\n') : ['document: invalid profile'] };
    }
  }, [draft, raw, preservePhotos, mergeProfile, fileError, readingFile]);
  const result = preview?.result;

  function editRaw(value: string) {
    fileRequest.current++;
    setReadingFile(false);
    setFileError(false);
    setRaw(value);
    reset();
  }

  async function readFile(file?: File) {
    if (!file) return;
    const request = ++fileRequest.current;
    reset();
    setFileError(false);
    setReadingFile(true);
    try {
      if (!/\.json$/i.test(file.name) || file.size > MAX_JSON_SIZE) throw new Error('Invalid JSON file');
      const contents = await file.text();
      if (request === fileRequest.current) setRaw(contents);
    } catch {
      if (request === fileRequest.current) setFileError(true);
    } finally {
      if (request === fileRequest.current) setReadingFile(false);
    }
  }

  function download() {
    const name = (draft.nameZh || draft.nameEn).trim().replace(/[\\/:*?"<>|]/g, '_') || 'teacher';
    const url = URL.createObjectURL(new Blob([exported + '\n'], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}-profile.cuberoot.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <div className="teacher-ai-scroll">
      <Step number="01" title={t('用网页版 AI 生成模板', 'Generate a template with web AI')}>
        <p className="teacher-ai-note">{t(
          '无需配置 MCP。把指令发给任意对话式 AI，让它输出一份主页 JSON。',
          'Send the prompt to any AI chat to generate a homepage JSON file. No MCP setup is needed.',
        )}</p>
        <BoolToggle className="teacher-ai-draft-toggle" value={includeDraft} onChange={setIncludeDraft}
          label={t('附带我当前主页内容（便于在现有基础上优化）', 'Include my current homepage so AI can build on it')} />
        <div className="teacher-ai-actions">
          <button type="button" className="platform-button platform-button-primary"
            onClick={() => void copy(buildTeacherProfileAiPrompt(lang, includeDraft ? draft : undefined), 'prompt')}>
            <CopyIcon copied={copiedKey === 'prompt'} />
            {copiedKey === 'prompt' ? t('已复制提示词', 'Prompt copied') : t('复制 AI 生成提示词', 'Copy AI generation prompt')}
          </button>
          <button type="button" className="teacher-ai-quiet" onClick={download}>
            <Download size={16} aria-hidden />{t('下载 .json 备份', 'Download .json backup')}
          </button>
          <button type="button" className="teacher-ai-quiet" onClick={() => void copy(exported, 'json')}>
            {copiedKey === 'json' ? t('已复制 JSON', 'JSON copied') : t('复制当前 JSON', 'Copy current JSON')}
          </button>
        </div>
      </Step>
      <Step number="02" title={t('导入并预览模板', 'Import and preview the template')}>
        <div className="teacher-ai-row">
          <label htmlFor={inputId} className="teacher-ai-note">{t('粘贴 AI 回复，或拖入 .json 文件', 'Paste the AI reply or drop a .json file')}</label>
          <div className="teacher-ai-actions">
            <button type="button" className="teacher-ai-quiet" onClick={() => fileInput.current?.click()}>{t('选择文件', 'Choose file')}</button>
            <input ref={fileInput} type="file" accept=".json,application/json" hidden
              onChange={event => {
                void readFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }} />
            <button type="button" className="teacher-ai-quiet" disabled={!raw && !fileError && !readingFile} onClick={() => editRaw('')}>
              {t('清空', 'Clear')}
            </button>
          </div>
        </div>
        <textarea id={inputId} className="directory-field-control teacher-ai-json" rows={4} maxLength={MAX_JSON_SIZE}
          value={raw} onChange={event => editRaw(event.target.value)} data-dragging={dragging || undefined}
          onDragOver={event => {
            if (!event.dataTransfer.types.includes('Files')) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            setDragging(false);
            if (!event.dataTransfer.files.length) return;
            event.preventDefault();
            void readFile(event.dataTransfer.files[0]);
          }}
          placeholder={t('支持完整 AI 回复，包括带围栏的 JSON 代码块', 'Accepts the full AI reply, including fenced JSON')} />
        {readingFile && <p className="teacher-ai-note" role="status">{t('正在读取文件…', 'Reading file…')}</p>}
        {fileError && <p className="teacher-ai-status teacher-ai-warning" role="alert">
          {t('请选择可读取且不超过 128 KB 的 .json 文件。', 'Choose a readable .json file up to 128 KB.')}
        </p>}
        <div className="teacher-ai-row teacher-ai-options">
          <BoolToggle value={preservePhotos} onChange={setPreservePhotos}
            label={t('保留我已上传的照片（推荐）', 'Keep my uploaded photos (recommended)')} />
          <LiquidGlassChips ariaLabel={t('导入范围', 'Import scope')} value={mergeProfile} onChange={setMergeProfile}
            items={[
              { value: 'all', label: t('文案 + 布局', 'Copy + layout') },
              { value: 'layout_only', label: t('仅改布局', 'Layout only') },
            ]} />
        </div>
        {!preservePhotos && <p className="teacher-ai-note">
          {t('应用模板时会清除草稿里的原有配图。', 'Applying the template will clear the photos in this draft.')}
        </p>}
        {preview?.errors && <div className="teacher-ai-status teacher-ai-warning">
          <div role="alert">
            <strong>{t('模板需要修正', 'The template needs fixes')}</strong>
            <ul className="teacher-ai-errors">{preview.errors.slice(0, 4).map((error, index) =>
              <li key={index}>{describeValidationError(error, t)}</li>)}</ul>
            {preview.errors.length > 4 && <p className="teacher-ai-note">
              {t(`共 ${preview.errors.length} 条错误，可一键复制全部。`, `${preview.errors.length} errors in total. Copy to include them all.`)}
            </p>}
          </div>
          <button type="button" className="teacher-ai-quiet" onClick={() => void copy([
            t('请根据以下校验错误修正刚才的 CubeRoot 主页模板，并重新输出完整 JSON。', 'Fix the CubeRoot homepage template using these validation errors, then return the complete JSON.'),
            ...(preview.errors ?? []).map(error => `- ${error}`),
          ].join('\n'), 'errors')}>
            <CopyIcon copied={copiedKey === 'errors'} />
            {copiedKey === 'errors' ? t('已复制错误', 'Errors copied') : t('复制错误发给 AI 修正', 'Copy errors for AI to fix')}
          </button>
        </div>}
        {result && <div className="teacher-ai-preview">
          <p className="teacher-ai-status teacher-ai-success" role="status">
            <Check size={16} aria-hidden />
            {t(`格式有效，共 ${result.draft.profileLayout.blocks.length} 个组件`, `Valid template with ${result.draft.profileLayout.blocks.length} blocks`)}
          </p>
          {result.missingPhotos.length ? <>
            <h4>{t(`待补照片（${result.missingPhotos.length} 处）`, `Photos to add (${result.missingPhotos.length})`)}</h4>
            <ul className="teacher-ai-photo-list">{result.missingPhotos.map((slot, index) => {
              const block = result.draft.profileLayout.blocks.find(item => teacherProfileBlockId(item) === slot.blockId);
              const hint = localDirectoryText(slot.hintZh ?? '', slot.hintEn ?? '');
              return <li key={`${slot.blockId}-${slot.slot ?? ''}-${index}`}>
                <div className="teacher-ai-row">
                  <strong>{block ? blockLabel(block) : slot.blockId}</strong>
                  {slot.slot && <span>{slotLabels[slot.slot]}</span>}
                  <span className="teacher-ai-badge">{slot.ratioLabel}</span>
                </div>
                <p className="teacher-ai-note">{t('建议', 'Suggested')}{' '}{slot.recommendedPx.join(' × ')} px</p>
                {hint && <p className="teacher-ai-note">{hint}</p>}
              </li>;
            })}</ul>
          </> : <p className="teacher-ai-note teacher-ai-check"><Check size={16} aria-hidden />
            {t('所需照片已全部就绪', 'All required photos are ready')}
          </p>}
          {result.warnings.length > 0 && <p className="teacher-ai-note">
            {t('被替换组件的图片仍保留在照片库。', 'Photos from replaced blocks stay in the photo library.')}
          </p>}
        </div>}
        {feedback?.copied === false && <p className="teacher-ai-note" role="status">{t('复制失败，请重试。', 'Could not copy. Try again.')}</p>}
      </Step>
    </div>
    <footer className="teacher-ai-actions teacher-ai-footer">
      <button type="button" className="teacher-ai-quiet" disabled={busy} onClick={onClose}>{t('取消', 'Cancel')}</button>
      <button type="button" className="platform-button platform-button-primary" disabled={!result || busy}
        onClick={() => { if (result) onApply(result); }}>{t('应用到画布（可撤销）', 'Apply to canvas (undo available)')}</button>
    </footer>
  </>;
}

type KeyError = 'create' | 'limit' | 'revoke';

function TeacherProfileMcpKeys({ teacherId, active, onBusyChange }: {
  teacherId: number; active: boolean; onBusyChange: (busy: boolean) => void;
}) {
  const t = useT();
  const lang = useLang();
  const [format, setFormat] = useState<TeacherProfileMcpFormat>('json');
  const [tokens, setTokens] = useState<TeacherMcpToken[]>();
  const [loadError, setLoadError] = useState(false);
  const [label, setLabel] = useState('');
  const [scope, setScope] = useState<'read' | 'write'>('write');
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [issued, setIssued] = useState<{ token: string; record: TeacherMcpToken }>();
  const [now, setNow] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [manualCopy, setManualCopy] = useState<'config' | 'bundle'>();
  const [pending, setPending] = useState<'copy' | 'revoke'>();
  const operation = useRef(false);
  const [confirmRevoke, setConfirmRevoke] = useState<string>();
  const [error, setError] = useState<KeyError>();
  const keyList = useRef<HTMLElement>(null);
  const manualInput = useRef<HTMLTextAreaElement>(null);
  const keyHeading = useId();
  const { copy, copiedKey, feedback } = useCopy({ scope: 'teacher-profile-mcp' });
  const config = useCopy({ scope: 'teacher-profile-mcp-config', persist: 'all' });
  const endpoint = new URL(apiUrl('/v1/mcp/teacher-profile'), window.location.origin).href;
  const formats = { json: t('通用 JSON', 'Universal JSON'), toml: t('Codex (TOML)', 'Codex (TOML)'), text: t('地址与密钥', 'URL & key') };
  const scopeLabels = { read: t('仅读取', 'Read only'), write: t('读写主页', 'Read and write') };
  const daysLabel = (value: number) => t(`${value} 天`, `${value} days`);
  const prompt = buildTeacherProfileMcpPrompt(lang);
  const availableKey = issued && Date.parse(issued.record.expiresAt) > now ? issued : undefined;
  const activeTokens = useMemo(() => tokens?.filter(record => isActive(record, now)) ?? [], [tokens, now]);
  const history = tokens?.filter(record => !isActive(record, now)) ?? [];

  useEffect(() => {
    let live = true;
    void listTeacherMcpTokens(teacherId).then(records => {
      if (!live) return;
      setNow(Date.now());
      setTokens(current => current ? [...current, ...records.filter(record => !current.some(item => item.id === record.id))] : records);
    }).catch(() => { if (live) setLoadError(true); });
    return () => { live = false; };
  }, [teacherId]);

  useEffect(() => {
    const expires = activeTokens.reduce((soonest, record) => Math.min(soonest, Date.parse(record.expiresAt)), Infinity);
    if (!Number.isFinite(expires)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(0, expires - Date.now())));
    return () => window.clearTimeout(timer);
  }, [activeTokens]);

  useLayoutEffect(() => {
    if (active && manualCopy && manualInput.current) {
      manualInput.current.focus({ preventScroll: true });
      manualInput.current.select();
      manualInput.current.scrollIntoView({ block: 'nearest' });
    }
  }, [active, format, manualCopy]);

  useEffect(() => {
    if (active && error === 'limit') {
      keyList.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [active, error]);

  function configuration(target: TeacherProfileMcpFormat, secret: string, kind: 'config' | 'bundle' = 'config') {
    const contents = formatTeacherProfileMcpConfig(target, endpoint, secret);
    if (kind === 'config') return contents;
    return [
      `## ${t('MCP 连接配置', 'MCP configuration')} (${formats[target]})`,
      '```' + target + '\n' + contents + '\n```',
      `## ${t('发给 AI 的开场指令', 'Opening instructions for AI')}`,
      prompt,
    ].join('\n\n');
  }

  async function copyConfiguration(target: TeacherProfileMcpFormat, kind: 'config' | 'bundle', replace = false) {
    if (operation.current) return;
    operation.current = true;
    onBusyChange(true);
    setPending('copy');
    setError(undefined);
    setManualCopy(undefined);
    config.reset();

    const key = !replace && issued && Date.parse(issued.record.expiresAt) > Date.now() ? issued : undefined;
    const material = key ? Promise.resolve(key) : createTeacherMcpToken(teacherId, {
      label: label.trim() || `MCP ${formats[target]} ${platformLocalDateTime(new Date()).slice(5, 10)}`,
      scope, expiresInDays: days,
    }).then(result => {
      setNow(Date.now());
      setIssued(result);
      setTokens(previous => [result.record, ...(previous ?? []).filter(record => record.id !== result.record.id)]);
      setRevealed(false);
      setLabel('');
      return result;
    });
    const readConfig = async () => configuration(target, (await material).token, kind);
    try {
      const [copied] = await Promise.all([config.copyWith(async () => {
        if (!key && typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
          try {
            // Start the write during the click, while Safari still has user activation.
            const blob = readConfig().then(value => new Blob([value], { type: 'text/plain' }));
            void blob.catch(() => {});
            await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
            return;
          } catch { /* Try the shared clipboard transport before offering manual copy. */ }
        }
        await writeClipboardText(await readConfig());
      }, kind), material]);
      if (!copied) setManualCopy(kind);
    } catch (cause) {
      // handleApi exposes the token-limit response message; other failures share one recovery message.
      const limit = cause instanceof Error && cause.message === 'Five active keys allowed';
      setError(limit ? 'limit' : 'create');
      if (limit) {
        try {
          setTokens(await listTeacherMcpTokens(teacherId));
          setLoadError(false);
        } catch { setLoadError(true); }
      }
    } finally {
      operation.current = false;
      setPending(undefined);
      onBusyChange(false);
    }
  }

  async function revoke(record: TeacherMcpToken) {
    if (operation.current) return;
    operation.current = true;
    onBusyChange(true);
    setPending('revoke');
    setError(undefined);
    try {
      await revokeTeacherMcpToken(teacherId, record.id);
      const revoked = { ...record, revokedAt: new Date().toISOString() };
      setTokens(previous => previous?.map(item => item.id === record.id ? revoked : item));
      setConfirmRevoke(undefined);
      if (issued?.record.id === record.id) {
        setIssued(undefined);
        setRevealed(false);
        setManualCopy(undefined);
        config.reset();
      }
    } catch {
      setError('revoke');
    } finally {
      operation.current = false;
      setPending(undefined);
      onBusyChange(false);
    }
  }

  function changeFormat(value: TeacherProfileMcpFormat) {
    if (value === format || operation.current) return;
    setFormat(value);
    if (issued && isActive(issued.record, Date.now())) void copyConfiguration(value, 'config');
  }

  function tokenRow(record: TeacherMcpToken, historical = false) {
    const expiry = platformLocalDateTime(record.expiresAt).slice(0, 10);
    const lastUsed = platformLocalDateTime(record.lastUsedAt).slice(5, 16).replace('T', ' ');
    return <li key={record.id}>
      <div className="teacher-ai-token-info">
        <div className="teacher-ai-token-name">
          <strong>{platformDisplayText(record.label)}</strong>
          <span className="teacher-ai-badge">{record.scopes.includes('profile:write') ? t('读写', 'Read / write') : t('只读', 'Read only')}</span>
        </div>
        <p className="teacher-ai-note teacher-ai-token-details">
          <code>{record.tokenPrefix}…</code>
          <span>{t(`到期 ${expiry}`, `Expires ${expiry}`)}</span>
          <span>{lastUsed ? t(`最近使用 ${lastUsed}`, `Last used ${lastUsed}`) : t('尚未使用', 'Unused')}</span>
          {historical && <span>{record.revokedAt ? t('已吊销', 'Revoked') : t('已过期', 'Expired')}</span>}
        </p>
      </div>
      {!historical && <div className="teacher-ai-actions teacher-ai-revoke">
        {confirmRevoke === record.id ? <>
          <button type="button" className="teacher-ai-quiet" disabled={!!pending} onClick={() => setConfirmRevoke(undefined)}>
            {t('取消', 'Cancel')}
          </button>
          <button type="button" className="teacher-ai-quiet teacher-ai-danger" disabled={!!pending} onClick={() => void revoke(record)}>
            {t('确认吊销', 'Confirm revoke')}
          </button>
        </> : <button type="button" className="teacher-ai-quiet" disabled={!!pending} onClick={() => setConfirmRevoke(record.id)}>
          {t('吊销', 'Revoke')}
        </button>}
      </div>}
    </li>;
  }

  const secret = availableKey?.token;
  const displayToken = secret ? (revealed ? secret : `${secret.slice(0, 10)}******${secret.slice(-4)}`)
    : t('<点击上方按钮自动生成专属密钥>', '<Generate your key with the button above>');
  const configCopied = Boolean(secret && config.copiedKey === 'config');
  const configLabel = configCopied ? t('已生成并复制配置', 'Key generated and config copied')
    : secret ? t('复制 MCP 配置', 'Copy MCP configuration') : t('生成密钥并复制配置', 'Generate key and copy config');

  return <>
    <p className="teacher-ai-intro">{t(
      '连接后，Claude、Cursor、Codex、Antigravity 等支持 MCP 的 AI 可帮你排版、修改文案、配置智能卡片和无边框样式。',
      'Once connected, MCP-compatible AI tools such as Claude, Cursor, Codex, and Antigravity can arrange your layout, revise copy, configure smart cards, and set a borderless style.',
    )}<br />{t(
      '原有照片会被自动保留，未公开主页也不会被擅自公开。',
      'Your uploaded photos stay intact, and visibility is never changed automatically.',
    )}</p>
    <Step number="01" title={t('生成并复制 MCP 配置', 'Generate and copy MCP configuration')}>
      <div className="teacher-ai-band">
        <LiquidGlassChips ariaLabel={t('MCP 配置格式', 'MCP configuration format')} value={format} onChange={changeFormat}
          items={(['json', 'toml', 'text'] as const).map(value => ({ value, label: formats[value], disabled: !!pending }))} />
        <div className="teacher-ai-actions">
          <button type="button" className="platform-button platform-button-primary" disabled={!!pending}
            onClick={() => void copyConfiguration(format, 'config')}>
            {secret ? <CopyIcon copied={configCopied} /> : <Sparkles size={16} aria-hidden />}
            {pending === 'copy' ? t('正在准备配置…', 'Preparing configuration…') : configLabel}
          </button>
          {secret && <button type="button" className="teacher-ai-quiet" disabled={!!pending}
            onClick={() => void copyConfiguration(format, 'config', true)}>{t('新建另一把', 'Generate another key')}</button>}
        </div>
      </div>
      {error === 'create' && <p className="teacher-ai-status teacher-ai-warning" role="alert">
        {t('暂时无法生成密钥，请确认讲师资格有效后重试。', 'Could not generate a key. Check that your instructor access is active and try again.')}
      </p>}
      {secret && <div className="teacher-ai-row teacher-ai-secret">
        <p className="teacher-ai-note">{t('关闭窗口后不再显示明文密钥。', 'The full key is available until you close this dialog.')}</p>
        <button type="button" className="teacher-ai-quiet" aria-expanded={revealed || !!manualCopy} onClick={() => {
          setRevealed(!revealed && !manualCopy);
          setManualCopy(undefined);
        }}>{revealed || manualCopy ? t('隐藏', 'Hide') : t('显示', 'Show')}</button>
      </div>}
      {secret && manualCopy ? <>
        <p className="teacher-ai-note" role="status">
          {t('浏览器未允许自动复制。内容已选中，请按 ⌘C / Ctrl+C 手动复制。', 'Automatic copy was blocked. Press ⌘C / Ctrl+C to copy the selected text.')}
        </p>
        <textarea ref={manualInput} className="teacher-ai-code teacher-ai-manual" readOnly rows={7}
          aria-label={t('手动复制配置', 'Copy configuration manually')} value={configuration(format, secret, manualCopy)} />
      </> : <pre className="teacher-ai-code"><code>{configuration(format, displayToken)}</code></pre>}
      <p className="teacher-ai-note">{t('粘贴到 AI 工具的 MCP 设置中即可。', 'Paste this into your AI tool’s MCP settings.')}</p>
      <details className="teacher-ai-details">
        <MoreToggle as="summary" tabIndex={0}>{t('自定义名称、权限与有效期', 'Customize key name, permissions and expiry')}</MoreToggle>
        <div className="teacher-ai-key-fields">
          <label><span>{t('名称备注（可选）', 'Key name (optional)')}</span>
            <input value={label} className="directory-field-control teacher-ai-key-name" maxLength={80}
              onChange={event => setLabel(event.target.value)} placeholder={t('留空自动命名', 'Leave blank to name automatically')} />
          </label>
          <div><span>{t('权限', 'Permission')}</span>
            <CompactSelect value={scope} label={scopeLabels[scope]} ariaLabel={t('权限', 'Permission')} showArrow
              items={[{ value: 'write', label: scopeLabels.write }, { value: 'read', label: scopeLabels.read }]}
              onChange={value => setScope(value === 'write' ? 'write' : 'read')} />
          </div>
          <div><span>{t('有效期', 'Expiry')}</span>
            <CompactSelect value={String(days)} label={daysLabel(days)} ariaLabel={t('有效期', 'Expiry')} showArrow
              items={([7, 30, 90] as const).map(value => ({ value: String(value), label: daysLabel(value) }))}
              onChange={value => setDays(Number(value) as 7 | 30 | 90)} />
          </div>
        </div>
        <p className="teacher-ai-note">{t('这些选项将在下次生成密钥时生效。', 'These options apply the next time a key is generated.')}</p>
        <button type="button" className="teacher-ai-quiet" onClick={() => void copy(endpoint, 'endpoint')}>
          <CopyIcon copied={copiedKey === 'endpoint'} />
          {copiedKey === 'endpoint' ? t('已复制地址', 'Address copied') : t('复制 MCP 端点地址', 'Copy MCP endpoint')}
        </button>
      </details>
    </Step>
    <Step number="02" title={t('把开场指令发给 AI', 'Send the opening instructions to AI')}>
      <p className="teacher-ai-note">{t(
        '连上 MCP 后，把这段指令和你的自我介绍发给 AI。它会帮你搭好整页并列出待补照片，做完后刷新本页补图即可。',
        'Once connected, send these instructions and your introduction to the AI. It will build the page and list any missing photos. Refresh this page afterward to add them.',
      )}</p>
      <div className="teacher-ai-actions">
        <button type="button" className="platform-button" onClick={() => void copy(prompt, 'prompt')}>
          <CopyIcon copied={copiedKey === 'prompt'} />
          {copiedKey === 'prompt' ? t('已复制指令', 'Instructions copied') : t('复制 AI 对话指令', 'Copy AI chat instructions')}
        </button>
        <button type="button" className="teacher-ai-quiet" disabled={!!pending} onClick={() => void copyConfiguration(format, 'bundle')}>
          {secret && config.copiedKey === 'bundle' ? t('已复制配置与指令', 'Config and instructions copied')
            : t('一键复制「配置 + 指令」合集', 'Copy config + instructions')}
        </button>
      </div>
      {feedback?.copied === false && <p className="teacher-ai-note" role="status">{t('复制失败，请重试。', 'Could not copy. Try again.')}</p>}
    </Step>
    <section className="teacher-ai-keys" ref={keyList} aria-labelledby={keyHeading} data-highlight={error === 'limit' || undefined}>
      <h3 id={keyHeading}>{tokens ? t(`生效中的密钥（${activeTokens.length} / 5）`, `Active keys (${activeTokens.length} / 5)`) : t('生效中的密钥', 'Active keys')}</h3>
      {error === 'limit' && <p className="teacher-ai-status teacher-ai-warning" role="alert">{t(
        '生效中的密钥已达 5 把上限，请先在下方吊销一把不再使用的旧密钥。',
        'You have reached the limit of five active keys. Revoke a key you no longer use below.',
      )}</p>}
      {error === 'revoke' && <p className="teacher-ai-status teacher-ai-warning" role="alert">
        {t('吊销失败，请重试。', 'Could not revoke the key. Try again.')}
      </p>}
      {loadError && <p className="teacher-ai-note" role="status">{t('暂时无法读取完整密钥列表。', 'The full key list is temporarily unavailable.')}</p>}
      {!tokens && !loadError && <p className="teacher-ai-note" role="status">{t('正在读取密钥…', 'Loading keys…')}</p>}
      {activeTokens.length > 0 && <ul className="teacher-ai-token-list">{activeTokens.map(record => tokenRow(record))}</ul>}
      {tokens && !activeTokens.length && !loadError && <p className="teacher-ai-note">
        {t('点击上方按钮即可自动生成第一把密钥。', 'Use the button above to generate your first key.')}
      </p>}
      {history.length > 0 && <details className="teacher-ai-details">
        <MoreToggle as="summary" tabIndex={0}>{t(`历史记录（${history.length} 条已失效）`, `History (${history.length} inactive)`)}</MoreToggle>
        <ul className="teacher-ai-token-list">{history.map(record => tokenRow(record, true))}</ul>
      </details>}
    </section>
  </>;
}
