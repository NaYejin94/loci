import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { LangProvider, LangToggle } from "@/components/Lang";

const noto = Noto_Sans_KR({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

export const metadata: Metadata = {
  title: "나비의 한 잔",
  description: "커피를 기다리는 1분, 나비가 지어주는 오늘의 한 잔",
  themeColor: "#92400e",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "나비의 한 잔",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${noto.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LangProvider>
          <LangToggle />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
