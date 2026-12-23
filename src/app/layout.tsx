import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ME } from "@/content";
import { CLOCK } from "@/sky/clock";
import "./globals.css";

const pixel = localFont({ src: "../fonts/jersey-15-latin-400-normal.woff2", variable: "--font-pixel", weight: "400" });
const text = localFont({ src: "../fonts/schibsted-grotesk-latin-wght-normal.woff2", variable: "--font-text", weight: "400 900" });

export const metadata: Metadata = {
  metadataBase: new URL(ME.site),
  title: `${ME.full}, full-stack developer`,
  description: ME.line,
  alternates: { canonical: "/" },
  openGraph: { title: `${ME.full}, full-stack developer`, description: ME.line, url: "/", siteName: ME.full, type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#1d2733" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-time="day" className={`${pixel.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: CLOCK }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
