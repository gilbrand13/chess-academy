import { z } from "zod";
import { getPuzzle } from "@/data/puzzles";
import { checkPuzzleMove } from "@/lib/chess/puzzle-check";
import { getUser } from "@/lib/server/auth";
import { recordPuzzleAttempt } from "@/lib/server/puzzle-service";
import { rateLimit, clientIp } from "@/lib/server/rate-limit";
import { json, error } from "@/lib/server/http";

const uci = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
const Body = z.object({
  history: z.array(uci).max(20),
  move: uci,
  hintsUsed: z.number().int().min(0).max(20).default(0),
  durationMs: z.number().int().min(0).max(24 * 3600 * 1000).optional(),
});

/** Checks one solver move on the server. The solution is revealed only once the attempt is over. */
export async function POST(req: Request, ctx: RouteContext<"/api/puzzles/[id]/move">) {
  const { id } = await ctx.params;
  const puzzle = getPuzzle(id);
  if (!puzzle) return error("puzzle not found", 404);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("bad request", 400);

  const user = await getUser(req.headers);
  const key = user ? `puzzle:${user.id}` : `puzzle-ip:${clientIp(req.headers)}`;
  if (!(await rateLimit(key, 60, 60))) return error("too many requests", 429);

  const { history, move, hintsUsed, durationMs } = parsed.data;
  const result = checkPuzzleMove(puzzle, history, move);
  if (result.status === "invalid") return error("illegal move", 422);
  if (result.status === "continue") return json(result);

  const success = result.status === "solved";
  let recorded: Awaited<ReturnType<typeof recordPuzzleAttempt>> | null = null;
  if (user) {
    recorded = await recordPuzzleAttempt(user.id, puzzle, {
      moves: [...history, move],
      success,
      hintsUsed,
      durationMs,
    });
  }
  return json({
    ...result,
    explanation: puzzle.explanationHe,
    solution: puzzle.lines[0],
    rated: recorded?.rated ?? false,
    ratingChange: recorded?.ratingChange ?? null,
  });
}
