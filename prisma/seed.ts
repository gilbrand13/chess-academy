import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { PUZZLES } from "../src/data/puzzles";
import { verifyPuzzleRules } from "../src/lib/chess/puzzle-verify";

// Seeds the 20 original puzzles. Idempotent: safe to run on every deploy.
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  for (const p of PUZZLES) {
    const problems = verifyPuzzleRules(p);
    if (problems.length) throw new Error(`Puzzle ${p.id} failed rule checks: ${problems.join("; ")}`);
    const data = {
      fen: p.fen,
      lines: p.lines,
      anyMateWins: p.anyMateWins,
      themes: p.themes,
      difficulty: p.difficulty,
      rating: p.rating,
      titleHe: p.titleHe,
      goalHe: p.goalHe,
      hintsHe: p.hintsHe,
      explanationHe: p.explanationHe,
      source: p.source,
      license: p.license,
      verifiedAt: new Date("2026-12-19T00:00:00Z"),
      verifiedBy: "chess.js rules + Stockfish 19 depth 20 (scripts/verify-puzzles.ts)",
    };
    await prisma.puzzle.upsert({ where: { id: p.id }, create: { id: p.id, ...data }, update: data });
  }
  console.log(`Seeded ${PUZZLES.length} puzzles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
