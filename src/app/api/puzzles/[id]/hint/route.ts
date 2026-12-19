import { z } from "zod";
import { getPuzzle } from "@/data/puzzles";
import { puzzleHint } from "@/lib/chess/puzzle-check";
import { json, error } from "@/lib/server/http";

const Body = z.object({
  history: z.array(z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/)).max(20),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

/** Progressive hints: 1 and 2 are text, 3 highlights the piece to move. */
export async function POST(req: Request, ctx: RouteContext<"/api/puzzles/[id]/hint">) {
  const { id } = await ctx.params;
  const puzzle = getPuzzle(id);
  if (!puzzle) return error("puzzle not found", 404);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("bad request", 400);
  const hint = puzzleHint(puzzle, parsed.data.history, parsed.data.level);
  if (!hint) return error("no hint", 422);
  return json(hint);
}
