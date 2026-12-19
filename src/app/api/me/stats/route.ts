import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { json, error } from "@/lib/server/http";

/** Ratings, rating history, puzzle success rates and training streak for the signed-in user. */
export async function GET(req: Request) {
  const user = await getUser(req.headers);
  if (!user) return error("sign in required", 401);
  const [profile, events, attempts, games] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.ratingEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, take: 500 }),
    prisma.puzzleAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { puzzleId: true, success: true, createdAt: true, nextReviewAt: true },
    }),
    prisma.game.findMany({ where: { userId: user.id }, select: { result: true, userColor: true, endedAt: true } }),
  ]);
  return json({
    user: { name: user.name, email: user.email },
    ratings: {
      puzzle: profile ? { rating: profile.puzzleRating, rd: profile.puzzleRd } : null,
      bot: profile ? { rating: profile.botRating, rd: profile.botRd } : null,
    },
    events: events.map((e) => ({ kind: e.kind, after: e.after, delta: e.delta, at: e.createdAt })),
    attempts,
    games: games.map((g) => ({ result: g.result, userColor: g.userColor, at: g.endedAt })),
  });
}
