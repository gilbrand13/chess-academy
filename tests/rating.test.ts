import { describe, expect, it } from "vitest";
import { DEFAULT_RATING, MAX_DELTA, updateRating, botLevelRating } from "@/lib/rating/glicko2";
import { nextReview } from "@/lib/rating/srs";

describe("Glicko-2 training rating", () => {
  it("matches the worked example from Glickman's paper (single game, approx.)", () => {
    // Paper: player 1500/200/0.06 beats a 1400/30 opponent.
    const r = updateRating({ rating: 1500, rd: 200, vol: 0.06 }, { rating: 1400, rd: 30 }, 1);
    expect(r.rating).toBeGreaterThan(1550);
    expect(r.rating).toBeLessThan(1580);
    expect(r.rd).toBeLessThan(200);
  });

  it("caps a single change at MAX_DELTA", () => {
    const r = updateRating({ rating: 1200, rd: 350, vol: 0.06 }, { rating: 600, rd: 80 }, 0);
    expect(1200 - r.rating).toBeLessThanOrEqual(MAX_DELTA);
  });

  it("goes up on a win, down on a loss, and is symmetric-ish for equal opponents", () => {
    const win = updateRating(DEFAULT_RATING, { rating: 1200, rd: 80 }, 1);
    const loss = updateRating(DEFAULT_RATING, { rating: 1200, rd: 80 }, 0);
    expect(win.rating).toBeGreaterThan(1200);
    expect(loss.rating).toBeLessThan(1200);
    expect(Math.abs(win.rating - 1200 - (1200 - loss.rating))).toBeLessThan(1);
  });

  it("gives bot levels increasing opponent ratings", () => {
    expect(botLevelRating(1).rating).toBeLessThan(botLevelRating(8).rating);
  });
});

describe("spaced repetition", () => {
  it("brings failures back in a day and spaces successes out", () => {
    expect(nextReview(false, 10).intervalDays).toBe(1);
    expect(nextReview(true, null).intervalDays).toBe(3);
    expect(nextReview(true, 3).intervalDays).toBeGreaterThan(3);
    expect(nextReview(true, 50).intervalDays).toBeLessThanOrEqual(60);
  });
});
