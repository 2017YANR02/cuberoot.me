'use client';

import { useEffect, useState } from 'react';
import { Image as ImageIcon } from '@app-foundation/icons/lucide';
import { parseAsString, useQueryState } from 'nuqs';
import { apiUrl } from '@/lib/api-base';
import { publicCompetitionPath, safeCompetitionReturn } from '@/lib/competition-return';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';
import { useT } from '@/hooks/useT';
import { useMediaQuery } from '@/hooks/useIsMobile';
import { ClearButton } from '@/components/ClearButton';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { Turnstile, type TurnstileChallenge } from './Turnstile';
import { userErrorMessage } from '@/lib/user-error';
import './verification.css';

interface ImageChallenge { id: string; image: string }

function LightBridge({ active }: { active: boolean }) {
  const allowMotion = useMediaQuery('(prefers-reduced-motion: no-preference)');
  // Keep the cover visible on slow networks and when iOS blocks autoplay.
  return <div className="competition-verification-bridge" aria-hidden="true">
    <img src="/deskpet/rootbeast-light-bridge.webp?v=1" width="540" height="324" alt="" />
    {active && allowMotion && <video src="/deskpet/rootbeast-light-bridge.mp4?v=1"
      muted autoPlay loop playsInline disablePictureInPicture disableRemotePlayback
      onPlaying={e => e.currentTarget.dataset.playing = 'true'}
      onError={e => delete e.currentTarget.dataset.playing} />}
  </div>;
}

export default function CompetitionVerifyPage() {
  const t = useT();
  const [returnTo] = useQueryState('returnTo', parseAsString);
  const [challenge, setChallenge] = useState<ImageChallenge | TurnstileChallenge | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [browserPath, setBrowserPath] = useState<string | null>(null);
  const [showImage, setShowImage] = useState(false);
  const [offerImage, setOfferImage] = useState(false);
  useEffect(() => {
    if (!challenge || !('sitekey' in challenge) || busy) return;
    const timer = setTimeout(() => setOfferImage(true), 3_000);
    return () => clearTimeout(timer);
  }, [challenge, busy]);
  const [autoFailure, setAutoFailure] = useState<{ reference?: string } | null>(null);
  function automaticFailure(response?: Response) {
    const id = response?.headers.get('x-request-id');
    const reference = id && /^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(id)
      ? id.slice(-12) : undefined;
    setBusy(false);
    setAutoFailure({ reference });
  }
  const [siteWideProtection, setSiteWideProtection] = useState(false);
  function blockedMessage(response: Response) {
    const seconds = Number(response.headers.get('retry-after'));
    if (Number.isFinite(seconds) && seconds > 0) {
      const minutes = Math.ceil(seconds / 60);
      return t(`当前网络 IP 被临时限制，验证码也暂时不可用。请约 ${minutes} 分钟后重试。`, `Access and verification are temporarily blocked for this IP address. Try again in about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`);
    }
    return t('当前网络 IP 被临时限制，验证码也暂时不可用。请稍后重试或联系站点管理员。', 'This network IP is temporarily blocked, including verification. Try again later or contact the site administrator.');
  }
  async function refresh(imageOnly = false, signal?: AbortSignal) {
    setBrowserPath(null);
    setAutoFailure(null);
    setShowImage(imageOnly);
    setOfferImage(false);
    setBusy(true); setError(''); setChallenge(null); setAnswer(''); setNeedsRefresh(false);
    try {
      // Old links and tabs can still land here after the operator reopens access.
      // Use the same access decision as protected data before requesting a challenge.
      const check = await fetch(apiUrl('/v1/competition-access/check'), { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(15_000) });
      if (signal?.aborted) return;
      if (check.ok) {
        window.location.replace(safeCompetitionReturn(returnTo));
        return;
      }
      if (check.status !== 403) throw new Error(t('暂时无法确认访问状态，请重试。', 'Could not check access. Please retry.'));
      const reason = await check.json().catch(() => null);
      if (signal?.aborted) return;
      setSiteWideProtection(reason?.scope !== 'competition');
      const path = imageOnly ? '/v1/competition-access/challenge' : '/v1/competition-access/challenge?v=2';
      const response = await fetch(apiUrl(path), { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(15_000) });
      if (signal?.aborted) return;
      if (response.status === 403) {
        setShowImage(true);
        throw new Error(blockedMessage(response));
      }
      if (!response.ok) throw new Error(response.status === 429 ? t('操作太频繁，请一分钟后重试。', 'Too many attempts. Try again in one minute.') : t('验证码暂时无法加载，请重试。', 'Could not load the image. Please retry.'));
      const next: ImageChallenge | TurnstileChallenge = await response.json();
      if (signal?.aborted) return;
      setChallenge(next);
      setShowImage('image' in next);
    } catch (e) {
      if (!signal?.aborted) setError(userErrorMessage(e, { zh: '加载失败，请重试。', en: 'Loading failed. Please retry.' }));
    } finally { if (!signal?.aborted) setBusy(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    void refresh(false, controller.signal);
    return () => controller.abort();
  }, []);
  async function submit(turnstileToken?: string) {
    if (!challenge || busy || needsRefresh) return;
    const automatic = 'sitekey' in challenge;
    if (automatic && !turnstileToken) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(apiUrl('/v1/competition-access/verify'), {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: challenge.id, ...(automatic ? { turnstileToken } : { answer }), embedded: window.parent !== window }), signal: AbortSignal.timeout(15_000),
      }).catch(error => {
        if (!automatic) throw error;
        return null;
      });
      if (!response) return automaticFailure();
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        if (response.status === 429) throw new Error(t('操作太频繁，请一分钟后重试。', 'Too many attempts. Try again in one minute.'));
        if (automatic && response.status !== 403) return automaticFailure(response);
        if (failure?.code === 'captcha_incorrect') {
          const remaining = failure.attemptsRemaining;
          throw new Error(remaining === 1 || remaining === 2
            ? t(`验证码输入错误，还可尝试 ${remaining} 次。请核对图片，字母不区分大小写。`, `Incorrect code. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining. Check the image. Letters are case-insensitive.`)
            : t('验证码输入错误，请核对图片后重试，字母不区分大小写。', 'Incorrect code. Check the image and retry; letters are case-insensitive.'));
        }
        if (['captcha_expired', 'captcha_invalid', 'captcha_browser_changed', 'captcha_attempts_exhausted', 'invalid_challenge'].includes(failure?.code)) {
          setNeedsRefresh(true);
          if (failure.code === 'captcha_expired') throw new Error(t('验证码已过期（有效期 2 分钟），请点击「换一张」后重新输入。', 'This code has expired (valid for 2 minutes). Select New image and enter the new code.'));
          if (failure.code === 'captcha_attempts_exhausted') throw new Error(t('这张验证码已输错 3 次，请点击「换一张」后重新输入。', 'This code was entered incorrectly 3 times. Select New image and enter the new code.'));
          if (failure.code === 'captcha_browser_changed') throw new Error(t('网络或浏览器环境已变化，请点击「换一张」后重新输入。', 'Your network or browser has changed. Select New image and enter the new code.'));
          throw new Error(t('这张验证码已失效，请点击「换一张」后重新输入。', 'This code is no longer valid. Select New image and enter the new code.'));
        }
        // Compatibility while an older API instance is still serving requests.
        if (failure?.code === 'captcha_incorrect_or_expired') throw new Error(t('验证码错误或已过期，请重试或换一张。', 'Incorrect or expired code. Try again or get a new image.'));
        if (failure?.code === 'invalid_origin') throw new Error(t('当前访问地址未获验证服务允许，请检查开发代理配置。', 'The verification service rejected this site address. Check the development proxy configuration.'));
        if (response.status === 403) throw new Error(blockedMessage(response));
        throw new Error(t('验证服务暂时不可用，请稍后重试。', 'Verification is temporarily unavailable. Please try again later.'));
      }
      // Successful verification consumes the challenge even if storage fails.
      setNeedsRefresh(true);
      const check = await fetch(apiUrl('/v1/competition-access/check'), { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(15_000) });
      if (check.status === 403) {
        const path = isInstalledWebsiteSurface() && publicCompetitionPath(returnTo);
        if (path) {
          setBrowserPath(path);
          throw new Error(t('App 内未能保存验证凭证。可以在浏览器中重新验证并查看比赛。', 'The app could not save your verification. Verify again in your browser to view the competition.'));
        }
        throw new Error(t('浏览器未保存验证凭证，请允许本站 Cookie 后重试。', 'The browser did not save verification. Allow site cookies and retry.'));
      }
      if (!check.ok) throw new Error(t('暂时无法确认访问状态，请重试。', 'Could not check access. Please retry.'));
      window.location.replace(safeCompetitionReturn(returnTo));
    } catch (e) { setError(userErrorMessage(e, { zh: '验证失败，请重试。', en: 'Verification failed. Please retry.' })); setBusy(false); }
  }
  const automaticCheck = !showImage && !error && !autoFailure;
  return <main className="competition-verification">
    <section>
      {automaticCheck && <LightBridge active={!!challenge && 'sitekey' in challenge} />}
      {error && !showImage && !autoFailure && <h1>{t('CubeRoot 安全验证', 'CubeRoot verification')}</h1>}
      {challenge && 'sitekey' in challenge ? <>
        {error ? <>
            <p role="alert">{error}</p>
            <button className="competition-verification-action" type="button" onClick={() => void refresh()}>{t('重试', 'Retry')}</button>
          </> : <>
            {autoFailure ? <>
              <h1>{t('自动验证未完成', 'Verification could not finish')}</h1>
              <p role="alert">{t('请重试，或改用图片验证码。', 'Try again or use an image code.')}</p>
              {autoFailure.reference && <p className="competition-verification-note">{t('查询编号', 'Reference')} {autoFailure.reference}</p>}
            </> : <Turnstile challenge={challenge} checking={busy} onToken={token => void submit(token)} onError={automaticFailure} />}
            <div className="competition-verification-options">
              {!busy && (autoFailure || offerImage) && <>
                {autoFailure && <button className="competition-verification-action" type="button" onClick={() => window.location.reload()}>{t('重新自动验证', 'Retry automatic verification')}</button>}
                <button className="btn-secondary" type="button" onClick={() => void refresh(true)}>
                  <ImageIcon size={16} aria-hidden="true" />
                  {t('改用图片验证码', 'Use an image code instead')}
                </button>
              </>}
            </div>
          </>}
      </> : !showImage ? <>
        <p role="status">{error || t('正在确认访问状态…', 'Checking access…')}</p>
        {error && <button className="competition-verification-action" type="button" onClick={() => void refresh()} disabled={busy}>{t('重试', 'Retry')}</button>}
      </> : <>
      <h1>{t('输入验证码', 'Enter the image code')}</h1>
      <p>{siteWideProtection
        ? t('未完成验证时，同一 IP 每分钟请求网站页面或受保护接口超过 10 次，将被封禁 1 小时。', 'Without verification, more than 10 protected page or API requests per minute from one IP will trigger a 1-hour ban.')
        : t('比赛成绩暂时需要验证。输入一次即可继续查看。', 'Competition results temporarily require verification. Enter the code once to continue.')}</p>
      <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <div className="competition-verification-image">{challenge && 'image' in challenge ? <img src={challenge.image} width="240" height="76" alt={t('六位字符验证码', 'Six-character verification image')} /> : <span>{busy ? <LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator> : t('图片未加载', 'Image unavailable')}</span>}</div>
        <button className="competition-verification-action" type="button" onClick={() => void refresh(true)} disabled={busy}>{t('换一张', 'New image')}</button>
        <label htmlFor="competition-code">{t('图片中的字符', 'Characters in the image')}</label>
        <div className="competition-verification-input"><input className="competition-verification-code" id="competition-code" value={answer} onChange={e => setAnswer(e.target.value)} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} required aria-describedby="competition-code-status" />{answer && <ClearButton onClick={() => setAnswer('')} />}</div>
        <p id="competition-code-status" role="status">{error}</p>
        <button className="competition-verification-action competition-verification-submit" type="submit" disabled={busy || !challenge || needsRefresh || answer.trim().length !== 6}>{busy ? t('请稍候…', 'Please wait…') : t('验证并继续', 'Verify and continue')}</button>
      </form>
      <p className="competition-verification-note">{siteWideProtection
        ? t('验证通过后可访问 7 天。中国大陆 IP 继续豁免。', 'Verification lasts 7 days. Mainland China IP addresses remain exempt.')
        : t('在此浏览器中，7 天内无需重复验证。', 'You will not need to verify again on this browser for 7 days.')}</p>
      </>}
      {browserPath && <p>
        <a className="btn-secondary" href={browserPath} target="_blank" rel="noopener noreferrer">{t('在浏览器中打开比赛', 'Open competition in browser')}</a>
      </p>}
    </section>
  </main>;
}
