"use client";

import { useEffect, useRef } from "react";

export function ArcticCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || matchMedia("(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let frame = 0;
    let hideTimer = 0;
    let scrolling = false;

    const paint = () => {
      frame = 0;
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) {
        frame = requestAnimationFrame(paint);
      }
    };

    const move = (event: PointerEvent) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!frame && !scrolling) frame = requestAnimationFrame(paint);
    };

    const over = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor], a, button");
      if (!target) {
        el.classList.remove("is-hover", "is-text");
        if (label.current) label.current.textContent = "";
        return;
      }
      const kind = target.dataset.cursor || (target.matches("a,button") ? "View" : "");
      if (kind === "text") {
        el.classList.add("is-text");
        el.classList.remove("is-hover");
        return;
      }
      el.classList.add("is-hover");
      el.classList.remove("is-text");
      if (label.current) label.current.textContent = kind;
    };

    const onScroll = () => {
      scrolling = true;
      el.classList.add("is-scroll");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        scrolling = false;
        el.classList.remove("is-scroll");
      }, 140);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(hideTimer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={dot} className="ab-cursor" aria-hidden="true">
      <span ref={label} className="ab-cursor-label" />
    </div>
  );
}
