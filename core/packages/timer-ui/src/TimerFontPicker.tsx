'use client';

/**
 * TimerFontPicker — 计时数字字体选择器。每个选项直接用对应字体渲染示例字符，
 * 所见即所得；基于 CompactSelect，桌面端为毛玻璃浮层，移动端收口为统一底部抽屉。
 * 共享于 /timer 设置面板与 /alg 训练器 run 页；四档 id 与两边的持久化字段一致。
 */

import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import './timing-surface.css';
import './scramble-strip.css';
import './timer-font-picker.css';

export type TimerFontOptionId = 'lcd' | 'mono' | 'liberation' | 'sans';

const OPTIONS: ReadonlyArray<{
  id: TimerFontOptionId;
  label: { en: string; zh: string };
  fontFamily: string;
  fontWeight: number;
}> = [
  { id: 'lcd', label: { zh: 'LCD 七段', en: 'LCD' }, fontFamily: "'Segment7Standard', monospace", fontWeight: 700 },
  { id: 'mono', label: { en: 'Roboto Mono', zh: 'Roboto Mono' }, fontFamily: 'var(--font-mono)', fontWeight: 600 },
  { id: 'liberation', label: { en: 'Liberation Mono', zh: 'Liberation Mono' }, fontFamily: "'LiberationMono', var(--font-mono)", fontWeight: 600 },
  { id: 'sans', label: { en: 'SF Pro', zh: 'SF Pro' }, fontFamily: 'var(--font-sans)', fontWeight: 700 },
];

/** Use the same face and weight for picker samples and external previews. */
export function timerFontPreviewStyle(value: TimerFontOptionId, weight?: number) {
  const option = OPTIONS.find(option => option.id === value) ?? OPTIONS[0];
  return { fontFamily: option.fontFamily, fontWeight: weight ?? option.fontWeight };
}

export default function TimerFontPicker({
  value,
  onChange,
  ariaLabel,
  preview = '0123456789',
  options,
  previewWeight,
  language = 'en',
}: {
  language?: 'en' | 'zh';
  value: TimerFontOptionId;
  onChange: (id: TimerFontOptionId) => void;
  ariaLabel?: string;
  /** 预览文本(默认数字;选打乱字体时传打乱记号,如 "R U R' F2")。 */
  preview?: string;
  /** 档位子集(默认全部四档;打乱字体没有七段的用法,传 ['sans','mono','liberation'])。 */
  options?: readonly TimerFontOptionId[];
  /** 预览字重。默认按各档计时数字的字重(600/700);打乱字体按实际渲染字重传(如 400)。 */
  previewWeight?: number;
}) {
  const shown = options ? OPTIONS.filter(o => options.includes(o.id)) : OPTIONS;
  const current = shown.find(o => o.id === value) ?? shown[0];
  const resolvedAriaLabel = ariaLabel ?? { zh: '计时器字体', en: 'Timer font' }[language];

  return (
    <CompactSelect<TimerFontOptionId>
      className="tfp settings-row-compact-select"
      triggerClassName="tfp-trigger"
      popupClassName="tfp-popup"
      ariaLabel={resolvedAriaLabel}
      value={current.id}
      valueText={current.label[language]}
      label={(
        <span className="tfp-preview">
          <span className="tfp-digits" style={timerFontPreviewStyle(current.id, previewWeight)}>
            {preview}
          </span>
          <span className="tfp-name">{current.label[language]}</span>
        </span>
      )}
      items={shown.map(o => ({
        value: o.id,
        ariaLabel: o.label[language],
        label: (
          <span className="tfp-item-content">
            <span className="tfp-digits" style={timerFontPreviewStyle(o.id, previewWeight)}>
              {preview}
            </span>
            <span className="tfp-name">{o.label[language]}</span>
          </span>
        ),
      }))}
      onChange={onChange}
      mobileSheet
      showArrow
      dataNoTimer
    />
  );
}
