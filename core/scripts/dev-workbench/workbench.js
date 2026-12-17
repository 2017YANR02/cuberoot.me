const english = !navigator.language.toLowerCase().startsWith('zh');
const t = (zh, en) => english ? en : zh;
document.documentElement.lang = t('zh-CN', 'en');
if (english) for (const label of document.querySelectorAll('[data-en]')) label.textContent = label.dataset.en;
const byId = id => document.getElementById(id);
const dashboardSnapshot = window.cubeRootCachedDashboard ?? {};
delete window.cubeRootCachedDashboard;
function rememberDashboard(key, value) {
  if (key !== 'repository' && JSON.stringify(dashboardSnapshot[key]) === JSON.stringify(value)) return;
  dashboardSnapshot[key] = value;
  window.webkit?.messageHandlers.workbenchDashboardCache?.postMessage({ key, value });
}

function setLoading(id, label = '') {
  const indicator = byId(id);
  indicator.hidden = !label;
  indicator.firstElementChild.textContent = label;
}
const list = byId('devices'), notice = byId('notice'), site = byId('dash-server');
const siteLabel = byId('site-label'), siteAddress = byId('site-address');
const labels = {
  stopping: t('正在停止…', 'Stopping…'),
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
const launchResultLabels = { ...labels, opening: t('启动中', 'Opening'), opened: t('成功', 'Success') };
let inventory = [], deviceLaunches = {}, legacyLaunch;
// A key is pending from the click until its own job finishes.
const pending = new Map();
const stopping = new Set();
let siteBusy = false, reading = false, statusUnavailable = false;
let hasStatus = false;
const runtimeLabels = {
  running: t('运行中', 'Running'), starting: t('启动中', 'Starting'),
  stopped: t('已关闭', 'Stopped'), stopping: t('正在关闭', 'Stopping'),
  unknown: t('状态未知', 'Unknown'), setup: t('待配置', 'Needs setup'),
};

function launchStateFor(device) {
  return deviceLaunches[device.target]?.state ?? (legacyLaunch?.name === device.name ? legacyLaunch.state : undefined);
}

function renderDeviceStates() {
  for (const indicator of list.querySelectorAll('[data-device-key]')) {
    const device = inventory.find(item => item.key === indicator.dataset.deviceKey);
    let state = device.needsSetup ? 'setup' : device.runtime;
    const launchState = launchStateFor(device);
    if (stopping.has(device.key)) state = 'stopping';
    else if (pending.has(device.key) || launchState === 'opening') {
      if (state !== 'running') state = 'starting';
    } else if (['failed', 'interrupted'].includes(launchState)) {
      state = launchState;
    }
    indicator.dataset.runtime = state || '';
    const label = runtimeLabels[state] || labels[state] || '';
    const button = indicator.parentElement.querySelector('button');
    const running = device.kind === 'simulator' && (device.runtime === 'running' || state === 'stopping');
    button.textContent = running ? '⏸︎' : '▶';
    const action = running ? t('关闭模拟器', 'Shut down simulator')
      : device.needsSetup ? t('配置并启动', 'Set up and start') : t('启动', 'Start');
    button.title = action;
    button.setAttribute('aria-label', action + ' ' + device.name);
    indicator.title = label;
    if (label) {
      indicator.setAttribute('role', 'img');
      indicator.setAttribute('aria-label', label);
    } else {
      indicator.removeAttribute('role');
      indicator.removeAttribute('aria-label');
    }
  }
}

async function request(path, method = 'GET', signal) {
  const response = await fetch(path, { method, signal, cache: 'no-store',
    headers: { 'X-CubeRoot-Device-Preview': '1', Accept: 'application/vnd.cuberoot.preview-job+json' } });
  if (!response.ok && path === '/site/stop') throw Error(t('无法停止本地服务，请在启动它的终端中检查。', 'Could not stop the local server. Check the terminal that started it.'));
  if (response.status === 410) throw Error(t('模拟器已关闭，请重新点击启动。', 'The simulator has stopped. Select Start to open it.'));
  if (response.status === 422 && path.endsWith('/stop')) throw Error(t('无法关闭该模拟器。', 'Could not shut down this simulator.'));
  if (response.status === 422) throw Error(t('无法切换到该模拟器窗口。', 'Could not switch to this simulator window.'));
  if (response.status === 409) throw Error(t('设备正在执行其他操作，请稍后重试。', 'Device busy. Try again shortly.'));
  if (!response.ok) throw Object.assign(Error((await response.text()).trim()
    || t('请求失败', 'Request failed') + ' (' + response.status + ')'), { status: response.status });
  if (response.status !== 204) return response.json();
}

function updateButtons() {
  for (const button of list.querySelectorAll('button')) {
    const device = inventory.find(item => item.key === button.dataset.key);
    button.disabled = stopping.has(device.key) || pending.has(device.key)
      || launchStateFor(device) === 'opening' || ['starting', 'stopping'].includes(device.runtime);
  }
}

let lastHistoryRevision;
const siteCanStop = state => state === 'online' || state === 'unavailable' || state === 'starting';
function renderDashboardStatus(server, launchState, launchName) {
  const action = siteCanStop(server) ? t('停止本地服务', 'Stop local server') : t('启动本地服务', 'Start local server');
  siteLabel.textContent = labels[server];
  site.dataset.state = server;
  site.disabled = siteBusy || server === 'stopping';
  site.setAttribute('aria-label', site.disabled ? labels[server] : labels[server] + ', ' + action);
  siteAddress.disabled = siteBusy || server !== 'online';
  siteAddress.setAttribute('aria-label', siteAddress.disabled ? siteAddress.textContent : t('打开网站', 'Open website') + ' ' + siteAddress.textContent);
  byId('dash-result').textContent = launchState ? launchResultLabels[launchState] : t('暂无记录', 'No launches');
  byId('dash-result').dataset.state = launchState;
  byId('dash-last').textContent = launchName;
}

async function readStatus() {
  if (reading) return;
  reading = true;
  try {
    const { server, memoryBytes, launch, devices } = await request('/status', 'GET', AbortSignal.timeout(5000));
    const memory = byId('site-memory');
    memory.hidden = !(memoryBytes > 0);
    if (!memory.hidden) {
      const size = memoryBytes >= 1e9 ? (memoryBytes / 1e9).toFixed(1) + ' GB' : Math.round(memoryBytes / 1e6) + ' MB';
      memory.textContent = t('（ ' + size + ' ）', ' (' + size + ')');
    }
    deviceLaunches = devices ?? {};
    legacyLaunch = launch?.target ? undefined : launch;
    const revision = JSON.stringify([launch?.id, launch?.state, deviceLaunches]);
    if (hasStatus && revision !== lastHistoryRevision && !byId('overview').hidden) void refreshLaunchHistory();
    lastHistoryRevision = revision;
    statusUnavailable = false;
    hasStatus = true;
    const launchState = launch?.state || '';
    const launchName = launch?.name || '';
    renderDashboardStatus(server, launchState, launchName);
    rememberDashboard('status', { server, launchState, launchName });
    dashboard.updateServerState(server);
  } catch {
    statusUnavailable = true;
    byId('site-memory').hidden = true;
    if (!dashboardSnapshot.status) {
      const unavailable = t('无法读取状态', 'Status unavailable');
      for (const status of [siteLabel, byId('dash-result')]) {
        status.textContent = unavailable;
        status.dataset.state = '';
      }
    }
    site.setAttribute('aria-label', t('重试读取本地服务器状态', 'Retry local server status'));
    site.dataset.state = '';
    siteAddress.disabled = true;
    site.disabled = siteBusy;
  }
  await Promise.all(Array.from(pending, async ([key, id]) => {
    if (!id) return;
    try {
      const job = await request('/devices/progress?job=' + encodeURIComponent(id), 'GET', AbortSignal.timeout(5000));
      if (job.state === 'opening') return;
      pending.delete(key);
      void refresh({ quiet: true });
      if (job.state === 'failed') {
        const device = inventory.find(item => item.key === key);
        notice.textContent = [device?.name, labels.failed].filter(Boolean).join(' · ');
      }
    } catch (error) {
      if (error.status === 404) pending.delete(key);
      notice.textContent = error.message;
    }
  }));
  reading = false;
  updateButtons();
  renderDeviceStates();
}

async function openDevice(device) {
  if (stopping.has(device.key) || pending.has(device.key) || launchStateFor(device) === 'opening') return;
  if (device.kind === 'simulator' && device.runtime === 'running') {
    stopping.add(device.key);
    updateButtons();
    renderDeviceStates();
    try {
      notice.textContent = '';
      await request('/devices/' + device.key + '/stop', 'POST');
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      await refresh({ quiet: true });
      stopping.delete(device.key);
      updateButtons();
      renderDeviceStates();
    }
    return;
  }
  pending.set(device.key, null);
  updateButtons();
  renderDeviceStates();
  notice.textContent = '';
  try {
    const job = await request('/devices/' + device.key + '/open', 'POST');
    if (job?.id) pending.set(device.key, job.id);
    else {
      pending.delete(device.key);
      void refresh({ quiet: true });
    }
  } catch (error) {
    pending.delete(device.key);
    notice.textContent = error.message;
  } finally {
    updateButtons();
    renderDeviceStates();
    await readStatus();
  }
}

const search = byId('search'), kind = byId('kind');
search.placeholder = t('搜索设备', 'Find a device');
search.setAttribute('aria-label', search.placeholder);
kind.setAttribute('aria-label', t('设备类型', 'Device type'));
byId('refresh').setAttribute('aria-label', t('刷新设备', 'Refresh devices'));
function renderInventory() {
  const query = search.value.trim().toLocaleLowerCase();
  const matches = inventory.filter(d => (!kind.value || (kind.value === 'setup' ? d.needsSetup : d.kind === kind.value))
    && (d.name + ' ' + d.platform).toLocaleLowerCase().includes(query));
  byId('no-match').hidden = !inventory.length || !!matches.length;
  list.replaceChildren(...matches.map(device => {
    const row = document.createElement('li'), name = document.createElement('strong'), meta = document.createElement('small');
    const info = document.createElement('div'), open = document.createElement('button');
    const parts = /^(.*?)（(.+)）$/.exec(device.name);
    name.textContent = parts?.[1] || device.name;
    meta.textContent = parts?.[2] || device.platform;
    info.append(name, meta);
    open.className = 'device-open';
    open.dataset.key = device.key;
    open.onclick = () => {
      const current = inventory.find(item => item.key === device.key);
      if (current) void openDevice(current);
    };
    const status = document.createElement('span');
    status.className = 'device-runtime';
    status.dataset.deviceKey = device.key;
    row.append(status, info, open); return row;
  }));
  updateButtons();
  renderDeviceStates();
}
search.oninput = renderInventory; kind.onchange = renderInventory;
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'f' && !byId('overview').hidden && !byId('export').open) {
    event.preventDefault(); search.focus(); search.select();
  }
});

let refreshing = false, inventoryUnavailable = false;
function renderDeviceSummary({ total, physical, simulators }) {
  byId('dash-devices').textContent = String(total);
  byId('device-summary').textContent = [t('真机','Physical') + ' ' + physical, t('模拟器','Simulators') + ' ' + simulators].join(' · ');
}

async function refresh({ quiet = false } = {}) {
  if (refreshing) return;
  refreshing = true;
  const button = byId('refresh');
  button.disabled = true;
  if (!quiet) setLoading('devices-loading', t('正在查找设备', 'Finding devices'));
  try {
    const devices = await request('/devices');
    const rowsChanged = JSON.stringify(devices.map(({runtime, ...row}) => row))
      !== JSON.stringify(inventory.map(({runtime, ...row}) => row));
    inventory = devices;
    const summary = {
      total: devices.length,
      physical: devices.filter(device => device.kind === 'physical').length,
      simulators: devices.filter(device => device.kind === 'simulator').length,
    };
    renderDeviceSummary(summary);
    rememberDashboard('devices', summary);
    if (rowsChanged) renderInventory();
    else { updateButtons(); renderDeviceStates(); }
    if (!quiet || !devices.length || inventoryUnavailable) notice.textContent = devices.length ? '' : t('未找到设备。连接设备后可刷新。', 'No devices found. Connect a device and refresh.');
    inventoryUnavailable = false;
  } catch (error) {
    inventory = inventory.map(device => ({ ...device, runtime: device.runtime ? 'unknown' : undefined }));
    renderDeviceStates();
    inventoryUnavailable = true;
    notice.textContent = t('无法刷新设备状态。','Could not refresh device status.') + (quiet ? '' : ' ' + error.message);
    if (!dashboardSnapshot.devices) {
      byId('dash-devices').textContent = '—';
      byId('device-summary').textContent = t('读取设备失败','Device list unavailable');
    }
  } finally { refreshing = false; button.disabled = false; setLoading('devices-loading'); }
}
byId('refresh').onclick = () => {
  void readStatus();
  void refresh();
};
async function pollInventory() {
  if (!byId('overview').hidden && !document.hidden) await refresh({ quiet: true });
  setTimeout(pollInventory, 5000);
}
setTimeout(pollInventory, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  void readStatus();
  if (!byId('overview').hidden) void refresh({ quiet: true });
});
async function controlSite(path) {
  if (statusUnavailable) { await readStatus(); return; }
  siteBusy = true;
  site.disabled = siteAddress.disabled = true;
  if (path === '/site/stop') {
    site.dataset.state = 'stopping';
    siteLabel.textContent = labels.stopping;
  }
  try { await request(path, 'POST'); }
  catch (error) { byId('dash-error').textContent = error.message; }
  finally { siteBusy = false; await readStatus(); }
}
siteAddress.onclick = () => controlSite('/site/open');
site.onclick = () => {
  const terminal = document.documentElement.hasAttribute('data-server-terminal') && window.webkit?.messageHandlers.workbenchPage;
  if (siteCanStop(site.dataset.state)) return controlSite('/site/stop');
  if (terminal && !statusUnavailable) return terminal.postMessage('localServer');
  return controlSite('/site/open');
};
async function poll() {
  try { await readStatus(); }
  finally { setTimeout(poll, pending.size ? 650 : 2500); }
}

const statsLabels = {
  idle: t('就绪', 'Ready'), running: t('运行中', 'Running'), complete: t('已完成', 'Completed'),
  failed: t('上次运行失败', 'Last run failed'), ended: t('上次运行已结束', 'Last run ended'),
};
// WKWebView can inject the terminal flags after this module has evaluated.
const statsTerminal = () => document.documentElement.hasAttribute('data-stats-terminal') && window.webkit?.messageHandlers.workbenchPage;
let readingStats = false, statsAction = false, statsAvailable = true;
async function readStats() {
  if (readingStats || statsAction || !statsAvailable) return;
  readingStats = true;
  try {
    const data = await request('/scramble-stats');
    if (statsAction) return;
    statsAvailable = data.available;
    byId('scramble-stats').hidden = !data.available;
    if (!data.available) return;
    const terminal = statsTerminal();
    if (terminal) byId('stats-start').textContent = t('打开统计终端', 'Open statistics terminal');
    byId('stats-start').disabled = !terminal && data.state === 'running';
    byId('stats-log').disabled = !data.log;
    byId('stats-state').textContent = [statsLabels[data.state], data.progress].filter(Boolean).join('  ');
    byId('stats-details').hidden = !data.lines;
    if (byId('stats-output').textContent !== data.lines) byId('stats-output').textContent = data.lines;
  } catch (error) {
    byId('stats-start').disabled = true;
    byId('stats-state').textContent = error.message;
  } finally { readingStats = false; }
}
const statsToggle = byId('stats-toggle');
const statsOutputPanel = byId('stats-output-panel');
statsToggle.onclick = () => {
  const open = statsToggle.getAttribute('aria-expanded') !== 'true';
  statsToggle.setAttribute('aria-expanded', String(open));
  statsOutputPanel.dataset.open = open ? 'true' : 'false';
  statsOutputPanel.inert = !open;
};
for (const action of ['start', 'log']) byId('stats-' + action).onclick = async () => {
  if (statsAction) return;
  const terminal = statsTerminal();
  if (action === 'start' && terminal) return terminal.postMessage('scrambleStats');
  statsAction = true;
  byId('stats-start').disabled = true;
  try { await request('/scramble-stats/' + action, 'POST'); }
  catch (error) { byId('stats-state').textContent = error.message; return; }
  finally { statsAction = false; }
  await readStats();
};
setInterval(() => {
  if (!document.hidden && !byId('dashboard').hidden) void readStats();
}, 3000);

import { initInsights } from './insights.js';
import { initDashboard } from './dashboard.js';
import { initLinks } from './links.js';
const loadLinks = initLinks({ byId, t, request });
const refreshLaunchHistory = initInsights({ byId, t, request, labels, setLoading });
const dashboard = initDashboard({
  byId, t, request, labels, setLoading,
  snapshot: dashboardSnapshot, remember: rememberDashboard,
  onOpen(page) {
    window.webkit?.messageHandlers.workbenchPage?.postMessage(page);
    if (page === 'dashboard') void readStats();
    if (page === 'links') void loadLinks();
    if (page === 'overview') {
      void refreshLaunchHistory();
      void readStatus();
      void refresh({ quiet: true });
    }
  },
});
window.cubeRootOpenPage = dashboard.open;
if (dashboardSnapshot.devices) renderDeviceSummary(dashboardSnapshot.devices);
if (dashboardSnapshot.status) {
  const { server, launchState, launchName } = dashboardSnapshot.status;
  renderDashboardStatus(server, launchState, launchName);
}
dashboard.open('dashboard');
void poll();
void refresh();
