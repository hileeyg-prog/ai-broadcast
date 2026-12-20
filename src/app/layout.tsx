import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import SW from "@/components/SW";

export const metadata: Metadata = {
  title: "AI 방송국 · 유량작가",
  description: "AI시대 비트코인 · CRYPTO ACADEMY 작가용 방송국",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "AI 방송국", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#0B1730", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <main>{children}</main>
        <Nav />
        <SW />
      </body>
    </html>
  );
}
