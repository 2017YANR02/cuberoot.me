'use client';

import { tr } from '@/i18n/tr';

export default function CopyFallback({ text, multiline = false }: {
  text: string;
  multiline?: boolean;
}) {
  if (!text) return null;

  return (
    <label className="tz-copy-fallback">
      <span role="alert">{tr({
        zh: '复制失败，请手动复制下方内容。这里保留了点击时的值。',
        en: 'Copy failed. Manually copy the value below, saved when you clicked.',
      })}</span>
      {multiline ? (
        <textarea className="tz-copy-multiline"
          readOnly
          rows={5}
          value={text}
          onFocus={(event) => event.currentTarget.select()}
          onClick={(event) => event.currentTarget.select()}
        />
      ) : (
        <input
          type="text"
          readOnly
          value={text}
          onFocus={(event) => event.currentTarget.select()}
          onClick={(event) => event.currentTarget.select()}
        />
      )}
    </label>
  );
}
