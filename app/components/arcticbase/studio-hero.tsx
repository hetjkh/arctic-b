"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { studio } from "./data";

const ArcticbaseStudio = dynamic(
  () => import("../arcticbase-scene").then(mod => mod.ArcticbaseStudio),
  {
    ssr: false,
    loading: () => (
      <div className="ab-loader" style={{ position: "absolute", inset: 0 }}>
        <p className="ab-loader-kicker">Arctic Base</p>
        <p className="ab-loader-title">Loading studio</p>
      </div>
    ),
  },
);

export function StudioHero() {
  const pathname = usePathname();
  const section = useRef<HTMLElement>(null);
  const [mountStudio, setMountStudio] = useState(false);
  const room = pathname === "/arcticbase/services" ? "services" : pathname === "/arcticbase/people" ? "people" : "home";

  useEffect(() => {
    const node = section.current;
    if (!node) return;

    // Mount WebGL only when the hero is near the viewport.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setMountStudio(true);
      observer.disconnect();
    }, { rootMargin: "20% 0px", threshold: 0.01 });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className="ab-hero-studio" aria-label="Studio preview">
      {mountStudio ? (
        <ArcticbaseStudio embed room={room} />
      ) : (
        <div className="ab-loader" style={{ position: "absolute", inset: 0 }}>
          <p className="ab-loader-kicker">Arctic Base</p>
          <p className="ab-loader-title">Loading studio</p>
        </div>
      )}
      <div className="ab-hero-overlay">
        <span className="ab-hero-kicker">
          <i aria-hidden="true" />
          {studio.tag} · Est. for the future
        </span>
        <div className="ab-hero-copy">
          <p>Scroll to explore the page.</p>
          <span className="ab-scroll-cue">
            Scroll
            <span aria-hidden="true" />
          </span>
        </div>
      </div>
    </section>
  );
}
