'use client';

import { Check } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import NumberCommitInput from './NumberCommitInput';
import {
  NXN_ORDER_MAX,
  NXN_ORDER_MIN,
  clampNxNOrder,
} from '@cuberoot/puzzle-solvers/nxn-order';
import './nxn-order-input.css';

type Props = Omit<
  ComponentProps<typeof NumberCommitInput>,
  'value' | 'min' | 'max' | 'onCommit' | 'className'
> & {
  value: number;
  onCommit: (order: number) => void;
  className?: string;
  min?: number;
  max?: number;
};

/** Shared NxN order field used by the simulator and notation explorer. */
export default function NxNOrderInput({ value, onCommit, className, min = NXN_ORDER_MIN, max = NXN_ORDER_MAX, ...rest }: Props) {
  const upper = clampNxNOrder(max);
  const lower = Math.min(upper, clampNxNOrder(min));
  return (
    <NumberCommitInput
      {...rest}
      className={`nxn-order-input${className ? ` ${className}` : ''}`}
      value={Math.max(lower, Math.min(upper, clampNxNOrder(value)))}
      min={lower}
      max={upper}
      step={1}
      inputMode="numeric"
      enterKeyHint="done"
      onCommit={onCommit}
    />
  );
}

export function NxNOrderInputRow({ language, initial, min, max, showRange, choose }: {
  language: 'zh' | 'en'; showRange?: boolean; initial: number; min: number; max: number; choose: (id: string) => void;
}) {
  const [order, setOrder] = useState(initial);
  const label = language === 'zh' ? '自定义阶数' : 'Custom order';
  return (
    <div className="nxn-order-row">
      <label>
        <span>{label}{showRange && <small aria-hidden="true">{min}–{max}</small>}</span>
        <NxNOrderInput aria-label={label} value={order} min={min} max={max} onCommit={setOrder}
          onKeyDown={event => {
            if (event.key !== 'Enter') return;
            const n = event.currentTarget.valueAsNumber;
            if (Number.isInteger(n) && n >= min && n <= max) choose(String(n));
          }} />
      </label>
      <button type="button" aria-label={language === 'zh' ? '应用阶数' : 'Apply order'} onClick={() => choose(String(order))}>
        <Check size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
