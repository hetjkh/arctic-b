"use client";

import Image from "next/image";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { studio, studioLinks } from "./data";
import { ArcticPageLink } from "./page-link";

function NavigationLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return <span data-pending={pending || undefined}>{label}</span>;
}

export function ArcticHeader() {
  const pathname = usePathname();

  return (
    <header className="ab-frame">
      <div className="ab-shell ab-header-inner">
        <ArcticPageLink href="/arcticbase" className="ab-logo" aria-label="Arctic Base home">
          <Image src={studio.logo} alt="" width={176} height={26} unoptimized />
        </ArcticPageLink>
        <nav className="ab-site-nav" aria-label="Arctic Base">
          {studioLinks.map(link => (
            <ArcticPageLink key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              <NavigationLabel label={link.label} />
            </ArcticPageLink>
          ))}
          <ArcticPageLink href="/arcticbase#work">Work</ArcticPageLink>
        </nav>
        <ArcticPageLink className="ab-header-contact" href="#contact">Contact</ArcticPageLink>
      </div>
    </header>
  );
}
