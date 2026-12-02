import { useLayoutEffect } from 'react';
import type { ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import styles from './floating-options.module.css';

export function FloatingOptions({
  anchor,
  panel,
  children,
  matchWidth = false,
  alignEnd = false,
}: {
  anchor: HTMLElement;
  panel: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  matchWidth?: boolean;
  alignEnd?: boolean;
}) {
  const host = anchor.closest('dialog') ?? document.body;

  useLayoutEffect(() => {
    const trigger = anchor;
    const menu = panel.current;
    if (!menu) return;
    menu.showPopover?.();
    const viewport = window.visualViewport;
    let frame = 0;
    function position() {
      if (!menu) return;
      const rect = trigger.getBoundingClientRect();
      const margin = 8;
      const gap = 4;
      const left = (viewport?.offsetLeft ?? 0) + margin;
      const top = (viewport?.offsetTop ?? 0) + margin;
      const right =
        left +
        (viewport?.width ??
          (document.documentElement.clientWidth || window.innerWidth)) -
        2 * margin;
      const bottom =
        top + (viewport?.height ?? window.innerHeight) - 2 * margin;
      const rtl = getComputedStyle(trigger).direction === 'rtl';
      menu.dir = rtl ? 'rtl' : 'ltr';
      menu.style.maxWidth = Math.max(0, right - left) + 'px';
      if (matchWidth) menu.style.width = rect.width + 'px';
      const below = Math.max(0, bottom - rect.bottom - gap);
      const above = Math.max(0, rect.top - top - gap);
      const desired = Math.min(256, menu.scrollHeight + 2);
      const flip = below < desired && above > below;
      menu.style.maxHeight = Math.min(256, flip ? above : below) + 'px';
      const size = menu.getBoundingClientRect();
      const x = rtl !== alignEnd ? rect.right - size.width : rect.left;
      menu.style.left = Math.max(left, Math.min(x, right - size.width)) + 'px';
      menu.style.top =
        Math.max(top, flip ? rect.top - size.height - gap : rect.bottom + gap) +
        'px';
      menu.style.visibility =
        rect.height > 0 && (rect.bottom < top || rect.top > bottom)
          ? 'hidden'
          : 'visible';
    }
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(position);
    };
    position();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(schedule);
    observer?.observe(trigger);
    observer?.observe(menu);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      menu.hidePopover?.();
    };
  }, [alignEnd, anchor, matchWidth, panel]);

  return createPortal(
    <div
      ref={panel}
      popover={
        typeof HTMLElement.prototype.showPopover === 'function'
          ? 'manual'
          : undefined
      }
      className={styles.panel}
      data-floating-options
    >
      {children}
    </div>,
    host,
  );
}
