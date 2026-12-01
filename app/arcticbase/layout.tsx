import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Nunito } from "next/font/google";
import { ArcticShell } from "../components/arcticbase/shell";

/** Matches Naya's Helvetica Neue Thin / Ultra Light look. */
const display = Inter({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400"],
  variable: "--font-ab-display",
  display: "swap",
});

/** Soft rounded accent close to Naya's Carl Brown lettering. */
const accent = Nunito({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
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
    <div className={`${display.variable} ${accent.variable}`}>
      <ArcticShell>{children}</ArcticShell>
    </div>
  );
}
