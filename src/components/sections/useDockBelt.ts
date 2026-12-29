"use client";

import { useEffect, useRef, useState } from "react";

export interface DockBeltOptions {
  /** Magnification strength at cursor peak (platforms: 0.62, studios: 0.3) */
  amp: number;
  /** Gaussian bell radius in px (platforms: 118, studios: 190) */
  reach: number;
  /** Gap between resting items in px (platforms: 20, studios: 18) */
  gap: number;
  /** Continuous marquee drift per 16.67ms frame (negative = left, positive = right) */
  speed: number;
  /** True anchors scale from bottom edge (platforms), false centers vertically (studios) */
  foot?: boolean;
  /** Base item count before cloning for seamless ultrawide wrapping */
  itemCount: number;
  /** Expected resting item width on desktop (used to estimate clone count pre-measure) */
  desktopItemWidth: number;
}

/**
 * Exact MoviGato dock-belt marquee physics:
 * - Infinite wrapping belt drifting continuously while visible
 * - Smooth drag-to-scrub with release momentum (distinguishes drag from click)
 * - macOS Dock Gaussian magnification + tanh neighbor spread around mouse cursor
 * - Adds `.near` class to closest item once hover intensity > 0.35
 * - Pauses off-screen, when tab is hidden, or under prefers-reduced-motion
 */
export function useDockBelt({
  amp,
  reach,
  gap,
  speed,
  foot = false,
  itemCount,
  desktopItemWidth,
}: DockBeltOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || itemCount <= 0) return;

    const estimateCopies = () => {
      const first = el.children[0] as HTMLElement | undefined;
      const itemW = first?.offsetWidth || desktopItemWidth;
      const pitch = itemW / (1 + amp) + gap;
      const w = el.clientWidth || window.innerWidth;
      const needed = Math.max(1, Math.ceil((w + pitch * 4) / (itemCount * pitch)));
      setCopies((prev) => (prev === needed ? prev : needed));
    };

    estimateCopies();
    window.addEventListener("resize", estimateCopies);
    return () => window.removeEventListener("resize", estimateCopies);
  }, [amp, gap, itemCount, desktopItemWidth]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const nodes = Array.from(el.children) as HTMLElement[];
    if (!nodes.length) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = {
      offset: 0,
      v: reduced ? 0 : speed,
      h: 0,
      mx: -9999,
      hovering: false,
      dragging: false,
      dragged: false,
      dragStartX: 0,
      dragStartOffset: 0,
      lastPointerX: 0,
      lastPointerTime: 0,
      focusPaused: false,
      visible: true,
      nearIdx: -1,
    };

    let pitch = 120;
    let track = 1200;

    const measure = () => {
      const firstW = nodes[0]?.offsetWidth || desktopItemWidth;
      pitch = firstW / (1 + amp) + gap;
      track = nodes.length * pitch;
    };

    const layout = () => {
      if (track <= 0) return;
      const wrappedOffset = ((state.offset % track) + track) % track;
      let bestIdx = -1;
      let bestDist = Infinity;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const c = ((((i * pitch + wrappedOffset) % track) + track) % track) - pitch * 2;
        let k = 1;
        let X = c;

        if (state.h > 0.001 && !reduced) {
          const u = (c - state.mx) / reach;
          k = 1 + amp * state.h * Math.exp(-u * u);
          X = c + amp * state.h * 0.886 * reach * Math.tanh(1.2 * u);
        }

        const scale = k / (1 + amp);
        node.style.transform = `translate3d(${X.toFixed(2)}px,0,0) translate(-50%,${foot ? "0" : "-50%"}) scale(${scale.toFixed(4)})`;
        node.style.zIndex = String(Math.round(k * 100));

        if (state.h > 0.35) {
          const d = Math.abs(c - state.mx);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
      }

      if (bestIdx !== state.nearIdx) {
        if (state.nearIdx >= 0 && nodes[state.nearIdx]) {
          nodes[state.nearIdx].classList.remove("near");
        }
        if (bestIdx >= 0 && nodes[bestIdx]) {
          nodes[bestIdx].classList.add("near");
        }
        state.nearIdx = bestIdx;
      }
    };

    measure();
    layout();

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 16.6667, 0.2), 3);
      lastTime = now;

      if (!state.dragging) {
        const targetV = state.hovering || state.focusPaused || reduced ? 0 : speed;
        state.v += (targetV - state.v) * (1 - Math.pow(0.94, dt));
        state.offset += state.v * dt;
      }

      const targetH = state.hovering && !state.dragging && !reduced ? 1 : 0;
      state.h += (targetH - state.h) * (1 - Math.pow(0.86, dt));
      if (!targetH && state.h < 0.002) state.h = 0;

      layout();

      if (state.visible && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && state.visible && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onPointerEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      state.mx = e.clientX - rect.left;
      state.hovering = true;
      startLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        state.mx = e.clientX - rect.left;
        state.hovering = true;
      }
      if (!state.dragging) return;
      const dx = e.clientX - state.dragStartX;
      if (!state.dragged && Math.abs(dx) > 5) {
        state.dragged = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      if (state.dragged) {
        state.offset = state.dragStartOffset + dx;
        const now = performance.now();
        const elapsed = Math.max(now - state.lastPointerTime, 8);
        state.v = ((e.clientX - state.lastPointerX) / elapsed) * 16.6667;
        state.lastPointerX = e.clientX;
        state.lastPointerTime = now;
      }
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!state.dragging) state.hovering = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      state.dragging = true;
      state.dragged = false;
      state.dragStartX = e.clientX;
      state.dragStartOffset = state.offset;
      state.lastPointerX = e.clientX;
      state.lastPointerTime = performance.now();
      startLoop();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      if (e.pointerType !== "mouse") state.hovering = false;
      try {
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (state.dragged) {
        e.preventDefault();
        e.stopPropagation();
        state.dragged = false;
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      state.focusPaused = true;
      const target = (e.target as HTMLElement)?.closest?.(".belt > *") as HTMLElement | null;
      if (!target) return;
      const idx = nodes.indexOf(target);
      if (idx < 0) return;
      const wrappedOffset = ((state.offset % track) + track) % track;
      const c = ((((idx * pitch + wrappedOffset) % track) + track) % track) - pitch * 2;
      const center = el.clientWidth / 2;
      state.offset += center - c;
      layout();
    };

    const onFocusOut = () => {
      state.focusPaused = false;
      startLoop();
    };

    const onResize = () => {
      measure();
      layout();
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        state.visible = entry.isIntersecting;
        if (state.visible) startLoop();
        else stopLoop();
      },
      { rootMargin: "80px" }
    );
    io.observe(el);

    el.addEventListener("pointerenter", onPointerEnter);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      el.removeEventListener("pointerenter", onPointerEnter);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("click", onClickCapture, true);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [amp, reach, gap, speed, foot, copies, desktopItemWidth]);

  return { containerRef, copies };
}
