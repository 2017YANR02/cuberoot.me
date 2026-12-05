'use client';

import { PasswordInput as SharedPasswordInput, type PasswordInputProps } from '@cuberoot/app-ui/account-forms';
import { useT } from '@/hooks/useT';

export type { PasswordInputProps };
export function PasswordInput(props: PasswordInputProps) {
  const t = useT();
  return <SharedPasswordInput {...props} t={t} />;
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
export { CredentialUsername } from '@cuberoot/app-ui/account-forms';
