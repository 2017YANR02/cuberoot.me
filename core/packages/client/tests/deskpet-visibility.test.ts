// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.path }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => true }));
import { deskPetQuietPage, registerDeskPetExit, useDeskPetVisible } from '@/hooks/useDeskPetVisible';

it('hides timing and training routes without hiding catalogs or unrelated pages', () => {
  for (const path of ['/admin/disk', '/zh/tutorial-legacy/cfop-tutorial', '/tutorial-legacy/speffz-letter-scheme', '/timer', '/zh/training/demo', '/learn', '/zh/learn/demo/students/student', '/zh/timer', '/en/timer/', '/cross_trainer', '/algTrainer', '/alg-trainers', '/alg/3x3/pll/run', '/alg/roux', '/alg/skewb-trainer', '/alg/sq1/train', '/zh/recon', '/en/wca/results', '/wca/comp', '/wca/records', '/mosaic', '/frame-count', '/calc', '/paint', '/wb', '/notation', '/scramble/solver', '/scramble/analyzer', '/recognize/pll', '/alg/3bld/lookup']) {
    expect(deskPetQuietPage(path), path).not.toBeNull();
  }
  for (const path of ['/', '/zh/alg/3x3/pll', '/alg/3x3/pll/select', '/tutorial-legacy', '/tutorial-legacy/c/3BLD', '/timer-help', '/account', '/recognize/pll/guide', '/calc-about']) {
    expect(deskPetQuietPage(path), path).toBeNull();
  }
});

it('reserves narrow workspaces without changing wide layouts or unrelated routes', () => {
  for (const path of ['/en/org/demo/classes/1', '/org/demo/training/assignments/1', '/account', '/zh/account/verify/',
    '/membership/renewal-terms', '/teachers/scripts', '/quiz/manage']) {
    expect(deskPetQuietPage(path, true), path).not.toBeNull();
    expect(deskPetQuietPage(path, false), path).toBeNull();
  }
  for (const path of ['/', '/account/orders', '/membership', '/teachers', '/organization']) {
    expect(deskPetQuietPage(path, true), path).toBeNull();
  }
});

it('opens quiet pages locally and saves global closing before the animation ends', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('clawd-deskpet-visible', 'true');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  let finishExit: (() => void) | undefined;
  const unregister = registerDeskPetExit(done => {
    finishExit = done;
    return () => { finishExit = undefined; };
  });
  function Control() {
    const [visible, setVisible] = useDeskPetVisible();
    return createElement('button', { onClick: () => setVisible(!visible) }, String(visible));
  }
  const render = async (path: string) => {
    route.path = path;
    await act(async () => root.render(createElement('div', null, createElement(Control), createElement(Control))));
    return [...host.querySelectorAll('button')].map(button => button.textContent);
  };
  try {
    expect(await render('/')).toEqual(['true', 'true']);
    expect(await render('/en/org/demo/classes/1')).toEqual(['false', 'false']);
    await act(async () => host.querySelector('button')!.click());
    expect(await render('/org/demo/classes/1')).toEqual(['true', 'true']);
    expect(await render('/org/demo/classes/2')).toEqual(['false', 'false']);
    expect(await render('/zh/timer')).toEqual(['false', 'false']);
    await act(async () => host.querySelector('button')!.click());
    expect(await render('/timer')).toEqual(['true', 'true']);
    expect(await render('/alg/3x3/pll/run')).toEqual(['false', 'false']);
    expect(await render('/')).toEqual(['true', 'true']);
    expect(localStorage.getItem('clawd-deskpet-visible')).toBe('true');
    expect(await render('/zh/timer')).toEqual(['true', 'true']);
    await act(async () => host.querySelector('button')!.click());
    expect(localStorage.getItem('clawd-deskpet-visible')).toBe('false');
    expect(await render('/zh/timer')).toEqual(['true', 'true']);
    expect(finishExit).toBeTypeOf('function');
    await act(async () => finishExit?.());
    expect(await render('/zh/timer')).toEqual(['false', 'false']);
    expect(await render('/')).toEqual(['false', 'false']);
    expect(await render('/about')).toEqual(['false', 'false']);
  } finally {
    unregister();
    await act(async () => root.unmount()); host.remove(); localStorage.clear();
  }
});
