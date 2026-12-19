import "server-only";
import type { PuzzleDef } from "@/data/puzzles";
import { updateRating, puzzleOpponent } from "@/lib/rating/glicko2";
import { nextReview } from "@/lib/rating/srs";
import { prisma } from "./db";

/**
 * Records a finished puzzle attempt for a signed-in user. Only the first attempt
 * at a puzzle changes the puzzle training rating; later attempts are practice
 * (spaced repetition still updates).
 */
export async function recordPuzzleAttempt(
  userId: string,
  puzzle: PuzzleDef,
  attempt: { moves: string[]; success: boolean; hintsUsed: number; durationMs?: number },
) {
  return prisma.$transaction(async (tx) => {
    const previous = await tx.puzzleAttempt.findFirst({
      where: { userId, puzzleId: puzzle.id },
      orderBy: { createdAt: "desc" },
    });
    const review = nextReview(attempt.success, previous?.intervalDays ?? null);
    const rated = !previous;
    // Using hints counts as a failure for rating purposes.
    const score = attempt.success && attempt.hintsUsed === 0 ? 1 : 0;
    let ratingChange: { before: number; after: number } | null = null;

    if (rated) {
      const profile = await tx.profile.findUniqueOrThrow({ where: { userId } });
      const next = updateRating(
        { rating: profile.puzzleRating, rd: profile.puzzleRd, vol: profile.puzzleVol },
        puzzleOpponent(puzzle.rating),
        score,
      );
      await tx.profile.update({
        where: { userId },
        data: { puzzleRating: next.rating, puzzleRd: next.rd, puzzleVol: next.vol },
      });
      await tx.ratingEvent.create({
        data: {
          userId,
          kind: "PUZZLE",
          before: profile.puzzleRating,
          after: next.rating,
          delta: next.rating - profile.puzzleRating,
          sourceId: puzzle.id,
        },
      });
      ratingChange = { before: profile.puzzleRating, after: next.rating };
    }
    await tx.puzzleAttempt.create({
      data: {
        userId,
        puzzleId: puzzle.id,
        moves: attempt.moves,
        success: attempt.success,
        hintsUsed: attempt.hintsUsed,
        durationMs: attempt.durationMs,
        rated,
        intervalDays: review.intervalDays,
        nextReviewAt: review.nextReviewAt,
      },
    });
    return { rated, ratingChange };
  });
}
