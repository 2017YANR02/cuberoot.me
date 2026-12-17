'use client';

import { useEffect, useState } from 'react';
import SettingsDialog from './SettingsDialog';
import { useT } from '@/hooks/useT';

type Device = { key: string; name: string; needsSetup?: boolean };
const endpoint = 'http://127.0.0.1:1431/devices';
const headers = { 'X-CubeRoot-Device-Preview': '1' };

export default function DevicePreviewDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [devices, setDevices] = useState<Device[]>([]);
  const [selected, setSelected] = useState('');
  const [job, setJob] = useState('');
  const [stage, setStage] = useState('');
  const [reason, setReason] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'offline' | 'opening' | 'opened' | 'busy' | 'failed'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { headers, signal: controller.signal, credentials: 'omit' });
        if (!response.ok) throw new Error();
        const list: Device[] = await response.json();
        setDevices(list);
        setSelected(previous => list.some(d => d.key === previous) ? previous : list[0]?.key ?? '');
        setState('ready');
        const progress = await fetch(endpoint + '/progress', { headers, signal: controller.signal, credentials: 'omit' });
        if (progress.ok) {
          const active = await progress.json();
          if (active.id && active.state === 'opening') {
            setSelected(active.key); setJob(active.id); setStage(active.stage); setState('opening');
          }
        }
      } catch {
        if (!controller.signal.aborted) setState('offline');
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (state !== 'opening' || !job) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function progress() {
      try {
        const response = await fetch(endpoint + '/progress?job=' + encodeURIComponent(job), { headers, signal: controller.signal, credentials: 'omit' });
        if (response.ok) {
          const current = await response.json();
          if (controller.signal.aborted) return;
          setStage(current.stage || '');
          if (current.state === 'opened' || current.state === 'failed') {
            setReason(current.reason || ''); setState(current.state); return;
          }
        } else if (response.status === 404) {
          setState('failed'); return;
        }
      } catch { if (!controller.signal.aborted) { setState('offline'); return; } }
      if (!controller.signal.aborted) timer = setTimeout(progress, 700);
    }
    void progress();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [state, job]);

  async function open() {
    setReason(''); setStage(''); setJob(''); setState('opening');
    try {
      const response = await fetch(`${endpoint}/${selected}/open`, { method: 'POST',
        headers: { ...headers, Accept: 'application/vnd.cuberoot.preview-job+json' }, credentials: 'omit' });
      if (response.status === 202) setJob((await response.json()).id);
      else if (response.status === 409) setState('busy');
      else if (response.ok) setState('opened');
      else {
        const detail = await response.json().catch(() => ({}));
        setReason(detail.reason || '');
        setState('failed');
      }
    } catch { setState('offline'); }
  }

  const title = t('设备预览', 'Device preview');
  const loading = state === 'loading';
  const opening = state === 'opening';
  const needsSetup = devices.find(device => device.key === selected)?.needsSetup;
  const available = !loading && state !== 'offline' && devices.length > 0;
  const progressText: Record<string, string> = {
    prepare: t('正在检查设备和运行环境…', 'Checking the device and runtime…'),
    androidStudio: t('正在准备 Android Studio。若安装窗口已打开，请完成首次配置。', 'Preparing Android Studio. Complete its setup if prompted.'),
    androidLicense: t('请在 Android Studio 中完成首次 SDK 配置并确认许可，完成后会自动继续。', 'Complete Android Studio’s SDK setup and review its licenses. Setup will resume automatically.'),
    deveco: t('请从已打开的华为下载页安装 DevEco Studio。安装完成后将继续配置。', 'Install DevEco Studio from the Huawei download page. Setup will resume once installed.'),
    download: t('正在准备 SDK 和系统镜像，首次下载可能需要数 GB。', 'Preparing the SDK and system image. The first download may be several GB.'),
    create: t('正在创建模拟器…', 'Creating the simulator…'),
    boot: t('正在连接或启动设备…', 'Connecting to or starting the device…'),
    check: t('正在核对开发版…', 'Checking installed app…'),
    sync: t('正在同步应用资源…', 'Syncing app assets…'),
    compile: t('正在编译应用…', 'Compiling app…'),
    waitForSimulator: t('正在等待模拟器就绪…', 'Waiting for the simulator…'),
    install: t('正在安装开发版…', 'Installing app…'),
    connect: t('正在连接预览服务…', 'Connecting to preview…'),
    resume: t('正在切回应用…', 'Resuming app…'),
    build: t('正在构建并安装 CubeRoot 开发版…', 'Building and installing the CubeRoot development app…'),
    launch: t('正在打开 CubeRoot…', 'Opening CubeRoot…'),
  };
  const errorText: Record<string, string> = {
    androidSdk: t('请在 Android Studio 的 SDK Manager 确认许可，安装 Android SDK Command-line Tools，并检查网络和磁盘空间，然后重试。', 'In Android Studio’s SDK Manager, review the licenses and install Android SDK Command-line Tools. Check connectivity and disk space, then retry.'),
    deveco: t('请完成 DevEco Studio 安装后重试。自定义安装目录可用 DEVECO_STUDIO_HOME 指定。', 'Finish installing DevEco Studio, then retry. For a custom location, set DEVECO_STUDIO_HOME.'),
    harmonyTools: t('请在 DevEco Studio 的 Device Manager 确认模拟器首次使用许可后重试。', 'Review the emulator agreements in DevEco Studio’s Device Manager, then retry.'),
    harmonyImage: t('请在 DevEco Studio 的 Device Manager 检查手机镜像和许可。华为命令行镜像下载仅在中国大陆提供；已安装的兼容镜像可直接使用。', 'Check the phone image and agreements in DevEco Studio’s Device Manager. Huawei offers CLI image downloads in mainland China. An installed compatible image can be reused.'),
  };
  return <SettingsDialog heading label={title} onClose={onClose}>
    {available && <select aria-label={t('选择真机或模拟器', 'Choose a device or simulator')} value={selected}
      disabled={opening} style={{ width: '100%', padding: '0.45em' }}
      onChange={event => { setSelected(event.target.value); setState('ready'); }}>
      {devices.map(device => <option key={device.key} value={device.key}>{device.name}</option>)}
    </select>}
    <div role="status" aria-live="polite" hidden={state === 'ready' && available}>
      {loading && t('正在查找这台电脑上的设备…', 'Finding devices on this computer…')}
      {state === 'offline' && t('无法连接本机设备。请在这台电脑上运行 cuberoot，再刷新设备。',
        'Cannot reach devices on this computer. Run cuberoot on this computer, then refresh devices.')}
      {state === 'ready' && !available && t('未找到设备。连接真机或配置模拟器后，刷新设备列表。',
        'No devices found. Connect a device or configure a simulator, then refresh.')}
      {opening && (progressText[stage] || (needsSetup ? progressText.prepare : progressText.boot))}
      {state === 'opened' && t('设备预览已打开。', 'Device preview opened.')}
      {state === 'busy' && t('这台设备正在启动，请稍后重试。', 'This device is already starting. Try again shortly.')}
      {state === 'failed' && (errorText[reason] || t('设备未能打开。请检查设备连接和开发环境后重试。', 'Could not open the device. Check the connection and development tools, then retry.'))}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {available && <button type="button" className="btn-primary" disabled={opening} onClick={() => void open()}>
        {needsSetup ? t('配置并打开', 'Set up and open') : t('打开设备', 'Open device')}
      </button>}
      <button type="button" className="btn-secondary" disabled={opening || loading}
        onClick={() => { setState('loading'); setRefresh(n => n + 1); }}>
        {t('刷新设备', 'Refresh devices')}
      </button>
    </div>
  </SettingsDialog>;
}
