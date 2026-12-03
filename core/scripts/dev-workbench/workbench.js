const english = !navigator.language.toLowerCase().startsWith('zh');
const t = (zh, en) => english ? en : zh;
document.documentElement.lang = t('zh-CN', 'en');
if (english) for (const label of document.querySelectorAll('[data-en]')) label.textContent = label.dataset.en;
const byId = id => document.getElementById(id);
const list = byId('devices'), notice = byId('notice'), site = byId('open-site');
const labels = {
  online: t('运行中', 'Running'), offline: t('未启动', 'Stopped'), unavailable: t('未就绪', 'Not ready'),
  timeout: t('启动未就绪，请检查本地服务日志', 'Startup timed out. Check the local server log.'),
  starting: t('正在启动…', 'Starting…'), opened: t('启动成功', 'Opened successfully'),
  failed: t('启动失败', 'Launch failed'), interrupted: t('启动已中断', 'Launch interrupted'),
  prepare: t('正在检查环境…', 'Checking environment…'), boot: t('正在启动设备…', 'Starting device…'),
  build: t('正在构建并安装…', 'Building and installing…'), launch: t('正在打开应用…', 'Opening app…'),
  download: t('正在下载镜像或工具…', 'Downloading image or tools…'), create: t('正在创建设备…', 'Creating device…'),
  androidStudio: t('正在准备 Android Studio…', 'Preparing Android Studio…'),
  androidLicense: t('请在 Android Studio 确认许可', 'Review the licenses in Android Studio'),
  deveco: t('请完成 DevEco Studio 安装', 'Complete the DevEco Studio installation'),
};
const detail = byId('detail'), result = byId('result');
let inventory = [], lastName = '';
let busy = false, pending = '', startingSite = false, reading = false;

async function request(path, method = 'GET') {
  const response = await fetch(path, { method, cache: 'no-store',
    headers: { 'X-CubeRoot-Device-Preview': '1', Accept: 'application/vnd.cuberoot.preview-job+json' } });
  if (response.status === 409) throw Error(t('另一台设备正在启动。', 'Another device is starting.'));
  if (!response.ok) throw Error((await response.text()).trim() || t('请求失败', 'Request failed') + ' (' + response.status + ')');
  if (response.status !== 204) return response.json();
}

function updateButtons() {
  for (const button of list.querySelectorAll('button')) button.disabled = busy || !!pending;
  const again = byId('again');
  again.hidden = !inventory.some(item => item.name === lastName);
  again.disabled = busy || !!pending;
}

const teamHome = byId('team-home');
teamHome.title = t('平台与团队','Platform and team');
function loadTeamHome(server) {
  const base = server === 'online' ? 'http://localhost:3000' : 'https://cuberoot.me';
  const url = base + t('/zh/admin','/admin');
  if (teamHome.getAttribute('src') !== url) { teamHome.style.height = '480px'; teamHome.src = url; }
}
window.addEventListener('message', event => {
  if (!teamHome.src || event.source !== teamHome.contentWindow || event.origin !== new URL(teamHome.src).origin) return;
  const height = event.data?.height;
  if (event.data?.type === 'cuberoot-dashboard-height' && Number.isFinite(height)) {
    teamHome.style.height = Math.max(86,Math.min(12000,Math.ceil(height)+2)) + 'px';
  }
});
byId('reload-platform').onclick = () => { if (teamHome.src) { teamHome.style.height = '480px'; teamHome.src = teamHome.src; } };
async function readStatus() {
  if (reading) return;
  reading = true;
  try {
    const { server, launch } = await request('/status');
    loadTeamHome(server);
    byId('server').textContent = labels[server];
    byId('server').dataset.state = server;
    site.textContent = server === 'online' ? t('打开网站', 'Open website') : t('启动服务', 'Start server');
    site.disabled = startingSite || server === 'starting';
    lastName = launch?.name || '';
    busy = launch?.state === 'opening';
    result.textContent = !launch ? t('暂无启动记录', 'No launches yet') : busy ? labels[launch.stage] || labels.prepare : labels[launch.state];
    result.dataset.state = launch?.state || '';
    byId('target').textContent = launch ? launch.name + ' · ' + new Date(launch.finished || launch.started).toLocaleString(document.documentElement.lang) + (launch.finished ? ' · ' + ((launch.finished-launch.started)/1000).toFixed(1) + ' s' : '') : '';
    detail.textContent = launch?.detail || (launch?.state === 'interrupted' ? t('上次启动进程在完成前退出。', 'The launch process exited before finishing.') : '');
    detail.hidden = !detail.textContent;
    byId('dash-server').textContent = labels[server];
    byId('dash-server').dataset.state = server;
    byId('dash-result').textContent = !launch ? t('暂无记录','No launches') : busy ? t('启动中','Opening') : labels[launch.state];
    byId('dash-result').dataset.state = launch?.state || '';
    byId('dash-last').textContent = launch?.name || '';
    byId('dash-server').disabled = server === 'starting' || startingSite;
    if (pending) {
      const job = await request('/devices/progress?job=' + encodeURIComponent(pending));
      if (job.state !== 'opening') {
        pending = '';
        if (job.state === 'failed' && launch?.state !== 'failed') notice.textContent = t('启动未完成，请刷新设备后重试。', 'Launch did not finish. Refresh devices and retry.');
      }
    }
  } catch (error) {
    byId('server').textContent = byId('dash-server').textContent = t('无法读取状态', 'Status unavailable');
    notice.textContent = error.message;
  } finally { reading = false; updateButtons(); }
}

async function openDevice(device) {
  if (busy || pending) return;
  busy = true; updateButtons(); notice.textContent = '';
  try {
    const job = await request('/devices/' + device.key + '/open', 'POST');
    pending = job.id;
  } catch (error) { notice.textContent = error.message; }
  finally { await readStatus(); }
}

const search = byId('search'), kind = byId('kind');
search.placeholder = t('搜索设备', 'Find a device');
search.setAttribute('aria-label', search.placeholder);
kind.setAttribute('aria-label', t('设备类型', 'Device type'));
byId('again').onclick = () => { const device = inventory.find(item => item.name === lastName); if (device) openDevice(device); };
function renderInventory() {
  const query = search.value.trim().toLocaleLowerCase();
  const matches = inventory.filter(d => (!kind.value || (kind.value === 'setup' ? d.needsSetup : d.kind === kind.value))
    && (d.name + ' ' + d.platform).toLocaleLowerCase().includes(query));
  byId('count').textContent = matches.length === inventory.length ? String(inventory.length) : matches.length + ' / ' + inventory.length;
  byId('no-match').hidden = !inventory.length || !!matches.length;
  list.replaceChildren(...matches.map(device => {
    const row = document.createElement('li'), name = document.createElement('strong'), meta = document.createElement('small');
    const info = document.createElement('div'), open = document.createElement('button');
    const parts = /^(.*?)（(.+)）$/.exec(device.name);
    name.textContent = parts?.[1] || device.name;
    meta.textContent = parts?.[2] || device.platform;
    info.append(name, meta);
    open.textContent = device.needsSetup ? t('配置并打开', 'Set up and open') : t('打开', 'Open');
    open.setAttribute('aria-label', open.textContent + ' ' + device.name);
    open.onclick = () => openDevice(device);
    row.append(info, open); return row;
  }));
  updateButtons();
}
search.oninput = renderInventory; kind.onchange = renderInventory;
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'f' && !byId('overview').hidden && !byId('export').open) {
    event.preventDefault(); search.focus(); search.select();
  }
});

async function refresh() {
  const button = byId('refresh');
  button.disabled = true;
  notice.textContent = t('正在查找设备…', 'Finding devices…');
  try {
    const devices = await request('/devices');
    byId('count').textContent = String(devices.length);
    inventory = devices;
    byId('dash-devices').textContent = String(devices.length);
    byId('device-summary').textContent = [t('真机','Physical') + ' ' + devices.filter(d => d.kind === 'physical').length, t('模拟器','Simulators') + ' ' + devices.filter(d => d.kind === 'simulator').length].join(' · ');
    renderInventory();
    notice.textContent = devices.length ? '' : t('未找到设备。连接设备后可刷新。', 'No devices found. Connect a device and refresh.');
  } catch (error) {
    notice.textContent = error.message;
    byId('dash-devices').textContent = '—';
    byId('device-summary').textContent = t('读取设备失败','Device list unavailable');
  }
  finally { button.disabled = false; }
}
byId('refresh').onclick = refresh;
site.onclick = async () => {
  startingSite = true; site.disabled = true;
  try { await request('/site/open', 'POST'); }
  catch (error) { notice.textContent = error.message; }
  finally { startingSite = false; await readStatus(); }
};
refresh();
async function poll() {
  await readStatus();
  setTimeout(poll, busy || pending ? 650 : 2500);
}
poll();

import { initInsights } from './insights.js';
import { initDashboard } from './dashboard.js';
const refreshInsights = initInsights({ byId, t, request, labels });
const dashboard = initDashboard({ byId, t, request, labels, refreshInsights });
dashboard.open('dashboard');
