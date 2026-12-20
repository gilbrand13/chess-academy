"use client";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { loadGuest } from "@/lib/local-store";

export interface Progress {
  source: "account" | "guest";
  puzzleRating: number;
  botRating: number;
  events: { kind: "PUZZLE" | "BOT"; after: number; delta: number; at: string }[];
  attempts: { puzzleId: string; success: boolean; createdAt: string; nextReviewAt: string | null; due: boolean }[];
  games: { result: string; userColor: "w" | "b"; at: string }[];
}

/** Progress from the account when signed in, otherwise from this browser. */
export function useProgress(): { progress: Progress | null; loading: boolean } {
  const { data: session, isPending } = useSession();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [loaded, setLoaded] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (isPending) return;
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const withDue = <T extends { nextReviewAt: string | null }>(a: T) => ({
        ...a,
        due: a.nextReviewAt ? new Date(a.nextReviewAt).getTime() <= now : false,
      });
      if (userId) {
        const res = await fetch("/api/me/stats");
        if (res.ok) {
          const d = await res.json();
          if (!cancelled)
            setProgress({
              source: "account",
              puzzleRating: d.ratings.puzzle?.rating ?? 1200,
              botRating: d.ratings.bot?.rating ?? 1200,
              events: d.events,
              attempts: d.attempts.map(withDue),
              games: d.games,
            });
        }
      } else {
        const g = loadGuest();
        if (!cancelled)
          setProgress({
            source: "guest",
            puzzleRating: g.puzzleRating.rating,
            botRating: g.botRating.rating,
            events: g.events,
            attempts: g.attempts.map(withDue),
            games: g.games,
          });
      }
      if (!cancelled) setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isPending]);

  return { progress, loading: !loaded };
}

/** Consecutive days (ending today or yesterday) with at least one puzzle or game. */
export function trainingStreak(p: Progress, now = new Date()): number {
  const days = new Set([...p.attempts.map((a) => a.createdAt), ...p.games.map((g) => g.at)].map((d) => new Date(d).toDateString()));
  let streak = 0;
  const d = new Date(now);
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
