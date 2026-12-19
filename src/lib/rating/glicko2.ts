/**
 * Glicko-2 (Mark Glickman, http://www.glicko.net/glicko/glicko2.pdf), one game per update.
 * Used only for the internal training ratings. These are NOT Elo, FIDE, Chess.com or Lichess ratings.
 */
export interface Rating {
  rating: number;
  rd: number;
  vol: number;
}

// Starting deviation 250 (Glicko suggests 350) and a cap per game keep early swings
// reasonable for a training rating. Both are product choices, not part of Glicko-2.
export const DEFAULT_RATING: Rating = { rating: 1200, rd: 250, vol: 0.06 };
export const MAX_DELTA = 150;
const SCALE = 173.7178;
const TAU = 0.5;

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const E = (mu: number, muj: number, phij: number) => 1 / (1 + Math.exp(-g(phij) * (mu - muj)));

/**
 * @param player current rating
 * @param opponent opponent rating (a puzzle or a bot level), with its own RD
 * @param score 1 win, 0.5 draw, 0 loss
 */
export function updateRating(player: Rating, opponent: { rating: number; rd: number }, score: number): Rating {
  const mu = (player.rating - 1500) / SCALE;
  const phi = player.rd / SCALE;
  const muj = (opponent.rating - 1500) / SCALE;
  const phij = opponent.rd / SCALE;

  const e = E(mu, muj, phij);
  const gj = g(phij);
  const v = 1 / (gj * gj * e * (1 - e));
  const delta = v * gj * (score - e);

  // Volatility (Illinois algorithm, step 5 of the paper).
  const a = Math.log(player.vol * player.vol);
  const f = (x: number) => {
    const ex = Math.exp(x);
    return (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (TAU * TAU);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > 1e-6; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);

  const phiStar = Math.sqrt(phi * phi + vol * vol);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * gj * (score - e);

  const raw = muNew * SCALE + 1500;
  const capped = Math.max(player.rating - MAX_DELTA, Math.min(player.rating + MAX_DELTA, raw));
  return {
    rating: Math.round(capped * 10) / 10,
    rd: Math.max(30, Math.min(350, Math.round(phiNew * SCALE * 10) / 10)),
    vol,
  };
}

/** Bot level "opponent rating" for the training rating. A starting guess, to be calibrated. */
export function botLevelRating(level: number): { rating: number; rd: number } {
  return { rating: 400 + 200 * level, rd: 100 };
}

export function puzzleOpponent(puzzleRating: number): { rating: number; rd: number } {
  return { rating: puzzleRating, rd: 80 };
}
