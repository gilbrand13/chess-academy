import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { error } from "@/lib/server/http";

/** Exports all of the signed-in user's data as a JSON download. */
export async function GET(req: Request) {
  const user = await getUser(req.headers);
  if (!user) return error("sign in required", 401);
  const data = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      profile: true,
      subscription: true,
      games: { include: { moves: true } },
      puzzleAttempts: true,
      ratingEvents: true,
      lessonProgress: true,
    },
  });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="chess-academy-export.json"`,
    },
  });
}
