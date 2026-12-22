'use client';

/**
 * 懒挂载容器:children 接近视口后才挂载,默认保持;动画可选离屏卸载。
 *
 * 用途:把「分布」区放到求解区下方同一滚动页时,分布里多数非 3x3 项目仍是**浏览器现场
 * 求解采样**(尚未迁到预生成静态 JSON)—— 若首屏就 eager 渲染,每次进页都会现场跑求解,
 * 正是要消除的卡顿。用 IntersectionObserver 把分布压在折叠线以下、滚到才挂,首屏永远秒开。
 *
 * SSR/SSG:服务端与首帧都渲染占位(min-height 撑住),不依赖 window;mount 后才接 IO。
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export default function LazyVisible({
  children,
  placeholder,
  rootMargin = '300px',
  scrollRoot,
  minHeight = 320,
  className,
  unwrapWhenVisible = false,
  unmountWhenHidden = false,
  inline = false,
  style,
  initiallyVisible = false,
  onVisible,
}: {
  children: ReactNode;
  /** Lightweight content for responsive layouts where a fixed height would shift rows. */
  placeholder?: ReactNode;
  /** 提前量:容器距视口多远就预挂(默认提前 300px,滚到时已就绪) */
  rootMargin?: string;
  /** Apply rootMargin inside a scrolling panel as well as a full page. */
  scrollRoot?: string;
  /** 未挂载时占位最小高度,避免滚动跳动 */
  minHeight?: number;
  className?: string;
  /** 挂载后移除占位 wrapper,供依赖既有顶层 margin / selector 的内容使用。 */
  unwrapWhenVisible?: boolean;
  /** 离屏卸载动画等持续占用资源的内容;此时保留 wrapper 供持续观察。 */
  unmountWhenHidden?: boolean;
  /** Inline diagrams reserve their exact dimensions without inserting a block wrapper. */
  inline?: boolean;
  style?: CSSProperties;
  /** Restore an already visited section on a client-side route return. */
  initiallyVisible?: boolean;
  onVisible?: (entry?: IntersectionObserverEntry) => void;
}) {
  const ref = useRef<HTMLDivElement & HTMLSpanElement>(null);
  const [show, setShow] = useState(initiallyVisible);
  const revealed = useRef(initiallyVisible);
  const [measured, setMeasured] = useState<{ estimate: number; height: number }>();
  const onVisibleRef = useRef(onVisible);
  useEffect(() => { onVisibleRef.current = onVisible; }, [onVisible]);

  useEffect(() => {
    if (revealed.current && !unmountWhenHidden) return;
    const el = ref.current;
    if (!el) return;
    // 老浏览器无 IntersectionObserver:直接挂载(失去懒加载但功能不丢)。
    if (typeof IntersectionObserver === 'undefined') { revealed.current = true; setShow(true); onVisibleRef.current?.(); return; }
    let disconnected = false;
    let release: (() => void) | undefined;
    const disconnect = () => {
      if (disconnected) return;
      disconnected = true;
      release?.();
      io.disconnect();
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (disconnected) return;
        const entry = entries[entries.length - 1];
        const visible = entry.isIntersecting;
        if (unmountWhenHidden) {
          release?.();
          if (!visible && scrollRoot && el.hasChildNodes()) {
            const height = entry.boundingClientRect.height;
            if (height > 0) setMeasured(height === minHeight ? undefined : { estimate: minHeight, height });
            // Focus may leave a retained row without any more intersections.
            // Listen only while an off-screen batch still owns an interaction.
            const busy = () => el.contains(document.activeElement) || !!el.querySelector('[aria-expanded="true"]');
            if (busy()) {
              const check = () => {
                if (release !== stop || busy()) return;
                stop();
                setShow(false);
              };
              const blur = () => queueMicrotask(check);
              const observer = new MutationObserver(check);
              const stop = () => {
                release = undefined;
                observer.disconnect();
                el.removeEventListener('focusout', blur);
              };
              release = stop;
              observer.observe(el, { subtree: true, attributeFilter: ['aria-expanded'] });
              el.addEventListener('focusout', blur);
              return;
            }
          }
          setShow(visible);
        } else if (visible) {
          revealed.current = true;
          setShow(true);
          onVisibleRef.current?.(entry);
          disconnect();
        }
      },
      { rootMargin, root: scrollRoot ? el.closest(scrollRoot) : null },
    );
    io.observe(el);
    return disconnect;
  }, [minHeight, rootMargin, scrollRoot, unmountWhenHidden]);

  if (show && unwrapWhenVisible && !unmountWhenHidden) return children;

  const Container = inline ? 'span' : 'div';
  return (
    <Container ref={ref} className={className} data-lazy-visible={show} style={{
      ...(!show ? { minHeight: measured?.estimate === minHeight ? measured.height : minHeight } : {}), ...style,
    }}>
      {show ? children : placeholder}
    </Container>
  );
}
