import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { env } from "@/env/client";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SchoolWeb",
  description: "SchoolWeb — in costruzione",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // env è validato con Zod all'import: se manca una variabile client, l'avvio fallisce.
  void env;

  return (
    <html lang="it" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeProvider defaultTheme="system" storageKey="schoolweb-theme">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
