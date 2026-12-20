import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { applyUci, boardOutcome, replay, loadPgnSafe, START_FEN, resultForColor, parseUci } from "@/lib/chess/game";

describe("chess rules", () => {
  it("detects checkmate (fool's mate) and the winner", () => {
    const { chess } = replay(START_FEN, ["f2f3", "e7e5", "g2g4", "d8h4"]);
    expect(chess.isCheckmate()).toBe(true);
    expect(boardOutcome(chess)).toEqual({ result: "0-1", termination: "checkmate" });
  });

  it("detects stalemate as a draw", () => {
    const chess = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(chess.isStalemate()).toBe(true);
    expect(boardOutcome(chess)).toEqual({ result: "1/2-1/2", termination: "stalemate" });
  });

  it("rejects illegal moves without throwing", () => {
    const chess = new Chess();
    expect(applyUci(chess, "e2e5")).toBeNull();
    expect(applyUci(chess, "zz99")).toBeNull();
    expect(chess.fen()).toBe(START_FEN);
    expect(() => replay(START_FEN, ["e2e4", "e7e5", "e1e3"])).toThrow(/illegal move at ply 3/);
  });

  it("rejects moving into check and leaving the king in check", () => {
    const chess = new Chess("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1");
    expect(applyUci(chess, "e1d2")).toBeNull(); // d2 is attacked by the rook on e2
    expect(applyUci(chess, "e1e2")).not.toBeNull(); // capturing the unprotected rook is fine
  });

  it("supports castling both sides, and forbids castling through check", () => {
    const fen = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
    const k = new Chess(fen);
    expect(applyUci(k, "e1g1")?.san).toBe("O-O");
    expect(k.get("f1")?.type).toBe("r");
    const q = new Chess(fen);
    expect(applyUci(q, "e1c1")?.san).toBe("O-O-O");
    expect(q.get("d1")?.type).toBe("r");
    // A black rook on f8 attacks f1: white may not castle king-side.
    const through = new Chess("r3kr2/8/8/8/8/8/8/R3K2R w KQq - 0 1");
    expect(applyUci(through, "e1g1")).toBeNull();
  });

  it("supports en passant only right after the double step", () => {
    const { chess } = replay(START_FEN, ["e2e4", "a7a6", "e4e5", "d7d5"]);
    const ep = applyUci(chess, "e5d6");
    expect(ep?.flags).toContain("e");
    expect(chess.get("d5")).toBeFalsy();
    const late = replay(START_FEN, ["e2e4", "d7d5", "e4e5", "a7a6", "a2a3", "f7f5", "h2h3", "h7h6"]).chess;
    expect(applyUci(late, "e5f6")).toBeNull();
  });

  it("supports promotion to every piece, including under-promotion", () => {
    for (const p of ["q", "r", "b", "n"]) {
      const chess = new Chess("8/4P3/8/8/8/8/k7/4K3 w - - 0 1");
      const m = applyUci(chess, `e7e8${p}`);
      expect(m?.promotion).toBe(p);
      expect(chess.get("e8")?.type).toBe(p);
    }
    expect(parseUci("e7e8x")).toBeNull();
  });

  it("detects insufficient material and threefold repetition", () => {
    expect(boardOutcome(new Chess("8/8/8/4k3/8/8/8/4K3 w - - 0 1")).termination).toBe("insufficient");
    const { chess } = replay(START_FEN, ["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"]);
    expect(boardOutcome(chess).termination).toBe("threefold");
  });

  it("restores a game from PGN (export, import, same position)", () => {
    const { chess } = replay(START_FEN, ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "e1g1"]);
    const restored = loadPgnSafe(chess.pgn());
    expect(restored?.fen()).toBe(chess.fen());
    expect(restored?.history()).toEqual(chess.history());
    expect(loadPgnSafe("1. e4 e5 2. Ke3??")).toBeNull();
  });

  it("scores results for each color", () => {
    expect(resultForColor("1-0", "w")).toBe(1);
    expect(resultForColor("1-0", "b")).toBe(0);
    expect(resultForColor("1/2-1/2", "b")).toBe(0.5);
    expect(resultForColor("*", "w")).toBeNull();
  });
});
