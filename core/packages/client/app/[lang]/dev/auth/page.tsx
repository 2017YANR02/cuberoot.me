'use client';

import { useRef, type ReactNode } from 'react';
import { AppWindow, Blocks, CircleUserRound, Smartphone } from 'lucide-react';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { useT } from '@/hooks/useT';
import DevTopbar from '../_shared/DevTopbar';
import AccountWorkflow from './AccountWorkflow';
import './auth-flow.css';

function AccountChapter({ id, title, summary, children }: {
  id: string;
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <details id={id} className="auth-map-chapter">
      <MoreToggle as="summary">
        <span><strong>{title}</strong><small>{summary}</small></span>
      </MoreToggle>
      <div className="auth-map-chapter-body">{children}</div>
    </details>
  );
}

export default function AuthFlowPage() {
  const t = useT();
  const pageRef = useRef<HTMLElement>(null);

  function revealSection(id: string) {
    const target = pageRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
    let ancestor: HTMLElement | null | undefined = target;
    while (ancestor && ancestor !== pageRef.current) {
      if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      ancestor = ancestor.parentElement;
    }
  }

  useHashHighlight({
    reveal: hash => {
      try { revealSection(decodeURIComponent(hash.slice(1))); } catch { return false; }
    },
    block: 'start',
  });

  return (
    <main className="auth-map-page dev-width" ref={pageRef} onClick={event => {
      const href = (event.target as Element).closest('a')?.getAttribute('href');
      if (href?.startsWith('#')) revealSection(href.slice(1));
    }}>
      <DevTopbar />
      <header className="auth-map-header dev-illustrated-heading">
        <div>
          <h1 className="dev-page-title">{t('账号全流程', 'Account lifecycle')}</h1>
          <p>{t('网站、App 和小程序共用同一个 CubeRoot 账号。你可以用不同的方式登录，再到「账号与安全」管理登录方式和账号。', 'The website, apps, and Mini Programs share one CubeRoot account. You can sign in with different methods and manage them in Account & security.')}</p>
        </div>
        <svg className="auth-account-mark" viewBox="0 0 202 90" aria-hidden="true" focusable="false">
          <AppWindow x={5} y={3} size={24} />
          <Smartphone x={5} y={33} size={24} />
          <Blocks x={5} y={63} size={24} />
          <g className="auth-account-paths">
            <path d="M39 15h22c29 0 23 30 53 30M39 75h22c29 0 23-30 53-30M39 45h110" />
          </g>
          <path className="auth-account-signal" pathLength="1" d="M39 15h22c29 0 23 30 53 30h35" />
          <CircleUserRound className="auth-account-avatar" x={153} y={25} size={40} strokeWidth={1.5} />
        </svg>
      </header>
      <AccountWorkflow />

      <AccountChapter id="platforms" title={t('各平台入口', 'Where to start')} summary={t('找到登录和账号管理的位置。', 'Find where to sign in and manage your account.')}>
        <dl className="auth-map-platforms">
          <div>
            <dt>{t('网站', 'Website')}</dt>
            <dd>{t('打开聊天，点左下角头像，在「设置 → 账号与安全」管理账号。', 'Open Chat and select your avatar at the bottom left, then go to Settings → Account & security.')}</dd>
          </div>
          <div id="app-handoff">
            <dt>App</dt>
            <dd>{t('在「助手」点空输入栏或「登录并发送」，登录后会自动回到助手。', 'In Assistant, tap the empty message field or Sign in and send. You’ll return to Assistant after signing in.')}</dd>
            <dd>{t('在「我的」登录后，打开「工具 → 日历」即可查看自己的日程。第三方登录会打开系统授权窗口、对应应用或浏览器。在浏览器核对账号后选择继续，或退出网页账号后换号。', 'Sign in under My account, then open Tools → Calendar to see your events. Follow the prompts in the system sheet, provider app or browser. In the browser, confirm the account or sign out of the website to switch accounts.')}</dd>
          </div>
          <div id="mini">
            <dt id="mini-title">{t('微信和抖音小程序', 'WeChat and Douyin Mini Programs')}</dt>
            <dd>{t('在「我的」阅读《用户协议》和《隐私政策》，勾选同意或在弹窗中确认后登录。微信小程序中的工具需要登录时，会引导你到「我的」，登录后返回原工具。手机号快捷登录需要单独授权，也可选择其他方式登录原账号。', 'In Me, review the User Agreement and Privacy Policy. Select the checkbox or confirm in the dialog to sign in. When a WeChat Mini Program tool requires sign-in, it takes you to Me and brings you back afterward. Quick phone sign-in requires separate permission. You can also use another method to sign in to your existing account.')}</dd>
          </div>
        </dl>
        <p>{t('登录方式因平台而异，以当前页面显示的选项为准。', 'Sign-in options vary by platform. Use the options shown on your current screen.')}</p>
      </AccountChapter>

      <AccountChapter id="signin" title={t('登录与注册', 'Sign in and register')} summary={t('复用已有账号，或确认后创建新账号。', 'Reuse your existing account or confirm that you want a new one.')}>
        <ol>
          <li>{t('网站和 App 同时支持手机号和邮箱时，默认选中手机号。直接输入手机号或邮箱，页面会自动识别。点「用密码登录」后，已绑定的手机号和邮箱都可以登录同一个账号，共用一个密码。使用第三方账号时，点「用其他方式登录」查看可用选项。', 'When both options are available on the website or in the app, Phone is selected by default. Enter a phone number or email address and the form switches automatically. Select Sign in with a password to use either linked phone or email. Both use the same account password. Select Other options to see third-party sign-in methods.')}</li>
          <li id="existing-account">{t('首次使用这个登录方式时，如果你已有 CubeRoot 账号，选择「登录已有账号」并验证原身份，再确认绑定。误选时，在验证原账号前点「返回上一步」即可重新选择。', 'If this is your first time using the method and you already have a CubeRoot account, choose the existing-account option, verify it, then confirm linking. To change your choice, go back before verifying that account.')}</li>
          <li>{t('需要新账号时，阅读并同意用户协议与隐私政策，再确认创建。', 'To create an account, read and agree to the User Agreement and Privacy Policy, then confirm creation.')}</li>
        </ol>
        <p>{t('在网站或 App 注册后，如果已有 WCA ID，可以按提示绑定。也可以点「稍后再说」，以后在「我的」选择「绑定 WCA 账号」。', 'After signing up on the website or in the app, you can link your WCA ID or choose Not now. To link later, open My account and select Link WCA account.')}</p>
        <p>{t('忘记密码时，选择「忘记密码」，用已绑定的邮箱或手机号验证后设置新密码。', 'If you forget your password, select Forgot password and verify a linked email address or phone number before setting a new one.')}</p>
      </AccountChapter>

      <AccountChapter id="linking" title={t('绑定与解绑', 'Link and unlink')} summary={t('给当前账号增减登录方式。', 'Add or remove sign-in methods on your current account.')}>
        <p>{t('在「账号与安全」的「登录方式」中选择要绑定的账号。App 优先使用原生授权。若打开浏览器，授权后会尝试自动返回，无需再次登录 CubeRoot。若仍停留在网页，点「返回 CubeRoot」。在 App 内核对账号并确认绑定。旧版可能先要求在网页确认。', 'Choose a method under Account & security, then Sign-in methods. The app uses native authorization when available. After browser authorization, the app tries to reopen without another CubeRoot sign-in. If needed, select Return to CubeRoot. Check the accounts and confirm in the app. Older versions may ask for browser confirmation first.')}</p>
        <ul>
          <li>{t('只剩一个登录方式时，先添加其他方式，再解绑旧方式。', 'If only one sign-in method remains, add another before removing it.')}</li>
          <li>{t('如果新身份已属于另一个账号，请先确认两个账号都归你使用，再查看合并条件。', 'If the identity already belongs to another account, verify that both accounts are yours before considering a merge.')}</li>
        </ul>
      </AccountChapter>

      <AccountChapter id="merge" title={t('合并账号', 'Merge accounts')} summary={t('验证两个账号，将可迁移的数据并入要保留的账号。', 'Verify both accounts and move supported data into the account you keep.')}>
        <ol>
          <li>{t('登录要保留的账号 A，在「合并账号」选择「保留当前账号」，生成合并码。', 'Sign in to account A, the one you want to keep. Under Merge accounts, choose Keep this account and generate a merge code.')}</li>
          <li>{t('登录要并入的账号 B，选择「保留另一个账号」，输入合并码。确认方向是 B → A 后再提交。', 'Sign in to account B, choose Keep the other account, and enter the merge code. Confirm B → A before submitting.')}</li>
        </ol>
        <p>{t('合并码有效期为 10 分钟，只能使用一次，请勿分享。合并完成后无法撤销。登录方式或会员关系有冲突时，页面会提示处理方式；两份会员时长不会自动相加。', 'The code expires in 10 minutes and works once. Keep it to yourself. A completed merge cannot be undone. The page explains any sign-in or membership conflicts. Two membership periods do not automatically add together.')}</p>
      </AccountChapter>

      <AccountChapter id="exit" title={t('退出与注销', 'Sign out and delete')} summary={t('退出结束当前会话。注销永久删除账号。', 'Signing out ends your current session. Deletion permanently removes the account.')}>
        <p id="logout-title">{t('点击退出登录后，再次确认才会退出。取消会保留登录状态。退出后，账号和云端资料会保留。', 'Confirm to sign out or cancel to stay signed in. Signing out keeps your account and cloud data.')}</p>
        <p id="delete-title">{t('要永久删除账号，请在「账号与安全」选择「注销账号」，核对页面上的删除和保留清单，再确认。注销立即生效，无法撤销，也没有恢复期。', 'To permanently delete your account, select Delete account in Account & security. Review what will be deleted and retained before confirming. Deletion is immediate and has no recovery period.')}</p>
        <ul>
          <li>{t('登录方式和对应的私有数据会删除。公开讨论和公开复盘通常会匿名保留，交易记录可按要求留存。', 'Your sign-in methods and covered private data are deleted. Public discussions and public reconstructions generally stay online with attribution removed. Transaction records may be retained as required.')}</li>
          <li>{t('有自动续费时，先在原订阅渠道取消。注销 CubeRoot 账号不会替你取消外部订阅。', 'Cancel auto-renewal through the original subscription provider first. Deleting your CubeRoot account does not cancel external subscriptions.')}</li>
        </ul>
      </AccountChapter>

      <footer className="auth-map-footer">
        <AppLink href="/account" prefetch={false}>{t('打开账号设置', 'Open account settings')}</AppLink>
        <AppLink href="/privacy" prefetch={false}>{t('隐私政策', 'Privacy Policy')}</AppLink>
      </footer>
    </main>
  );
}
