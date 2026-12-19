"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { PublicPuzzle } from "@/data/puzzles-public";
import type { PuzzleTheme } from "@/data/puzzles";
import { THEME_HE } from "@/data/themes";
import { useProgress } from "@/lib/use-progress";

type StatusFilter = "all" | "new" | "review" | "solved";

export function PuzzleList({ puzzles }: { puzzles: PublicPuzzle[] }) {
  const { progress } = useProgress();
  const [theme, setTheme] = useState<PuzzleTheme | "all">("all");
  const [difficulty, setDifficulty] = useState<number | 0>(0);
  const [status, setStatus] = useState<StatusFilter>("all");

  const statusOf = useMemo(() => {
    const map = new Map<string, { solved: boolean; due: boolean; tried: boolean }>();
    for (const a of progress?.attempts ?? []) {
      const prev = map.get(a.puzzleId);
      map.set(a.puzzleId, {
        tried: true,
        solved: (prev?.solved ?? false) || a.success,
        due: a.due,
      });
    }
    return map;
  }, [progress]);

  const themes = [...new Set(puzzles.flatMap((p) => p.themes))];
  const filtered = puzzles.filter((p) => {
    const s = statusOf.get(p.id);
    if (theme !== "all" && !p.themes.includes(theme)) return false;
    if (difficulty && p.difficulty !== difficulty) return false;
    if (status === "new" && s) return false;
    if (status === "solved" && !s?.solved) return false;
    if (status === "review" && !s?.due) return false;
    return true;
  });
  const dueCount = [...statusOf.values()].filter((s) => s.due).length;

  const select = "rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900";
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-sm">
          נושא
          <select className={select} value={theme} onChange={(e) => setTheme(e.target.value as PuzzleTheme | "all")}>
            <option value="all">כל הנושאים</option>
            {themes.map((t) => (
              <option key={t} value={t}>{THEME_HE[t]}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          קושי
          <select className={select} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>
            <option value={0}>כל הרמות</option>
            {[1, 2, 3, 4, 5].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          מצב
          <select className={select} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="all">הכול</option>
            <option value="new">לא נוסו</option>
            <option value="review">לחזרה היום ({dueCount})</option>
            <option value="solved">נפתרו</option>
          </select>
        </label>
        <span className="text-sm text-zinc-500">{filtered.length} תרגילים</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const s = statusOf.get(p.id);
          return (
            <li key={p.id}>
              <Link href={`/puzzles/${p.id}`} className="block h-full rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-emerald-500 hover:shadow dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold">{p.titleHe}</h2>
                  {s && (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${s.due ? "bg-amber-100 text-amber-900" : s.solved ? "bg-emerald-100 text-emerald-900" : "bg-zinc-200 text-zinc-800"}`}>
                      {s.due ? "לחזרה" : s.solved ? "נפתר" : "נוסה"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{p.goalHe}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {p.themes.map((t) => THEME_HE[t]).join(" · ")} · קושי {p.difficulty}/5
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
