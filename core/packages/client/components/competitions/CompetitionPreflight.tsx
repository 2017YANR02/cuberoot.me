'use client';

import { useEffect, useRef, useState } from 'react';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { MoreTogglePanel } from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { detectBluetoothEnv, mayUseMiniProgramBridge, useBluetoothCube, type ConnectPickOptions } from '@/lib/bluetooth';
import { installedBleAvailable, subscribeInstalledBleBridge } from '@/lib/installed-ble-bridge';
import type { CompetitionDevice, CompetitionMode } from '@/lib/online-competition-api';
import dynamic from 'next/dynamic';
import { ClientLoadStatus } from '@/components/StartupStatus';

const BluetoothModal = dynamic(() => import('@/components/BluetoothModal'), {
  ssr: false,
  loading: () => <ClientLoadStatus label={{ zh: '正在打开蓝牙面板…', en: 'Opening Bluetooth panel…' }} />,
});

type CameraCheck = 'idle' | 'checking' | 'denied' | 'missing' | 'failed' | 'ready';

function stopCamera(stream: MediaStream | null) {
  stream?.getTracks().forEach(track => track.stop());
}

export function CompetitionPreflight({ mode, device, onReady, inline = false, onIssue }: {
  mode: CompetitionMode; device: CompetitionDevice; onReady?: () => void; inline?: boolean; onIssue?: (value: string) => void;
}) {
  const t = useT();
  const camera = mode !== 'offline' && (mode === 'supervised' || device === 'ordinary');
  const smart = mode !== 'offline' && device === 'smart';
  const [cameraVerified, setCameraVerified] = useState(false);
  const [cubeVerified, setCubeVerified] = useState(false);
  useEffect(() => { if ((!camera || cameraVerified) && (!smart || cubeVerified)) onReady?.(); },
    [camera, smart, cameraVerified, cubeVerified, onReady]);
  if (!camera && !smart) return null;

  return <section className="competition-preflight" data-inline={inline || undefined} data-site-surface={inline ? undefined : 'panel'}>
    {!inline && <h3>{t('设备检查', 'Equipment check')}</h3>}
    {camera && <CameraPreflight onReady={() => setCameraVerified(true)} onIssue={onIssue} />}
    {smart && <CubePreflight onReady={() => setCubeVerified(true)} onIssue={onIssue} />}
  </section>;
}

function CameraPreflight({ onReady, onIssue }: { onReady(): void; onIssue?: (value: string) => void }) {
  const t = useT();
  const [check, setCheck] = useState<CameraCheck>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const generation = useRef(0);
  const currentStream = useRef<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => () => {
    generation.current += 1;
    stopCamera(currentStream.current);
    currentStream.current = null;
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element || !stream) return;
    element.srcObject = stream;
    void element.play?.().catch(() => {});
    const track = stream.getVideoTracks()[0];
    const onEnded = () => {
      stopCamera(stream);
      currentStream.current = null;
      setStream(null);
      setCheck('failed');
    };
    track?.addEventListener('ended', onEnded);
    return () => {
      track?.removeEventListener('ended', onEnded);
      element.srcObject = null;
    };
  }, [stream]);

  function closePreview() {
    stopCamera(currentStream.current);
    currentStream.current = null;
    setStream(null);
    if (check === 'checking') setCheck('idle');
  }

  async function checkCamera() {
    const attempt = ++generation.current;
    setCheck('checking');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCheck('missing');
        return;
      }
      const media = await navigator.mediaDevices.getUserMedia({ video: true });
      if (attempt !== generation.current) {
        stopCamera(media);
        return;
      }
      currentStream.current = media;
      setStream(media);
    } catch (error) {
      if (attempt !== generation.current) return;
      const name = typeof error === 'object' && error && 'name' in error ? error.name : '';
      setCheck(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied'
        : name === 'NotFoundError' || name === 'DevicesNotFoundError' ? 'missing' : 'failed');
    }
  }

  const failed = check === 'denied' || check === 'missing' || check === 'failed';
  const errors = {
    denied: t('摄像头权限被拒绝。请在站点设置中允许访问后重试。', 'Camera access was denied. Allow it in site settings and try again.'),
    missing: t('未检测到可用摄像头。请连接摄像头后重试。', 'No camera was found. Connect a camera and try again.'),
    failed: t('无法打开摄像头。请关闭占用摄像头的应用后重试。', 'Could not open the camera. Close other apps using it and try again.'),
  };
  const issue = failed ? errors[check] : undefined;
  useEffect(() => { if (issue) onIssue?.(issue); }, [issue, onIssue]);
  return <div className="competition-preflight-check">
    <div className="competition-preflight-row">
      <strong>{t('摄像头', 'Camera')}</strong>
      <span className="competition-preflight-status" role="status" data-device-state={failed ? 'failed' : check}>
        {failed ? t('检测失败', 'Check failed') : check === 'ready' ? (stream ? t('画面正常', 'Camera is working') : t('摄像头检查完成。', 'Camera check complete.'))
          : check === 'checking' ? t('检测中', 'Checking') : t('未检测', 'Not tested')}
      </span>
      <button type="button" className="competition-secondary" disabled={check === 'checking' && !stream}
        onClick={stream ? closePreview : () => { void checkCamera(); }}>
        {stream ? t('结束预览', 'End preview') : check === 'checking' ? <LoadingIndicator>{t('正在打开…', 'Opening…')}</LoadingIndicator>
          : failed ? t('重新检测', 'Test again') : t('测试摄像头', 'Test camera')}
      </button>
    </div>
    {issue && !onIssue && <p className="competition-error" role="alert">{issue}</p>}
    <MoreTogglePanel expanded={!!stream} keepMounted>
      <div className="competition-preflight-camera">
        <video ref={video} playsInline muted autoPlay aria-label={t('摄像头实时预览', 'Live camera preview')}
          onPlaying={() => { if (currentStream.current) { setCheck('ready'); onReady(); } }} />
      </div>
    </MoreTogglePanel>
  </div>;
}

function CubePreflight({ onReady, onIssue }: { onReady(): void; onIssue?: (value: string) => void }) {
  const t = useT();
  const lang = useLang();
  const anchor = useRef<HTMLButtonElement>(null);
  const resolveMac = useRef<((value: string | null) => void) | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const connecting = useRef(false);
  const closeOnConnect = useRef(false);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [attempt, setAttempt] = useState<Promise<void> | null>(null);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const cube = useBluetoothCube({
    allowSimulated: false,
    onNeedMac: (deviceName, isWrongKey) => new Promise(resolve => {
      resolveMac.current = resolve;
      setMacPrompt({ deviceName, isWrongKey });
    }),
  });

  useEffect(() => {
    const detect = () => {
      const env = detectBluetoothEnv();
      setAvailable(installedBleAvailable() || mayUseMiniProgramBridge() || env === 'available' || env === 'available-bluefy');
    };
    detect();
    return subscribeInstalledBleBridge(detect);
  }, []);
  useEffect(() => () => resolveMac.current?.(null), []);
  useEffect(() => {
    if (!cube.status.connected) return;
    onReady();
    if (!closeOnConnect.current) return;
    closeOnConnect.current = false;
    setDeviceOpen(false);
    setAttempt(null);
    anchor.current?.focus({ preventScroll: true });
  }, [cube.status.connected, onReady]);

  function finishMac(value: string | null) {
    resolveMac.current?.(value);
    resolveMac.current = null;
    setMacPrompt(null);
  }
  async function connect(pick?: ConnectPickOptions) {
    connecting.current = true;
    try {
      await cube.connect(pick);
    } finally {
      connecting.current = false;
    }
  }

  function openDevice() {
    setDeviceOpen(true);
    if (cube.status.connected) return;
    closeOnConnect.current = true;
    const pending = connect();
    void pending.catch(() => {});
    setAttempt(pending);
  }

  const issue = available === false ? t('当前浏览器无法连接智能魔方。请换用支持网页蓝牙的浏览器。', 'This browser cannot connect to your smart cube. Use a browser that supports Web Bluetooth.') : undefined;
  useEffect(() => { if (issue) onIssue?.(issue); }, [issue, onIssue]);

  return <div className="competition-preflight-check">
    <div className="competition-preflight-row">
      <strong>{t('智能魔方', 'Smart cube')}</strong>
      <span className="competition-preflight-status" role="status" data-device-state={cube.status.connected ? 'ready' : available === false ? 'failed' : 'idle'}>
        {cube.status.connected ? t('魔方连接正常', 'Cube connected') : available === false ? t('蓝牙不可用', 'Bluetooth unavailable') : t('未连接', 'Not connected')}
      </span>
      {available && <button ref={anchor} type="button" className="competition-secondary" onClick={openDevice}>
        {cube.status.connected ? cube.status.deviceName : t('连接智能魔方', 'Connect smart cube')}
      </button>}
    </div>
    {issue && !onIssue && <p className="competition-preflight-feedback" data-tone="warning" role="status">{issue}</p>}
    {deviceOpen && <BluetoothModal isZh={lang === 'zh'} anchorRef={anchor} cube={cube} connectAttempt={attempt}
      onConnect={connect} macPrompt={macPrompt} onSubmitMac={finishMac} onCancelMac={() => finishMac(null)}
      onClose={() => {
        closeOnConnect.current = false;
        finishMac(null);
        if (connecting.current && !cube.status.connected) cube.disconnect();
        setDeviceOpen(false);
        setAttempt(null);
      }} />}
  </div>;
}
