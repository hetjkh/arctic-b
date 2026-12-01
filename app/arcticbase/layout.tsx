import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cormorant, Manrope } from "next/font/google";
import { ArcticShell } from "../components/arcticbase/shell";

/**
 * Same pairing as https://arctic-ashy.vercel.app/
 * Manrope = geometric Gilroy-style display/body; Cormorant = italic accents.
 */
const display = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-ab-display",
  display: "swap",
});

const accent = Cormorant({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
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
