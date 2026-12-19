import { describe, expect, it } from "vitest";
import { PUZZLES, getPuzzle } from "@/data/puzzles";
import { checkPuzzleMove, puzzleHint } from "@/lib/chess/puzzle-check";
import { verifyPuzzleRules } from "@/lib/chess/puzzle-verify";

describe("puzzle set", () => {
  it("has 20 puzzles with unique ids", () => {
    expect(PUZZLES).toHaveLength(20);
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(20);
  });

  it.each(PUZZLES.map((p) => [p.id, p] as const))("%s passes rule verification", (_id, p) => {
    expect(verifyPuzzleRules(p)).toEqual([]);
  });

  it("covers the themes from the spec", () => {
    const themes = new Set(PUZZLES.flatMap((p) => p.themes));
    for (const t of ["mate-in-1", "mate-in-2", "mate-in-3", "fork", "pin", "skewer", "double-attack", "endgame", "defense", "opening"]) {
      expect(themes).toContain(t);
    }
  });
});

describe("solving a multi-move puzzle", () => {
  const p = getPuzzle("p09-smothered-3")!;

  it("accepts the full line move by move, with the opponent's replies", () => {
    const r1 = checkPuzzleMove(p, [], "f7h6");
    expect(r1).toEqual({ status: "continue", reply: "g8h8", replySan: "Kh8" });
    const r2 = checkPuzzleMove(p, ["f7h6", "g8h8"], "c4g8");
    expect(r2.status).toBe("continue");
    if (r2.status !== "continue") return;
    const r3 = checkPuzzleMove(p, ["f7h6", "g8h8", "c4g8", r2.reply], "h6f7");
    expect(r3).toEqual({ status: "solved" });
  });

  it("rejects a legal but wrong move and reveals the right one", () => {
    expect(checkPuzzleMove(p, [], "c4c5")).toEqual({ status: "wrong", expected: "f7h6" });
  });

  it("rejects illegal moves and tampered histories", () => {
    expect(checkPuzzleMove(p, [], "a1a8").status).toBe("invalid");
    expect(checkPuzzleMove(p, ["c4c5", "a8a7"], "f7h6").status).toBe("invalid");
    expect(checkPuzzleMove(p, ["f7h6"], "g8h8").status).toBe("invalid");
  });

  it("gives progressive hints", () => {
    expect(puzzleHint(p, [], 1)?.text).toBeTruthy();
    expect(puzzleHint(p, [], 2)?.text).toBeTruthy();
    expect(puzzleHint(p, [], 3)).toEqual({ square: "f7" });
  });
});

describe("alternative solutions", () => {
  it("accepts either rook in the two-rook mate and follows the matching line", () => {
    const p = getPuzzle("p08-two-rooks")!;
    const a = checkPuzzleMove(p, [], "b1b7");
    expect(a.status).toBe("continue");
    expect(checkPuzzleMove(p, ["b1b7", "h8g8"], "a2a8")).toEqual({ status: "solved" });
    expect(checkPuzzleMove(p, ["a2a7", "h8g8"], "b1b8")).toEqual({ status: "solved" });
  });

  it("accepts any of the listed defenses", () => {
    const p = getPuzzle("p17-defend-f7")!;
    for (const m of ["g7g6", "d8e7", "d8f6", "g8h6"]) expect(checkPuzzleMove(p, [], m)).toEqual({ status: "solved" });
    expect(checkPuzzleMove(p, [], "g8f6").status).toBe("wrong");
  });

  it("accepts under-promotion only to a knight", () => {
    const p = getPuzzle("p20-underpromotion")!;
    expect(checkPuzzleMove(p, [], "e7e8n").status).toBe("continue");
    expect(checkPuzzleMove(p, [], "e7e8q").status).toBe("wrong");
  });
});
