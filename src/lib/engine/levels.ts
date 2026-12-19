/**
 * Bot levels 1-8. Labelled "level", never Elo: the strength of each level has not been
 * measured. All values are a starting point, to be calibrated with bot-vs-bot games.
 */
export interface BotLevel {
  level: number;
  /** Stockfish "Skill Level" (0-20). */
  skill: number;
  movetimeMs: number;
  depth: number;
  /** Chance of playing a deliberately weaker move. */
  errorRate: number;
  /** How the weaker move is chosen: any legal move, or one of the top 3. */
  errorKind: "random" | "top3" | "none";
  /** Settings for the simple fallback engine. */
  fallbackDepth: number;
  labelHe: string;
}

export const BOT_LEVELS: BotLevel[] = [
  { level: 1, skill: 0, movetimeMs: 50, depth: 1, errorRate: 0.3, errorKind: "random", fallbackDepth: 1, labelHe: "מתחיל מוחלט" },
  { level: 2, skill: 2, movetimeMs: 100, depth: 2, errorRate: 0.2, errorKind: "top3", fallbackDepth: 1, labelHe: "מתחיל" },
  { level: 3, skill: 4, movetimeMs: 150, depth: 3, errorRate: 0, errorKind: "none", fallbackDepth: 2, labelHe: "מתקדם מתחיל" },
  { level: 4, skill: 6, movetimeMs: 250, depth: 5, errorRate: 0, errorKind: "none", fallbackDepth: 2, labelHe: "שחקן חובב" },
  { level: 5, skill: 9, movetimeMs: 400, depth: 7, errorRate: 0, errorKind: "none", fallbackDepth: 3, labelHe: "שחקן מועדון" },
  { level: 6, skill: 12, movetimeMs: 600, depth: 10, errorRate: 0, errorKind: "none", fallbackDepth: 3, labelHe: "חזק" },
  { level: 7, skill: 16, movetimeMs: 1000, depth: 14, errorRate: 0, errorKind: "none", fallbackDepth: 4, labelHe: "חזק מאוד" },
  { level: 8, skill: 20, movetimeMs: 1500, depth: 18, errorRate: 0, errorKind: "none", fallbackDepth: 4, labelHe: "מקסימלי" },
];

export function getLevel(level: number): BotLevel {
  return BOT_LEVELS[Math.min(8, Math.max(1, Math.round(level))) - 1];
}
