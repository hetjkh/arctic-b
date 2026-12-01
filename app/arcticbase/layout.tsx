import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { ArcticShell } from "../components/arcticbase/shell";

/** Switzer Thin ≈ Helvetica Neue Thin used on Naya Studio. */
const display = localFont({
  src: [
    { path: "../../public/fonts/switzer/switzer-100.woff2", weight: "100", style: "normal" },
    { path: "../../public/fonts/switzer/switzer-200.woff2", weight: "200", style: "normal" },
    { path: "../../public/fonts/switzer/switzer-300.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/switzer/switzer-300.woff2", weight: "400", style: "normal" },
  ],
  variable: "--font-ab-display",
  display: "swap",
});

/** Soft accent for emphasized words (Carl Brown role on Naya). */
const accent = localFont({
  src: [
    { path: "../../public/fonts/switzer/switzer-300.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/switzer/switzer-300.woff2", weight: "400", style: "normal" },
  ],
  variable: "--font-ab-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Arctic Base — Creative Studio",
  description: "Websites, products, films and everything in between. A creative studio for brands worth remembering.",
  robots: { index: false, follow: false },
};

export default function ArcticbaseLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} ${accent.variable} ${display.className}`}>
      <ArcticShell>{children}</ArcticShell>
    </div>
  );
}
