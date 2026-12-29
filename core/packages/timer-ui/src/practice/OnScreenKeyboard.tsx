'use client';

// Ported from packages/client-vite/src/components/OnScreenKeyboard.tsx
//
// 按钮和提交都由调用方给(见 lib/recognize-sets),所以同一份组件既服 PLL 的 21 个名字
// 也服 OLL 的 57 个编号。原来那个「只按首字母答题」的分支从没有人传过 fullNameMode={false},
// 已删。
import { useState, useEffect, useRef, useCallback } from 'react';
import type { RecognizeButton } from './recognize-sets';
import './OnScreenKeyboard.css';

interface ButtonFeedback {
  key: string | null;
  type: 'correct' | 'wrong' | null;
}

interface OnScreenKeyboardProps {
  buttons: RecognizeButton[];
  /** 返回判定结果,用来给按钮闪一下绿/红;返回 null 表示这次点击没被受理。 */
  onAnswer: (value: string) => 'correct' | 'wrong' | null;
  className?: string;
  correction?: string;
  wrongChoice?: string;
}

export default function OnScreenKeyboard({ buttons, onAnswer, className, correction, wrongChoice }: OnScreenKeyboardProps) {
  const [feedback, setFeedback] = useState<ButtonFeedback>({ key: null, type: null });
  const keyboardRef = useRef<HTMLDivElement>(null);
  // Scroll only the keys, including when the device rotates during correction.
  useEffect(() => {
    const keyboard = keyboardRef.current;
    if (!correction || !keyboard || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (keyboard.scrollHeight <= keyboard.clientHeight) return;
      const key = keyboard.querySelector('[data-correction]')?.getBoundingClientRect();
      if (!key) return;
      const box = keyboard.getBoundingClientRect();
      if (key.top < box.top) keyboard.scrollTop += Math.floor(key.top - box.top);
      else if (key.bottom > box.bottom) keyboard.scrollTop += Math.ceil(key.bottom - box.bottom);
    });
    observer.observe(keyboard);
    return () => observer.disconnect();
  }, [correction]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = useCallback(
    (value: string) => {
      const result = onAnswer(value);
      if (result) {
        setFeedback({ key: value, type: result });
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setFeedback({ key: null, type: null });
        }, 300);
      }
    },
    [onAnswer]
  );

  return (
    <div ref={keyboardRef} className={`on-screen-keyboard${className ? ` ${className}` : ''}`}>
      {buttons.map(({ value, label, sub }) => {
        const status = value === wrongChoice ? 'wrong' : feedback.key === value ? feedback.type : null;
        return (
          <button
            key={value}
            data-correction={correction === value || undefined}
            type="button"
            className={status ? `kbd-btn kbd-btn--${status}` : 'kbd-btn'}
            onClick={() => handleClick(value)}
          >
            {label}
            {sub && <span className="kbd-btn-sub">{sub}</span>}
          </button>
        );
      })}
    </div>
  );
}
