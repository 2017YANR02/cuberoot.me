// Injected in the page world. Only an initialized first-party frame can send
// bytes to its own shell, which revalidates the sender and file name.
(() => {
  if (window.parent === window || location.origin !== 'https://cuberoot.me') return;
  const surface = /^cuberoot-mobile-(account|tools)(?:-no-generative-ai|-apple-store)?$/.exec(window.name)?.[1];
  if (!surface) return;
  let target;
  window.addEventListener('message', ({ source, origin, data }) => {
    if (source !== window.parent || !parentOrigins.includes(origin) || data?.type !== 'cuberoot:mobile:init'
        || data.surface !== surface) return;
    target = origin;
    // Keep the assistant's private PDF completion channel on Harmony.
    if (origin === 'https://localhost' || origin === 'http://127.0.0.1:1420') {
      window.cubeRootPdfOrigin = origin;
    }
  });

  const type = 'cuberoot:mobile:file-export';
  const limit = 32 * 1024 * 1024;
  // A generator may revoke the URL immediately after click(). WebKit still
  // needs the URL while fetching it. Defer only revocations being exported.
  const pending = new Map();
  const revoke = URL.revokeObjectURL;
  URL.revokeObjectURL = function (url) {
    const read = pending.get(url);
    if (read) read.finally(() => revoke(url));
    else revoke(url);
  };
  function eligible(link) {
    if (!target || !(link instanceof HTMLAnchorElement) ||
        !/\.(pdf|txt|csv|json|ics|zip|gz|png|jpg|jpeg|webp|gif|doc|xls|ppt|docx|xlsx|pptx)$/i.test(link.download)) return;
    return link.href.startsWith('blob:' + location.origin + '/') || link.href.startsWith(location.origin + '/')
      || link.href.startsWith('data:');
  }
  function intercept(event) {
    const link = event.target?.closest?.('a[download]');
    if (event.defaultPrevented || !eligible(link)) return;
    event.preventDefault();
    const { href, download: filename } = link;
    if (pending.has(href)) return;
    const read = send(href, filename).finally(() => pending.delete(href));
    pending.set(href, read);
    return read;
  }
  async function send(href, filename) {
    try {
      const response = await fetch(href, { redirect: 'error' });
      if (!response.ok || Number(response.headers.get('content-length')) > limit) throw new Error('Invalid download');
      const blob = await response.blob();
      if (blob.size > limit || blob.type === 'text/html') throw new Error('Invalid file');
      const { port1, port2 } = new MessageChannel();
      const timeout = setTimeout(() => port1.close(), 300000);
      port1.onmessage = ({ data }) => {
        if (data === 'accepted') return;
        clearTimeout(timeout);
        port1.close();
      };
      window.parent.postMessage({ type, blob, filename }, target, [port2]);
    } catch {
      window.parent.postMessage({ type }, target);
    }
  }
  document.addEventListener('click', intercept, true);
  // Generated downloads (including jsPDF) can dispatch a synthetic click
  // without ever attaching the link to the document.
  const anchors = HTMLAnchorElement.prototype;
  for (const method of ['click', 'dispatchEvent']) {
    const original = anchors[method];
    anchors[method] = function (...args) {
      if ((method === 'click' || args[0]?.type === 'click') && eligible(this)) {
        // jsPDF's non-cancelable event would also start the WebView download.
        if (method === 'dispatchEvent' && args[0].cancelable === false) {
          args[0] = new MouseEvent('click', { cancelable: true, bubbles: args[0].bubbles });
        }
        if (!this.isConnected) this.addEventListener('click', intercept, { once: true, capture: true });
      }
      return original.apply(this, args);
    };
  }
})();
