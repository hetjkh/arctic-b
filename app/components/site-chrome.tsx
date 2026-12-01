"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const SectionOverlaps = dynamic(
  () => import("./section-overlaps").then(mod => mod.SectionOverlaps),
  { ssr: false },
);

/** Non-critical chrome. Skipped on arcticbase so studio pages stay self-contained. */
export function SiteChrome() {
  const pathname = usePathname();
  if (pathname?.startsWith("/arcticbase")) return null;
  return <SectionOverlaps />;
}
