/**
 * Small fallback engine (alpha-beta + quiescence, material and piece-square tables).
 * Used when Stockfish cannot load (old or weak devices). Original code, MIT like the app.
 */
import { Chess, type Move } from "chess.js";

const VALUE: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Piece-square tables from White's point of view, a8..h1 (index 0 = a8).
const PST: Record<string, number[]> = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

const MATE = 100000;

/** Static evaluation from the side to move's point of view. */
export function evaluate(chess: Chess): number {
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (!sq) continue;
      const idx = sq.color === "w" ? r * 8 + f : (7 - r) * 8 + f;
      const v = VALUE[sq.type] + PST[sq.type][idx];
      score += sq.color === "w" ? v : -v;
    }
  }
  return chess.turn() === "w" ? score : -score;
}

function orderMoves(moves: Move[]): Move[] {
  const key = (m: Move) =>
    (m.captured ? 10 * VALUE[m.captured] - VALUE[m.piece] : 0) + (m.promotion ? 800 : 0) + (m.san.includes("+") ? 50 : 0);
  return moves.sort((a, b) => key(b) - key(a));
}

interface SearchState {
  nodes: number;
  deadline: number;
  aborted: boolean;
}

function quiesce(chess: Chess, alpha: number, beta: number, st: SearchState, depth = 0): number {
  st.nodes++;
  const stand = evaluate(chess);
  if (stand >= beta) return beta;
  if (alpha < stand) alpha = stand;
  if (depth > 4) return alpha;
  const caps = orderMoves(chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
  for (const m of caps) {
    chess.move(m);
    const s = -quiesce(chess, -beta, -alpha, st, depth + 1);
    chess.undo();
    if (s >= beta) return beta;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number, ply: number, st: SearchState): number {
  if ((st.nodes & 1023) === 0 && Date.now() > st.deadline) st.aborted = true;
  if (st.aborted) return 0;
  st.nodes++;
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return chess.inCheck() ? -MATE + ply : 0;
  if (chess.isDraw()) return 0;
  if (depth === 0) return quiesce(chess, alpha, beta, st);
  for (const m of orderMoves(moves)) {
    chess.move(m);
    const s = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, st);
    chess.undo();
    if (s >= beta) return beta;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

export interface ScoredMove {
  uci: string;
  score: number;
}

/** Scores every root move with iterative deepening up to `maxDepth` within `timeMs`. */
export function searchRoot(fen: string, maxDepth: number, timeMs: number): ScoredMove[] {
  const chess = new Chess(fen);
  const st: SearchState = { nodes: 0, deadline: Date.now() + timeMs, aborted: false };
  let rootMoves = orderMoves(chess.moves({ verbose: true }));
  let result: ScoredMove[] = rootMoves.map((m) => ({ uci: m.from + m.to + (m.promotion ?? ""), score: 0 }));
  for (let d = 1; d <= maxDepth; d++) {
    const scored: ScoredMove[] = [];
    for (const m of rootMoves) {
      chess.move(m);
      const s = -negamax(chess, d - 1, -MATE - 1, MATE + 1, 1, st);
      chess.undo();
      if (st.aborted) break;
      scored.push({ uci: m.from + m.to + (m.promotion ?? ""), score: s });
    }
    if (st.aborted) break;
    scored.sort((a, b) => b.score - a.score);
    result = scored;
    rootMoves = scored.map((s) => rootMoves.find((m) => m.from + m.to + (m.promotion ?? "") === s.uci)!);
  }
  return result;
}
