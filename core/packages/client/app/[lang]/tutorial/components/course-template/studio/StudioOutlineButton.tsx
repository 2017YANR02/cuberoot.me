import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Pencil } from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { tr } from '@/i18n/tr';
import { bilingual as t } from './studio-model';

export default function StudioOutlineButton({ name, rename, children, ...button }: ComponentProps<'button'> & {
  name: string;
  rename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  if (editing) return <input ref={input} className="studio-input studio-rename" defaultValue={name}
    aria-label={tr(t('重命名', 'Rename'))}
    onDragStart={event => event.stopPropagation()}
    onBlur={event => {
      const next = event.target.value.trim();
      setEditing(false);
      if (next && next !== name) rename(next);
    }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      restoreFocus.current = true;
      if (event.key === 'Escape') event.currentTarget.value = name;
      event.currentTarget.blur();
    }} />;

  return <div className="studio-outline-row">
    <button {...button} className={[button.className, "studio-outline-trigger"].filter(Boolean).join(" ")} ref={trigger} type="button" onDoubleClick={() => setEditing(true)}
      onKeyDown={event => {
        if (event.key === 'F2') {
          event.preventDefault();
          setEditing(true);
        }
      }}>{children}</button>
    <Tooltip content={tr(t('重命名 (F2)', 'Rename (F2)'))}>{tip =>
      <button {...tip} type="button" className="studio-icon-button studio-rename-button"
        aria-label={tr(t(`重命名「${name}」`, `Rename “${name}”`))} onClick={() => setEditing(true)}>
        <Pencil size={13} />
      </button>
    }</Tooltip>
  </div>;
}
