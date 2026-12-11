import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Instrument_Serif } from "next/font/google";
import "./globals.css";
import ThemeToggle from "@/components/ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "OneDigest: your topics, one email, every morning",
  description:
    "Pick the topics you care about and get one sourced summary of the last 24 hours, every morning at 7:00 AM Eastern.",
};

const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${instrumentSerif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <div className="sunrise flex flex-1 flex-col">
          <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
            <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden="true">
                  <path strokeLinecap="round" d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2m14 0h2m-3.6-5l1.4-1.4M7 16a5 5 0 0110 0M3 20h18" />
                </svg>
              </span>
              OneDigest
            </Link>
            <ThemeToggle />
          </header>
          <main className="flex-1">{children}</main>
          <footer className="mx-auto w-full max-w-5xl px-5 py-8 text-sm text-muted">
            One email a day at 7:00 AM Eastern. Every story links to its sources.
          </footer>
        </div>
      </body>
    </html>
  );
}
