'use client';

/** @module Official app downloads and platform availability. */
import { Download, Laptop, PackageCheck, QrCode, Smartphone } from '@app-foundation/icons/lucide';
import { FaWindows } from 'react-icons/fa';
import { SiAndroid } from 'react-icons/si';
import { useEffect, useState } from 'react';
import { fetchAndroidRelease, fetchWindowsRelease, type AndroidRelease, type WindowsRelease } from '@cuberoot/shared/android-release';
import { detectClientEnvironment, type ClientOS } from '@/lib/bluetooth/env';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import BackHome from '@/components/BackHome';
import AppLink from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { tr, useLang } from '@/i18n/tr';
import { fetchMacRelease, type MacRelease, FRAME_COUNT_MAC_DMG, FRAME_COUNT_WINDOWS_ZIP, ANDROID_APK_URL, IOS_APP_STORE_URL, GOOGLE_PLAY_URL, MAC_APP_STORE_NATIVE_URL, MAC_APP_STORE_WEB_URL, trackDownload } from '@/lib/app-downloads';
import { useIsAdmin } from '@/lib/auth-store';
import { copyClipboardText } from '@/lib/clipboard';
import DownloadCards from './DownloadCards';
import './download.css';

function WeChatAndroidGuide() {
  const [copied, setCopied] = useState<boolean | null>(null);
  // Keep the APK-first view when the user pastes the page into another browser.
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('qr', '1');
  return <div className="download-wechat">
    <strong>{tr({ zh: '请在手机浏览器中下载 APK', en: 'Download the APK in your phone’s browser' })}</strong>
    <ol>
      <li>{tr({ zh: '点微信右上角的三个点，选择「在浏览器中打开」。', en: 'Tap the three dots at the top right of WeChat and choose “Open in Browser”.' })}</li>
      <li>{tr({ zh: '在浏览器里点「下载 APK」。', en: 'In your browser, tap “Download APK”.' })}</li>
    </ol>
    <p className="download-requirement">{tr({ zh: '找不到这个选项？复制链接，粘贴到手机浏览器的地址栏。', en: 'Can’t find that option? Copy the link and paste it into your browser’s address bar.' })}</p>
    <button type="button" className="btn-secondary download-wechat-copy" onClick={async () => setCopied(await copyClipboardText(url.href))}>
      {tr({ zh: '复制下载页链接', en: 'Copy download page link' })}
    </button>
    <div role="status">
      {copied === true && tr({ zh: '已复制，请到浏览器粘贴打开。', en: 'Link copied. Paste it into your browser.' })}
      {copied === false && <>{tr({ zh: '请长按复制下方网址', en: 'Press and hold to copy the address' })}<br /><span>{url.href}</span></>}
    </div>
  </div>;
}

export default function DownloadPage() {
  const language = useLang();
  const isAdmin = useIsAdmin();
  const [deviceOS, setDeviceOS] = useState<ClientOS>('unknown');
  const [inWeChat, setInWeChat] = useState(false);
  const [scan, setScan] = useState(false);
  useEffect(() => {
    const { os, browser } = detectClientEnvironment();
    setDeviceOS(os);
    setInWeChat(browser === 'wechat');
    if (new URLSearchParams(window.location.search).get('qr') !== '1') return;
    if (os !== 'ios' && os !== 'android') return;
    setScan(true);
    if (os === 'ios') window.location.replace(IOS_APP_STORE_URL);
  }, []);
  useEffect(() => {
    // Device detection can move the linked platform into the collapsed list after navigation.
    const target = document.getElementById(window.location.hash.slice(1));
    const otherPlatforms = target?.closest<HTMLDetailsElement>('details.download-other');
    if (target && otherPlatforms && !otherPlatforms.open) {
      otherPlatforms.open = true;
      target.scrollIntoView();
    }
  }, [deviceOS]);
  const [release, setRelease] = useState<AndroidRelease | null>(null);
  const [showMacHelp, setShowMacHelp] = useState(false);
  const [mac, setMac] = useState<MacRelease | null>(null);
  const [windows, setWindows] = useState<WindowsRelease | null>(null);
  const [appleVersions, setAppleVersions] = useState<{ ios: string | null; macos: string | null }>({ ios: null, macos: null });
  const [windowsFailed, setWindowsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    setWindowsFailed(false);
    void Promise.allSettled([
      fetch('/api/downloads/apple-versions', { signal: controller.signal }).then(async response => {
        if (response.ok) {
          const versions = await response.json();
          if (active) setAppleVersions(versions);
        }
      }),
      fetchAndroidRelease(controller.signal).then(value => { if (active) setRelease(value); }),
      fetchMacRelease(controller.signal).then(value => { if (active) setMac(value); }),
      fetchWindowsRelease(controller.signal).then(value => { if (active) setWindows(value); })
        .catch(() => { if (active) setWindowsFailed(true); }),
    ]).finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [attempt]);
  const apkUrl = release?.url ?? ANDROID_APK_URL;
  const apkFirst = scan && deviceOS === 'android' && !!apkUrl;
  const apkLink = apkUrl && <a className={apkFirst ? 'btn-primary download-scan-apk' : 'download-text-link'}
    href={apkUrl} onClick={() => trackDownload('apk', language)}>
    <Download size={16} aria-hidden="true" />{tr({ zh: '下载 APK', en: 'Download APK' })}
  </a>;
  const playLink = <a className="download-play-badge" lang={language} href={GOOGLE_PLAY_URL} onClick={() => trackDownload('play', language)}>
    <img src={tr({ zh: '/badges/google-play-zh-cn.png', en: '/badges/google-play-en.png' })}
      alt={tr({ zh: '在 Google Play 下载', en: 'Get it on Google Play' })} width={646} height={250} />
  </a>;
  const platforms = [
    ...([
      { id: 'ios', name: 'iOS', devices: 'iPhone iPad Apple Watch', version: appleVersions.ios, Icon: Smartphone, href: IOS_APP_STORE_URL, badge: 'app-store', store: 'App Store' },
      { id: 'macos', name: 'macOS', devices: 'Mac', version: appleVersions.macos, Icon: Laptop, href: deviceOS === 'macos' ? MAC_APP_STORE_NATIVE_URL : MAC_APP_STORE_WEB_URL, badge: 'mac-app-store', store: 'Mac App Store' },
    ] as const).map(({ id, name, devices, version, Icon, href, badge, store }) => (
      <section key={id} className="download-platform-section" data-site-surface="panel" aria-labelledby={`download-${id}-title`}>
        <header className="download-platform-header">
          <Icon className="download-platform-icon" size={28} strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h2 id={`download-${id}-title`}>{name}</h2>
            <p className="download-requirement">{devices}</p>
          </div>
        </header>
        <div className="download-primary-action">
          <a className="download-apple-badge" href={href} onClick={() => trackDownload(id, language)}>
            <img src={`/badges/${badge}-${language === 'zh' ? 'zh-cn' : 'en-us'}.svg`}
              alt={tr({ zh: `在 ${store} 下载`, en: `Download on the ${store}` })} />
          </a>
        </div>
        <div className="download-alternative">
          {id === 'macos' && mac && <>
            <a className="download-text-link" href={mac.url} onClick={() => trackDownload('dmg', language)}>
              <Download size={16} aria-hidden="true" />{tr({ zh: `下载 ${mac.format}`, en: `Download ${mac.format}` })}
            </a>
            <MoreToggle className="download-mac-help" expanded={showMacHelp}
              aria-controls="mac-installation" onToggle={() => setShowMacHelp(open => !open)}>
              {tr({ zh: '安装说明', en: 'How to install' })}
            </MoreToggle>
          </>}
          {id === 'macos' && !mac && deviceOS === 'macos' && <a className="download-text-link" href={MAC_APP_STORE_WEB_URL} onClick={() => trackDownload('macos', language)}>
            {tr({ zh: 'App Store（Web）', en: 'App Store (Web)' })}
          </a>}
          {version && <span className="download-version">{tr({ zh: '商店版本', en: 'Store version' })} {version}</span>}
        </div>
        {id === 'macos' && mac && (
          <MoreTogglePanel id="mac-installation" expanded={showMacHelp}>
            <div className="download-mac-instructions">
              <span className="download-version">{mac.format} {mac.version} ({(mac.size / 1_000_000).toFixed(1)} MB)</span>
              <p className="download-requirement">{mac.format === 'ZIP' ? tr({
                zh: '适用于 macOS 12 及以上的 Apple 芯片和 Intel Mac。解压 ZIP，将 CubeRoot Direct 拖入「应用程序」。',
                en: 'For Apple silicon and Intel Macs running macOS 12 or later. Unzip the file and drag CubeRoot Direct into Applications.',
              }) : tr({
                zh: '适用于 macOS 12 及以上的 Apple 芯片和 Intel Mac。打开 DMG，将 CubeRoot Direct 拖入「应用程序」。',
                en: 'For Apple silicon and Intel Macs running macOS 12 or later. Open the DMG and drag CubeRoot Direct into Applications.',
              })}</p>
              {deviceOS === 'macos' && <a className="download-text-link" href={MAC_APP_STORE_WEB_URL} onClick={() => trackDownload('macos', language)}>
                {tr({ zh: 'App Store（Web）', en: 'App Store (Web)' })}
              </a>}
            </div>
          </MoreTogglePanel>
        )}
      </section>
    )),
    <section key="android" className="download-platform-section" data-site-surface="panel" aria-labelledby="download-android-title">
      <header className="download-platform-header">
        <SiAndroid className="download-platform-icon" size={28} aria-hidden="true" />
        <div>
          <h2 id="download-android-title">Android</h2>
          <p className="download-requirement">{tr({ zh: 'Android 8.0 及以上', en: 'Android 8.0 or later' })}</p>
        </div>
      </header>
      {inWeChat && deviceOS === 'android' ? <WeChatAndroidGuide /> : <>
        <div className="download-primary-action">
          {apkFirst ? apkLink : playLink}
        </div>
        <div className="download-alternative">
          {!apkFirst && apkLink}
          {release && <span className="download-version">{tr({ zh: 'APK 版本', en: 'APK version' })} {release.versionName}</span>}
        </div>
      </>}
    </section>,
    <section key="windows" className="download-platform-section" data-site-surface="panel" aria-labelledby="download-windows-title">
      <header className="download-platform-header">
        <FaWindows className="download-platform-icon" size={28} aria-hidden="true" />
        <div>
          <h2 id="download-windows-title">Windows</h2>
          <p className="download-requirement">{tr({ zh: '64 位（x64）', en: '64-bit (x64)' })}</p>
        </div>
      </header>
      <div className="download-primary-action">
        {windows ? <a className="download-button download-button-primary" href={windows.files.installer.url} onClick={() => trackDownload('windows-installer', language)}>
          <Download size={18} aria-hidden="true" />{tr({ zh: '下载 Windows 版', en: 'Download for Windows' })}
        </a> : <button className="download-button download-button-primary" type="button" disabled>
          {tr({ zh: '下载 Windows 版', en: 'Download for Windows' })}
        </button>}
      </div>
      <div className="download-alternative" aria-live="polite">
        {windows ? <>
          <a className="download-text-link" href={windows.files.portable.url} onClick={() => trackDownload('windows-portable', language)}>
            <Download size={16} aria-hidden="true" />{tr({ zh: '下载免安装版', en: 'Download standalone EXE' })}
          </a>
          <span className="download-version">{tr({ zh: '版本', en: 'Version' })} {windows.versionName}</span>
        </> : windowsFailed ? <>
          <span className="download-version">{tr({ zh: '暂时无法获取下载信息', en: 'Download information is unavailable' })}</span>
          <button className="download-text-link" type="button" onClick={() => setAttempt(value => value + 1)}>{tr({ zh: '重试', en: 'Retry' })}</button>
        </> : <span className="download-version">{tr({ zh: '正在获取版本信息…', en: 'Loading release information…' })}</span>}
      </div>
    </section>,
  ];
  const preferred = platforms.find(card => card.key === deviceOS);
  const appHeader = <header className="download-app">
    <img className="download-app-icon" src="/icons/icon-512.png" alt="" width={72} height={72} />
    <div>
      <h1>{tr({ zh: '下载 CubeRoot', en: 'Download CubeRoot' })}</h1>
      <p className="download-app-description">{tr({ zh: '计时、训练，记录每一次进步。', en: 'Time your solves. Train. Track your progress.' })}</p>
    </div>
  </header>;
  if (scan && preferred) {
    return (
      <main className="download-page download-scan">
        {inWeChat && deviceOS === 'android' && (
          <svg className="download-wechat-arrow" viewBox="0 0 88 80" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 73C40 71 64 47 67 6M47 24 67 6 82 28" />
          </svg>
        )}
        {appHeader}
        {inWeChat && deviceOS === 'ios' && <p className="download-app-description">{tr({
          zh: '如果微信未能打开下载链接，请点右上角菜单，选择「在浏览器打开」。',
          en: 'If the download link does not open in WeChat, use the top-right menu to open this page in your browser.',
        })}</p>}
        <div className="download-device-first">{preferred}</div>
      </main>
    );
  }
  return (
    <main className="download-page">
      <div className="download-nav">
        <BackHome />
        <a className="download-cards-link" href="#app-cards"><QrCode size={18} aria-hidden />{tr({ zh: '扫码牌', en: 'QR download cards' })}</a>
        {isAdmin && <Tooltip content={tr({ zh: '版本管理', en: 'Release management' })}>{tip => (
          <AppLink {...tip} className="theme-toggle-inline download-settings" href="/admin/releases" prefetch={false}
            aria-label={tr({ zh: '版本管理', en: 'Release management' })}>
            <PackageCheck size={22} aria-hidden="true" />
          </AppLink>
        )}</Tooltip>}
      </div>
      {appHeader}
      <div className={preferred ? "download-device-first" : "download-platforms"}>
        {preferred ? <>
          {preferred}
          <details className="download-other">
            <MoreToggle as="summary">{tr({ zh: '其他平台下载', en: 'Downloads for other platforms' })}</MoreToggle>
            <div className="download-platforms">{platforms.filter(card => card.key !== deviceOS)}</div>
          </details>
        </> : platforms}
      </div>
      <DownloadCards />
      <section id="frame-count-desktop" className="download-platform-section" data-site-surface="panel" aria-labelledby="download-frame-count-title">
        <h2 id="download-frame-count-title">{tr({ zh: '数帧离线桌面版', en: 'Offline frame counter' })}</h2>
        <div className="download-frame-counter-builds">
          {FRAME_COUNT_MAC_DMG && <div>
            <a className="download-button download-button-primary" download href={FRAME_COUNT_MAC_DMG}><Download size={18} aria-hidden />
              {tr({ zh: '下载 Mac 版 DMG', en: 'Download Mac DMG' })}
            </a>
            <p className="download-requirement">{tr({ zh: 'Apple 芯片，macOS 12 或以上。打开 DMG，将 LosslessCut 拖入「应用程序」。当前构建未经 Apple 公证。', en: 'Apple silicon, macOS 12 or later. Open the DMG and drag LosslessCut into Applications. This build is not notarized by Apple.' })}</p>
          </div>}
          <div>
            <a className="download-button download-button-primary" href={FRAME_COUNT_WINDOWS_ZIP}><Download size={18} aria-hidden />
              {tr({ zh: '下载 Windows 版 ZIP', en: 'Download Windows ZIP' })}
            </a>
            <p className="download-requirement">{tr({ zh: 'Windows x64。解压后打开 LosslessCut.exe。', en: 'Windows x64. Extract the ZIP and open LosslessCut.exe.' })}</p>
          </div>
        </div>
      </section>
      <section className="download-upcoming" aria-labelledby="download-upcoming-title">
        <h2 id="download-upcoming-title">{tr({ zh: '更多平台', en: 'More platforms' })}</h2>
        <p><span className="download-upcoming-platforms"><span>HarmonyOS NEXT</span></span><span className="download-version">{tr({ zh: '暂未发布', en: 'Not yet available' })}</span></p>
      </section>
    </main>
  );
}
