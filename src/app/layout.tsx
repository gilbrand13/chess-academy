import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Chess Academy – אקדמיית שחמט",
  description: "משחק נגד רובוט, תרגילים ודירוג אימון אישי",
};

// Applies the saved theme before paint, to avoid a flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
          דלג לתוכן
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-zinc-200 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
          Chess Academy · הדירוג באתר הוא דירוג אימון פנימי בלבד, ואינו Elo, FIDE, Chess.com או Lichess ·{" "}
          <a className="underline" href="/about">
            אודות ורישיונות
          </a>
        </footer>
      </body>
    </html>
  );
}
