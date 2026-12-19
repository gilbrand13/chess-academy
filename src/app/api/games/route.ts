import { z } from "zod";
import { Chess } from "chess.js";
import { replay, boardOutcome, START_FEN, isValidFen, resultForColor, type GameResult } from "@/lib/chess/game";
import { botLevelRating, updateRating } from "@/lib/rating/glicko2";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";
import { json, error } from "@/lib/server/http";

const Body = z.object({
  startFen: z.string().max(100).default(START_FEN),
  moves: z.array(z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/)).max(1000),
  botLevel: z.number().int().min(1).max(8),
  userColor: z.enum(["w", "b"]),
  /** Only for games that did not end on the board. */
  ending: z.enum(["board", "resign", "timeout"]),
  undoCount: z.number().int().min(0).max(1000),
  timeControl: z.string().max(20).nullable().optional(),
  startedAt: z.string().datetime(),
});

/**
 * Saves a finished game against the bot. The server replays every move with chess.js
 * and works out the result itself; the client's claim is not trusted.
 * Games with undo, or from a custom position, do not change the bot training rating.
 */
export async function POST(req: Request) {
  const user = await getUser(req.headers);
  if (!user) return error("sign in required", 401);
  if (!(await rateLimit(`games:${user.id}`, 20, 60))) return error("too many requests", 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("bad request", 400);
  const b = parsed.data;
  if (!isValidFen(b.startFen)) return error("invalid FEN", 400);

  let chess: Chess;
  let san: string[];
  try {
    const r = replay(b.startFen, b.moves);
    chess = r.chess;
    san = r.moves.map((m) => m.san);
  } catch (e) {
    return error((e as Error).message, 422);
  }

  const outcome = boardOutcome(chess);
  let result: GameResult;
  let termination: string;
  if (outcome.result !== "*") {
    result = outcome.result;
    termination = outcome.termination;
  } else if (b.ending === "resign" || b.ending === "timeout") {
    // Only the user can resign or run out of time in a bot game (the bot has no clock).
    result = b.userColor === "w" ? "0-1" : "1-0";
    termination = b.ending;
  } else {
    return error("game is not over", 422);
  }

  const rated = b.undoCount === 0 && b.startFen === START_FEN && b.moves.length >= 2;
  chess.header("Event", "Chess Academy training game", "White", b.userColor === "w" ? user.name : `Bot level ${b.botLevel}`, "Black", b.userColor === "b" ? user.name : `Bot level ${b.botLevel}`, "Result", result);
  const pgn = chess.pgn();

  const replayForFens = new Chess(b.startFen);
  const moveRows = b.moves.map((uci, i) => {
    replayForFens.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { ply: i + 1, uci, san: san[i], fenAfter: replayForFens.fen() };
  });

  const saved = await prisma.$transaction(async (tx) => {
    const game = await tx.game.create({
      data: {
        userId: user.id,
        botLevel: b.botLevel,
        userColor: b.userColor,
        startFen: b.startFen,
        result,
        termination,
        pgn,
        timeControl: b.timeControl ?? null,
        rated,
        undoCount: b.undoCount,
        startedAt: new Date(b.startedAt),
        moves: { create: moveRows },
      },
    });
    let ratingChange: { before: number; after: number } | null = null;
    if (rated) {
      const profile = await tx.profile.findUniqueOrThrow({ where: { userId: user.id } });
      const score = resultForColor(result, b.userColor)!;
      const next = updateRating(
        { rating: profile.botRating, rd: profile.botRd, vol: profile.botVol },
        botLevelRating(b.botLevel),
        score,
      );
      await tx.profile.update({
        where: { userId: user.id },
        data: { botRating: next.rating, botRd: next.rd, botVol: next.vol },
      });
      await tx.ratingEvent.create({
        data: { userId: user.id, kind: "BOT", before: profile.botRating, after: next.rating, delta: next.rating - profile.botRating, sourceId: game.id },
      });
      ratingChange = { before: profile.botRating, after: next.rating };
    }
    return { id: game.id, ratingChange };
  });

  return json({ id: saved.id, result, termination, rated, ratingChange: saved.ratingChange });
}

export async function GET(req: Request) {
  const user = await getUser(req.headers);
  if (!user) return error("sign in required", 401);
  const games = await prisma.game.findMany({
    where: { userId: user.id },
    orderBy: { endedAt: "desc" },
    take: 30,
    select: { id: true, botLevel: true, userColor: true, result: true, termination: true, rated: true, endedAt: true, pgn: true },
  });
  return json({ games });
}
