"use client";
import { useProgress, trainingStreak } from "@/lib/use-progress";

export function HomeStats() {
  const { progress } = useProgress();
  if (!progress || (progress.attempts.length === 0 && progress.games.length === 0)) return null;
  return (
    <section aria-label="סיכום מהיר" className="grid grid-cols-3 gap-3 text-center">
      <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">דירוג תרגילים (אימון)</p>
        <p className="text-2xl font-bold">{Math.round(progress.puzzleRating)}</p>
      </div>
      <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">דירוג מול רובוט (אימון)</p>
        <p className="text-2xl font-bold">{Math.round(progress.botRating)}</p>
      </div>
      <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">רצף ימים</p>
        <p className="text-2xl font-bold">{trainingStreak(progress)}</p>
      </div>
    </section>
  );
}
