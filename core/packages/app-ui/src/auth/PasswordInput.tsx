import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { AccountTranslate } from './credential-forms';
import './password-input.css';

export function CredentialUsername({ value }: { value: string }) {
  return <input type="text" name="username" autoComplete="username" value={value} readOnly hidden />;
}

export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  onEnter?: () => void;
  wrapperClassName?: string;
  show?: boolean;
  onShowChange?: (show: boolean) => void;
}

export function PasswordInput({
  t,
  value,
  onChange,
  onEnter,
  wrapperClassName = '',
  show: controlledShow,
  onShowChange,
  className,
  onKeyDown,
  ...inputProps
}: PasswordInputProps & { t: AccountTranslate }) {
  const [ownShow, setOwnShow] = useState(false);
  const show = controlledShow ?? ownShow;
  const toggleShow = () => {
    const next = !show;
    if (controlledShow === undefined) setOwnShow(next);
    onShowChange?.(next);
  };
  return (
    <div className={`password-input ${wrapperClassName}`.trim()}>
      {/* allow-component-reimplementation: canonical PasswordInput implementation */}
      <input
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        name="password"
        autoComplete="current-password"
        {...inputProps}
        className={`password-input__field ${className ?? ''}`.trim()}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented && !event.nativeEvent.isComposing && event.keyCode !== 229 && event.key === 'Enter') onEnter?.();
        }}
      />
      <button
        type="button"
        className="password-input__toggle"
        tabIndex={-1}
        aria-label={show ? t('隐藏密码', 'Hide password') : t('显示密码', 'Show password')}
        aria-pressed={show}
        onClick={toggleShow}
      >
        {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}

export async function rememberBrowserPassword(id: string, password: string) {
  const { PasswordCredential } = window as Window & {
    PasswordCredential?: new (data: { id: string; password: string }) => Credential;
  };
  if (!PasswordCredential || !navigator.credentials?.store) return;
  try {
    await navigator.credentials.store(new PasswordCredential({ id, password }));
  } catch {
    // Browser policy or user preferences can disable credential storage.
  }
}
