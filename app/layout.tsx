import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { SiteHeader } from "@/components/site-header";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "LendLoop",
  description: "Borrow what you need. Lend what you don't.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">
        <Providers>
          <SiteHeader />
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8">{children}</main>
          <footer className="w-full max-w-5xl mx-auto px-4 py-6 text-xs text-zinc-500">
            LendLoop take-home. Code: <a className="underline" href="https://github.com/sky0812/lendloop">github.com/sky0812/lendloop</a>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
