import { useEffect, useId, useState } from 'react';
import { TimerPillToggle } from '@cuberoot/timer-ui';
import type { SupportedLanguage } from './copy';
import type { BrowserBleBridgeHost } from './platform';

const COPY = {
  section: { en: 'Browser Bluetooth bridge', zh: '浏览器蓝牙桥接' },
  safariLabel: { en: 'Trust local certificate for Safari', zh: '信任 Safari 网页蓝牙证书' },
  hint: {
    en: 'Trusts a local certificate in your macOS login keychain so Safari on cuberoot.me can reuse this desktop app’s Bluetooth bridge. macOS will ask for your password or Touch ID.',
    zh: '开启后会在登录钥匙串信任本机证书，使 macOS Safari 访问 cuberoot.me 时也能直接借用桌面端蓝牙连接智能魔方；授权时系统会弹出密码或触控 ID 确认。',
  },
  enabledNotice: {
    en: 'Trusted. Safari on cuberoot.me can connect smart cubes while CubeRoot Desktop is open.',
    zh: '已信任。打开 CubeRoot 桌面端时，macOS Safari 访问 cuberoot.me 可直接连接智能魔方。',
  },
  revokedNotice: {
    en: 'Local Safari certificate trust removed.',
    zh: '已取消本机 Safari 证书信任。',
  },
  cancelledError: {
    en: 'Authorization was cancelled or failed. Try again when ready.',
    zh: '未完成系统授权或已取消，可稍后重试。',
  },
} as const;

export function BrowserBleBridgeSettings({
  bridge,
  language,
}: {
  bridge: BrowserBleBridgeHost;
  language: SupportedLanguage;
}) {
  const labelId = useId();
  const [loaded, setLoaded] = useState(false);
  const [trusted, setTrusted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'notice' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void bridge.getStatus()
      .then((status) => {
        if (!active) return;
        setTrusted(Boolean(status.safariTrusted));
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => { active = false; };
  }, [bridge]);

  const onToggle = async (next: boolean) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = next
        ? await bridge.trustSafariCert()
        : await bridge.revokeSafariCert();
      setTrusted(updated);
      setFeedback({
        kind: 'notice',
        text: updated ? COPY.enabledNotice[language] : COPY.revokedNotice[language],
      });
    } catch {
      const refreshed = await bridge.getStatus().then((s) => Boolean(s.safariTrusted)).catch(() => trusted);
      setTrusted(refreshed);
      setFeedback({ kind: 'error', text: COPY.cancelledError[language] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="settings-section">
      <div className="settings-section-head">
        <h4>{COPY.section[language]}</h4>
      </div>
      <div className="settings-row" data-setting-id="settings.smart-cube.safari-ble-bridge">
        <span id={labelId} className="settings-row-label">{COPY.safariLabel[language]}</span>
        <span className="settings-row-control" role="group" aria-labelledby={labelId}>
          <TimerPillToggle
            ariaLabel={COPY.safariLabel[language]}
            disabled={!loaded || busy}
            onChange={(value) => { void onToggle(value); }}
            value={trusted}
          />
        </span>
      </div>
      <p className="hint">{COPY.hint[language]}</p>
      {feedback && (
        <p
          className="hint"
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          style={feedback.kind === 'error' ? { color: 'var(--destructive)' } : undefined}
        >
          {feedback.text}
        </p>
      )}
    </section>
  );
}
