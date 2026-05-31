import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { ChatPanel } from "@/components/ChatPanel";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/lib/auth-context";

const inter = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-inter",
});

const jetbrainsMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Aalto KY Valintakoe — Valmennusalusta",
  description: "Harjoittele Aalto-kauppakorkeakoulun valintakoetta varten",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fi" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#15130f] text-[#e8dcc4] antialiased">
        <AuthProvider>
          <Navigation />
          <main className="pt-14 min-h-screen">{children}</main>
          <Footer />
          <ChatPanel />
        </AuthProvider>
      </body>
    </html>
  );
}
