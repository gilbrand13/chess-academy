import { describe, expect, it } from "vitest";
import { searchRoot } from "@/lib/engine/simple";
import { BOT_LEVELS } from "@/lib/engine/levels";

describe("fallback engine", () => {
  it("finds a mate in one", () => {
    const [best] = searchRoot("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", 2, 2000);
    expect(best.uci).toBe("a1a8");
  });

  it("wins a hanging queen", () => {
    const [best] = searchRoot("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", 2, 2000);
    expect(best.uci).toBe("e4d5");
  });

  it("has 8 increasing levels", () => {
    expect(BOT_LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (let i = 1; i < 8; i++) expect(BOT_LEVELS[i].movetimeMs).toBeGreaterThanOrEqual(BOT_LEVELS[i - 1].movetimeMs);
  });
});
