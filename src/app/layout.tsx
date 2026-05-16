import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Mail Yenileyici - AI Inbox Manager",
  description:
    "Gmail hesabınızı analiz eden, gereksiz mailleri tespit eden ve tek tuşla temizleyen akıllı e-posta asistanı.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
