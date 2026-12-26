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
  cancelled: t('已停止', 'Stopped'),
  stopping: t('正在停止…', 'Stopping…'),
  online: t('运行中', 'Running'), offline: t('未启动', 'Stopped'), unavailable: t('未就绪', 'Not ready'),
  timeout: t('启动未就绪，请检查本地服务日志', 'Startup timed out. Check the local server log.'),
  starting: t('正在启动…', 'Starting…'), opened: t('启动成功', 'Opened successfully'),
  failed: t('启动失败', 'Launch failed'), interrupted: t('启动已中断', 'Launch interrupted'),
  appleAuthorization: t('未通过 Apple 联网验证。请让设备连接可访问 ppq.apple.com 的网络，再重试。',
    'Apple verification failed. Connect the device to a network that can reach ppq.apple.com and try again.'),
  appleLaunchExit: t('已安装，但启动时退出。请先确认设备能联网完成 Apple 验证。若仍失败，请查看启动记录。',
    'Installed, but quit on launch. Check that the device can reach Apple for verification. If it still fails, check the launch history.'),
  prepare: t('正在检查环境…', 'Checking environment…'), boot: t('正在启动设备…', 'Starting device…'),
  check: t('正在核对开发版…', 'Checking installed app…'),
  sync: t('正在同步应用资源…', 'Syncing app assets…'),
  compile: t('正在编译应用…', 'Compiling app…'),
  waitForSimulator: t('正在等待模拟器就绪…', 'Waiting for the simulator…'),
  install: t('正在安装开发版…', 'Installing app…'),
  connect: t('正在连接预览服务…', 'Connecting to preview…'),
  resume: t('正在切回应用…', 'Resuming app…'),
  build: t('正在准备构建…', 'Preparing build…'), launch: t('正在打开应用…', 'Opening app…'),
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
let siteBusy = false, reading = false, statusQueued = false, statusUnavailable = false;
const runtimeLabels = {
  running: t('运行中', 'Running'), starting: t('启动中', 'Starting'),
  stopped: t('已关闭', 'Stopped'), stopping: t('正在关闭', 'Stopping'),
  unknown: t('状态未知', 'Unknown'), setup: t('待配置', 'Needs setup'),
};

function launchStateFor(device) {
  return deviceLaunches[device.target]?.state ?? (legacyLaunch?.name === device.name ? legacyLaunch.state : undefined);
}

function activeLaunch(device) {
  return pending.get(device.key) ?? (launchStateFor(device) === 'opening' ? deviceLaunches[device.target] ?? legacyLaunch : null);
}

function renderDeviceStates() {
  for (const indicator of list.querySelectorAll('[data-device-key]')) {
    const device = inventory.find(item => item.key === indicator.dataset.deviceKey);
    let state = device.needsSetup ? 'setup' : device.runtime;
    const launchState = launchStateFor(device);
    const active = activeLaunch(device);
    const record = deviceLaunches[device.target];
    if (active && record?.state === 'opening' && !active.estimatedEnd && record.estimatedEnd
      && (!active.controlId || active.controlId === record.controlId)) active.estimatedEnd = record.estimatedEnd;
    const row = indicator.closest('li');
    showLaunchProgress(row.querySelector('div'), active, labels, t);
    if (stopping.has(device.key)) state = 'stopping';
    else if (pending.has(device.key) || launchState === 'opening') {
      if (state !== 'running') state = 'starting';
    } else if (['failed', 'interrupted'].includes(launchState)) {
      state = launchState;
    }
    indicator.dataset.runtime = state || '';
    const label = runtimeLabels[state] || labels[state] || '';
    const button = row.querySelector('button');
    const running = device.kind === 'simulator' && (device.runtime === 'running' || state === 'stopping');
    const cancel = Boolean(active?.controlId);
    button.dataset.job = active?.controlId || '';
    button.dataset.action = cancel ? 'cancel' : running ? 'shutdown' : 'play';
    if (cancel) {
      const progress = row.querySelector('progress');
      button.style.setProperty('--step', Math.max(0, progress.position) * 100 + '%');
    }
    button.disabled = stopping.has(device.key) || (active ? !cancel || Boolean(active.stopping)
      : ['starting', 'stopping'].includes(device.runtime));
    const action = cancel ? t('取消本次启动', 'Cancel launch') : running ? t('关闭模拟器', 'Shut down simulator')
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
  if (response.status === 409 && path.startsWith('/builds/')) throw Error(t('这个平台正在导出测试包。', 'This package is already being exported.'));
  if (response.status === 409) throw Error(t('设备正在执行其他操作，请稍后重试。', 'Device busy. Try again shortly.'));
  if (!response.ok) throw Object.assign(Error((await response.text()).trim()
    || t('请求失败', 'Request failed') + ' (' + response.status + ')'), { status: response.status });
  if (response.status !== 204) return response.json();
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
  if (reading) { statusQueued = true; return; }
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
    if (launch?.target && launch.state === 'opening' && deviceLaunches[launch.target]?.id === launch.id) {
      Object.assign(deviceLaunches[launch.target], { stage: launch.stage, started: launch.started, estimatedEnd: launch.estimatedEnd });
    }
    const revision = JSON.stringify([launch?.id, launch?.state, launch?.stage, deviceLaunches]);
    if (revision !== lastHistoryRevision && !byId('overview').hidden) void refreshLaunchHistory();
    lastHistoryRevision = revision;
    statusUnavailable = false;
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
  reading = false;
  if (statusQueued) { statusQueued = false; void readStatus(); }
  renderDeviceStates();
}

// Poll this job independently of the dashboard's server and memory probes.
async function followLaunch(device, active) {
  const path = '/devices/progress?job=' + encodeURIComponent(active.id);
  while (pending.get(device.key) === active) {
    await new Promise(resolve => setTimeout(resolve, Date.now() - active.started < 1500 ? 100 : 500));
    try {
      const job = await request(path, 'GET', AbortSignal.timeout(5000));
      if (job.state !== 'opening') {
        if (job.state === 'failed') {
          const key = ['appleAuthorization', 'appleLaunchExit'].includes(job.reason) ? job.reason : 'failed';
          notice.textContent = device.name + ' ' + labels[key];
        }
        return;
      }
      if (job.cancelFailed && active.stopping) notice.textContent = t('未能停止，请重试。', 'Could not stop. Try again.');
      if (job.stage !== active.stage || Boolean(job.stopping) !== Boolean(active.stopping) || (job.estimatedEnd && job.estimatedEnd !== active.estimatedEnd)) {
        Object.assign(active, job);
        renderDeviceStates();
        void readStatus();
      }
    } catch (error) {
      if (error.status === 404) return;
      notice.textContent = error.message;
    }
  }
}

async function cancelLaunch(device, active) {
  if (!active?.controlId || active.stopping || stopping.has(device.key)) return;
  stopping.add(device.key);
  renderDeviceStates();
  try {
    await request('/devices/cancel/' + active.controlId, 'POST');
    active.stopping = true;
    notice.textContent = '';
  } catch {
    notice.textContent = t('未能确认停止，请刷新设备状态。', 'Could not confirm cancellation. Refresh the devices.');
  } finally {
    stopping.delete(device.key);
    renderDeviceStates();
    void readStatus();
  }
}

async function openDevice(device) {
  if (stopping.has(device.key) || pending.has(device.key) || launchStateFor(device) === 'opening') return;
  if (device.kind === 'simulator' && device.runtime === 'running') {
    stopping.add(device.key);
    renderDeviceStates();
    try {
      notice.textContent = '';
      await request('/devices/' + device.key + '/stop', 'POST');
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      await refresh({ quiet: true });
      stopping.delete(device.key);
      renderDeviceStates();
    }
    return;
  }
  const active = { started: Date.now(), stage: 'prepare' };
  pending.set(device.key, active);
  renderDeviceStates();
  notice.textContent = '';
  try {
    const job = await request('/devices/' + device.key + '/open', 'POST');
    if (job?.id) {
      Object.assign(active, job);
      renderDeviceStates();
      void readStatus();
      await followLaunch(device, active);
    }
    void refresh({ quiet: true });
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    pending.delete(device.key);
    renderDeviceStates();
    await readStatus();
  }
}

const search = byId('search'), kind = byId('kind');
search.placeholder = t('搜索设备', 'Find a device');
search.setAttribute('aria-label', search.placeholder);
kind.setAttribute('aria-label', t('设备类型', 'Device type'));
byId('refresh').setAttribute('aria-label', t('刷新设备', 'Refresh devices'));
const platforms = byId('device-platforms'), families = byId('device-families');
platforms.setAttribute('aria-label', t('平台', 'Platform'));
families.setAttribute('aria-label', t('机型', 'Device family'));
const platformTitles = { Apple: 'Apple', Android: 'Android', HarmonyOS: t('鸿蒙', 'HarmonyOS') };
const appleFamilies = { phone: 'iPhone', pad: 'iPad', watch: 'Apple Watch', other: t('其他', 'Other') };
const selectionKey = 'workbench-device-view';
// The native dashboard cache survives changes to the loopback port. Browser reloads use local storage.
let deviceView = dashboardSnapshot.devices?.view ?? {};
try { deviceView = JSON.parse(localStorage.getItem(selectionKey)) ?? deviceView; } catch {}

function selectDeviceView(property, key) {
  deviceView = { ...deviceView, [property]: key };
  try { localStorage.setItem(selectionKey, JSON.stringify(deviceView)); } catch {}
  rememberDashboard('devices', { ...dashboardSnapshot.devices, view: deviceView });
  renderInventory();
}

function deviceFamily(device) {
  if (device.platform !== 'Apple') return '';
  // The launcher supplies the family after the user-editable name for paired devices.
  const family = /（(iPad|iPhone|Apple Watch|Watch) 真机）$/i.exec(device.name)?.[1] || device.name;
  if (/watch/i.test(family)) return 'watch';
  if (/ipad/i.test(family)) return 'pad';
  if (/iphone/i.test(family)) return 'phone';
  return 'other';
}

function deviceArt(type, color) {
  const art = document.createElement('span');
  art.className = 'device-art ' + type + ' c' + color;
  art.setAttribute('aria-hidden', 'true');
  art.append(document.createElement('i'));
  return art;
}

function deviceChoice(key, title, selected, family, count) {
  const button = document.createElement('button');
  button.value = key;
  button.setAttribute('aria-pressed', String(selected));
  if (family) {
    const label = document.createElement('strong'), total = document.createElement('small');
    label.textContent = title;
    total.textContent = deviceCount(count);
    const pack = document.createElement('span');
    pack.className = 'device-pack';
    if (key === 'phone' || key === 'pad') pack.append(deviceArt(key, key === 'phone' ? 0 : 1));
    pack.append(deviceArt(key, key === 'phone' ? 1 : 2));
    button.append(label, total, pack);
  } else button.textContent = title;
  button.onclick = event => {
    selectDeviceView(family ? 'family' : 'platform', key);
    if (!event.detail) (family ? families : platforms).querySelector('[aria-pressed=true]')?.focus();
  };
  return button;
}

function deviceCount(count) {
  return t(count + ' 台', count + (count === 1 ? ' device' : ' devices'));
}

function visibleDevices() {
  const query = search.value.trim().toLocaleLowerCase();
  const filtered = inventory.filter(d => !kind.value || (kind.value === 'setup' ? d.needsSetup : d.kind === kind.value));
  const available = Object.keys(platformTitles).filter(key => inventory.some(d => d.platform === key));
  const platform = available.includes(deviceView.platform) ? deviceView.platform : available[0];
  const current = filtered.filter(d => d.platform === platform);
  const keys = Object.keys(appleFamilies).filter(key => current.some(d => deviceFamily(d) === key));
  const family = keys.includes(deviceView.family) ? deviceView.family : keys[0];
  const results = query ? filtered.filter(d => [d.name, d.platform, platformTitles[d.platform],
    appleFamilies[deviceFamily(d)], d.platform === 'Android' ? '安卓' : ''].join(' ').toLocaleLowerCase().includes(query)) : current;
  const keysToShow = query ? [] : available;
  platforms.replaceChildren(...keysToShow.map(key => {
    const button = deviceChoice(key, platformTitles[key], platform === key);
    button.dataset.count = String(filtered.filter(device => device.platform === key).length);
    return button;
  }));
  families.replaceChildren(...(query || keys.length < 2 ? [] : keys.map(key => deviceChoice(key,
    appleFamilies[key], family === key, true, current.filter(d => deviceFamily(d) === key).length))));
  const scope = query ? t('全部平台', 'All platforms') : '';
  byId('device-count').textContent = inventory.length
    ? [scope, deviceCount(results.length)].filter(Boolean).join('  ') : '';
  return query || !family ? results : results.filter(d => deviceFamily(d) === family);
}

function deviceText(device) {
  const parts = /^(.*?)（(.+)）$/.exec(device.name);
  let name = parts?.[1] || device.name;
  let detail = parts?.[2] || device.platform;
  if (device.platform === 'Apple') {
    const paired = /^CubeRoot (iPhone .+?|iPad .+?|Apple Watch .+?) ([A-Z0-9]{4})$/i.exec(name);
    if (paired) return [paired[1], paired[2]];
    if (device.kind === 'simulator') {
      detail = detail.replace(/ 模拟器$/, '');
      if (deviceFamily(device) === 'pad') detail = detail.replace(/^iOS /, 'iPadOS ');
      name = name.replace(/(\d+)-inch /, '$1″ ').replace(/^CubeRoot Watch Store /, 'Watch Store ');
    }
  } else if (device.platform === 'HarmonyOS') {
    detail = detail.replace(/^鸿蒙模拟器\s*[^\w\s]*\s*/, '');
  }
  if (device.needsSetup) detail = runtimeLabels.setup;
  if (english) {
    name = name.replace('Android 手机模拟器', 'Android emulator').replace('Android 模拟器', 'Android emulator')
      .replace('鸿蒙手机模拟器', 'HarmonyOS emulator');
    detail = detail.replace(/ 真机$/, '').replace('安卓真机', 'Android').replace('鸿蒙真机', 'HarmonyOS');
  }
  return [name, detail];
}

function renderInventory() {
  const matches = visibleDevices();
  byId('no-match').hidden = !inventory.length || !!matches.length;
  function deviceRow(device, index) {
    const row = document.createElement('li'), name = document.createElement('strong'), meta = document.createElement('small');
    const info = document.createElement('div'), open = document.createElement('button');
    [name.textContent, meta.textContent] = deviceText(device);
    name.title = device.name;
    info.append(name, meta);
    open.className = 'device-open';
    open.dataset.key = device.key;
    open.onclick = event => {
      if (event.detail > 1) return;
      const current = inventory.find(item => item.key === device.key);
      if (!current) return;
      const active = activeLaunch(current);
      if (active) void cancelLaunch(current, active);
      else void openDevice(current);
    };
    row.dataset.type = deviceFamily(device) || device.platform;
    const status = document.createElement('span');
    status.className = 'device-runtime';
    status.dataset.deviceKey = device.key;
    const icon = document.createElement('span');
    icon.className = 'device-icon';
    const type = deviceFamily(device) || (device.platform === 'Android' ? 'android' : 'hm');
    const colors = { phone: [0, 1, 3], pad: [0, 1, 3, 4], watch: [2], android: [3], hm: [0] };
    const palette = type === 'phone' && device.kind === 'simulator' ? [0, 2] : colors[type] || [0];
    icon.append(deviceArt(type, palette[index % palette.length]), status);
    row.append(icon, info, open);
    return row;
  }
  const groups = [];
  for (const [type, title] of [['physical', t('真机', 'Physical devices')], ['simulator', t('模拟器', 'Simulators')]]) {
    const devices = matches.filter(device => device.kind === type);
    if (!devices.length) continue;
    if (type === 'physical') devices.sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }));
    const group = document.createElement('section');
    const heading = document.createElement('h2'), count = document.createElement('span');
    heading.id = 'device-' + type;
    heading.textContent = title;
    count.textContent = devices.length;
    heading.append(count);
    const rows = document.createElement('ul');
    rows.setAttribute('aria-labelledby', heading.id);
    rows.append(...devices.map(deviceRow));
    group.append(heading, rows);
    groups.push(group);
  }
  list.replaceChildren(...groups);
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
  byId('device-summary').textContent = [t('真机','Physical') + ' ' + physical, t('模拟器','Simulators') + ' ' + simulators].join('    ');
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
      view: deviceView,
      total: devices.length,
      physical: devices.filter(device => device.kind === 'physical').length,
      simulators: devices.filter(device => device.kind === 'simulator').length,
    };
    renderDeviceSummary(summary);
    rememberDashboard('devices', summary);
    if (rowsChanged) renderInventory();
    else renderDeviceStates();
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
  if (!byId('overview').hidden && (!document.hidden || window.cubeRootPanelVisible)) await refresh({ quiet: true });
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
  if ((!document.hidden || window.cubeRootPanelVisible) && !byId('dashboard').hidden) void readStats();
}, 3000);

import { initInsights, showLaunchProgress } from './insights.js';
import { initBuilds } from './manual-builds.js';
const refreshBuilds = initBuilds({ byId, t, request });
import { initDashboard } from './dashboard.js';
import { initLinks } from './links.js';
const loadLinks = initLinks({ byId, t, request });
const refreshLaunchHistory = initInsights({ byId, t, request, labels, setLoading });
const nativePanels = window.webkit?.messageHandlers.workbenchPanels;
if (nativePanels) {
  import('./native-panels.js').then(({ connectPanels }) => connectPanels(nativePanels, byId))
    .catch(error => console.warn('Native panels unavailable', error));
}
const dashboard = initDashboard({
  byId, t, request, labels, setLoading,
  snapshot: dashboardSnapshot, remember: rememberDashboard,
  onOpen(page) {
    window.webkit?.messageHandlers.workbenchPage?.postMessage(page);
    if (page === 'dashboard') void readStats();
    if (page === 'links') void loadLinks();
    if (page === 'overview') {
      void refreshBuilds();
      void refreshLaunchHistory();
      void readStatus();
      void refresh({ quiet: true });
    }
  },
});
window.cubeRootOpenPage = dashboard.open;
if (nativePanels) window.cubeRootBrief = dashboard.buildBrief;
if (dashboardSnapshot.devices) renderDeviceSummary(dashboardSnapshot.devices);
if (dashboardSnapshot.status) {
  const { server, launchState, launchName } = dashboardSnapshot.status;
  renderDashboardStatus(server, launchState, launchName);
}
dashboard.open('dashboard');
void poll();
void refresh();
