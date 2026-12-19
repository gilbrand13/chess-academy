"use client";
/**
 * Guest progress, kept in the browser (localStorage) only. Limited: last 50 games,
 * and it is lost if the browser data is cleared. Signed-in users use the server.
 */
import { DEFAULT_RATING, updateRating, puzzleOpponent, botLevelRating, type Rating } from "@/lib/rating/glicko2";
import { nextReview } from "@/lib/rating/srs";

const KEY = "chess-academy:guest:v1";

export interface GuestData {
  puzzleRating: Rating;
  botRating: Rating;
  events: { kind: "PUZZLE" | "BOT"; after: number; delta: number; at: string }[];
  attempts: { puzzleId: string; success: boolean; createdAt: string; intervalDays: number; nextReviewAt: string }[];
  games: { result: string; userColor: "w" | "b"; at: string; botLevel: number; pgn: string; rated: boolean }[];
}

function empty(): GuestData {
  return { puzzleRating: { ...DEFAULT_RATING }, botRating: { ...DEFAULT_RATING }, events: [], attempts: [], games: [] };
}

export function loadGuest(): GuestData {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

function save(d: GuestData) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Storage full or disabled: progress is not kept, the app still works.
  }
}

export function guestRecordPuzzle(puzzleId: string, puzzleRating: number, success: boolean, hintsUsed: number) {
  const d = loadGuest();
  const previous = [...d.attempts].reverse().find((a) => a.puzzleId === puzzleId);
  const review = nextReview(success, previous?.intervalDays ?? null);
  let ratingChange: { before: number; after: number } | null = null;
  if (!previous) {
    const next = updateRating(d.puzzleRating, puzzleOpponent(puzzleRating), success && hintsUsed === 0 ? 1 : 0);
    ratingChange = { before: d.puzzleRating.rating, after: next.rating };
    d.events.push({ kind: "PUZZLE", after: next.rating, delta: next.rating - d.puzzleRating.rating, at: new Date().toISOString() });
    d.puzzleRating = next;
  }
  d.attempts.push({
    puzzleId,
    success,
    createdAt: new Date().toISOString(),
    intervalDays: review.intervalDays,
    nextReviewAt: review.nextReviewAt.toISOString(),
  });
  save(d);
  return { rated: !previous, ratingChange };
}

export function guestRecordGame(g: { result: string; userColor: "w" | "b"; botLevel: number; pgn: string; rated: boolean; score: number }) {
  const d = loadGuest();
  let ratingChange: { before: number; after: number } | null = null;
  if (g.rated) {
    const next = updateRating(d.botRating, botLevelRating(g.botLevel), g.score);
    ratingChange = { before: d.botRating.rating, after: next.rating };
    d.events.push({ kind: "BOT", after: next.rating, delta: next.rating - d.botRating.rating, at: new Date().toISOString() });
    d.botRating = next;
  }
  d.games.push({ result: g.result, userColor: g.userColor, at: new Date().toISOString(), botLevel: g.botLevel, pgn: g.pgn, rated: g.rated });
  d.games = d.games.slice(-50);
  save(d);
  return { ratingChange };
}

export function clearGuest() {
  window.localStorage.removeItem(KEY);
}
