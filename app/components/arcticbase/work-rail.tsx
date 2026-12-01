"use client";

import Image from "next/image";
import { useRef } from "react";
import { works } from "./data";

export function WorkRail({ projects = works }: { projects?: readonly (typeof works)[number][] }) {
  const scroller = useRef<HTMLDivElement>(null);

  return (
    <div className="ab-work-rail" data-ab-work-rail>
      <div
        className="ab-work-scroller"
        ref={scroller}
        onPointerDown={event => {
          const node = scroller.current;
          if (!node || event.button !== 0) return;
          const startX = event.clientX;
          const startScroll = node.scrollLeft;
          let dragged = false;
          const move = (next: PointerEvent) => {
            const delta = next.clientX - startX;
            if (Math.abs(delta) > 4) dragged = true;
            node.scrollLeft = startScroll - delta;
          };
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            node.classList.remove("is-dragging");
            if (dragged) {
              const block = (click: Event) => {
                click.preventDefault();
                click.stopPropagation();
                node.removeEventListener("click", block, true);
              };
              node.addEventListener("click", block, true);
            }
          };
          node.classList.add("is-dragging");
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        }}
      >
        <div className="ab-work-track">
          {projects.map((work, index) => (
            <article key={work.file} className="ab-work-card" data-cursor="View" data-ab-reveal>
              <a href={work.href} target="_blank" rel="noreferrer">
                <div className="ab-work-media ab-image" data-ab-image>
                  <Image
                    src={`/images/arcticbase/sites/${work.file}.jpg`}
                    alt=""
                    fill
                    sizes="(max-width: 720px) 85vw, 42vw"
                    priority={index < 2}
                  />
                </div>
                <div className="ab-work-meta">
                  <span className="ab-work-num">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{work.title}</h3>
                    <p>{work.note}</p>
                  </div>
                </div>
              </a>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
