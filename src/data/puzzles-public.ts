import "server-only";
import { PUZZLES, type PuzzleDef, type PuzzleTheme } from "./puzzles";

/** What the browser may see before solving: no solution lines, no explanation. */
export interface PublicPuzzle {
  id: string;
  fen: string;
  themes: PuzzleTheme[];
  difficulty: number;
  rating: number;
  titleHe: string;
  goalHe: string;
  solverMoves: number;
}

export function toPublic(p: PuzzleDef): PublicPuzzle {
  return {
    id: p.id,
    fen: p.fen,
    themes: p.themes,
    difficulty: p.difficulty,
    rating: p.rating,
    titleHe: p.titleHe,
    goalHe: p.goalHe,
    solverMoves: Math.ceil(p.lines[0].length / 2),
  };
}

export const PUBLIC_PUZZLES: PublicPuzzle[] = PUZZLES.map(toPublic);
