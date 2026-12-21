'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import { searchFriendUsers, type FriendSearchUser } from '@/lib/friends-api';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import SearchInput from '@/components/SearchInput';
import { UserIdLabel } from '@/components/UserIdLabel';
import '../[orgSlug]/members/MemberPicker.css';

export function AccountIdentity({ user }: { user: FriendSearchUser }) {
  const t = useT();
  const avatar = resolveAccountAvatar(user.avatarUrl, user.avatarPreset, user.avatarSource);
  return <span className="org-member-identity">
    <img src={avatar.src} alt="" width={38} height={38} referrerPolicy="no-referrer" />
    <span>
      <strong>{user.name || t('未命名用户', 'Unnamed user')}</strong>
      <small><UserIdLabel userId={user.userId} full />{user.wcaId && <span>{user.wcaId}</span>}</small>
    </span>
  </span>;
}

export function AccountLookup({ currentMembers = [], select, idsOnly = false }: {
  idsOnly?: boolean;
  currentMembers?: readonly { userId: number | null }[];
  select: (user: FriendSearchUser) => void;
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<FriendSearchUser[]>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const q = query.trim();
  const numeric = /^\d+$/.test(q);
  const valid = idsOnly ? (numeric || /^\d{4}[A-Z0-9]{4}\d{2}$/i.test(q))
    : !q.includes('@') && (numeric || q.length >= 2);
  useEffect(() => {
    if (!valid) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void searchFriendUsers(q).then(users => {
        if (active) setMatches(users.filter(user => user.relationship !== 'blocked' &&
          (numeric ? user.userId === Number(q) : !idsOnly || user.wcaId?.toUpperCase() === q.toUpperCase())));
      }).catch(() => { if (active) setFailed(true); });
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [q, numeric, valid, retry, idsOnly]);

  return <div className="org-field-wide org-member-search">
    <SearchInput withSearchIcon type="search" value={query} maxLength={80}
      ariaLabel={t('查找账号', 'Find an account')}
      placeholder={idsOnly ? t('数字 ID 或 WCA ID', 'Numeric ID or WCA ID') : t('昵称、WCA ID 或数字 ID', 'Name, WCA ID or numeric ID')}
      onChange={next => {
        if (next.trim() !== q) { setMatches(undefined); setFailed(false); }
        setQuery(next);
      }} />
    {!valid ? <p className="org-help">{idsOnly
      ? t('输入学员的完整数字 ID 或 WCA ID。', 'Enter the student’s full numeric ID or WCA ID.')
      : q.includes('@')
      ? t('请用公开昵称或 ID 查找，无需输入邮箱。', 'Use a public name or ID. No email is needed.')
      : t('输入至少两个字符，或输入完整数字 ID。', 'Enter at least two characters or a full numeric ID.')}</p>
      : failed ? <div role="alert" className="org-row-action">
        {t('暂时无法查找账号。', 'Account search is unavailable.')}
        <button type="button" className="btn-secondary" onClick={() => {
          setRetry(n => n + 1); setFailed(false);
        }}>{t('重试', 'Retry')}</button>
      </div>
        : !matches ? <p className="org-help" role="status">{t('正在查找…', 'Searching…')}</p>
          : !matches.length ? <p className="org-help" role="status">{t('没有找到可选账号，请核对输入。', 'No eligible account found. Check your search.')}</p>
            : <div className="org-member-matches">
              {matches.map(user => {
                const existing = currentMembers.some(member => member.userId === user.userId);
                return <button key={user.userId} type="button" className="org-member-option" disabled={existing} onClick={() => select(user)}>
                  <AccountIdentity user={user} />
                  <span>{existing ? t('已加入', 'Already added') : t('选择', 'Select')}</span>
                </button>;
              })}
            </div>}
  </div>;
}
