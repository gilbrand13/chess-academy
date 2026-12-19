/**
 * Verifies all puzzles:
 *  1. Rule checks (chess.js): legal FEN and lines, mate-in-N is exact (exhaustive search).
 *  2. Engine checks (Stockfish 19 WASM in Node, depth from argv, default 20):
 *     at every solver turn, each accepted move must be as good as the best move
 *     (within 30 cp, or a mate), and every non-accepted move must be at least
 *     MARGIN cp worse than the worst accepted move. This keeps solutions unique.
 * Usage: npm run verify:puzzles [-- depth]
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { Chess } from "chess.js";
import { PUZZLES, type PuzzleDef } from "../src/data/puzzles";
import { verifyPuzzleRules } from "../src/lib/chess/puzzle-verify";
import { applyUci } from "../src/lib/chess/game";

const DEPTH = Number(process.argv[2] ?? 20);
const MARGIN = 150;
const SF = path.join(process.cwd(), "node_modules/stockfish/bin/stockfish-19-lite-single.js");

type Score = { move: string; cp: number };

/** Score of every legal move (side to move's view). Mate = +/-(100000 - plies). */
function scoreAllMoves(fen: string, multipv: number): Promise<Score[]> {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [SF]);
    let buf = "";
    const best = new Map<number, Score>();
    p.on("error", reject);
    p.stdout.on("data", (d) => {
      buf += d.toString();
      const parts = buf.split("\n");
      buf = parts.pop()!;
      for (const l of parts) {
        const m = l.match(/ depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
        if (m && Number(m[1]) === DEPTH) {
          const v = Number(m[4]);
          const cp = m[3] === "cp" ? v : v > 0 ? 100000 - v : -100000 - v;
          best.set(Number(m[2]), { move: m[5], cp });
        }
        if (l.startsWith("bestmove")) {
          p.stdin.write("quit\n");
          resolve([...best.values()]);
        }
      }
    });
    p.stdin.write(`uci\nsetoption name MultiPV value ${multipv}\nisready\nposition fen ${fen}\ngo depth ${DEPTH}\n`);
  });
}

async function engineCheck(p: PuzzleDef): Promise<string[]> {
  const problems: string[] = [];
  // Walk every solver turn of every line.
  const visited = new Set<string>();
  for (const line of p.lines) {
    const chess = new Chess(p.fen);
    for (let ply = 0; ply < line.length; ply += 2) {
      const fen = chess.fen();
      const key = `${fen}`;
      if (!visited.has(key)) {
        visited.add(key);
        const accepted = new Set(
          p.lines.filter((l) => l.slice(0, ply).join() === line.slice(0, ply).join()).map((l) => l[ply]),
        );
        const legalCount = chess.moves().length;
        const scores = await scoreAllMoves(fen, Math.min(legalCount, accepted.size + 4));
        const isFinal = ply === line.length - 1;
        const acc = scores.filter((s) => accepted.has(s.move) || (isFinal && p.anyMateWins && s.cp > 99000));
        const rest = scores.filter((s) => !acc.includes(s));
        const best = scores[0];
        for (const a of accepted) {
          const s = scores.find((x) => x.move === a);
          if (!s) problems.push(`ply ${ply + 1}: accepted move ${a} not in engine's top moves`);
          else if (s.cp < best.cp - (p.engineTolerance?.nearBestCp ?? 30) && !(s.cp > 99000)) problems.push(`ply ${ply + 1}: ${a} (${s.cp}) worse than best ${best.move} (${best.cp})`);
        }
        const worstAccepted = Math.min(...acc.map((s) => s.cp));
        const bestOther = rest.length ? Math.max(...rest.map((s) => s.cp)) : -Infinity;
        const mateTheme = p.themes.some((t) => t.startsWith("mate-in"));
        const solverMovesLeft = Math.ceil((line.length - ply) / 2);
        if (mateTheme) {
          // Any other move must not mate as fast as the puzzle asks.
          const fast = rest.filter((s) => s.cp >= 100000 - solverMovesLeft);
          if (fast.length) problems.push(`ply ${ply + 1}: ${fast[0].move} also mates in ${solverMovesLeft}`);
        } else if (rest.length && worstAccepted - bestOther < (p.engineTolerance?.marginCp ?? MARGIN)) {
          problems.push(`ply ${ply + 1}: not unique, ${rest[0].move} (${bestOther}) is close to accepted (${worstAccepted})`);
        }
        console.log(
          `  ply ${ply + 1}: accepted ${[...accepted].join("/")} best=${best.move}(${best.cp}) next-other=${rest[0]?.move ?? "-"}(${rest.length ? bestOther : "-"})`,
        );
      }
      applyUci(chess, line[ply]);
      if (ply + 1 < line.length) applyUci(chess, line[ply + 1]);
    }
  }
  return problems;
}

async function main() {
  let failed = 0;
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
  for (const p of PUZZLES.filter((x) => !only || only.includes(x.id))) {
    console.log(`${p.id}`);
    const problems = [...verifyPuzzleRules(p)];
    if (!process.argv.includes("--rules-only")) problems.push(...(await engineCheck(p)));
    if (problems.length) {
      failed++;
      for (const pr of problems) console.log(`  FAIL ${pr}`);
    } else console.log("  OK");
  }
  console.log(failed ? `${failed} puzzle(s) failed` : `All checked puzzles verified (depth ${DEPTH}).`);
  process.exit(failed ? 1 : 0);
}

main();
