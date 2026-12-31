import type { Metadata, Viewport } from "next";
import { ZoomGuard } from "@/components/ZoomGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "모바일 청첩장 & 셔틀버스 안내",
  description: "결혼식 모바일 청첩장 및 지방 하객 셔틀버스 신청 안내",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&family=Noto+Serif+KR:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#f6f3ee] text-[#2f2a25] antialiased">
        <ZoomGuard />
        {children}
      </body>
    </html>
  );
}
