import type { AccountTranslate } from './credential-forms';
import { providerGlyphs } from './provider-glyphs';

/** Website and installed clients initiate authorization in their own host. */
export function WcaLinkOffer({ t, onLink, onSkip, busy = false }: {
  t: AccountTranslate;
  onLink: () => void;
  onSkip: () => void;
  busy?: boolean;
}) {
  return <div className="auth-flow">
    <h2 className="auth-title">{t('您是否参加过 WCA 比赛？', 'Have you competed in a WCA competition?')}</h2>
    <p className="auth-lead">
      {t('参加过 WCA 官方比赛后，你会获得一个 WCA ID，例如 ', 'After competing in an official WCA competition, you get a WCA ID like ')}
      <span className="auth-sample">2016ABCD01</span>
      {t('。绑定后可以查看你的比赛成绩、个人纪录和复盘。', '. Link your account to see your results, personal records and reconstructions.')}
    </p>
    <button type="button" className="auth-sso" onClick={onLink} disabled={busy}>
      <providerGlyphs.wca size={16} />
      {t('有，绑定我的 WCA 账号', 'Yes, link my WCA account')}
    </button>
    <button type="button" className="auth-textbtn" onClick={onSkip} disabled={busy}>
      {t('我还没有 WCA ID', "I don't have one yet")}
    </button>
  </div>;
}
