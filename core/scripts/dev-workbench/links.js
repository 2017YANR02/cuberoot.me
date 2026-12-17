const logos = new Map(Object.entries({
  'mp.weixin.qq.com': 'wechat.png',
  'open.weixin.qq.com': 'wechat.png',
  'pay.weixin.qq.com': 'wechat-pay.png',
  'beian.aliyun.com': 'alibaba-cloud.svg',
  'dysms.console.aliyun.com': 'alibaba-cloud.svg',
  'smartservice.console.aliyun.com': 'alibaba-cloud.svg',
  'register.ccopyright.com.cn': 'copyright.png',
  'beian.mps.gov.cn': 'police.png',
  'developer.open-douyin.com': 'douyin.png',
  'appstoreconnect.apple.com': 'app-store.svg',
  'developer.apple.com': 'apple.svg',
  'play.google.com': 'google-play.svg',
  'payments.google.com': 'google.png',
  'open.oppomobile.com': 'oppo.svg',
  'dev.mi.com': 'xiaomi.svg',
  'partner.microsoft.com': 'microsoft.svg',
  'developer.honor.com': 'honor.png',
  'developer.huawei.com': 'huawei.svg',
  'dev.vivo.com.cn': 'vivo.png',
  'beian.cac.gov.cn': 'cac.png',
  'beian.miit.gov.cn': 'miit.png',
  'open.alipay.com': 'alipay.png',
  'b.alipay.com': 'alipay.png',
  'www.esign.cn': 'esign.png',
  'app.open.qq.com': 'myapp.svg',
  'open.flyme.cn': 'flyme.png',
  'seller.samsungapps.com': 'samsung.png',
  'open.apps.uc.cn': 'ali-distribution.png',
}));

export function initLinks({ byId, t, request }) {
  const dialog = byId('link-editor');
  const form = byId('link-form');
  const message = byId('link-message');
  let previous = null;
  function edit(row) {
    previous = row;
    byId('link-editor-title').textContent = row ? t('编辑网址', 'Edit link') : t('添加网址', 'Add link');
    for (const field of ['name', 'url', 'status']) form.elements[field].value = row?.[field] ?? '';
    byId('link-error').textContent = '';
    dialog.showModal();
    form.elements.name.focus();
  }
  let entries = [];
  function render(rows) {
    entries = rows;
    byId('link-list').replaceChildren(...rows.map(row => {
      const item = document.createElement('li');
      const content = document.createElement('div');
      content.className = 'link-content';
      const logo = document.createElement('img');
      logo.className = 'link-logo';
      logo.alt = '';
      logo.src = '/link-logos/' + (logos.get(new URL(row.url).hostname) ?? 'website.svg');
      const info = document.createElement('div');
      info.className = 'link-details';
      const link = document.createElement('a');
      link.href = row.url;
      if (!document.documentElement.hasAttribute('data-native-sidebar')) link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = row.name;
      const status = document.createElement('span');
      status.textContent = row.status;
      const button = document.createElement('button');
      button.textContent = t('编辑', 'Edit');
      button.setAttribute('aria-label', button.textContent + ' ' + row.name);
      button.onclick = () => edit(row);
      info.append(link, status);
      content.append(logo, info);
      item.append(content, button);
      return item;
    }));
    byId('link-add').disabled = false;
    message.textContent = '';
  }
  async function load() {
    try { render(await request('/links')); }
    catch { message.textContent = t('网址读取失败，请重新打开本页。', 'Could not load links. Reopen this page to retry.'); }
  }
  byId('link-add').onclick = () => edit(null);
  byId('link-cancel').onclick = () => dialog.close();
  form.onsubmit = async event => {
    event.preventDefault();
    const entry = Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, value.trim()]));
    const message = await saveLink(previous, entry);
    if (message) byId('link-error').textContent = message;
    else dialog.close();
  };
  async function saveLink(previous, entry) {
    const url = URL.canParse(entry.url) ? new URL(entry.url) : null;
    if (!entry.name || !url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return t('请填写名称和无账号密码的 HTTP 或 HTTPS 网址。', 'Enter a name and an HTTP or HTTPS URL without credentials.');
    }
    const save = form.querySelector('[type=submit]');
    if (save.disabled) return t('正在保存…', 'Saving…');
    save.disabled = true;
    try {
      const response = await fetch('/links', { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CubeRoot-Device-Preview': '1' },
        body: JSON.stringify({ previous, entry }) });
      if (response.status === 409) {
        await load();
        return t('此条已更新，请取消后重新编辑。', 'This link changed. Cancel and reopen it to edit.');
      }
      if (!response.ok) throw Error();
      render(await response.json());
      return '';
    } catch { return t('保存失败，请重试。', 'Could not save. Try again.'); }
    finally { save.disabled = false; }
  }
  if (window.webkit?.messageHandlers.workbenchPanels) {
    window.cubeRootLinks = () => entries;
    window.cubeRootSaveLink = saveLink;
  }
  return load;
}
