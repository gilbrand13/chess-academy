"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/play", label: "משחק נגד רובוט" },
  { href: "/puzzles", label: "תרגילים" },
  { href: "/profile", label: "התקדמות ודירוג" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" aria-label="ניווט ראשי">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden className="piece text-2xl">♞</span> Chess Academy
        </Link>
        <ul className="flex flex-wrap gap-1">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={pathname.startsWith(n.href) ? "page" : undefined}
                className="rounded-md px-3 py-1.5 text-sm hover:bg-zinc-100 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-900 dark:hover:bg-zinc-800 dark:aria-[current=page]:bg-emerald-900 dark:aria-[current=page]:text-emerald-100"
              >
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ms-auto flex items-center gap-2 text-sm">
          <ThemeToggle />
          {isPending ? null : session ? (
            <>
              <span className="hidden text-zinc-600 sm:inline dark:text-zinc-400">שלום, {session.user.name}</span>
              <button
                type="button"
                onClick={() => signOut().then(() => {
                  router.push("/");
                  router.refresh();
                })}
                className="rounded-md px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                יציאה
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                כניסה
              </Link>
              <Link href="/register" className="rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700">
                הרשמה
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
