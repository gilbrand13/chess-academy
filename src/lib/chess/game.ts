import { Chess, validateFen, type Move, type Square } from "chess.js";

export type Color = "w" | "b";
export type GameResult = "1-0" | "0-1" | "1/2-1/2" | "*";
export type Termination =
  | "checkmate"
  | "stalemate"
  | "insufficient"
  | "threefold"
  | "fifty-moves"
  | "resign"
  | "timeout"
  | "ongoing";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** Parse a UCI move ("e2e4", "e7e8q") into chess.js move input. */
export function parseUci(uci: string): { from: Square; to: Square; promotion?: string } | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci.length === 5 ? uci[4] : undefined,
  };
}

export function moveToUci(m: Pick<Move, "from" | "to" | "promotion">): string {
  return `${m.from}${m.to}${m.promotion ?? ""}`;
}

/** Apply a UCI move. Returns the move, or null if it is illegal (never throws). */
export function applyUci(chess: Chess, uci: string): Move | null {
  const parsed = parseUci(uci);
  if (!parsed) return null;
  try {
    return chess.move(parsed);
  } catch {
    return null;
  }
}

export function isValidFen(fen: string): boolean {
  return validateFen(fen).ok;
}

/**
 * Replay a game from a start FEN and a list of UCI moves.
 * Throws if any move is illegal. Used on the server to re-validate games.
 */
export function replay(startFen: string, uciMoves: string[]): { chess: Chess; moves: Move[] } {
  if (!isValidFen(startFen)) throw new Error("invalid FEN");
  const chess = new Chess(startFen);
  const moves: Move[] = [];
  uciMoves.forEach((uci, i) => {
    const m = applyUci(chess, uci);
    if (!m) throw new Error(`illegal move at ply ${i + 1}: ${uci}`);
    moves.push(m);
  });
  return { chess, moves };
}

/** Result and termination derived purely from the board (no resign/timeout). */
export function boardOutcome(chess: Chess): { result: GameResult; termination: Termination } {
  if (chess.isCheckmate()) {
    return { result: chess.turn() === "w" ? "0-1" : "1-0", termination: "checkmate" };
  }
  if (chess.isStalemate()) return { result: "1/2-1/2", termination: "stalemate" };
  if (chess.isInsufficientMaterial()) return { result: "1/2-1/2", termination: "insufficient" };
  if (chess.isThreefoldRepetition()) return { result: "1/2-1/2", termination: "threefold" };
  if (chess.isDrawByFiftyMoves()) return { result: "1/2-1/2", termination: "fifty-moves" };
  return { result: "*", termination: "ongoing" };
}

export function legalTargets(chess: Chess, from: Square): Square[] {
  return chess.moves({ square: from, verbose: true }).map((m) => m.to);
}

export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  return chess
    .moves({ square: from, verbose: true })
    .some((m) => m.to === to && m.promotion !== undefined);
}

/** Load a PGN; returns null if it is not valid. */
export function loadPgnSafe(pgn: string): Chess | null {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
    return chess;
  } catch {
    return null;
  }
}

export function resultForColor(result: GameResult, color: Color): 1 | 0.5 | 0 | null {
  if (result === "1/2-1/2") return 0.5;
  if (result === "1-0") return color === "w" ? 1 : 0;
  if (result === "0-1") return color === "b" ? 1 : 0;
  return null;
}

export const TERMINATION_HE: Record<Termination, string> = {
  checkmate: "מט",
  stalemate: "פט (תיקו)",
  insufficient: "חומר לא מספיק (תיקו)",
  threefold: "חזרה משולשת (תיקו)",
  "fifty-moves": "חוק 50 המסעים (תיקו)",
  resign: "כניעה",
  timeout: "נגמר הזמן",
  ongoing: "המשחק נמשך",
};

export { Chess };
export type { Move, Square };
