import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

// Self-hosted fonts: no dependency on Google Fonts (often slow/blocked in Iran).
const vazir = localFont({
  src: "../fonts/Vazirmatn-Variable.woff2",
  variable: "--font-vazir",
  weight: "100 900",
  display: "swap",
});
const chakra = localFont({
  src: [
    { path: "../fonts/chakra-petch-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/chakra-petch-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-chakra",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Automotive Game Center — Demo", template: "%s · Automotive Game Center" },
  description: "Interactive bid demo: automotive mini-game platform (Persian RTL, PWA). Sample data only.",
  applicationName: "Automotive Game Center",
  appleWebApp: { capable: true, title: "Game Center", statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#07080a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazir.variable} ${chakra.variable} antialiased`} suppressHydrationWarning>
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
