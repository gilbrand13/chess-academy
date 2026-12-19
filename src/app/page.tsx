import Link from "next/link";
import { HomeStats } from "@/components/HomeStats";

const CARDS = [
  { href: "/play", icon: "♚", title: "משחק נגד רובוט", text: "8 רמות קושי, רמזים, ביטול מהלך, שעון וניתוח לאחר המשחק." },
  { href: "/puzzles", icon: "♞", title: "תרגילים", text: "20 תרגילים מקוריים: מטים, מזלגות, ריתוקים, סיומים והגנה, עם רמזים והסברים." },
  { href: "/profile", icon: "♛", title: "התקדמות ודירוג", text: "דירוג אימון לתרגילים ולמשחקים, היסטוריה בגרף ורצף ימי אימון." },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl bg-gradient-to-l from-emerald-700 to-emerald-900 p-8 text-white">
        <h1 className="text-3xl font-bold">ברוכים הבאים ל-Chess Academy</h1>
        <p className="mt-2 max-w-xl text-emerald-50">משחקים, פותרים, משתפרים. אפשר להתחיל כאורח, וההרשמה שומרת את ההתקדמות בחשבון.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/play" className="rounded-lg bg-white px-4 py-2 font-medium text-emerald-900 hover:bg-emerald-50">שחקו עכשיו</Link>
          <Link href="/puzzles" className="rounded-lg border border-white/60 px-4 py-2 font-medium hover:bg-white/10">פתרו תרגיל</Link>
        </div>
      </section>
      <HomeStats />
      <ul className="grid gap-4 md:grid-cols-3">
        {CARDS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="block h-full rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-900">
              <span aria-hidden className="piece text-4xl">{c.icon}</span>
              <h2 className="mt-2 text-lg font-bold">{c.title}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{c.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
