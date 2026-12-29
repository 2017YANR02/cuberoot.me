import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, FileCode2, Files } from 'lucide-react';
import { sourceBytes, type RadioRoom, type ReviewResult, type ReviewSelection, type Revision } from './radio-model.ts';
import { credentials } from './credentials.ts';
import { explain, request, tr } from './local.ts';
import './radio-review.css';

function Compare({ patch }: { patch: Revision }) {
  const [copied, show] = useState<'ok' | 'manual'>();
  const [before, open] = useState(!patch.replace);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(patch.replace);
      show('ok');
    } catch {
      show('manual');
    }
  };
  return (
    <>
      <div className="radio-diff-legend">
        <button type="button" className="radio-action" aria-pressed={before} onClick={() => open(!before)}>
          {tr({ zh: '对照原文', en: 'Compare original' })}
        </button>
        {patch.replace && (
          <button type="button" className="action primary" onClick={() => void copy()}>
            {copied === 'ok' ? <Check size={15} /> : <Copy size={15} />}
            {copied === 'ok' ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制替换内容', en: 'Copy replacement' })}
          </button>
        )}
      </div>
      {copied === 'manual' && (
        <p role="status">
          {tr({
            zh: '剪贴板不可用。可选中下方替换内容手动复制。',
            en: 'Clipboard unavailable. Select the suggested code to copy it manually.',
          })}
        </p>
      )}
      <div className="radio-diff">
        {before && (
          <section>
            <h3>{tr({ zh: '提交时的原文', en: 'Original at submission' })}</h3>
            <pre tabIndex={0}>
              <code>{patch.prior || tr({ zh: '空行', en: 'Empty line' })}</code>
            </pre>
          </section>
        )}
        <section>
          <h3>{tr({ zh: '员工提议', en: 'Proposed replacement' })}</h3>
          <pre tabIndex={0}>
            <code>{patch.replace || tr({ zh: '删除所选行', en: 'Delete these lines' })}</code>
          </pre>
        </section>
      </div>
    </>
  );
}
const keyOf = (p: Pick<Revision, 'file' | 'start' | 'end'>) => p.file + '#' + p.start + '-' + p.end;
const labels: Record<ReviewResult, string> = tr({
  zh: { pending: '待复核', applied: '已合入本地', adapted: '调整后合入', skipped: '未采用' },
  en: { pending: 'For review', applied: 'Applied locally', adapted: 'Adapted locally', skipped: 'Skipped' },
});

// Reassemble the operator's original file entirely in the browser. Never
// send a replacement file back to the office or overwrite a path on disk.
function Assemble({ items }: { items: Revision[] }) {
  const picker = useRef<HTMLInputElement>(null);
  const [text, show] = useState<string>();
  const [state, set] = useState<'loading' | 'invalid' | 'copy' | 'manual'>();
  if (!items.length) return null;
  const filename = items[0].file;
  async function assemble(file: File) {
    set('loading');
    show(undefined);
    try {
      if (file.name !== filename || file.size > sourceBytes) throw Error();
      const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
      if (
        credentials.test(source) ||
        source.includes('\0') ||
        /\r(?!\n)/.test(source) ||
        (source.includes('\r\n') && /(^|[^\r])\n/.test(source))
      )
        throw Error();
      const eol = source.includes('\r\n') ? '\r\n' : '\n';
      const lines = source.split(eol);
      for (const row of items.slice().sort((a, b) => b.start - a.start)) {
        if (row.end > lines.length || lines.slice(row.start - 1, row.end).join('\n') !== row.prior) throw Error();
        lines.splice(row.start - 1, row.end - row.start + 1, ...(row.replace === '' ? [] : row.replace.split(/\r?\n/)));
      }
      const result = lines.join(eol);
      if (credentials.test(result)) throw Error();
      show(result);
      set(undefined);
    } catch {
      set('invalid');
    }
  }
  return (
    <details className="radio-assemble">
      <summary>
        <Files size={14} />
        {tr({ zh: '生成整份合并稿', en: 'Assemble file' })}
      </summary>
      <p>
        {tr({
          zh:
            '选择开工时的 ' +
            filename +
            '，逐段核对原文后，合并 ' +
            items.length +
            ' 处提议。仅在当前窗口处理，不上传或改写文件。',
          en:
            'Select the original ' +
            filename +
            ' to verify and combine ' +
            items.length +
            ' proposals here. No uploads or writes to disk.',
        })}
      </p>
      <input
        hidden
        ref={picker}
        type="file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void assemble(file);
        }}
      />
      <button
        className="action secondary"
        type="button"
        disabled={state === 'loading'}
        onClick={() => picker.current?.click()}
      >
        {tr({ zh: '选取原文件', en: 'Choose original' })}
      </button>
      {text !== undefined && (
        <>
          <button
            className="action primary"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                set('copy');
              } catch {
                set('manual');
              }
            }}
          >
            {state === 'copy' ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制合并稿', en: 'Copy file' })}
          </button>
          <textarea
            readOnly
            value={text}
            spellCheck={false}
            aria-label={tr({ zh: '整份合并稿', en: 'Combined source' })}
            onFocus={(e) => e.target.select()}
          />
        </>
      )}
      {state === 'manual' && (
        <p role="status">{tr({ zh: '请选中合并稿手动复制。', en: 'Select the file and copy manually.' })}</p>
      )}
      {state === 'invalid' && (
        <p role="alert">
          {tr({
            zh: '无法合并。请检查文件名、原文行号和内容，使用不含凭证的 UTF-8 原文件。',
            en: 'Cannot merge. Check the name, line positions and original text. Use a UTF-8 file without credentials.',
          })}
        </p>
      )}
    </details>
  );
}

function Decision({
  rows,
  item,
  busy,
  review,
}: {
  rows: Revision[];
  item: Revision;
  busy: boolean;
  review: (selection: ReviewSelection) => Promise<void>;
}) {
  const [batch, all] = useState(false);
  const [error, warn] = useState('');
  const outcome = item.outcome === 'replaced' ? 'pending' : (item.outcome ?? 'pending');
  const [choice, choose] = useState<ReviewResult>(outcome);
  const selected = batch ? rows : [item];
  const same = selected.every((s) => (s.outcome ?? 'pending') === choice);
  const include = rows.filter((r) => r.outcome !== 'skipped');
  return (
    <>
      <div className="radio-decision">
        <select
          aria-label={tr({ zh: '复核结论', en: 'Review decision' })}
          disabled={busy}
          value={choice}
          onChange={(e) => choose(e.target.value as ReviewResult)}
        >
          {Object.entries(labels).map(([key, value]) => (
            <option key={key} value={key}>
              {value}
            </option>
          ))}
        </select>
        {rows.length > 1 && (
          <label>
            <input type="checkbox" disabled={busy} checked={batch} onChange={(e) => all(e.target.checked)} />
            {tr({ zh: '本文件全部 ' + rows.length + ' 处', en: 'All ' + rows.length + ' in this file' })}
          </label>
        )}
        <button
          className="action secondary"
          type="button"
          disabled={busy || same}
          onClick={async () => {
            warn('');
            try {
              await review({ file: item.file, start: batch ? undefined : item.start, outcome: choice });
              all(false);
            } catch (e) {
              warn(explain(e));
            }
          }}
        >
          {tr({ zh: '记录结论', en: 'Record decision' })}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="radio-decision-caption">
        {tr({
          zh: '只记录你对本地文件的处理结果，不改动源码。',
          en: 'Records your decision only. No source files are changed.',
        })}
      </p>
      {include.every((e) => !e.outcome) && <Assemble key={include.map(keyOf).join('|')} items={include} />}
    </>
  );
}

export function RadioReview({
  project,
  room,
  close,
  busy,
  review,
}: {
  project: string;
  room: RadioRoom;
  close: () => void;
  busy: boolean;
  review: (selection: ReviewSelection) => Promise<void>;
}) {
  const [data, set] = useState<Revision[]>([]);
  const [key, pick] = useState('');
  const [error, warn] = useState('');
  const [retry, again] = useState(0);
  useEffect(() => {
    const signal = new AbortController();
    void request<Revision[]>(
      project,
      'radio',
      { type: 'changes', id: room.id },
      AbortSignal.any([signal.signal, AbortSignal.timeout(12000)])
    ).then(
      (items) => {
        if (signal.signal.aborted) return;
        set(items.sort((a, b) => a.file.localeCompare(b.file) || a.start - b.start));
        warn('');
      },
      (err) => {
        if (!signal.signal.aborted) warn(explain(err));
      }
    );
    return () => signal.abort();
  }, [project, room.id, room.edits?.length, retry]);
  const names = new Map(room.seats.map((s) => [s.id, s.name]));
  const results = new Map(room.edits?.map((e) => [keyOf(e), e.outcome]));
  const rows = data.map((row) => ({ ...row, outcome: results.get(keyOf(row)) }));
  const selected = rows.find((i) => keyOf(i) === key) ?? rows[0];
  const processed = rows.filter((row) => !!row.outcome).length;
  return (
    <div className="radio-review">
      <div className="radio-review-top">
        <button type="button" className="radio-action" onClick={close}>
          <ArrowLeft size={15} />
          {tr({ zh: '回到讨论', en: 'Back to discussion' })}
        </button>
        <p>
          {room.endedAt && (
            <strong>
              {tr({ zh: '已复核 ', en: 'Reviewed ' })}
              {processed}/{rows.length}
            </strong>
          )}
          {tr({
            zh: '每段只展示最后一次提议，行号对应开工时的文件。复核后的改动请以项目源文件为准。',
            en: 'Latest proposals only. Line numbers refer to the starting snapshot. Check the project for subsequent edits.',
          })}
        </p>
      </div>
      {error && (
        <p role="alert">
          {error}{' '}
          <button type="button" className="plain" onClick={() => again((i) => i + 1)}>
            {tr({ zh: '重试', en: 'Retry' })}
          </button>
        </p>
      )}
      {!selected && !error && <p role="status">{tr({ zh: '正在读取代码提议…', en: 'Opening proposed changes…' })}</p>}
      {selected && (
        <div className="radio-workdesk">
          <nav aria-label={tr({ zh: '各文件修改', en: 'Proposed changes' })}>
            {rows.map((item) => (
              <button
                type="button"
                key={keyOf(item)}
                onClick={() => pick(keyOf(item))}
                aria-current={item === selected}
              >
                <strong>
                  <FileCode2 size={14} />
                  <code>{item.file}</code>
                </strong>
                <span>
                  {names.get(item.by)}　L{item.start}
                  {item.end !== item.start ? '–' + item.end : ''}
                  {item.outcome && item.outcome !== 'replaced' && '　' + labels[item.outcome]}
                </span>
                <b>{item.summary}</b>
              </button>
            ))}
          </nav>
          <article key={keyOf(selected)}>
            <div className="radio-diff-title">
              <h3>{selected.file}</h3>
              <code>
                L{selected.start}
                {selected.end !== selected.start ? '–' + selected.end : ''}
              </code>
              <span>{names.get(selected.by)}</span>
              <b>{selected.outcome && selected.outcome !== 'replaced' ? labels[selected.outcome] : labels.pending}</b>
            </div>
            <p>{selected.summary}</p>
            {room.endedAt && (
              <Decision
                key={room.revision}
                busy={busy}
                review={review}
                item={selected}
                rows={rows.filter((r) => r.file === selected.file)}
              />
            )}
            <Compare key={selected.at} patch={selected} />
          </article>
        </div>
      )}
    </div>
  );
}
