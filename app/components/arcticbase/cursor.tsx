"use client";

import { useEffect, useRef } from "react";

export function ArcticCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || matchMedia("(hover: none), (pointer: coarse)").matches) return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let frame = 0;

    const paint = () => {
      frame = 0;
      x += (tx - x) * 0.28;
      y += (ty - y) * 0.28;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const move = (event: PointerEvent) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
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

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={dot} className="ab-cursor" aria-hidden="true">
      <span ref={label} className="ab-cursor-label" />
    </div>
  );
}
