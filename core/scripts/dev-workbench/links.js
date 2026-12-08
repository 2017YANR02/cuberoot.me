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
  function render(rows) {
    byId('link-list').replaceChildren(...rows.map(row => {
      const item = document.createElement('li');
      const info = document.createElement('div');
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
      item.append(info, button);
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
    const error = byId('link-error');
    const url = URL.canParse(entry.url) ? new URL(entry.url) : null;
    if (!entry.name || !url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      error.textContent = t('请填写名称和无账号密码的 HTTP 或 HTTPS 网址。', 'Enter a name and an HTTP or HTTPS URL without credentials.');
      return;
    }
    const save = form.querySelector('[type=submit]');
    if (save.disabled) return;
    save.disabled = true;
    try {
      const response = await fetch('/links', { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CubeRoot-Device-Preview': '1' },
        body: JSON.stringify({ previous, entry }) });
      if (response.status === 409) {
        await load();
        error.textContent = t('此条已更新，请取消后重新编辑。', 'This link changed. Cancel and reopen it to edit.');
        return;
      }
      if (!response.ok) throw Error();
      render(await response.json());
      dialog.close();
    } catch { error.textContent = t('保存失败，请重试。', 'Could not save. Try again.'); }
    finally { save.disabled = false; }
  };
  return load;
}
