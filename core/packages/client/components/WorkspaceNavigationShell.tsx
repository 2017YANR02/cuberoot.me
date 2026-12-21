'use client';

import { cloneElement, isValidElement, type ReactNode, type ComponentProps } from 'react';
import { NavigationShell } from '@app-foundation/navigation-ui';
import '@app-foundation/navigation-ui/navigation.css';
import AppLink from '@/components/AppLink';
import CubeRootLogo from '@/components/CubeRootLogo';
import { useT } from '@/hooks/useT';
import './menu-toggle-icon.css';
import './workspace-navigation-shell.css';

type Props = Pick<ComponentProps<typeof NavigationShell>,
  'children' | 'items' | 'groups' | 'labels' | 'renderLink' | 'className' | 'mainClassName' | 'showNavigation' | 'contentAs'
> & { headerStart?: ReactNode; headerAction?: ReactNode; account?: { name: string; roleLabel: string | null } };

export default function WorkspaceNavigationShell({ account, headerStart, headerAction, className, ...props }: Props) {
  const t = useT();
  return <NavigationShell {...props} className={['workspace-navigation-shell', className].filter(Boolean).join(' ')}
    header={mobileToggle => <header className="workspace-navigation-header">
      {headerStart ?? <CubeRootLogo className="workspace-navigation-brand" />}
      <div className="workspace-navigation-header-end">
        {account && <div className="workspace-navigation-account">
          {account.roleLabel && <span className="workspace-identity-badge">{account.roleLabel}</span>}
          <AppLink href="/account" prefetch={false}>{account.name || t('我的账号', 'My account')}</AppLink>
        </div>}
        {headerAction}
        {isValidElement<{ className?: string }>(mobileToggle)
          ? cloneElement(mobileToggle, { className: `${mobileToggle.props.className ?? ''} menu-toggle-icon` }, null)
          : mobileToggle}
      </div>
    </header>}
  />;
}
