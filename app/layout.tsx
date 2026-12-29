import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource-variable/onest";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/amiri/arabic-700.css";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Arab tili darslari, so‘z kartochkalari va testlar",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>{children}</body>
    </html>
  );
}
