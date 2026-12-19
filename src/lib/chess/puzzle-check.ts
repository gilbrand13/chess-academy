import { Chess } from "chess.js";
import { applyUci } from "./game";
import type { PuzzleDef } from "@/data/puzzles";

export type PuzzleStepResult =
  /** The move was right; `reply` is the opponent's answer (already part of the line). */
  | { status: "continue"; reply: string; replySan: string }
  /** The move completed the puzzle. */
  | { status: "solved" }
  /** A legal move, but not a solution. `expected` is one correct move (for the explanation). */
  | { status: "wrong"; expected: string }
  /** Not a legal move or bad input. */
  | { status: "invalid" };

/**
 * Check the solver's move. `history` is every move played so far in the puzzle
 * (solver and opponent, UCI), `move` is the new solver move.
 * This is the single source of truth for puzzle solving, used by the server API.
 */
export function checkPuzzleMove(puzzle: PuzzleDef, history: string[], move: string): PuzzleStepResult {
  if (history.length % 2 !== 0) return { status: "invalid" };
  const chess = new Chess(puzzle.fen);
  for (const m of history) {
    if (!applyUci(chess, m)) return { status: "invalid" };
  }
  // Lines that still match what has been played.
  const candidates = puzzle.lines.filter((line) => history.every((m, i) => line[i] === m));
  if (candidates.length === 0) return { status: "invalid" };

  const played = applyUci(chess, move);
  if (!played) return { status: "invalid" };
  const ply = history.length;
  const normalized = `${played.from}${played.to}${played.promotion ?? ""}`;

  const isLastSolverTurn = (line: string[]) => ply >= line.length - 1;

  // Any checkmate on the solver's final turn is accepted when allowed.
  if (puzzle.anyMateWins && chess.isCheckmate() && candidates.some(isLastSolverTurn)) {
    return { status: "solved" };
  }
  const matching = candidates.filter((line) => line[ply] === normalized);
  if (matching.length === 0) {
    return { status: "wrong", expected: candidates[0][ply] };
  }
  const line = matching[0];
  if (ply + 1 >= line.length) return { status: "solved" };
  const reply = line[ply + 1];
  const replyMove = applyUci(chess, reply);
  if (!replyMove) return { status: "invalid" };
  if (ply + 2 >= line.length) return { status: "solved" };
  return { status: "continue", reply, replySan: replyMove.san };
}

/** Hint for the current step: level 1 = idea text, 2 = stronger text, 3 = the piece's square. */
export function puzzleHint(
  puzzle: PuzzleDef,
  history: string[],
  level: 1 | 2 | 3,
): { text?: string; square?: string } | null {
  const candidates = puzzle.lines.filter((line) => history.every((m, i) => line[i] === m));
  if (candidates.length === 0 || history.length % 2 !== 0) return null;
  const next = candidates[0][history.length];
  if (!next) return null;
  if (level === 1) return { text: puzzle.hintsHe[0] };
  if (level === 2) return { text: puzzle.hintsHe[1] };
  return { square: next.slice(0, 2) };
}

/** Number of solver moves in the main line. */
export function solverMoveCount(puzzle: PuzzleDef): number {
  return Math.ceil(puzzle.lines[0].length / 2);
}
