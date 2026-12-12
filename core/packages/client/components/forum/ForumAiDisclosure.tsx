'use client';

import { tr } from '@/i18n/tr';
import { forumAiLabel } from '@/lib/forum-ai';
import './forum-ai.css';

export function ForumAiDisclosure({ checked, onChange, disabled }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="forum-ai-disclosure">
      {/* allow-checkbox: 作者的 AI 内容声明随发帖、回复或编辑表单一起提交。 */}
      <input type="checkbox" checked={checked} disabled={disabled}
        onChange={event => onChange(event.currentTarget.checked)} />
      {tr({ zh: '内容包含 AI 生成或合成的文字、图片、音频或视频', en: 'This includes AI-generated or synthesized text, images, audio or video' })}
    </label>
  );
}

export function ForumAiNotice({ declared, detected, snippet }: {
  declared?: boolean;
  detected?: boolean;
  snippet?: boolean;
}) {
  const label = forumAiLabel(declared, detected, snippet);
  return label ? <span className="forum-ai-notice">{tr(label)}</span> : null;
}
