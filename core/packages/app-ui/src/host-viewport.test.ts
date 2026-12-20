// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getUsableViewport, observeFoldFrame, setHostViewportLayout } from '@cuberoot/timer-ui';

afterEach(() => { setHostViewportLayout(null); vi.unstubAllGlobals(); });

describe('host usable viewport', () => {
  it('keeps ordinary hosts on the browser viewport', () => {
    expect(getUsableViewport()).toEqual({ offsetLeft: 0, offsetTop: 0, width: 1024, height: 768 });
    expect(document.documentElement.hasAttribute('data-host-viewport')).toBe(false);
  });
  it('keeps menus inside native content, including a left rail and keyboard', () => {
    const visual = Object.assign(new EventTarget(), { offsetLeft: 0, offsetTop: 0, width: 1024, height: 420 });
    vi.stubGlobal('visualViewport', visual);
    setHostViewportLayout({ bounds: { x: 0, y: 0, width: 1024, height: 768 },
      content: { x: 70, y: 20, width: 930, height: 720 },
      bar: { x: 10, y: 120, width: 52, height: 620 } });
    expect(getUsableViewport()).toEqual({ offsetLeft: 70, offsetTop: 20, width: 930, height: 400 });
    expect(document.documentElement.style.getPropertyValue('--host-safe-bottom')).toBe('348px');
    visual.height = 768;
    visual.dispatchEvent(new Event('resize'));
    expect(getUsableViewport().height).toBe(720);
  });
  it('notifies existing menu observers when folding changes native geometry', () => {
    const onResize = vi.fn();
    window.addEventListener('resize', onResize);
    setHostViewportLayout({ bounds: { x: 0, y: 0, width: 1024, height: 768 },
      content: { x: 0, y: 0, width: 940, height: 740 } });
    expect(onResize).toHaveBeenCalledOnce();
    expect(getUsableViewport().width).toBe(940);
    window.removeEventListener('resize', onResize);
  });
});

describe('folded viewport', () => {
  const bounds = { x: 0, y: 0, width: 900, height: 760 };
  const content = { x: 30, y: 50, width: 800, height: 650 };

  it.each([
    [{ x: 30, y: 310, width: 800, height: 40 }, { x: 100, y: 300 }, [30, 50, 800, 260]],
    [{ x: 30, y: 310, width: 800, height: 40 }, { x: 100, y: 352 }, [30, 350, 800, 350]],
    [{ x: 410, y: 50, width: 40, height: 650 }, { x: 395, y: 400 }, [30, 50, 380, 650]],
    [{ x: 410, y: 50, width: 40, height: 650 }, { x: 451, y: 400 }, [450, 50, 380, 650]],
  ] as const)('keeps an anchored popup entirely on its side of the fold', (hinge, anchor, expected) => {
    setHostViewportLayout({ bounds, content, hinge });
    const { offsetLeft, offsetTop, width, height } = getUsableViewport(anchor);
    expect([offsetLeft, offsetTop, width, height]).toEqual(expected);
  });

  it('uses the remaining visible pane when the keyboard hides the other one', () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { offsetLeft: 0, offsetTop: 0, width: 900, height: 330 }));
    setHostViewportLayout({ bounds, content, hinge: { x: 30, y: 310, width: 800, height: 40 } });
    expect(getUsableViewport({ x: 40, y: 500 })).toEqual({ offsetLeft: 30, offsetTop: 50, width: 800, height: 260 });
  });
});

it('projects native creases into the fitted WebView and recovers after keyboard and cover-screen changes', () => {
  const update = observeFoldFrame();
  vi.stubGlobal('innerWidth', 840);
  vi.stubGlobal('innerHeight', 880);
  update({ width: 1680, height: 1760, expanded: true, hinge: { x: 820, y: -72, width: 40, height: 1900 } });
  expect(getUsableViewport()).toEqual({ offsetLeft: 430, offsetTop: 0, width: 410, height: 880 });
  expect(getUsableViewport({ x: 180, y: 600 })).toEqual({ offsetLeft: 64, offsetTop: 0, width: 346, height: 880 });

  vi.stubGlobal('innerHeight', 435);
  update({ width: 1680, height: 870, expanded: true, hinge: { x: 0, y: 800, width: 1680, height: 0 } });
  expect(document.documentElement.hasAttribute('data-host-hinge')).toBe(false);
  expect(getUsableViewport()).toEqual({ offsetLeft: 64, offsetTop: 0, width: 776, height: 400 });

  update({ width: 1680, height: 870, expanded: true, hinge: { x: 0, y: 840, width: 1680, height: 80 } });
  expect(getUsableViewport().height).toBe(420);

  vi.stubGlobal('innerWidth', 412);
  vi.stubGlobal('innerHeight', 910);
  update({ width: 824, height: 1820, expanded: false });
  expect(document.documentElement.hasAttribute('data-host-viewport')).toBe(false);
  expect(getUsableViewport()).toEqual({ offsetLeft: 0, offsetTop: 0, width: 412, height: 910 });
});

it('keeps reversed native creases separate and chooses the anchored or largest of three panes', () => {
  const update = observeFoldFrame();
  vi.stubGlobal('innerWidth', 1050);
  vi.stubGlobal('innerHeight', 680);
  update({ width: 3150, height: 2040, expanded: true,
    hinge: { x: 2100, y: -112, width: 120, height: 2232 },
    secondHinge: { x: 840, y: -112, width: 120, height: 2232 } });
  expect(getUsableViewport()).toEqual({ offsetLeft: 320, offsetTop: 0, width: 380, height: 680 });
  expect(getUsableViewport({ x: 120, y: 120 }).width).toBe(216);
  expect(getUsableViewport({ x: 900, y: 120 }).offsetLeft).toBe(740);
  expect(getUsableViewport({ x: 540, y: 120 }).width).toBe(380);

  vi.stubGlobal('innerWidth', 680);
  vi.stubGlobal('innerHeight', 1050);
  update({ width: 680, height: 1050, expanded: true,
    hinge: { x: 0, y: 300, width: 680, height: 40 },
    secondHinge: { x: 0, y: 720, width: 680, height: 40 } });
  expect(getUsableViewport()).toEqual({ offsetLeft: 64, offsetTop: 340, width: 616, height: 380 });
  expect(getUsableViewport({ x: 90, y: 820 }).offsetTop).toBe(760);
});

it('keeps settings in the surviving pane during keyboard resize and clears it on unfold', () => {
  const update = observeFoldFrame();
  vi.stubGlobal('innerWidth', 432);
  vi.stubGlobal('innerHeight', 692);
  update({ width: 1080, height: 1730, expanded: true, hinge: { x: 0, y: 1200, width: 1080, height: 0 } });
  expect(getUsableViewport()).toEqual({ offsetLeft: 0, offsetTop: 0, width: 432, height: 480 });
  expect(document.documentElement.hasAttribute('data-host-pane')).toBe(true);
  update({ width: 1080, height: 1730, expanded: true });
  expect(document.documentElement.hasAttribute('data-host-pane')).toBe(false);
  expect(getUsableViewport().height).toBe(692);
});
