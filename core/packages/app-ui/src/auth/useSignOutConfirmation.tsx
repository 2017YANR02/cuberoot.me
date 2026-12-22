import { useId, useRef } from 'react';
import { useModalBackdrop } from '@cuberoot/timer-ui/modal-dismiss';
import type { AccountTranslate } from './credential-forms';
import './credential-forms.css';

export function useSignOutConfirmation(
  t: AccountTranslate,
  account: number | string | undefined,
  onConfirm: () => void,
) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const title = useId();
  const close = () => dialog.current?.close();
  const backdrop = useModalBackdrop(close);
  const confirm = () => {
    if (!dialog.current?.open) return;
    close();
    onConfirm();
  };
  return {
    requestSignOut: () => {
      const panel = dialog.current;
      if (!panel) return;
      // Let WebKit focus the dialog before it can pick the destructive first button.
      const ios = panel.ownerDocument.documentElement.hasAttribute('data-ios-controls');
      panel.autofocus = ios;
      panel.showModal();
      if (!ios) cancel.current?.focus();
    },
    // Replacing the dialog discards an outstanding confirmation on account change.
    signOutDialog: <dialog key={account} ref={dialog} aria-labelledby={title}
      className="auth-consent-dialog" data-no-timer {...backdrop}>
      <div data-site-surface="popover" className="auth-flow" data-af-glass-optics="frosted">
        <h2 className="auth-title" id={title}>{t('确定退出登录？', 'Sign out of this account?')}</h2>
        <button type="button" className="auth-primary" onClick={confirm}>{t('退出登录', 'Sign out')}</button>
        <button type="button" ref={cancel} className="auth-textbtn" onClick={close}>{t('取消', 'Cancel')}</button>
      </div>
    </dialog>,
  };
}
