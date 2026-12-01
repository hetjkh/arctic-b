import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { ArcticShell } from "../components/arcticbase/shell";

const display = localFont({
  src: "../../public/fonts/dm-sans.ttf",
  weight: "400",
  variable: "--font-ab-display",
  display: "swap",
});

const serif = localFont({
  src: "../../public/fonts/dm-serif-display-italic.ttf",
  weight: "400",
  style: "italic",
  variable: "--font-ab-serif",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Arctic Base — Creative Studio",
  description: "Websites, products, films and everything in between. A creative studio for brands worth remembering.",
  robots: { index: false, follow: false },
};

export default function ArcticbaseLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} ${serif.variable}`}>
      <ArcticShell>{children}</ArcticShell>
    </div>
  );
}
