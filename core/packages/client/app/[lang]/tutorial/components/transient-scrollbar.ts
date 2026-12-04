export function bindTransientScrollbar(element: HTMLElement) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const hide = () => element.removeAttribute('data-flow-scrolling');
  const show = () => {
    if (!element.hasAttribute('data-flow-scrolling')) element.setAttribute('data-flow-scrolling', '');
    clearTimeout(timeout);
    timeout = setTimeout(hide, 1000);
  };
  element.addEventListener('scroll', show, { passive: true });
  return () => {
    element.removeEventListener('scroll', show);
    clearTimeout(timeout);
    hide();
  };
}
