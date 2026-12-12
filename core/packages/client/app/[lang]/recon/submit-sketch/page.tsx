'use client';
/**
 * /recon/submit-sketch —— 低保真布局原型，无 API 无真实数据。
 * 目的：对照现行复盘提交页评估「左输入右预览 + 折叠区块」的新布局。
 */
import { useId, useRef, useState, type ReactNode } from 'react';
import { Eye, Keyboard } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { Flag } from '@/components/Flag';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { tr } from '@/i18n/tr';
import './submit-sketch.css';

function Field({ label, children, required, span }: {
  label: string;
  children: ReactNode;
  required?: boolean;
  span?: 2;
}) {
  return (
    <div className={span === 2 ? 'sketch-field sketch-field--span-2' : 'sketch-field'}>
      <span className="sketch-field-label">
        {label}
        {required && <span className="sketch-field-required" aria-hidden="true">*</span>}
      </span>
      {children}
    </div>
  );
}

function FakeInput({ children, value, big }: { children?: ReactNode; value?: string; big?: boolean }) {
  const hasContent = Boolean(children || value);
  return (
    <div className={`sketch-fake-input${big ? ' is-big' : ''}${!hasContent ? ' is-empty' : ''}`}>
      {children ?? value ?? '\u00a0'}
    </div>
  );
}

function FakePill({ iso2, name }: { iso2?: string; name: string }) {
  return (
    <span className="sketch-pill">
      {iso2 && <Flag iso2={iso2} />}
      <span>{name}</span>
      <span className="sketch-pill-close" aria-hidden="true">×</span>
    </span>
  );
}

function Section({ title, defaultOpen = false, children, badge }: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  badge?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  return (
    <section className="sketch-section">
      <MoreToggle
        expanded={open}
        aria-controls={panelId}
        type="button"
        onToggle={() => setOpen((o) => !o)}
        className="sketch-section-toggle"
      >
        <span className="sketch-section-title">{title}</span>
        {badge && <span className="sketch-section-badge">{badge}</span>}
      </MoreToggle>
      <MoreTogglePanel id={panelId} expanded={open}>
        <div className="sketch-section-body">{children}</div>
      </MoreTogglePanel>
    </section>
  );
}

export default function ReconSubmitSketchPage() {
  const [showKeyboard, setShowKeyboard] = useState(false);
  const prefix = useId();
  const splitRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  return (
    <main className="sketch-page">
      <header className="sketch-topbar">
        <h1 className="sketch-title">
          <span>{tr({ zh: '编辑复盘 #2287', en: 'Edit reconstruction #2287' })}</span>
          <span className="sketch-title-tag">{tr({ zh: '布局草图', en: 'Layout sketch' })}</span>
        </h1>
        <div className="sketch-topbar-actions">
          <button type="button" className="sketch-btn-secondary">{tr({ zh: '取消', en: 'Cancel' })}</button>
          <button type="button" className="sketch-btn-primary">{tr({ zh: '保存', en: 'Save' })}</button>
        </div>
      </header>

      <div className="sketch-split" ref={splitRef}>
        <div className="sketch-form-col">
          <div className="sketch-hero-grid">
            <Field label={tr({ zh: '选手', en: 'Solver' })} required>
              <FakeInput big>
                <FakePill iso2="cn" name={tr({ zh: '耿暄一', en: 'Xuanyi Geng' })} />
              </FakeInput>
            </Field>
            <Field label={tr({ zh: '项目', en: 'Event' })} required>
              <FakeInput big>
                <EventIcon event="333" />
                <span>{tr({ zh: '三阶', en: '3×3×3' })}</span>
              </FakeInput>
            </Field>
            <Field label={tr({ zh: '成绩（秒）', en: 'Time (s)' })} required>
              <FakeInput value="2.803" big />
            </Field>
          </div>

          <div className="sketch-stats-strip">
            <span><strong>33</strong> STM</span>
            <span className="sketch-stats-sep" aria-hidden="true">/</span>
            <span><strong>2.80</strong> s</span>
            <span className="sketch-stats-sep" aria-hidden="true">=</span>
            <span><strong>11.77</strong> TPS</span>
          </div>

          <Section title={tr({ zh: '打乱与解法', en: 'Scramble & solution' })} defaultOpen badge={tr({ zh: '必填', en: 'Required' })}>
            <div className="sketch-stack">
              <Field label={tr({ zh: '打乱', en: 'Scramble' })}>
                <FakeInput value="D U2 F2 U' B' D2 L' B' L2 U2 B2 D' F2 L F2 D' F'" />
              </Field>
              <Field label={tr({ zh: '解法', en: 'Solution' })} required>
                <pre className="sketch-solution-box">
{`x2 // insp
l D' x' U' R' F R U2' D' // Y xcross (G0)
R U' R' // GR
U R' U' R // BR
y' r R' U R r' (U2' R' F R // BO/ZBLS
R' F' r U) R U' r' F U2' // ZBLL-T`}
                </pre>
              </Field>
              <div>
                <button
                  type="button"
                  onClick={() => setShowKeyboard((s) => !s)}
                  className={showKeyboard ? 'sketch-kbd-btn is-active' : 'sketch-kbd-btn'}
                >
                  <Keyboard size={15} aria-hidden="true" />
                  {showKeyboard
                    ? tr({ zh: '隐藏虚拟键盘', en: 'Hide virtual keyboard' })
                    : tr({ zh: '显示虚拟键盘（移动端友好）', en: 'Show virtual keyboard (mobile friendly)' })}
                </button>
                {showKeyboard && (
                  <div className="sketch-kbd-placeholder">
                    {tr({ zh: '虚拟键盘占位区（实际接入魔方虚拟键盘）', en: 'Virtual keyboard placeholder' })}
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section title={tr({ zh: '比赛归属', en: 'Competition' })} defaultOpen badge={tr({ zh: '比赛 / 轮次 / 纪录', en: 'Comp / round / record' })}>
            <div className="sketch-grid-4">
              <Field label={tr({ zh: 'WCA 官方', en: 'Official' })}>
                <FakeInput value="WCA" />
              </Field>
              <Field label={tr({ zh: '比赛', en: 'Competition' })} span={2}>
                <FakeInput>
                  <FakePill iso2="cn" name={tr({ zh: '德清短时赛 2026', en: 'Deqing Small Cubes 2026' })} />
                </FakeInput>
              </Field>
              <Field label={tr({ zh: '日期', en: 'Date' })}>
                <FakeInput value="2026-04-22" />
              </Field>

              <Field label={tr({ zh: '轮次', en: 'Round' })}>
                <FakeInput value={tr({ zh: '决赛', en: 'Final' })} />
              </Field>
              <Field label={tr({ zh: '第几把', en: 'Solve #' })}>
                <FakeInput value="5" />
              </Field>
              <Field label={tr({ zh: '分组', en: 'Group' })}>
                <FakeInput value="A" />
              </Field>
              <Field label={tr({ zh: '方法', en: 'Method' })}>
                <FakeInput value="ZB" />
              </Field>

              <Field label={tr({ zh: '平均成绩', en: 'Average' })}>
                <FakeInput value="3.71" />
              </Field>
              <Field label={tr({ zh: '单次纪录', en: 'Single record' })}>
                <FakeInput>
                  <RecordBadge record="AsR" variant="inline" />
                </FakeInput>
              </Field>
              <Field label={tr({ zh: '平均纪录', en: 'Average record' })}>
                <FakeInput>
                  <RecordBadge record="WR" variant="inline" />
                </FakeInput>
              </Field>
            </div>
          </Section>

          <Section title={tr({ zh: '元数据', en: 'Metadata' })} badge={tr({ zh: '视频 / 装备 / 复盘者', en: 'Video / hardware / reconstructor' })}>
            <div className="sketch-grid-2">
              <Field label={tr({ zh: '视频链接', en: 'Video URL' })} span={2}>
                <FakeInput value="https://youtube.com/..." />
              </Field>
              <Field label={tr({ zh: '魔方型号', en: 'Cube model' })}>
                <FakeInput value="GAN 16 Maglev MAX" />
              </Field>
              <Field label={tr({ zh: '备注', en: 'Notes' })}>
                <FakeInput />
              </Field>
              <Field label={tr({ zh: '复盘者', en: 'Reconstructor' })}>
                <FakeInput>
                  <FakePill iso2="cn" name={tr({ zh: '颜瑞民', en: 'Ruimin Yan' })} />
                </FakeInput>
              </Field>
              <Field label={tr({ zh: '复盘日期', en: 'Reconstructed on' })}>
                <FakeInput />
              </Field>
            </div>
          </Section>
        </div>

        <ResizeDivider
          className="sketch-divider"
          direction={-1}
          label={tr({ zh: '调整预览面板宽度', en: 'Resize preview panel' })}
          aria-controls={`${prefix}-preview`}
          getSize={() => previewRef.current?.getBoundingClientRect().width ?? 0}
          onResize={(_, requested) => {
            if (!splitRef.current || !previewRef.current) return;
            const width = Math.round(requested);
            const style = splitRef.current.style;
            style.setProperty('--sketch-preview-width', `${width}px`);
            const applied = Math.round(previewRef.current.getBoundingClientRect().width);
            if (applied !== width) style.setProperty('--sketch-preview-width', `${applied}px`);
            return applied;
          }}
        />

        <aside className="sketch-preview" id={`${prefix}-preview`} ref={previewRef}>
          <div className="sketch-preview-panel">
            <div className="sketch-preview-head">
              <Eye size={15} aria-hidden="true" />
              <span>{tr({ zh: '实时预览', en: 'Live preview' })}</span>
            </div>

            <div className="sketch-player-box">
              {tr({ zh: '3D 魔方动画预览区', en: '3D cube player preview' })}
            </div>

            <div className="sketch-splits-label">{tr({ zh: '分段统计', en: 'Splits' })}</div>
            <div className="sketch-splits-list">
              {[
                ['xcross (G0)', '8 STM', '0.74s'],
                ['GR', '3 STM', '0.31s'],
                ['BR', '4 STM', '0.39s'],
                ['BO/ZBLS', '8 STM', '0.68s'],
                ['ZBLL-T', '10 STM', '0.68s'],
              ].map(([name, moves, time]) => (
                <div key={name} className="sketch-split-row">
                  <span>{name}</span>
                  <span className="sketch-split-moves">{moves}</span>
                  <span>{time}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
