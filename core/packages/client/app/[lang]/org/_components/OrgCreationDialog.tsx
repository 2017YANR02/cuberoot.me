'use client';

import { useContext, useEffect, useRef, useState, type FormEvent, type FormEventHandler, type ReactNode } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { Plus } from '@app-foundation/icons/lucide';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { MutationMessage } from './OrgUi';
import { OrgSectionTitle } from './OrgWorkspace';
import './org-creation.css';

// The dashboard can request a form, never a mutation. Consume the request once
// so refreshing or returning to the list does not restart a cancelled action.
export function useOrgCreation(allowed: boolean, label: string, intent = '1') {
  const platform = useContext(PlatformNavigationContext);
  const [requested, setRequested] = useQueryState('create', parseAsString);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (!allowed) {
      dirty.current = false;
      setOpen(false);
    }
    if (!platform || requested !== intent) return;
    void setRequested(null);
    if (allowed) setOpen(true);
  }, [allowed, intent, platform, requested, setRequested]);

  return {
    platform, allowed, label, trigger,
    visible: allowed && (!platform || open),
    open() { if (allowed) setOpen(true); },
    // Custom controls such as DateInput update hidden form values without a native change event.
    markDirty() { dirty.current = true; },
    hasChanges() { return dirty.current; },
    close() {
      dirty.current = false;
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    },
  };
}

type Creation = ReturnType<typeof useOrgCreation>;

export function OrgListHeading({ title, legacyTitle, lead, message, creation, children }: {
  title: string;
  legacyTitle?: string;
  lead?: ReactNode;
  message?: string;
  creation: Creation;
  children?: ReactNode;
}) {
  if (!creation.platform) return <>
    <OrgSectionTitle>{legacyTitle ?? title}</OrgSectionTitle>
    {lead && <p className="org-lead">{lead}</p>}
  </>;
  return <>
    <header className="org-list-heading">
      <OrgSectionTitle>{title}</OrgSectionTitle>
      {children}
      {creation.allowed && <button ref={creation.trigger} type="button" className="btn-primary"
        aria-haspopup="dialog" onClick={creation.open}><Plus size={17} aria-hidden />{creation.label}</button>}
    </header>
    {message && <MutationMessage message={message} />}
  </>;
}

export function OrgCreationForm({ creation, submitting, onSubmit, onChange, onCancel, error, message,
  submitLabel, submitDisabled, secondaryAction, legacyTitle, hint, children }: {
  creation: Creation;
  submitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onChange?: FormEventHandler<HTMLFormElement>;
  onCancel?: () => void;
  error?: string;
  message?: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  secondaryAction?: ReactNode;
  legacyTitle?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const pending = useRef(false);
  const closing = useRef(false);
  useEffect(() => {
    if (!creation.visible) closing.current = false;
  }, [creation.visible]);
  if (!creation.visible) return null;
  const renderForm = (close?: () => void) => <>
    {!creation.platform && hint && <p className="org-help">{hint}</p>}
    <form className={hint && !creation.platform ? 'org-form org-subsection' : 'org-form'}
      onChange={event => {
        creation.markDirty();
        onChange?.(event);
      }}
      onSubmit={async event => {
        event.preventDefault();
        if (submitting || submitDisabled || pending.current || closing.current) return;
        pending.current = true;
        try {
          await onSubmit(event);
        } finally {
          pending.current = false;
        }
      }}>
      <fieldset disabled={submitting}>
        {creation.platform ? <div className="org-creation-fields">
          {hint && <p className="org-help org-field-wide">{hint}</p>}
          {children}
        </div> : children}
        <MutationMessage message={error || (!creation.platform && message) || ''} error={!!error} />
        <div className="org-form-actions org-creation-actions">
          {close && <button type="button" className="btn-secondary" onClick={close}>{t('取消', 'Cancel')}</button>}
          {secondaryAction}
          <button className={creation.platform ? 'btn-primary' : 'org-form-button'} type="submit" disabled={submitDisabled}>
            {submitting ? t('提交中…', 'Submitting…') : submitLabel ?? creation.label}
          </button>
        </div>
      </fieldset>
    </form>
  </>;
  if (!creation.platform) return <section className="org-section">
    {legacyTitle !== '' && <h2>{legacyTitle ?? creation.label}</h2>}
    {renderForm()}
  </section>;
  return <SettingsDialog label={creation.label} heading panelClassName="org-creation-panel"
    onBeforeClose={() => !pending.current && !submitting && !closing.current && (
      !creation.hasChanges() || window.confirm(t('放弃未保存的更改？', 'Discard unsaved changes?'))
    )}
    onCloseStart={() => { closing.current = true; }}
    dismissDisabled={submitting} onClose={() => {
      onCancel?.();
      creation.close();
    }}>
    {renderForm}
  </SettingsDialog>;
}
