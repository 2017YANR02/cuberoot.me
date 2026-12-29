import { useRef, useState } from 'react';
import { FileCode2, X, Paperclip } from 'lucide-react';
import { type WorkFile, type RadioRole, codeFilename, fileLimit, sourceBytes } from './radio-model.ts';
import { credentials } from './credentials.ts';
import { tr, issues } from './local.ts';
import './radio-files.css';

// Keep the stable roster key until launch, so removing a seat cannot grant
// edit rights to the next person in the list.
export type SelectedSource = Omit<WorkFile, 'owner'> & { key?: number };
type Props = {
  roster: (RadioRole & { key: number })[];
  files: SelectedSource[];
  change: (items: SelectedSource[]) => void;
  loading: boolean;
  lock: (b: boolean) => void;
};
export function RadioFiles({ files, change, roster, loading, lock }: Props) {
  const chooser = useRef<HTMLInputElement>(null);
  const [problem, warn] = useState('');
  const [over, hover] = useState(false);
  const [pasting, paste] = useState(false);
  const [filename, rename] = useState('');
  const [text, edit] = useState('');
  const busy = useRef(false);
  const full = tr({
    zh: '最多选择 12 份文件，编码后合计不超过 210 KB。',
    en: 'Choose up to 12 files, 210 KB total after encoding.',
  });
  const invalid = tr({
    zh: '请使用不重名的 TS、TSX、CSS、JS、JSX 或 MD 文本文件，文件名仅含英文、数字、短横线、下划线或点。',
    en: 'Use unique TS, TSX, CSS, JS, JSX or MD text files. Use English letters, digits, dashes, underscores and periods in filenames.',
  });
  function append(batch: SelectedSource[]) {
    const items = [...files, ...batch];
    const keys = items.map((f) => f.name.toLowerCase());
    if (
      new Set(keys).size !== items.length ||
      batch.some(
        (f) =>
          !codeFilename.test(f.name) || f.source.length > 180000 || /[\u0000\u202a-\u202e\u2066-\u2069]/.test(f.source)
      )
    )
      throw Error(invalid);
    if (
      items.length > fileLimit ||
      new TextEncoder().encode(JSON.stringify(items)).length + items.length * 16 > sourceBytes
    )
      throw Error(full);
    if (batch.some((f) => credentials.test(f.source) || credentials.test(f.name))) throw Error(issues.private_input);
    change(items);
    warn('');
  }
  async function add(list: File[]) {
    if (busy.current || !list.length) return;
    busy.current = true;
    lock(true);
    try {
      if (list.length + files.length > fileLimit || list.reduce((sum, f) => sum + f.size, 0) > sourceBytes)
        throw Error(full);
      if (list.some((file) => !codeFilename.test(file.name))) throw Error(invalid);
      const entries = await Promise.all(
        list.map(async (file) => ({
          name: file.name,
          source: new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()),
        }))
      );
      append(entries);
    } catch (e) {
      warn(e instanceof Error && !(e instanceof TypeError) ? e.message : invalid);
    } finally {
      busy.current = false;
      lock(false);
    }
  }
  const hint = tr({ zh: '附上代码', en: 'Attach code' });
  const extra = tr({ zh: '粘贴片段', en: 'Paste source' });
  return (
    <div
      className="radio-files"
      data-over={over}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes('Files')) hover(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hover(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        hover(false);
        if (!chooser.current?.matches(':disabled')) void add(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="radio-file-row">
        <input
          type="file"
          multiple
          accept=".js,.jsx,.ts,.tsx,.css,.md"
          ref={chooser}
          hidden
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            e.target.value = '';
            void add(list);
          }}
        />
        <button
          type="button"
          className="radio-action"
          onClick={() => chooser.current?.click()}
          disabled={loading || files.length >= fileLimit}
        >
          <Paperclip size={15} />
          {hint}
        </button>
        <button
          type="button"
          className="plain"
          onClick={() => {
            paste(!pasting);
            warn('');
          }}
          aria-expanded={pasting}
          disabled={loading || files.length >= fileLimit}
        >
          {pasting ? tr({ zh: '收起', en: 'Close' }) : extra}
        </button>
        <span>
          {loading ? tr({ zh: '正在读取', en: 'Reading…' }) : tr({ zh: '或拖入文件', en: 'or drop files here' })}
        </span>
      </div>
      {pasting && (
        <div className="radio-paste">
          <input
            type="text"
            spellCheck={false}
            aria-label={tr({ zh: '文件名', en: 'Filename' })}
            placeholder="example.tsx"
            value={filename}
            onChange={(e) => rename(e.target.value)}
          />
          <textarea
            value={text}
            spellCheck={false}
            onChange={(e) => edit(e.target.value)}
            aria-label={extra}
            placeholder={tr({ zh: '粘贴可供本班员工查看的内容', en: 'Paste content for this shift' })}
          />
          <button
            type="button"
            className="action secondary"
            disabled={loading || !filename.trim() || !text.trim()}
            onClick={() => {
              try {
                append([{ name: filename.trim(), source: text }]);
                edit('');
                rename('');
                paste(false);
              } catch (e) {
                warn(e instanceof Error ? e.message : invalid);
              }
            }}
          >
            {tr({ zh: '添加到工作单', en: 'Add to brief' })}
          </button>
        </div>
      )}
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      {files.map((f) => (
        <div key={f.name} className="radio-file-row">
          <FileCode2 size={15} />
          <code title={f.name}>{f.name}</code>
          <select
            value={f.key ?? ''}
            disabled={loading}
            aria-label={tr({ zh: '修改负责人', en: 'Editor' }) + ' ' + f.name}
            onChange={(e) =>
              change(
                files.map((i) =>
                  i === f ? { ...i, key: e.target.value === '' ? undefined : Number(e.target.value) } : i
                )
              )
            }
          >
            <option value="">{tr({ zh: '仅供参考', en: 'Reference' })}</option>
            {roster.map((s, i) => (
              <option key={s.key} value={s.key}>
                {String.fromCharCode(65 + i)}　{s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="plain"
            disabled={loading}
            aria-label={tr({ zh: '移除 ', en: 'Remove ' }) + f.name}
            onClick={() => {
              change(files.filter((i) => i !== f));
              warn('');
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
      {files.length > 0 && (
        <p>
          {tr({
            zh: '上班后，本班全员可通过 Codex 阅读附件。请为需要修改的文件指定负责人。修改建议保存在本机，原文件不会自动改写。请勿附带凭证或私人资料。',
            en: 'On starting, the crew can read these files via Codex. Assign an editor for each file to change. Suggestions stay in the local log. Original files stay untouched. Exclude secrets and private data.',
          })}
        </p>
      )}
    </div>
  );
}
