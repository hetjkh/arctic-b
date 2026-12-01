"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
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
  const room = pathname === "/arcticbase/services" ? "services" : pathname === "/arcticbase/people" ? "people" : "home";

  return (
    <section className="ab-hero-studio" aria-label="Studio preview">
      <ArcticbaseStudio embed room={room} />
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
