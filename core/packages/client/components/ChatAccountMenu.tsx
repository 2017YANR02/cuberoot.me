'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { ClipboardList, Ellipsis, Heart, LogOut, PawPrint, Settings, UserRound } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { useSignOutConfirmation } from '@cuberoot/app-ui/account-forms';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { openInstalledAccount, openInstalledAppearance, useInstalledShellNavigation } from '@/lib/installed-shell-navigation';
import { notifyMiniProgramLogout } from '@/lib/miniprogram-bridge';
import { useT } from '@/hooks/useT';
import './chat-account-menu.css';

export interface ChatAccountMenuProps {
  expanded?: boolean;
  onOpenPetSettings?: () => void;
  petIcon?: ReactNode;
  onOpenFeedback?: () => void;
  feedbackUnread?: number;
  onOpenDonate?: () => void;
  onPrefetchDonate?: () => void;
}

export default function ChatAccountMenu({
  expanded = false,
  onOpenPetSettings,
  petIcon,
  onOpenFeedback,
  feedbackUnread = 0,
  onOpenDonate,
  onPrefetchDonate,
}: ChatAccountMenuProps = {}) {
  const t = useT();
  const user = useAuthUser();
  const shellNavigation = useInstalledShellNavigation();
  const [open, setOpen] = useState(false);
  const focusSettings = useCallback((node: HTMLElement | null) => { node?.focus(); }, []);
  const displayName = user?.name || user?.wcaId || t('账号与更多', 'Account & more');
  const avatar = user?.avatar ? <img src={user.avatar} alt="" /> : <UserRound size={20} aria-hidden="true" />;
  const hasSecondaryItems = Boolean(onOpenPetSettings || onOpenFeedback || onOpenDonate);
  const { requestSignOut, signOutDialog } = useSignOutConfirmation(t, user?.uid ?? user?.wcaId, () => {
    authActions.logout();
    void notifyMiniProgramLogout();
  });
  return <>{signOutDialog}<CompactSelect open={open} onOpenChange={setOpen} unstyledTrigger side="top"
    className={expanded ? 'chat-account-select chat-account-select--expanded' : 'chat-account-select'}
    triggerClassName={expanded ? 'chat-account-trigger chat-account-trigger--expanded' : 'chat-account-trigger'}
    popupClassName="chat-account-menu"
    ariaLabel={t('账号菜单', 'Account menu')}
    label={expanded ? <>
      <span className="chat-account-trigger-avatar" aria-hidden="true">{avatar}</span>
      <span className="chat-account-trigger-name">{displayName}</span>
      {feedbackUnread > 0 && <span className="chat-account-dot" aria-hidden="true" />}
      <Ellipsis size={16} className="chat-account-trigger-more" aria-hidden="true" />
    </> : (user?.avatar ? <img src={user.avatar} alt="" /> : <UserRound size={22} />)}
    items={[]} onChange={() => {}} panelContent={<>
      {user && <div className="chat-account-identity">
        {user.avatar && <img src={user.avatar} alt="" />}<strong>{user.name || user.wcaId}</strong>
      </div>}
      {shellNavigation ? <button className="chat-account-menu-item" ref={focusSettings} type="button" onClick={() => {
        setOpen(false);
        openInstalledAppearance();
      }}><Settings size={18} aria-hidden="true"/>{t('设置', 'Settings')}</button>
        : <AppLink className="chat-account-menu-item" ref={focusSettings} href="/chat?settings=general" prefetch={false} onClick={() => setOpen(false)}><Settings size={18} aria-hidden="true"/>{t('设置', 'Settings')}</AppLink>}
      {onOpenPetSettings && <button className="chat-account-menu-item" type="button" onClick={() => {
        setOpen(false);
        onOpenPetSettings();
      }}><span className="chat-account-menu-icon" aria-hidden="true">{petIcon ?? <PawPrint size={18} />}</span>{t('桌宠', 'Desk pet')}</button>}
      {onOpenFeedback && <button className="chat-account-menu-item" type="button" onClick={() => {
        setOpen(false);
        onOpenFeedback();
      }}><ClipboardList size={18} aria-hidden="true"/>{t('反馈', 'Feedback')}{feedbackUnread > 0 && <span className="chat-account-badge">{feedbackUnread > 9 ? '9+' : feedbackUnread}</span>}</button>}
      {onOpenDonate && <button className="chat-account-menu-item" type="button"
        onPointerEnter={onPrefetchDonate} onFocus={onPrefetchDonate}
        onClick={() => {
          setOpen(false);
          onOpenDonate();
        }}><Heart size={18} aria-hidden="true"/>{t('赞助', 'Donate')}</button>}
      {hasSecondaryItems && <div className="chat-account-menu-divider" role="separator" />}
      {user ? <button className="chat-account-menu-item" type="button" onClick={() => {
        setOpen(false); requestSignOut();
      }}><LogOut size={18}/>{t('退出登录', 'Sign out')}</button> : shellNavigation ? <button className="chat-account-menu-item" type="button" onClick={() => {
        setOpen(false);
        openInstalledAccount();
      }}><UserRound size={18}/>{t('登录', 'Sign in')}</button> :
        <AppLink className="chat-account-menu-item" href="/chat?settings=account" prefetch={false} onClick={() => setOpen(false)}><UserRound size={18}/>{t('登录', 'Sign in')}</AppLink>}
    </>} /></>;
}
