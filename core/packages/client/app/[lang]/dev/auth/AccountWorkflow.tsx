import { ArrowDown, CircleUserRound, DoorOpen, Fingerprint, GitMerge, KeyRound, Link2, LockKeyhole, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { DevFlow, DevWorkflow } from '../_shared/DevWorkflow';

export default function AccountWorkflow() {
  const t = useT();
  const operations = [
    {
      id: 'signin', icon: Fingerprint, label: t('登录与注册', 'Sign in & register'),
      title: t('先验证身份，再确认使用哪个账号', 'Verify an identity, then resolve the account'),
      steps: [
        { icon: Fingerprint, title: t('验证登录方式', 'Verify a sign-in method'), description: t('使用邮箱、手机号、密码或当前平台支持的第三方授权。', 'Use email, phone, password, or a provider available on the current platform.') },
      ],
      branches: [
        { icon: CircleUserRound, title: t('已有对应账号', 'Recognized identity'), description: t('直接进入原账号，继续使用已有资料。', 'Sign in to the existing account and keep using its data.') },
        { icon: UserPlus, title: t('首次使用这个登录方式', 'New sign-in method'), description: t('同意协议后创建新账号，或登录已有账号再确认绑定。选错时可返回上一步。', 'Accept the policies and create an account, or sign in to an existing one and confirm linking. You can go back if you chose the wrong option.') },
      ] as const,
    },
    {
      id: 'linking', icon: Link2, label: t('绑定与解绑', 'Link & unlink'),
      title: t('同一个账号可以有多个登录方式', 'One account can have several sign-in methods'),
      steps: [
        { icon: CircleUserRound, title: t('打开账号与安全', 'Open Account & security'), description: t('登录要保留的账号。绑定 WCA 也可以从「我的」直接进入。', 'Sign in to the account you want to keep. You can also link WCA directly from My account.') },
        { icon: KeyRound, title: t('验证新的登录方式', 'Verify the new method'), description: t('核验邮箱、手机或第三方身份。App 优先使用原生授权。若跳转浏览器，无需再次登录 CubeRoot。', 'Verify the email, phone or provider identity. The app prefers native authorization. Browser authorization skips CubeRoot sign-in.') },
        { icon: Link2, title: t('绑定到当前账号', 'Link to this account'), description: t('授权后自动返回或点「返回 CubeRoot」。在 App 内核对账号和 ID，确认后保留原有数据。', 'After authorization, return automatically or select Return to CubeRoot. Check the account and ID in the app before confirming. Your existing data stays with the account.') },
      ],
      note: t('身份已归属另一个账号时会停止绑定。只剩一个登录方式时无法解绑。', 'Linking stops if the identity belongs to another account. The last remaining sign-in method cannot be removed.'),
    },
    {
      id: 'merge', icon: GitMerge, label: t('合并账号', 'Merge accounts'),
      title: t('把账号 B 并入要保留的账号 A', 'Merge account B into account A'),
      steps: [
        { icon: KeyRound, title: t('在 A 生成合并码', 'Get a code from A'), description: t('登录要保留的账号并生成合并码。', 'Sign in to the account you want to keep and generate a merge code.') },
        { icon: GitMerge, title: t('在 B 确认方向', 'Confirm the direction in B'), description: t('登录 B 并输入合并码，核对 B → A 后提交。', 'Sign in to B, enter the code, and verify B → A before submitting.') },
        { icon: ShieldCheck, title: t('检查并迁移数据', 'Check and move data'), description: t('通过检查后，受支持的数据和登录方式转入 A。有冲突时停止迁移。', 'Supported data and sign-in methods move into A if checks pass. Conflicts stop the merge.') },
      ],
      note: t('成功后 B 停止作为独立账号使用，合并无法撤销。', 'A successful merge retires B as a separate account and is permanent.'),
    },
    {
      id: 'exit', icon: DoorOpen, label: t('退出与注销', 'Sign out & delete'),
      title: t('会话与账号是两件事', 'Sessions and accounts have different lifecycles'),
      steps: [
        { icon: LockKeyhole, title: t('打开账号与安全', 'Open Account & security'), description: t('根据你想保留的数据选择退出或注销。', 'Choose between signing out and deleting the account based on what you want to keep.') },
      ],
      branches: [
        { icon: DoorOpen, title: t('退出登录', 'Sign out'), description: t('结束当前会话。账号和服务端资料保留，下次可以重新登录。', 'End the current session. Your account and server data remain available the next time you sign in.') },
        { icon: Trash2, title: t('注销账号', 'Delete account'), description: t('确认身份并通过检查后永久删除账号。外部订阅需单独取消。', 'After confirmation and eligibility checks, the account is permanently deleted. Cancel external subscriptions separately.') },
      ] as const,
    },
  ];

  return (
    <section className="auth-workflow" aria-labelledby="auth-workflow-title">
      <div className="auth-workflow-heading">
        <h2 id="auth-workflow-title">{t('账号操作流程', 'Account flows')}</h2>
        <a href="#platforms">{t('各平台入口', 'Where to start on each platform')} <ArrowDown size={15} aria-hidden="true" /></a>
      </div>
      <DevWorkflow label={t('选择账号操作', 'Choose an account action')} options={operations.map(operation => ({
        ...operation,
        content: <>
          <h3>{operation.title}</h3>
          <DevFlow steps={operation.steps} branches={operation.branches} />
          {operation.note && <p>{operation.note}</p>}
          <div className="dev-workflow-links"><a href={`#${operation.id}`}>{t('查看完整流程', 'Read the full flow')} <ArrowDown size={15} aria-hidden="true" /></a></div>
        </>,
      }))} />
    </section>
  );
}
