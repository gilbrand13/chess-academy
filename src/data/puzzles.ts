/**
 * 20 original puzzles written for Chess Academy (not copied from any puzzle database).
 * License: CC0-1.0. Every puzzle is checked by `npm run verify:puzzles`
 * (chess.js legality + Stockfish 19 at depth 20, see scripts/verify-puzzles.ts).
 *
 * `lines` holds every accepted solution line, as UCI moves. The first move of each
 * line is the solver's; moves then alternate solver / opponent. The opponent's reply
 * shown in the app is the one in the line that matches what the solver played.
 * With `anyMateWins`, any checkmating move on the solver's last turn is accepted.
 */

export type PuzzleTheme =
  | "mate-in-1"
  | "mate-in-2"
  | "mate-in-3"
  | "fork"
  | "pin"
  | "skewer"
  | "double-attack"
  | "discovered-attack"
  | "endgame"
  | "defense"
  | "opening";

export interface PuzzleDef {
  id: string;
  fen: string;
  lines: string[][];
  anyMateWins: boolean;
  themes: PuzzleTheme[];
  /** 1 (easy) .. 5 (hard). */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Internal training rating of the puzzle (a guess until calibrated with real attempts). */
  rating: number;
  titleHe: string;
  goalHe: string;
  /** Progressive hints: [general idea, stronger hint]. The third hint level is the move itself. */
  hintsHe: [string, string];
  explanationHe: string;
  source: string;
  license: string;
  /** Engine check tolerances for puzzles with several accepted moves (defaults: 30 / 150 cp). */
  engineTolerance?: { nearBestCp: number; marginCp: number };
}

const ORIGINAL = "מקורי, Chess Academy";
const CC0 = "CC0-1.0";

export const PUZZLES: PuzzleDef[] = [
  {
    id: "p01-back-rank",
    fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
    lines: [["a1a8"]],
    anyMateWins: true,
    themes: ["mate-in-1"],
    difficulty: 1,
    rating: 600,
    titleHe: "השורה האחרונה",
    goalHe: "לבן משחק ונותן מט במסע אחד",
    hintsHe: ["המלך השחור כלוא מאחורי הרגלים שלו.", "הצריח יכול להגיע לשורה השמינית."],
    explanationHe:
      "Ra8# הוא מט בשורה האחרונה: הרגלים f7, g7 ו-h7 חוסמים את המלך, ואין לשחור כלי שיכול לחסום או להכות את הצריח.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p02-smothered-1",
    fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
    lines: [["g5f7"]],
    anyMateWins: true,
    themes: ["mate-in-1"],
    difficulty: 1,
    rating: 700,
    titleHe: "מט חנוק",
    goalHe: "לבן משחק ונותן מט במסע אחד",
    hintsHe: ["כל המשבצות סביב המלך השחור תפוסות בכלים שלו.", "איזה כלי יכול לתת שח מעל כלים אחרים?"],
    explanationHe:
      "Nf7# הוא \"מט חנוק\": הצריח ב-g8 והרגלים ב-g7 ו-h7 סוגרים את המלך, והפרש תוקף את h8 בלי שאפשר לחסום אותו.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p03-queen-knight",
    fen: "6k1/5ppp/8/8/6nq/8/5PP1/5RK1 b - - 0 1",
    lines: [["h4h2"]],
    anyMateWins: true,
    themes: ["mate-in-1"],
    difficulty: 1,
    rating: 750,
    titleHe: "מלכה ופרש על h2",
    goalHe: "שחור משחק ונותן מט במסע אחד",
    hintsHe: ["המשבצת h2 ריקה, והפרש ב-g4 שומר עליה.", "המלכה יכולה לתת שח כשהיא מוגנת."],
    explanationHe:
      "Qh2# הוא מט: המלכה מוגנת על ידי הפרש ב-g4, ולכן המלך הלבן לא יכול להכות אותה. f1 תפוס על ידי הצריח הלבן ו-f2 על ידי רגלי, כך שאין לו לאן לברוח.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p04-fools-mate",
    fen: "rnbqkbnr/ppppp2p/5p2/6p1/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3",
    lines: [["d1h5"]],
    anyMateWins: true,
    themes: ["opening", "mate-in-1"],
    difficulty: 1,
    rating: 650,
    titleHe: "מלכודת בפתיחה",
    goalHe: "לבן משחק ונותן מט במסע אחד",
    hintsHe: ["שחור הזיז את הרגלים f ו-g, והאלכסון אל המלך נפתח.", "המלכה הלבנה יכולה לתת שח באלכסון e8-h5."],
    explanationHe:
      "Qh5# הוא מט: האלכסון h5-e8 פתוח כי שחור הזיז את הרגלים f ו-g, ואף כלי שחור לא יכול לחסום ב-g6 או לברוח. הלקח לפתיחה: לא לפתוח בלי סיבה את הרגלים שמגינים על המלך.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p05-queen-sac-back-rank",
    fen: "r5k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 1",
    lines: [["b2b8", "a8b8", "b1b8"]],
    anyMateWins: true,
    themes: ["mate-in-2"],
    difficulty: 2,
    rating: 1000,
    titleHe: "הקרבה בשורה האחרונה",
    goalHe: "לבן משחק ונותן מט בשני מסעים",
    hintsHe: ["הצריח השחור הוא הכלי היחיד שמגן על השורה השמינית.", "מה קורה אם מקריבים את המלכה ב-b8?"],
    explanationHe:
      "Qb8+! מכריח את שחור להכות: Rxb8. אחרי שהצריח השחור עזב את a8, הצריח הלבן מכה Rxb8# והמלך כלוא מאחורי הרגלים.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p06-smothered-2-white",
    fen: "r6k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1",
    lines: [["c4g8", "a8g8", "h6f7"]],
    anyMateWins: true,
    themes: ["mate-in-2"],
    difficulty: 3,
    rating: 1150,
    titleHe: "הקרבת מלכה למט חנוק",
    goalHe: "לבן משחק ונותן מט בשני מסעים",
    hintsHe: ["המטרה היא מט חנוק עם הפרש.", "צריך לגרום לצריח השחור לתפוס את g8."],
    explanationHe:
      "Qg8+! המלך לא יכול להכות כי הפרש ב-h6 שומר על g8, ולכן שחור חייב Rxg8. עכשיו המלך מוקף בכלים שלו, ו-Nf7# הוא מט חנוק.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p07-smothered-2-black",
    fen: "6k1/8/8/2q5/8/7n/6PP/R6K b - - 0 1",
    lines: [["c5g1", "a1g1", "h3f2"]],
    anyMateWins: true,
    themes: ["mate-in-2"],
    difficulty: 3,
    rating: 1150,
    titleHe: "מט חנוק לשחור",
    goalHe: "שחור משחק ונותן מט בשני מסעים",
    hintsHe: ["המלך הלבן בפינה, והרגלים שלו חוסמים אותו.", "הקרב את המלכה במשבצת שהפרש שומר עליה."],
    explanationHe:
      "Qg1+! המלך לא יכול להכות כי הפרש ב-h3 שומר על g1, ולכן לבן חייב Rxg1. אחר כך Nf2# הוא מט חנוק: g1, g2 ו-h2 תפוסים בכלים הלבנים.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p08-two-rooks",
    fen: "7k/8/8/8/8/8/R7/1R4K1 w - - 0 1",
    lines: [
      ["a2a7", "h8g8", "b1b8"],
      ["b1b7", "h8g8", "a2a8"],
    ],
    anyMateWins: true,
    themes: ["mate-in-2", "endgame"],
    difficulty: 2,
    rating: 900,
    titleHe: "מכסחת הדשא",
    goalHe: "לבן משחק ונותן מט בשני מסעים",
    hintsHe: ["צריח אחד חוסם שורה, והשני נותן שח בשורה הבאה.", "קודם סגור את השורה השביעית."],
    explanationHe:
      "צריח אחד עולה לשורה השביעית (Ra7 או Rb7) וכולא את המלך בשורה השמינית. המלך יכול רק לזוז ל-g8, ואז הצריח השני נותן מט בשורה השמינית.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p09-smothered-3",
    fen: "r4rk1/5Npp/8/8/2Q5/8/5PPP/6K1 w - - 0 1",
    lines: [["f7h6", "g8h8", "c4g8", "f8g8", "h6f7"]],
    anyMateWins: true,
    themes: ["mate-in-3"],
    difficulty: 4,
    rating: 1450,
    titleHe: "המט של פילידור",
    goalHe: "לבן משחק ונותן מט בשלושה מסעים",
    hintsHe: ["שח כפול מכריח את המלך לזוז.", "הפרש זז ופותח את האלכסון של המלכה אל g8."],
    explanationHe:
      "Nh6+ הוא שח כפול (פרש ומלכה), ולכן המלך חייב לזוז ל-h8. אז Qg8+! והצריח חייב להכות, כי g8 מוגן על ידי הפרש. Nf7# הוא מט חנוק.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p10-rook-sac-mate-3",
    fen: "5rk1/4Rppp/8/8/8/1Q6/5PPP/2R3K1 w - - 0 1",
    lines: [["c1c8", "f8c8", "b3f7", "g8h8", "f7g7"]],
    anyMateWins: true,
    themes: ["mate-in-3"],
    difficulty: 4,
    rating: 1500,
    titleHe: "להסיט את המגן",
    goalHe: "לבן משחק ונותן מט בשלושה מסעים",
    hintsHe: ["הצריח ב-f8 מגן על f7. אפשר להסיט אותו משם?", "התחל בהקרבת צריח בשורה השמינית."],
    explanationHe:
      "Rc8! מאיים במט ב-f8, ושחור חייב להכות Rxc8. עכשיו f7 לא מוגן: Qxf7+ Kh8 ו-Qxg7# הוא מט, כי המלכה מוגנת על ידי הצריח ב-e7.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p11-knight-fork-rook",
    fen: "r3k3/5ppp/8/3N4/8/8/PP3PPP/4K3 w - - 0 1",
    lines: [["d5c7", "e8d7", "c7a8"]],
    anyMateWins: false,
    themes: ["fork"],
    difficulty: 2,
    rating: 900,
    titleHe: "מזלג פרש",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["חפש משבצת שממנה הפרש תוקף שני כלים.", "שח למלך ובאותו זמן התקפה על הצריח."],
    explanationHe:
      "Nc7+ הוא מזלג: הפרש נותן שח למלך ב-e8 ותוקף את הצריח ב-a8. שחור חייב להזיז את המלך, ואז Nxa8 זוכה בצריח.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p12-royal-fork",
    fen: "2q3k1/5ppp/8/3N4/8/8/5PPP/3R2K1 w - - 0 1",
    lines: [["d5e7", "g8f8", "e7c8"]],
    anyMateWins: false,
    themes: ["fork"],
    difficulty: 2,
    rating: 1000,
    titleHe: "מזלג על המלך והמלכה",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["המלך ב-g8 והמלכה ב-c8 נמצאים באותה שורה.", "הפרש יכול להגיע ל-e7."],
    explanationHe:
      "Ne7+ נותן שח למלך ב-g8 ותוקף את המלכה ב-c8. אחרי שהמלך זז, Nxc8 זוכה במלכה תמורת כלום.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p13-bishop-pin",
    fen: "2b1r2k/1p4qp/p1p3p1/8/8/2P1B3/1PQ2PPP/5RK1 w - - 0 1",
    lines: [["e3d4", "g7d4", "c3d4"]],
    anyMateWins: false,
    themes: ["pin"],
    difficulty: 3,
    rating: 1250,
    titleHe: "ריתוק המלכה",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["המלכה השחורה והמלך עומדים על אותו אלכסון.", "רץ על האלכסון יכול לרתק את המלכה, והרגלי ב-c3 יגן עליו."],
    explanationHe:
      "Bd4! מרתק את המלכה ב-g7 למלך ב-h8: היא לא יכולה לזוז מהאלכסון. הרץ מוגן על ידי הרגלי ב-c3, ולכן הדבר הטוב ביותר לשחור הוא Qxd4 cxd4, ולבן זוכה במלכה תמורת רץ.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p14-bishop-skewer",
    fen: "6B1/pp6/8/5k2/8/8/6PK/1q6 w - - 0 1",
    lines: [["g8h7", "f5e5", "h7b1"]],
    anyMateWins: false,
    themes: ["skewer"],
    difficulty: 3,
    rating: 1200,
    titleHe: "שיפוד באלכסון",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["המלך ב-f5 והמלכה ב-b1 על אותו אלכסון.", "תן שח מהקצה של האלכסון, מרחוק."],
    explanationHe:
      "Bh7+ הוא שיפוד: הרץ נותן שח למלך ב-f5, ומאחוריו באותו אלכסון עומדת המלכה ב-b1. המלך חייב לזוז, ו-Bxb1 זוכה במלכה.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p15-queen-double-attack",
    fen: "4k3/5ppp/8/8/7b/8/5PPP/3QK3 w - - 0 1",
    lines: [["d1a4"]],
    anyMateWins: false,
    themes: ["double-attack"],
    difficulty: 2,
    rating: 950,
    titleHe: "התקפה כפולה של המלכה",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["הרץ ב-h4 לא מוגן.", "המלכה יכולה לתת שח ובאותו מסע לתקוף את הרץ."],
    explanationHe:
      "Qa4+ נותן שח באלכסון a4-e8 ותוקף לאורך השורה הרביעית את הרץ ב-h4. שחור חייב לטפל בשח, ואז Qxh4 זוכה ברץ. שאר מסעי המלכה (למשל Qh5) נותנים לשחור זמן להציל את הרץ.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p16-discovered-attack",
    fen: "3q2k1/5pp1/8/8/8/3B4/5PPP/3R2K1 w - - 0 1",
    lines: [["d3h7", "g8h7", "d1d8"]],
    anyMateWins: false,
    themes: ["discovered-attack"],
    difficulty: 3,
    rating: 1250,
    titleHe: "התקפה נחשפת",
    goalHe: "לבן משחק וזוכה בחומר",
    hintsHe: ["הצריח ב-d1 והמלכה ב-d8 על אותו טור, והרץ חוסם ביניהם.", "הזז את הרץ עם שח."],
    explanationHe:
      "Bxh7+! הרץ נותן שח ופותח את הטור d לצריח. שחור חייב לטפל בשח (למשל Kxh7), ואז Rxd8 זוכה במלכה.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p17-defend-f7",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
    lines: [["g7g6"], ["d8e7"], ["d8f6"], ["g8h6"]],
    anyMateWins: false,
    themes: ["defense", "opening"],
    difficulty: 1,
    rating: 800,
    titleHe: "להגן על f7",
    goalHe: "שחור משחק ומונע מט בלי להפסיד חומר",
    engineTolerance: { nearBestCp: 60, marginCp: 120 },
    hintsHe: ["לבן מאיים ב-Qxf7#.", "צריך להגן על f7 או לחסום את המלכה."],
    explanationHe:
      "לבן מאיים ב-Qxf7# (המלכה והרץ ב-c4 תוקפים את f7). מהלכים טובים: g6 (מגרש את המלכה), Qe7 או Qf6 (מגינים על f7), או Nh6 (הפרש מגן על f7). מהלך כמו Nf6?? מפסיד מיד ל-Qxf7#. גם d5 עוצר את המט (הוא חוסם את הרץ), אבל מפסיד רגלי אחרי Bxd5 ולכן לא נחשב כאן.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p18-desperado-stalemate",
    fen: "7k/5Q2/6K1/8/8/8/8/r7 b - - 0 1",
    lines: [["a1g1"]],
    anyMateWins: false,
    themes: ["defense", "endgame"],
    difficulty: 5,
    rating: 1700,
    titleHe: "הצריח המשתולל",
    goalHe: "שחור משחק ומציל תיקו",
    hintsHe: ["למלך השחור אין מסעים חוקיים. אם הצריח ייעלם, זה פט.", "תן שח מאחור, על הטור g."],
    explanationHe:
      "למלך השחור אין מסע חוקי, ולכן אם הצריח יוכה זה פט. Rg1+! נותן שח ומציע את הצריח: הכאה היא פט, ואם המלך הלבן בורח, הצריח ממשיך לתת שחים (או מרתק את המלכה, למשל Rf1 כשהמלך ב-f6). Stockfish מאשר שזה המסע היחיד שמחזיק תיקו. מסעים אחרים מאפשרים מט (למשל Re1?? Qg7#).",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p19-pawn-breakthrough",
    fen: "6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1",
    lines: [["b5b6", "a7b6", "c5c6"]],
    anyMateWins: false,
    themes: ["endgame"],
    difficulty: 4,
    rating: 1500,
    titleHe: "פריצת רגלים",
    goalHe: "לבן משחק ומנצח",
    hintsHe: ["המלך השחור רחוק מדי מהרגלים.", "הקרב את הרגלי האמצעי כדי לפתוח דרך לאחד הרגלים האחרים."],
    explanationHe:
      "b6! מאיים ב-bxa7 או bxc7. אחרי axb6 בא c6!, ואחרי bxc6 בא a6 והרגלי רץ להכתרה. אם שחור משחק cxb6, אז c6! והרגלי ב-c רץ להכתרה. בכל המקרים המלך השחור רחוק מכדי לעצור את הרגלי שעובר.",
    source: ORIGINAL,
    license: CC0,
  },
  {
    id: "p20-underpromotion",
    fen: "8/2q1P3/5k2/8/8/8/7P/6K1 w - - 0 1",
    lines: [["e7e8n", "f6e6", "e8c7"]],
    anyMateWins: false,
    themes: ["endgame", "fork"],
    difficulty: 4,
    rating: 1550,
    titleHe: "הכתרה לפרש",
    goalHe: "לבן משחק ומנצח",
    hintsHe: ["הכתרה למלכה נותנת לשחור לתת שחים עד תיקו.", "לא כל הכתרה צריכה להיות למלכה."],
    explanationHe:
      "e8=N+! הפרש החדש נותן שח למלך ב-f6 ותוקף את המלכה ב-c7 (מזלג). אחרי שהמלך זז, Nxc7 ולבן נשאר עם פרש ורגלי מול מלך, וזה ניצחון. אחרי e8=Q? שחור משיג תיקו בשחים.",
    source: ORIGINAL,
    license: CC0,
  },
];

export { THEME_HE } from "./themes";

export function getPuzzle(id: string): PuzzleDef | undefined {
  return PUZZLES.find((p) => p.id === id);
}
