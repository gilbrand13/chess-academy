/**
 * Simplified spaced repetition for puzzles (SM-2 style intervals).
 * Failed puzzles come back after 1 day; each later success doubles the interval.
 */
const DAY = 24 * 60 * 60 * 1000;

export function nextReview(success: boolean, previousIntervalDays: number | null, now = new Date()): {
  intervalDays: number;
  nextReviewAt: Date;
} {
  let intervalDays: number;
  if (!success) intervalDays = 1;
  else if (!previousIntervalDays) intervalDays = 3;
  else intervalDays = Math.min(60, Math.round(previousIntervalDays * 2.2));
  return { intervalDays, nextReviewAt: new Date(now.getTime() + intervalDays * DAY) };
}
