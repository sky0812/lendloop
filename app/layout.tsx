import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { SiteHeader } from "@/components/site-header";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "LendLoop - borrow what you need, lend what you don't",
  description:
    "Neighborhood tool-lending board. List what you own, borrow what you need, let the automations handle the rest.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Providers>
          <SiteHeader />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">{children}</main>
          <footer className="w-full border-t border-stone-200 bg-white/60 mt-10">
            <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 text-xs text-stone-500 flex items-center justify-between">
              <span>LendLoop - take-home demo, data resets with seed.</span>
              <a
                className="underline hover:text-stone-700"
                href="https://github.com/sky0812/lendloop"
                target="_blank"
                rel="noreferrer noopener"
              >
                github.com/sky0812/lendloop
              </a>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
