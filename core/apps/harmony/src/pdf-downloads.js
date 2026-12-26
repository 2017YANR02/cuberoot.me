// Runs after embedded-layout's trusted frame checks. Older site builds use
// saveBlob() instead of sending a PDF directly to the installed shell.
const pdfOrigin = parentOrigins.includes(document.referrer.split('/').slice(0, 3).join('/'))
  ? new URL(document.referrer).origin : 'https://localhost';
Object.defineProperty(window, 'cubeRootPdfOrigin', { value: pdfOrigin });
document.addEventListener('click', async event => {
  const link = event.target;
  if (!(link instanceof HTMLAnchorElement) || !/\.pdf$/i.test(link.download) ||
      !link.href.startsWith('blob:' + location.origin + '/')) return;
  event.preventDefault();
  try {
    const pdf = await (await fetch(link.href)).blob();
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => {
      if (data !== 'accepted') port1.close();
      if (data === 'error') console.error('PDF export failed');
    };
    window.parent.postMessage({ type: 'cuberoot:mobile:pdf-export', pdf, filename: link.download }, pdfOrigin, [port2]);
  } catch (error) {
    console.error('PDF download failed', error);
  }
}, true);
