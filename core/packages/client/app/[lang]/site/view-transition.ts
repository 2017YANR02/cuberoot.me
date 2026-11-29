export type ViewSnapshot = Map<Element, DOMRect>;

export function siteViewMetrics(element: HTMLElement, view: 'list' | 'grid', width = element.clientWidth) {
  const style = getComputedStyle(element);
  const metric = (name: string) => Number.parseFloat(style.getPropertyValue(name));
  const grid = view === 'grid';
  const gap = metric(grid ? '--site-grid-gap' : '--site-list-gap');
  const columns = grid
    ? metric('--site-grid-column-count') || Math.max(1, Math.floor((width + gap) / (metric('--site-grid-min-width') + gap)))
    : 1;
  return { gap, columns, style };
}

export function visibleSiteElements(list: HTMLElement): Element[] {
  const visible: Element[] = [];
  const area = list.closest('.sites-results')?.getBoundingClientRect();
  const top = Math.max(0, area?.top ?? 0);
  const bottom = Math.min(window.innerHeight, area?.bottom ?? window.innerHeight);
  // Both layouts preserve DOM order; stop after the visible result area.
  for (const element of list.children) {
    if (!element.hasAttribute('data-flip-id')) continue;
    const bounds = element.getBoundingClientRect();
    if (bounds.top >= bottom) break;
    if (bounds.bottom > top) visible.push(element);
  }
  return visible;
}

export function captureView(list: HTMLElement, next: 'list' | 'grid'): ViewSnapshot {
  const bounds = list.getBoundingClientRect();
  const { gap, columns, style } = siteViewMetrics(list, next, bounds.width);
  const minimumHeight = Number.parseFloat(style.getPropertyValue(next === 'grid' ? '--site-grid-min-height' : '--site-list-min-height'));
  const bottom = list.closest('.sites-results')?.getBoundingClientRect().bottom ?? window.innerHeight;
  const availableHeight = Math.max(0, Math.min(window.innerHeight, bottom) - Math.max(0, bounds.top));
  const capacity = Math.ceil((availableHeight + gap) / (minimumHeight + gap)) * columns;
  const roots = new Set(visibleSiteElements(list));
  // The switch controls are above the directory. Its destination can show more
  // entries than its source: premeasure a bounded prefix using the CSS layout's
  // minimum dimensions, including the rows just below the source viewport.
  let count = 0;
  for (const root of list.children) {
    if (!root.hasAttribute('data-flip-id')) continue;
    if (!Number.isFinite(capacity) || count++ >= capacity) break;
    roots.add(root);
  }
  return new Map([...roots].flatMap(root =>
    [...root.querySelectorAll('[data-flip-id]')].map(element => [element, element.getBoundingClientRect()] as const),
  ));
}
