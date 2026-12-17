import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Check, Copy, Download, Pencil, Trash2, X } from '@app-foundation/icons/lucide';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import SearchInput from '@/components/SearchInput';
import { SiteGlassLayer } from '@/components/SiteGlassLayer';
import { useCopy } from '@/hooks/useCopy';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { languages, type FingerLang, useFingerT as useT } from './finger-locale';
import { download, runtime, type Model } from './yubi';
import { formatFingerScore, savedRoute } from './yubi-engine';
import { cubeStyles } from './yubi-labels';
import { recordVideo } from './yubi-video';
import { readPractice, type Configure, type Controller, type Practice, type Ready, type Settings } from './useYubi';
import type { ReconInput, Route, Runtime, Saved, Stage } from './yubi-types';

export type Tool = 'settings' | 'files' | 'save' | 'recon';
type Close = () => void;
type Panel = { settings: Settings; configure: Configure };
type Preferences = Panel & {
  model: Model; lang: FingerLang; setLang(lang: FingerLang): void;
  switchModel(model: Model): void; startRecon(): void; toggleRecon(value: boolean): void; ctl: Controller;
};

function Dialog({ title, onClose, children }: { title: string; onClose: Close; children(close: Close): ReactNode }) {
  const t = useT();
  const { motionRef, close } = useDialogMotion(onClose);
  const backdrop = useModalDismiss(close);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = root.current!;
    (dialog.querySelector<HTMLElement>('input:not([type=file]),textarea') ?? dialog).focus({ preventScroll: true });
    return () => previous?.focus({ preventScroll: true });
  }, []);
  return <div className="yf-backdrop" ref={motionRef} {...backdrop}>
    <div ref={root} tabIndex={-1} className="yf-dialog" data-site-surface="dialog" role="dialog" aria-modal="true" aria-label={title}
      onKeyDown={e => {
        if (e.key !== 'Tab') return;
        const list = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:enabled, input:enabled, textarea, a[href], summary, [tabindex="0"]')).filter(el => el.offsetHeight);
        const first = list[0], last = list.at(-1);
        if (e.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { e.preventDefault(); last?.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }}>
      <SiteGlassLayer kind="modal"/>
      <header><h2>{title}</h2><button data-finger-control data-ft-button onClick={close} aria-label={t('关闭', 'Close', '閉じる')}><X size={19}/></button></header>
      <div className="yf-dialog-body">{children(close)}</div>
    </div>
  </div>;
}
function useLibrary() {
  const [lib, set] = useState<Runtime>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const t = useT();
  useEffect(() => {
    let current = true;
    fail(false);
    void runtime().then(r => { if (current) set(r); }, () => { if (current) fail(true); });
    return () => { current = false; };
  }, [attempt]);
  return { lib, placeholder: error ? <button data-finger-control data-ft-button onClick={() => retry(x => x + 1)}>{t('重试', 'Retry')}</button> : <p>{t('加载中…', 'Loading…')}</p> };
}

export function RecordingNote() {
  const t = useT();
  return <p className="yf-recording-note">
    <a target="_blank" rel="noopener noreferrer" href="https://www.worldcubeassociation.org/persons/2019FUJI07">2019FUJI07</a>
    {t(' 的实录按从新到旧排列，部分用于模型训练。手动输入的公式仍由模型搜索。',
      ' recorded these paths, newest first. Some were used for training. Typed algorithms still use the model.',
      ' の記録を新しい順に表示します。一部はモデルの学習に使用しました。手入力はモデルで探索します。')}
  </p>;
}

function Display({ model, lang, setLang, switchModel, startRecon, toggleRecon, settings, configure, ctl }: Preferences) {
  const t = useT();
  const { lib, placeholder } = useLibrary();
  if (!lib) return placeholder;
  const { cubeU, cubeF, style, recorded } = settings;
  const scheme = lib.schemeFor(cubeU, cubeF);
  const fronts = lib.validFronts(cubeU);
  const names: Record<string, string> = {
    white: t('白', 'White', '白'), yellow: t('黄', 'Yellow', '黄'), red: t('红', 'Red', '赤'),
    orange: t('橙', 'Orange', '橙'), green: t('绿', 'Green', '緑'), blue: t('蓝', 'Blue', '青'),
  };
  return <>
    <div className="yf-between">
      <strong>{t('语言', 'Language', '言語')}</strong>
      <CompactSelect ariaLabel={t('指法语言', 'Finger trick language', '指遣いの言語')} value={lang} label={languages[lang]}
        items={(Object.keys(languages) as FingerLang[]).map(value => ({ value, label: languages[value] }))} onChange={setLang}/>
    </div>
    <h3>{t('YUBI 指法偏好', 'YUBI finger trick preference', 'YUBI 指遣いの選好')}</h3>
    <LiquidGlassChips ariaLabel={t('指法引擎', 'Finger trick engine')} value={model === 'cube' ? settings.preference : model}
      items={[{ value: 'cfop', label: 'CFOP' }, { value: 'bld', label: 'BLD' }] as const}
      onChange={value => { configure({ preference: value }); if (model !== 'cube') switchModel(value); }}/>
    <p>{model === 'cube' || !ctl.autoRank ? t('用于下一次 YUBI 搜索。', 'Applies to the next YUBI search.', '次の YUBI 探索から適用します。')
      : t('更改偏好后会重新搜索当前公式。', 'Changing the preference reruns the current search.', '選ぶと現在の手順を再探索します。')}</p>
    <BoolToggle value={recorded} onChange={recorded => configure({ recorded })}
      label={t('显示藤原指法', 'Show Fujiwara’s recordings', 'まっさんの指遣いを表示')}/>
    <RecordingNote/>
    <h3>{t('YUBI 魔方外观', 'YUBI cube appearance', 'YUBI キューブの外観')}</h3>
    {(['U', 'F'] as const).map(face => <div className="yf-colors" key={face}>
      <strong>{face}</strong>
      {Object.entries(names).map(([color, name]) => {
        const selected = (face === 'U' ? cubeU : cubeF) === color;
        return <button data-finger-control data-ft-button data-color={color} key={color} title={name} aria-label={face + ' ' + name}
          aria-pressed={selected} disabled={face === 'F' && !fronts.includes(color)}
          onClick={() => {
            const next = lib.validFronts(color);
            configure(face === 'U' ? { cubeU: color, cubeF: next.includes(cubeF) ? cubeF : next[0] } : { cubeF: color });
          }}>{selected && <Check size={16}/>}</button>;
      })}
    </div>)}
    <p className="yf-scheme">{scheme && ['U', 'D', 'F', 'B', 'R', 'L'].map(face => <span key={face}>{face} {names[scheme[face]]}</span>)}</p>
    <LiquidGlassChips ariaLabel={t('魔方外观', 'Cube style')} value={style} onChange={style => configure({ style })}
      items={cubeStyles(t, settings.compare)}/>
    <div className="yf-between">
      <BoolToggle value={settings.recon || !!ctl.doc?.draft} label={t('复盘模式', 'Recon mode', '復元モード')} onChange={toggleRecon}/>
      <button data-finger-control data-ft-button onClick={startRecon}>{t('输入打乱和解法', 'Enter scramble and solution', 'スクランブルと解法を入力')}</button>
    </div>
    <p>{t('输入多行解法和成绩，按实际用时回放。搜索在本机浏览器中完成。', 'Enter a solution line by line and replay at your solve time. Inference runs in this browser.',
      '解法を1行ずつ入力し、実際のタイムで再生できます。推論はこの端末で行います。')}</p>
    {!!(settings.width || settings.height || settings.hidden || settings.collapsed || settings.zoom !== 1 || settings.list) &&
      <button data-finger-control data-ft-button onClick={() => configure({ width: 0, height: 0, hidden: false, collapsed: false, zoom: 1, list: false })}>
        {t('恢复默认布局', 'Reset layout', 'レイアウトをリセット')}
      </button>}
    {ctl.engine && <p className="yf-engine-status">
      <span>WebAssembly　{ctl.engine.rows.length} {t('种配置', 'placements', '配置')}</span>
      {ctl.doc?.route.model_name && <code>{ctl.doc.route.model_name}</code>}
    </p>}
    <details>
      <MoreToggle as="summary">{t('YUBI 快捷键', 'YUBI shortcuts', 'YUBI ショートカット')}</MoreToggle>
      <dl className="yf-keys">
        <dt>Space　← →</dt><dd>{t('播放或暂停，前后步进', 'Play or pause, step backward or forward', '再生と一時停止、前後の手へ')}</dd>
        <dt>1–5</dt><dd>{t('选择前五个候选', 'Pick a candidate', '候補を選択')}</dd>
        <dt>i m r t p w</dt><dd>{t('锁定食指、中指、无名指、拇指、小指或转腕', 'Pin index, middle, ring, thumb, pinky or wrist', '人差し指、中指、薬指、親指、小指、手首を固定')}</dd>
        <dt>L　R</dt><dd>{t('锁定左手或右手', 'Pin left or right hand', '左手または右手を固定')}</dd>
        <dt>← →　Enter</dt><dd>{t('选中换手后移动并确认', 'Move and confirm a focused regrip', '持ち替えを移動して確定')}</dd>
        <dt>Ctrl / ⌘ Z</dt><dd>{t('撤销，加 Shift 重做', 'Undo, add Shift to redo', '元に戻す、Shift でやり直す')}</dd>
        <dt>P　n</dt><dd>{t('切换侧栏，读取队列下一条', 'Toggle panel, next queued algorithm', '一覧の表示切替、次の手順へ')}</dd>
        <dt>Enter　Esc</dt><dd>{t('保存与分享，取消或关闭', 'Save and share, cancel or close', '保存と共有、取り消すか閉じる')}</dd>
      </dl>
    </details>
    <details>
      <MoreToggle as="summary">{t('作者与许可', 'Credits and licenses', 'クレジットとライセンス')}</MoreToggle>
      <p>YUBI GUI © <a href="https://github.com/ms3bf/yubi-gui" target="_blank" rel="noreferrer">{t('藤原正人', 'Masato Fujiwara')}</a> (ms3bf)</p>
      <p>{t('YUBI 的贴纸和免贴纸魔方模型均由原作者制作，使用 three.js 渲染。',
        'Both YUBI cube models, stickered and stickerless, were created by the original author and rendered with three.js.',
        'YUBI のステッカー版とステッカーレス版は原作者のオリジナルモデルです。描画には three.js を使用しています。')}</p>
      <div className="yf-buttons">
        <a href="/yubi-gui/LICENSE" target="_blank" rel="noreferrer">MIT</a>
        <a href="/yubi-gui/THIRD_PARTY_NOTICES.md" target="_blank" rel="noreferrer">{t('第三方许可', 'Third-party notices', '第三者ライセンス')}</a>
      </div>
    </details>
  </>;
}

function Recon({ initial, submit, ctl, close }: {
  initial?: ReconInput; submit(input: ReconInput): Promise<boolean>; ctl: Controller; close: Close;
}) {
  const t = useT();
  const [draft, set] = useState(initial ?? { solution: '', scramble: '', time: '' });
  const { lib, placeholder } = useLibrary();
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  if (!lib) return placeholder;
  return <form onSubmit={async e => {
    e.preventDefault();
    if (running) return;
    try {
      lib.parseScramble(draft.scramble);
      if (!lib.parseSolution(draft.solution).length) throw Error();
    } catch { setError(t('请检查打乱和解法，每行填写一段解法。', 'Check the scramble and enter one algorithm per line.', 'スクランブルと各行の解法を確認してください。')); return; }
    try { lib.parseTime(draft.time); }
    catch { setError(t('成绩请填写正数，例如 12.34 或 1:02.34。', 'Enter a positive time such as 12.34 or 1:02.34.', 'タイムは 12.34 または 1:02.34 の形で入力してください。')); return; }
    setError(''); setRunning(true);
    if (await submit(draft)) close();
    setRunning(false);
  }}>
    <label>{t('打乱', 'Scramble', 'スクランブル')}
      <textarea data-finger-control rows={2} value={draft.scramble} spellCheck={false} onChange={e => set({ ...draft, scramble: e.target.value })} placeholder="U R U' R'"/></label>
    <label>{t('解法', 'Solution', '解法')}
      <textarea data-finger-control rows={7} value={draft.solution} spellCheck={false} required onChange={e => set({ ...draft, solution: e.target.value })}
        placeholder={"R U // " + t('第一段', 'First section', '区間1') + "\nR' U' # " + t('第二段', 'Second section', '区間2')}/></label>
    <p>{t('每行一个公式，可用 // 或 # 写注释。', 'One algorithm per line. Add comments with // or #.', '1行に1手順。// または # の後ろは説明です。')}</p>
    <label>{t('成绩（可选）', 'Solve time (optional)', 'タイム（任意）')}
      <input data-finger-control value={draft.time} onChange={e => set({ ...draft, time: e.target.value })} placeholder="12.34 / 1:02.34"/></label>
    {(error || ctl.error) && <p role="alert">{error || ctl.error}</p>}
    <button data-finger-control data-ft-button className="yf-primary" type="submit" disabled={running || ctl.busy}>
      {running ? t('正在搜索指法…', 'Finding finger tricks…') + ' ' + ctl.progress : t('搜索', 'Search')}</button>
  </form>;
}

function Save({ ctl, stage, url, close, saved, caseName }: {
  caseName?: string;
  ctl: Ready; stage: RefObject<Stage | null>; url: string; close: Close; saved(): void;
}) {
  const t = useT();
  const { doc, engine } = ctl;
  const [name, setName] = useState((caseName || doc.route.alg).slice(0, 120));
  const { copy, copiedKey, feedback } = useCopy();
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number>();
  const recording = useRef<AbortController | null>(null);
  const [clip, setClip] = useState<{ file: Blob; url: string; name: string }>();
  useEffect(() => () => recording.current?.abort(), []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  const content = [name.trim() !== doc.route.alg ? name.trim() : '', doc.route.alg, t('在魔方根查看指法', 'See the finger tricks on CubeRoot', 'CubeRoot で指遣いを見る')].filter(Boolean).join('\n');
  const message = content + '\n' + url;
  function entry(): Saved {
    return { name: name.trim() || doc.route.alg, alg: doc.route.alg, at: new Date().toISOString(),
      id: crypto.randomUUID(), route: savedRoute(engine, doc), preference: engine.model === 'bld' ? 'bld' : 'cfop' };
  }
  async function video() {
    if (ctl.playable !== doc.route || !stage.current?.route || recording.current) return;
    const abort = recording.current = new AbortController();
    setError(''); setProgress(0); setClip(undefined);
    try {
      const file = await recordVideo(engine.lib, stage.current, abort.signal, setProgress);
      if (!abort.signal.aborted) {
        const alg = doc.route.alg.replace(/[^A-Za-z0-9']/g, '').slice(0, 96);
        const type = file.type.includes('mp4') ? 'mp4' : 'webm';
        setClip({ file, url: URL.createObjectURL(file), name: 'CubeRoot-' + (alg || 'YUBI') + '.' + type });
      }
    } catch {
      if (!abort.signal.aborted) setError(t('当前浏览器无法完成录制。', 'This browser could not record the animation.', 'このブラウザーで録画できませんでした。'));
    } finally { recording.current = null; setProgress(undefined); }
  }
  return <>
    <form onSubmit={e => {
      e.preventDefault();
      if (recording.current) return;
      try { engine.lib.addRoutes([entry()]); saved(); close(); }
      catch { setError(t('本机保存失败，请复制链接。', 'Local storage unavailable. Copy the link instead.')); }
    }}>
      <label>{t('名称', 'Name', '名前')}<input data-finger-control maxLength={120} value={name} onChange={e => setName(e.target.value)}/></label>
      <div className="yf-buttons">
        <button data-finger-control data-ft-button className="yf-primary" disabled={progress != null} type="submit">{t('保存到本机', 'Save on this device', 'この端末に保存')}</button>
        <button data-finger-control data-ft-button type="button" onClick={() => download('yubi-gui.json', entry())}><Download size={15}/>JSON</button>
      </div>
    </form>
    <p>{t('链接会保留起手、动作顺序和换手。', 'The link preserves starting holds, actions and regrips.', '共有リンクは開始ホールド、動作順、持ち替えを保持します。')}</p>
    {url ? <>
      <textarea data-finger-control rows={3} readOnly value={message} onFocus={e => e.target.select()} aria-label={t('分享文字', 'Share text', '共有する文')}/>
      <div className="yf-buttons">
        <button data-finger-control data-ft-button onClick={() => void copy(message, 'text')}>{copiedKey === 'text' ? <Check size={15}/> : <Copy size={15}/>}{t('复制文字和链接', 'Copy text and link', '文とリンクをコピー')}</button>
        <button data-finger-control data-ft-button onClick={() => void copy(url, 'link')}>{copiedKey === 'link' && <Check size={15}/>}{t('复制链接', 'Copy link')}</button>
        {typeof navigator.share === 'function' && <button data-finger-control data-ft-button onClick={() => void navigator.share({ title: name, text: content, url }).catch(e => {
          if (e.name !== 'AbortError') setError(t('分享失败，请复制链接。', 'Copy the link to share it.', 'リンクをコピーして共有してください。'));
        })}>{t('分享', 'Share', '共有')}</button>}
      </div>
    </> : <p>{t('此路径请用 JSON 分享。', 'Share this path as JSON.', 'この経路は JSON で共有してください。')}</p>}
    {feedback && !feedback.copied && <p role="alert">{t('复制失败', 'Copy failed')}</p>}
    <div className="yf-buttons">
      {progress == null ? <button data-finger-control data-ft-button disabled={ctl.playable !== doc.route} onClick={() => void video()}>
        {t('录制 4:3 动画', 'Record 4:3 video', '4:3 動画を記録')}</button> :
        <button data-finger-control data-ft-button onClick={() => recording.current?.abort()}>{t('取消录制', 'Cancel recording', '録画を取り消す')} {progress}%</button>}
      {clip && <button data-finger-control data-ft-button className="yf-primary" onClick={() => download(clip.name, clip.file)}>
        <Download size={15}/>{t('下载视频', 'Download video', '動画を保存')}</button>}
    </div>
    {clip && <video src={clip.url} aria-label={t('录制预览', 'Recording preview', '動画のプレビュー')} controls playsInline/>}
    {error && <p role="alert">{error}</p>}
  </>;
}

export type FilesProps = {
  ctl: Controller; openFile(routes: Route[], model?: Model): Promise<boolean>;
  openText(text: string, queue?: string[]): Promise<boolean>; clearQueue?: () => void;
  resume(last: Practice): void;
};
function Files({ ctl, openText, openFile, close, clearQueue, resume }: FilesProps & { close: Close }) {
  const t = useT();
  const { lib, placeholder } = useLibrary();
  const [error, setError] = useState('');
  const [last] = useState(readPractice);
  const [text, setText] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  if (!lib) return placeholder;
  const { doc } = ctl;
  async function read(file: File) {
    try {
      const value = await file.text();
      if (/\.txt$/i.test(file.name)) {
        const lines = value.split(/\r?\n/).map(line => line.trim()).filter(line => line && !/^(#(?!y=)|\/\/)/.test(line));
        if (!lines.length) throw Error();
        if (await openText(lines[0], lines)) close();
        return;
      }
      const raw = JSON.parse(value);
      const list = Array.isArray(raw) ? raw : raw?.routes ?? (raw?.route || raw?.moves ? [raw] : []);
      if (!Array.isArray(list) || !list.length) throw Error();
      const routes = list.map(value => lib!.validateRoute(value?.route ?? value));
      if (routes.some(r => r.alg !== routes[0].alg)) {
        setError(t('一起打开的方案必须使用同一条公式。多条公式可从「已保存」导入。',
          'Open paths for one algorithm at a time. Import other sets under Saved.', '同じ手順の候補を選んでください。複数の手順は「保存済み」から読み込めます。'));
        return;
      }
      if (await openFile(routes, list[0].preference)) close();
    } catch { setError(t('请使用有效的 YUBI JSON 文件或每行一条公式的 TXT 文件。',
      'Choose YUBI JSON or TXT with one algorithm per line.', 'YUBI の JSON または1行1手順の TXT を選んでください。')); }
  }
  return <>
    <input data-finger-control type="file" ref={picker} accept=".txt,.json" hidden onChange={e => {
      const f = e.target.files?.[0];
      if (f) { setError(''); void read(f); }
      e.target.value = '';
    }}/>
    {last && !ctl.busy && (last.query.engine !== ctl.engine?.model || last.query.alg !== doc?.route.alg
      || last.step !== ctl.active) && <div className="yf-buttons">
      <button data-finger-control data-ft-button title={last.query.alg} onClick={() => { resume(last); close(); }}>
        {t('继续上次练习', 'Resume practice', '前回の続き')}　{last.query.engine.toUpperCase()}　{t('第 ' + (last.step + 1) + ' 步', 'Move ' + (last.step + 1), (last.step + 1) + '手目')}
      </button>
    </div>}
    <p>{t('可直接打开 YUBI 的 JSON 文件，也可以导入每行一条公式的 TXT，按 N 查看下一条。',
      'Open YUBI JSON or load a TXT queue, one algorithm per line. Press N for the next one.',
      'YUBI の JSON または1行1手順の TXT を読み込みます。N で次へ進みます。')}</p>
    <div className="yf-buttons"><button data-finger-control data-ft-button className="yf-primary" onClick={() => picker.current?.click()}>{t('选择文件', 'Choose file', 'ファイルを選ぶ')}</button>
      {clearQueue && <button data-finger-control data-ft-button onClick={clearQueue}>{t('清空队列', 'Clear queue', 'リストを消去')}</button>}
    </div>
    <form onSubmit={async e => { e.preventDefault(); setError(''); if (await openText(text)) close(); }}>
      <label>{t('粘贴 YUBI 分享链接或公式', 'Paste a YUBI link or algorithm', '共有リンクまたは手順を貼り付け')}
        <input data-finger-control value={text} required onChange={e => setText(e.target.value)} placeholder="https://yubi-gui.vercel.app/#y=…"/></label>
      <button data-finger-control data-ft-button type="submit" disabled={ctl.busy}>{t('打开', 'Open', '開く')}</button>
    </form>
    {(error || ctl.error) && <p role="alert">{error || ctl.error}</p>}
    {doc && <div className="yf-buttons">
      <button data-finger-control data-ft-button onClick={() => download('finger-score.txt', formatFingerScore(lib, doc.route))}>
        <Download size={15}/>{t('指法谱（日文与 ASCII）', 'Score (Japanese and ASCII)', '譜面（日本語とASCII）')}</button>
      <button data-finger-control data-ft-button onClick={() => download('search-request.json', doc.draft ? { ...doc.draft, requests: doc.parts.map(p => p.request) } : doc.parts[0].request)}>
        <Download size={15}/>{t('搜索请求 JSON', 'Search request JSON', '探索への要求 JSON')}</button>
    </div>}
    <details><MoreToggle as="summary">{t('示例', 'Examples', '例')}</MoreToggle>
      <div className="yf-examples">{lib.examples.map((alg, i) => <button data-finger-control data-ft-button key={i} onClick={async () => {
        if (await openText(alg)) close();
      }}>{alg}</button>)}</div>
    </details>
  </>;
}

export function YubiTools(props: Preferences & FilesProps & {
  tool: Tool; close(): void; url: string; saved(): void; stage: RefObject<Stage | null>; submit(draft: ReconInput): Promise<boolean>;
  draft?: ReconInput; caseName?: string;
}) {
  const t = useT();
  const { tool, ctl } = props;
  const title = {
    settings: t('显示设置', 'Display settings', '表示設定'),
    files: t('文件与示例', 'Files and examples', 'ファイルと例'),
    recon: t('复盘', 'Reconstruction', '復元'),
    save: t('保存与分享', 'Save and share', '保存と共有'),
  }[tool];
  return <Dialog title={title} onClose={props.close}>{close => tool === 'settings' ? <Display {...props}/>
    : tool === 'recon' ? <Recon initial={props.draft} submit={props.submit} ctl={ctl} close={close}/>
    : tool === 'save' && ctl.engine && ctl.doc ? <Save ctl={{ ...ctl, engine: ctl.engine, doc: ctl.doc }} stage={props.stage} url={props.url} close={close} saved={props.saved} caseName={props.caseName}/>
    : <Files {...props} close={close}/>}</Dialog>;
}

export function YubiSaved({ openFile, children }: Pick<FilesProps, 'openFile'> & { children(empty: boolean): ReactNode }) {
  const t = useT();
  const { lib, placeholder } = useLibrary();
  const [list, setList] = useState<Saved[]>([]);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [remove, setRemove] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const failure = t('本机保存失败，请导出 JSON。', 'Storage unavailable. Export JSON.', '保存できませんでした。JSON を書き出してください。');
  const [notice, setNotice] = useState('');
  const reload = useEffectEvent(() => {
    if (!lib) return;
    try {
      const rows = lib.loadRoutes();
      const old = list.find(row => row.id === selected);
      const next = rows.find(row => row.id === selected);
      if (old && !next) {
        setSelected(''); setRemove(false);
        setNotice(t('这条记录已在其他标签页删除。', 'This path was deleted in another tab.', '別のタブでこの記録が削除されました。'));
      } else if (old && old.name !== name) {
        setNotice(t('其他标签页有更新，保留了你正在编辑的名称。', 'Saved paths changed in another tab. Your draft name was kept.',
          '別のタブで保存が更新されました。編集中の名前は保持しています。'));
      } else if (old && next) setName(next.name);
      setList(rows);
    } catch { setError(failure); }
  });
  useEffect(() => {
    if (!lib) return;
    const refresh = (e: StorageEvent) => { if (lib.isRouteStorageKey(e.key) || e.key === null) reload(); };
    reload();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [lib]);
  if (!lib) return placeholder;
  function commit(fn: () => boolean, message = '') {
    try {
      if (!fn()) throw Error();
      setList(lib!.loadRoutes());
      setError(''); setNotice(message); setRemove(false); setSelected('');
    } catch { setError(failure); }
  }
  const words = search.trim().toLowerCase().split(/\s+/);
  const shown = list.filter(e => words.every(word => (e.name + ' ' + e.alg + ' ' + e.at).toLowerCase().includes(word)));
  return <div className="ft-book">
    <div className="yf-search">
      <SearchInput value={search} onChange={setSearch} placeholder={t('搜索已保存的指法', 'Find saved paths', '保存済みを検索')}
        ariaLabel={t('搜索已保存的指法', 'Find saved paths', '保存済みを検索')}/>
      <input data-finger-control type="file" ref={file} accept=".json" hidden onChange={async e => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        try {
          const input = JSON.parse(await f.text());
          const rows = lib.importRows(input);
          const all = Array.isArray(input) ? input : [input];
          rows.forEach((entry, i) => { entry.preference = all[i].preference === 'bld' ? 'bld' : 'cfop'; });
          commit(() => lib.addRoutes(rows), t('已导入 ' + rows.length + ' 条指法。', 'Imported ' + rows.length + (rows.length === 1 ? ' path.' : ' paths.'), rows.length + ' 件を読み込みました。'));
        } catch { setError(t('无法读取保存文件，请检查 JSON。', 'Invalid saved JSON file.', '保存した JSON を確認してください。')); }
      }}/>
      <button data-finger-control data-ft-button onClick={() => file.current?.click()}>{t('导入 JSON', 'Import JSON', 'JSON 読込')}</button>
      <button data-finger-control data-ft-button disabled={!shown.length} onClick={() => download('yubi-gui-saved.json', shown)} title={t('导出结果', 'Export results', '表示中のデータを書き出す')}><Download size={15}/></button>
    </div>
    <div className="ft-compare">
      <span>{t('保存在此浏览器，换设备可导出 JSON。', 'Saved in this browser. Export JSON to transfer.', 'このブラウザに保存します。移行には JSON を使います。')}</span>
      <output>YUBI　{shown.length} / {list.length}</output>
    </div>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className="ft-results">
      {shown.map(entry => {
        const date = new Date(entry.at);
        return <div className="yf-entry" key={entry.id}>
          <div className="ft-saved">
            <button data-finger-control data-ft-button onClick={() => void openFile([entry.route], entry.preference)}>
              <strong>{entry.name || entry.alg}</strong><b>{entry.alg}</b>
              <span>{Number.isFinite(+date) && <time dateTime={entry.at}>{toLocalIsoDate(date)}</time>}　{entry.route.moves?.length} {t('步', 'moves', '手')}　{entry.route.regrips?.length ?? 0} {t('换手', 'Regrip')}</span>
            </button>
            <button data-finger-control data-ft-button title={t('管理', 'Manage', '編集')} onClick={() => {
              setNotice(''); setSelected(selected === entry.id ? '' : entry.id); setName(entry.name); setRemove(false);
            }}><Pencil size={15}/></button>
            <button data-finger-control data-ft-button title={t('导出 JSON', 'Export JSON', 'JSON 書出')} onClick={() => download('yubi-gui.json', entry)}><Download size={15}/></button>
          </div>
          {selected === entry.id && <div className="yf-search">
            {remove ? <>
              <strong>{t('删除这条指法？', 'Delete this path?', 'この保存を削除しますか？')}</strong>
              <button data-finger-control data-ft-button onClick={() => setRemove(false)}>{t('取消', 'Cancel', 'キャンセル')}</button>
              <button data-finger-control data-ft-button onClick={() => commit(() => lib.deleteRoute(entry.id))}>{t('确认删除', 'Delete', '削除する')}</button>
            </> : <>
              <input data-finger-control value={name} maxLength={120} aria-label={t('名称', 'Name', '名前')} onChange={e => setName(e.target.value)}/>
              <button data-finger-control data-ft-button disabled={!name.trim()} onClick={() => commit(() => lib.renameRoute(entry.id, name.trim()))}>{t('改名', 'Rename', '名前を保存')}</button>
              <button data-finger-control data-ft-button title={t('删除', 'Delete', '削除')} onClick={() => setRemove(true)}><Trash2 size={15}/></button>
            </>}
          </div>}
        </div>;
      })}
      {search && !shown.length && <p>{t('没有匹配的记录', 'No matches', '該当する記録はありません')}</p>}
      {!search && children(!list.length)}
    </div>
  </div>;
}
