import Image from "next/image";
import type { ReactNode } from "react";
import { ArcticCursor } from "./cursor";
import { studio, studioLinks } from "./data";
import { ArcticHeader } from "./header";
import { ArcticMotion } from "./motion";
import { ArcticPageLink, ArcticPageScroll } from "./page-link";
import { StudioHero } from "./studio-hero";
import "./arcticbase-site.css";

export function ArcticShell({ children }: { children: ReactNode }) {
  return (
    <div className="ab-site">
      <a className="skip-link" href="#content">Skip to content</a>
      <ArcticHeader />
      <ArcticMotion />
      <ArcticCursor />
      <main>
        <StudioHero />
        <div id="content" tabIndex={-1}>{children}</div>
      </main>
      <ArcticPageScroll />
      <footer id="contact" className="ab-footer">
        <div className="ab-shell">
          <div className="ab-contact">
            <div>
              <p className="ab-kicker" data-ab-fade>Contact</p>
              <h2 className="ab-display ab-display--large ab-display--stack" data-ab-text>
                <span>Let’s create</span>
                <span>something</span>
                <em>unforgettable.</em>
              </h2>
            </div>
            <div className="ab-contact-action" data-ab-fade>
              <p>Planning a launch, redesign, or film? You imagine it. We bring it into bloom.</p>
              <a className="ab-button" href={`mailto:${studio.email}`} data-cursor="Write">Discuss the project</a>
            </div>
          </div>
          <div className="ab-footer-meta">
            <ArcticPageLink href="/arcticbase" aria-label="Arctic Base home">
              <Image src={studio.logo} alt="" width={152} height={22} unoptimized />
            </ArcticPageLink>
            <nav aria-label="Footer">
              <ul>
                {studioLinks.map(link => <li key={link.href}><ArcticPageLink href={link.href}>{link.label}</ArcticPageLink></li>)}
                <li><ArcticPageLink href="/arcticbase#work">Work</ArcticPageLink></li>
              </ul>
            </nav>
            <a href={`mailto:${studio.email}`}>{studio.email}</a>
          </div>
          <p className="ab-copyright">© 2026 {studio.name}</p>
        </div>
      </footer>
    </div>
  );
}
