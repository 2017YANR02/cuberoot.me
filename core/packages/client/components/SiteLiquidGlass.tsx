'use client';

import { startTransition, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Glass } from '@cuberoot/app-ui/appearance';

// Insert only during a React commit, never from an observer while a streamed
// route may still be hydrating. A separate slot isolates text replacements.
function Layer({ host }: { host: HTMLElement }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const element = document.createElement('span');
    element.className = 'site-liquid-slot';
    element.setAttribute('aria-hidden', 'true');
    host.append(element);
    const pin = () => {
      element.style.translate = host.scrollLeft || host.scrollTop ? `${host.scrollLeft}px ${host.scrollTop}px` : '';
    };
    pin();
    host.addEventListener('scroll', pin);
    setSlot(element);
    return () => {
      host.removeEventListener('scroll', pin);
      element.remove();
    };
  }, [host]);
  return slot && createPortal(<Glass className="site-glass-layer" />, slot);
}

const surfaces = ':is(.af-glass-surface, [data-site-surface="panel"], [data-site-surface="popover"]):not(.lg-glass)';

// Keep the host (including links, buttons and native popovers) in charge of
// layout and events. Only the non-interactive paint layer belongs to Glisse.
export default function SiteLiquidGlass() {
  const [layers, setLayers] = useState<React.ReactElement[]>([]);
  useEffect(() => {
    const reduced = matchMedia('print, (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)');
    const visible = new Set<HTMLElement>();
    const mounted = new Map<HTMLElement, React.ReactElement>();
    let sequence = 0;
    let frame = 0;
    let retry = 0;
    let delay = 0;
    const ready = new WeakSet<HTMLElement>();
    const fiberKey = Object.keys(document.body).find(key => key.startsWith('__reactFiber$'));
    if (!fiberKey) return;
    // Hydration attaches the DOM handle before committing its Suspense boundary.
    // Don't mutate streamed markup until this host is in the committed tree.
    type Handle = {
      return: Handle | null;
      memoizedState?: { dehydrated?: Node };
      alternate?: { memoizedState?: { dehydrated?: Node } };
    };
    function committed(host: HTMLElement) {
      if (ready.has(host)) return true;
      let node = Reflect.get(host, fiberKey!) as Handle | null;
      if (!node) return false;
      while (node) {
        if (node.memoizedState?.dehydrated || node.alternate?.memoizedState?.dehydrated) return false;
        node = node.return;
      }
      ready.add(host);
      return true;
    }
    function flush() {
      frame = 0;
      const enabled = !reduced.matches && !document.body.hasAttribute('data-site-scenery-failed');
      const targets = new Set<HTMLElement>();
      let waiting = false;
      if (enabled) {
        for (const host of visible) {
          const style = getComputedStyle(host);
          if (style.getPropertyValue('--site-optics').trim() !== 'lens') continue;
          if (host.classList.contains('af-glass-surface') &&
              style.getPropertyValue('--af-glass-content').trim() === 'none') continue;
          if (!mounted.has(host) && !committed(host)) {
            waiting = true;
            continue;
          }
          targets.add(host);
        }
      }
      clearTimeout(retry);
      if (!waiting) delay = 0;
      else if (delay < 2048) {
        delay = delay ? delay * 2 : 32;
        retry = window.setTimeout(schedule, delay);
      }
      let changed = false;
      for (const host of mounted.keys()) {
        if (targets.has(host) && host.querySelector(':scope > .site-liquid-slot')) continue;
        mounted.delete(host);
        changed = true;
      }
      for (const host of targets) {
        if (mounted.has(host)) continue;
        mounted.set(host, <Layer key={++sequence} host={host} />);
        changed = true;
      }
      if (changed) startTransition(() => setLayers([...mounted.values()]));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(flush);
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        if (isIntersecting && target.isConnected && target.matches(surfaces)) {
          visible.add(target);
          delay = 0;
        } else visible.delete(target);
      }
      schedule();
    }, { rootMargin: '120px' });
    function sync(host: Element) {
      if (!(host instanceof HTMLElement)) return;
      if (host.isConnected && host.matches(surfaces)) observer.observe(host);
      else {
        observer.unobserve(host);
        visible.delete(host);
      }
      if (visible.has(host) || mounted.has(host)) schedule();
    }
    function visit(node: Node) {
      if (!(node instanceof Element)) return;
      if (node.matches(surfaces)) sync(node);
      node.querySelectorAll(surfaces).forEach(sync);
    }
    const mutations = new MutationObserver(records => {
      for (const record of records) {
        if (record.target === document.body) schedule();
        if (record.type === 'attributes') sync(record.target as Element);
        else {
          record.addedNodes.forEach(visit);
          record.removedNodes.forEach(visit);
          if (mounted.has(record.target as HTMLElement)) schedule();
        }
      }
    });
    visit(document.body);
    mutations.observe(document.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['class', 'role', 'data-site-surface', 'data-af-glass-role', 'data-af-glass-optics', 'data-site-scenery-failed'] });
    reduced.addEventListener('change', schedule);
    return () => {
      clearTimeout(retry);
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
      reduced.removeEventListener('change', schedule);
    };
  }, []);
  return layers;
}
