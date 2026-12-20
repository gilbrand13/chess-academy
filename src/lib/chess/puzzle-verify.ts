import { Chess } from "chess.js";
import { applyUci, isValidFen } from "./game";
import type { PuzzleDef } from "@/data/puzzles";

const MATE_N: Record<string, number> = { "mate-in-1": 1, "mate-in-2": 2, "mate-in-3": 3 };

/**
 * Rule checks that need no engine: valid FEN, every line legal, mate puzzles end in
 * checkmate after exactly N solver moves, and no solver move in a mate line allows
 * a faster mate to be missed (checked exhaustively for short mates).
 * Returns a list of problems (empty = OK).
 */
export function verifyPuzzleRules(p: PuzzleDef): string[] {
  const problems: string[] = [];
  if (!isValidFen(p.fen)) return [`invalid FEN`];
  if (p.lines.length === 0) problems.push("no solution lines");
  if (p.hintsHe.length !== 2 || !p.explanationHe.trim()) problems.push("missing hints or explanation");
  const mateTheme = p.themes.find((t) => t in MATE_N);

  for (const line of p.lines) {
    if (line.length % 2 !== 1) problems.push(`line ${line.join(" ")} must end with a solver move`);
    const chess = new Chess(p.fen);
    for (const [i, m] of line.entries()) {
      if (!applyUci(chess, m)) {
        problems.push(`illegal move ${m} at ply ${i + 1} in line ${line.join(" ")}`);
        break;
      }
    }
    if (mateTheme) {
      const n = MATE_N[mateTheme];
      if (!chess.isCheckmate()) problems.push(`line ${line.join(" ")} does not end in checkmate`);
      if (Math.ceil(line.length / 2) !== n) problems.push(`line ${line.join(" ")} is not mate in ${n}`);
    }
  }

  if (mateTheme) {
    const n = MATE_N[mateTheme];
    const chess = new Chess(p.fen);
    // There must be no shorter forced mate than advertised.
    for (let k = 1; k < n; k++) {
      if (forcedMateIn(chess, k)) problems.push(`position has a faster mate in ${k}`);
    }
    // Exhaustive proof of the mate itself only for short mates (mate in 3 is proven by the engine check).
    if (n <= 2 && !forcedMateIn(chess, n)) problems.push(`no forced mate in ${n} found by exhaustive search`);
  }
  return problems;
}

/** Exhaustive search: can the side to move force mate in exactly <= n moves? */
export function forcedMateIn(chess: Chess, n: number): boolean {
  if (n <= 0) return false;
  for (const m of chess.moves({ verbose: true })) {
    chess.move(m);
    let ok: boolean;
    if (chess.isCheckmate()) ok = true;
    else if (n === 1 || chess.isGameOver()) ok = false;
    else {
      ok = true;
      for (const r of chess.moves({ verbose: true })) {
        chess.move(r);
        const mates = forcedMateIn(chess, n - 1);
        chess.undo();
        if (!mates) {
          ok = false;
          break;
        }
      }
    }
    chess.undo();
    if (ok) return true;
  }
  return false;
}
