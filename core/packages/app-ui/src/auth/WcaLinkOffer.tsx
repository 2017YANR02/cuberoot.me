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
    <h2 className="auth-title">{t('绑定 WCA 账号', 'Link your WCA account')}</h2>
    <p className="auth-lead">{t('查看你的比赛成绩、个人纪录和复盘。', 'View your competition results, personal records and reconstructions.')}</p>
    <button type="button" className="auth-sso" onClick={onLink} disabled={busy}>
      <providerGlyphs.wca size={16} />
      {t('绑定 WCA 账号', 'Link WCA account')}
    </button>
    <button type="button" className="auth-textbtn" onClick={onSkip} disabled={busy}>
      {t('稍后再说', 'Not now')}
    </button>
  </div>;
}
