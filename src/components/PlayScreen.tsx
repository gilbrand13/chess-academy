"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Button, Card } from "./ui";
import { ChessEngine, type EngineKind } from "@/lib/engine/client";
import { BOT_LEVELS, getLevel } from "@/lib/engine/levels";
import { START_FEN, applyUci, boardOutcome, isValidFen, loadPgnSafe, moveToUci, resultForColor, TERMINATION_HE, type GameResult } from "@/lib/chess/game";
import { useSession } from "@/lib/auth-client";
import { guestRecordGame } from "@/lib/local-store";

type Phase = "setup" | "playing" | "over";
type Ending = { result: GameResult; termination: string; ratingChange?: { before: number; after: number } | null; rated: boolean; saveError?: string };
type ClockSetting = { label: string; baseSec: number; incSec: number } | null;

const CLOCKS: ClockSetting[] = [null, { label: "5+0", baseSec: 300, incSec: 0 }, { label: "10+0", baseSec: 600, incSec: 0 }, { label: "15+10", baseSec: 900, incSec: 10 }];

interface Analysis {
  ply: number;
  san: string;
  loss: number;
  label: "טעות חמורה" | "טעות" | "אי-דיוק";
  best: string;
}

export function PlayScreen() {
  const { data: session } = useSession();
  const engineRef = useRef<ChessEngine | null>(null);
  const [engineKind, setEngineKind] = useState<EngineKind | "loading">("loading");

  const [phase, setPhase] = useState<Phase>("setup");
  const [level, setLevel] = useState(3);
  const [colorChoice, setColorChoice] = useState<"w" | "b" | "random">("w");
  const [clock, setClock] = useState<ClockSetting>(null);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");

  const [userColor, setUserColor] = useState<"w" | "b">("w");
  const [startFen, setStartFen] = useState(START_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [undoCount, setUndoCount] = useState(0);
  const [levelChanged, setLevelChanged] = useState(false);
  const [hint, setHint] = useState<{ square: string; san?: string } | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [startedAt, setStartedAt] = useState("");
  const [timeLeftMs, setTimeLeftMs] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<Analysis[] | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const engine = new ChessEngine();
    engineRef.current = engine;
    engine.init().then(setEngineKind);
    return () => engine.dispose();
  }, []);

  const game = useMemo(() => {
    const c = new Chess(startFen);
    for (const m of moves) applyUci(c, m);
    return c;
  }, [startFen, moves]);
  const fen = game.fen();
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const thinking = phase === "playing" && !game.isGameOver() && game.turn() !== userColor;

  const finish = useCallback(
    async (ending: "board" | "resign" | "timeout", finalMoves: string[]) => {
      const c = new Chess(startFen);
      for (const m of finalMoves) applyUci(c, m);
      const board = boardOutcome(c);
      const result: GameResult = ending === "board" ? board.result : userColor === "w" ? "0-1" : "1-0";
      const termination = ending === "board" ? board.termination : ending;
      const rated = undoCount === 0 && !levelChanged && startFen === START_FEN && finalMoves.length >= 2;
      setPhase("over");
      setEnding({ result, termination, rated });
      if (session) {
        try {
          const res = await fetch("/api/games", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              startFen,
              moves: finalMoves,
              botLevel: level,
              userColor,
              ending,
              undoCount: undoCount + (levelChanged ? 1 : 0),
              timeControl: clock?.label ?? null,
              startedAt,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "save failed");
          setEnding({ result, termination, rated: data.rated, ratingChange: data.ratingChange });
        } catch (e) {
          setEnding({ result, termination, rated: false, saveError: (e as Error).message });
        }
      } else {
        c.header("Result", result);
        const { ratingChange } = guestRecordGame({
          result,
          userColor,
          botLevel: level,
          pgn: c.pgn(),
          rated,
          score: resultForColor(result, userColor) ?? 0,
        });
        setEnding({ result, termination, rated, ratingChange });
      }
    },
    [startFen, userColor, undoCount, levelChanged, session, level, clock, startedAt],
  );

  const playMove = useCallback(
    (uci: string) => {
      const c = new Chess(fen);
      const m = applyUci(c, uci);
      if (!m) return;
      const next = [...moves, moveToUci(m)];
      setMoves(next);
      setHint(null);
      if (clock && c.turn() !== userColor) setTimeLeftMs((t) => (t ?? 0) + clock.incSec * 1000);
      if (c.isGameOver()) finish("board", next);
    },
    [fen, moves, finish, clock, userColor],
  );

  // Bot's turn.
  useEffect(() => {
    if (phase !== "playing" || game.isGameOver() || game.turn() === userColor || engineKind === "loading") return;
    let cancelled = false;
    const started = Date.now();
    engineRef.current!.botMove(fen, level).then((uci) => {
      // Keep a short minimum delay so fast replies are still visible.
      const wait = Math.max(0, 350 - (Date.now() - started));
      setTimeout(() => {
        if (cancelled) return;
        playMove(uci);
      }, wait);
    });
    return () => {
      cancelled = true;
    };
  }, [phase, fen, game, userColor, level, engineKind, playMove]);

  // User clock.
  useEffect(() => {
    if (phase !== "playing" || timeLeftMs === null || game.turn() !== userColor) return;
    const t = setInterval(() => {
      setTimeLeftMs((v) => {
        if (v === null) return v;
        const nv = v - 100;
        if (nv <= 0) {
          clearInterval(t);
          finish("timeout", moves);
          return 0;
        }
        return nv;
      });
    }, 100);
    return () => clearInterval(t);
  }, [phase, game, userColor, finish, moves, timeLeftMs === null]); // eslint-disable-line react-hooks/exhaustive-deps

  function start() {
    const color = colorChoice === "random" ? (Math.random() < 0.5 ? "w" : "b") : colorChoice;
    let fenToUse = START_FEN;
    let startMoves: string[] = [];
    setImportError("");
    const text = importText.trim();
    if (text) {
      if (isValidFen(text)) fenToUse = text;
      else {
        const loaded = loadPgnSafe(text);
        if (!loaded) {
          setImportError("לא הצלחתי לקרוא את זה כ-FEN או כ-PGN.");
          return;
        }
        const h = loaded.history({ verbose: true });
        fenToUse = h.length ? h[0].before : loaded.fen();
        startMoves = h.map((m) => moveToUci(m));
      }
      const check = new Chess(fenToUse);
      for (const m of startMoves) applyUci(check, m);
      if (check.isGameOver()) {
        setImportError("המשחק במצב הזה כבר הסתיים.");
        return;
      }
    }
    setUserColor(color);
    setOrientation(color);
    setStartFen(fenToUse);
    setMoves(startMoves);
    setUndoCount(0);
    setLevelChanged(false);
    setEnding(null);
    setHint(null);
    setAnalysis(null);
    setStartedAt(new Date().toISOString());
    setTimeLeftMs(clock ? clock.baseSec * 1000 : null);
    setPhase("playing");
  }

  function undo() {
    // Take back the user's last move (and the bot's reply after it).
    if (thinking) return;
    let n = moves.length;
    if (n === 0) return;
    const c = new Chess(startFen);
    for (const m of moves) applyUci(c, m);
    n -= c.turn() === userColor ? 2 : 1;
    setMoves(moves.slice(0, Math.max(0, n)));
    setUndoCount((u) => u + 1);
    setHint(null);
  }

  async function showHint() {
    if (!engineRef.current || game.turn() !== userColor) return;
    if (hint && !hint.san) {
      const [best] = await engineRef.current.analyse(fen, { movetimeMs: 800 });
      const c = new Chess(fen);
      const m = best && applyUci(c, best.uci);
      setHint({ square: hint.square, san: m ? m.san : undefined });
      return;
    }
    const [best] = await engineRef.current.analyse(fen, { movetimeMs: 800 });
    if (best) setHint({ square: best.uci.slice(0, 2) });
  }

  function changeLevel(delta: number) {
    const next = Math.min(8, Math.max(1, level + delta));
    if (next === level) return;
    setLevel(next);
    if (phase === "playing") setLevelChanged(true);
  }

  async function analyse() {
    if (!engineRef.current) return;
    setAnalysing(true);
    const c = new Chess(startFen);
    const out: Analysis[] = [];
    let prevBest = (await engineRef.current.analyse(c.fen(), { depth: 10 }))[0];
    for (let i = 0; i < moves.length; i++) {
      const mover = c.turn();
      const m = applyUci(c, moves[i])!;
      if (c.isGameOver()) break;
      const after = (await engineRef.current.analyse(c.fen(), { depth: 10 }))[0];
      if (mover === userColor && prevBest && after) {
        const clamp = (v: number) => Math.max(-1500, Math.min(1500, v));
        const loss = clamp(prevBest.score) - clamp(-after.score);
        if (loss >= 50) {
          const bc = new Chess(m.before);
          const bm = applyUci(bc, prevBest.uci);
          out.push({
            ply: i + 1,
            san: m.san,
            loss,
            label: loss >= 300 ? "טעות חמורה" : loss >= 100 ? "טעות" : "אי-דיוק",
            best: bm?.san ?? prevBest.uci,
          });
        }
      }
      prevBest = after;
    }
    setAnalysis(out);
    setAnalysing(false);
  }

  function pgnText() {
    const c = new Chess(startFen);
    for (const m of moves) applyUci(c, m);
    if (ending) c.header("Result", ending.result);
    return c.pgn();
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("ההעתקה נכשלה");
    }
  }

  function download() {
    const blob = new Blob([pgnText()], { type: "application/x-chess-pgn" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "chess-academy-game.pgn";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const status = (() => {
    if (phase === "over" && ending) {
      const score = resultForColor(ending.result, userColor);
      const who = score === 1 ? "ניצחת!" : score === 0 ? "הרובוט ניצח." : "תיקו.";
      return `${who} (${TERMINATION_HE[ending.termination as keyof typeof TERMINATION_HE] ?? ending.termination})`;
    }
    if (phase !== "playing") return "";
    if (thinking) return "הרובוט חושב...";
    const turn = game.turn() === userColor ? "תורך" : "תור הרובוט";
    return game.inCheck() ? `${turn} – שח!` : turn;
  })();

  const pairs: [string, string | undefined][] = [];
  const firstIsBlack = new Chess(startFen).turn() === "b";
  const sans = history.map((h) => h.san);
  const padded = firstIsBlack ? ["…", ...sans] : sans;
  for (let i = 0; i < padded.length; i += 2) pairs.push([padded[i], padded[i + 1]]);

  const levelInfo = getLevel(level);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
      <div className="flex flex-col items-center gap-3">
        {engineKind === "fallback" && (
          <p role="status" className="w-full rounded-lg bg-amber-100 p-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
            מנוע הניתוח המלא (Stockfish) לא זמין במכשיר הזה. משחקים נגד רובוט פשוט יותר, והרמות הגבוהות חלשות יותר מהרגיל.
          </p>
        )}
        <div className="flex w-full items-center justify-between text-sm">
          <span>
            רובוט · רמה {level} ({levelInfo.labelHe})
          </span>
          {timeLeftMs !== null && phase !== "setup" && (
            <span aria-label="הזמן שנותר לך" className={`rounded-md px-2 py-1 font-mono text-base ${timeLeftMs < 20000 ? "bg-red-100 text-red-900" : "bg-zinc-200 dark:bg-zinc-800"}`}>
              {Math.floor(timeLeftMs / 60000)}:{String(Math.floor((timeLeftMs % 60000) / 1000)).padStart(2, "0")}
            </span>
          )}
        </div>
        <Board
          fen={fen}
          orientation={orientation}
          movableColor={phase === "playing" && !thinking ? userColor : null}
          lastMove={last ? { from: last.from, to: last.to } : null}
          hintSquare={hint?.square}
          onMove={playMove}
        />
        <p aria-live="polite" className="min-h-6 font-medium">
          {status}
          {last && phase === "playing" ? <span className="sr-only"> מסע אחרון: {last.san}</span> : null}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {phase === "setup" ? (
          <Card>
            <h1 className="mb-3 text-xl font-bold">משחק חדש נגד הרובוט</h1>
            <fieldset className="mb-3">
              <legend className="mb-1 text-sm font-medium">רמת הרובוט</legend>
              <div className="grid grid-cols-4 gap-2">
                {BOT_LEVELS.map((l) => (
                  <label key={l.level} className="flex cursor-pointer flex-col items-center rounded-lg border border-zinc-300 p-2 text-sm has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 dark:border-zinc-700 dark:has-[:checked]:bg-emerald-950">
                    <input type="radio" name="level" className="sr-only" checked={level === l.level} onChange={() => setLevel(l.level)} />
                    <span className="text-lg font-bold">{l.level}</span>
                    <span className="text-center text-xs text-zinc-600 dark:text-zinc-400">{l.labelHe}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-zinc-500">הרמות אינן דירוג Elo. הן נקבעות לפי זמן חשיבה, עומק ושגיאות מכוונות.</p>
            </fieldset>
            <fieldset className="mb-3">
              <legend className="mb-1 text-sm font-medium">הצבע שלך</legend>
              <div className="flex gap-2">
                {([["w", "לבן"], ["b", "שחור"], ["random", "אקראי"]] as const).map(([v, l]) => (
                  <label key={v} className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 dark:border-zinc-700 dark:has-[:checked]:bg-emerald-950">
                    <input type="radio" name="color" className="sr-only" checked={colorChoice === v} onChange={() => setColorChoice(v)} />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="mb-3">
              <legend className="mb-1 text-sm font-medium">שעון</legend>
              <div className="flex flex-wrap gap-2">
                {CLOCKS.map((c) => (
                  <label key={c?.label ?? "none"} className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 dark:border-zinc-700 dark:has-[:checked]:bg-emerald-950">
                    <input type="radio" name="clock" className="sr-only" checked={clock?.label === c?.label} onChange={() => setClock(c)} />
                    {c ? c.label : "בלי שעון"}
                  </label>
                ))}
              </div>
            </fieldset>
            <details className="mb-3">
              <summary className="cursor-pointer text-sm font-medium">התחלה מעמדה או ממשחק (FEN / PGN)</summary>
              <textarea
                dir="ltr"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={4}
                aria-label="FEN או PGN"
                placeholder="FEN או PGN"
                className="mt-2 w-full rounded-lg border border-zinc-300 bg-transparent p-2 font-mono text-xs dark:border-zinc-700"
              />
              <p className="text-xs text-zinc-500">משחק מעמדה מיובאת לא משנה את דירוג האימון.</p>
              {importError && <p className="text-sm text-red-600">{importError}</p>}
            </details>
            <Button variant="primary" onClick={start} disabled={engineKind === "loading"} className="w-full py-3 text-base">
              {engineKind === "loading" ? "טוען מנוע..." : "התחל משחק"}
            </Button>
            {!session && <p className="mt-2 text-xs text-zinc-500">כאורח, ההתקדמות נשמרת רק בדפדפן הזה. הרשמה שומרת אותה בחשבון.</p>}
          </Card>
        ) : (
          <Card>
            <div className="mb-3 flex flex-wrap gap-2">
              {phase === "playing" && (
                <>
                  <Button onClick={undo} disabled={thinking || moves.length === 0}>ביטול מהלך</Button>
                  <Button onClick={showHint} disabled={thinking || game.turn() !== userColor}>{hint && !hint.san ? "הראה את המסע" : "רמז"}</Button>
                  <Button variant="danger" onClick={() => finish("resign", moves)}>כניעה</Button>
                </>
              )}
              <Button onClick={() => setOrientation((o) => (o === "w" ? "b" : "w"))}>היפוך לוח</Button>
              <Button onClick={() => changeLevel(-1)} disabled={level === 1} aria-label="הורדת רמה">רמה −</Button>
              <Button onClick={() => changeLevel(1)} disabled={level === 8} aria-label="העלאת רמה">רמה +</Button>
              {phase === "over" && <Button variant="primary" onClick={() => setPhase("setup")}>משחק חדש</Button>}
            </div>
            {hint?.san && <p className="mb-2 text-sm">הרמז: <span dir="ltr" className="font-mono font-bold">{hint.san}</span></p>}
            {(undoCount > 0 || levelChanged) && phase === "playing" && (
              <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">השתמשת בביטול מהלך או שינית רמה, ולכן המשחק הזה לא ישנה את דירוג האימון.</p>
            )}
            {phase === "over" && ending && (
              <div className="mb-3 rounded-lg bg-zinc-100 p-3 text-sm dark:bg-zinc-800">
                <p className="font-bold">{status}</p>
                {ending.ratingChange ? (
                  <p>
                    דירוג אימון מול רובוט: {Math.round(ending.ratingChange.before)} ← {Math.round(ending.ratingChange.after)} (
                    <span dir="ltr">{ending.ratingChange.after - ending.ratingChange.before >= 0 ? "+" : ""}{Math.round(ending.ratingChange.after - ending.ratingChange.before)}</span>)
                  </p>
                ) : (
                  <p>המשחק לא שינה את הדירוג.</p>
                )}
                {ending.saveError && <p className="text-red-600">שמירת המשחק נכשלה: {ending.saveError}</p>}
                <Button className="mt-2" onClick={analyse} disabled={analysing || moves.length < 2}>
                  {analysing ? "מנתח..." : "ניתוח לאחר משחק"}
                </Button>
                {analysis && (
                  analysis.length === 0 ? (
                    <p className="mt-2">לא נמצאו טעויות משמעותיות במסעים שלך. כל הכבוד!</p>
                  ) : (
                    <ul className="mt-2 space-y-1">
                      {analysis.map((a) => (
                        <li key={a.ply}>
                          מסע {Math.ceil(a.ply / 2)}: <span dir="ltr" className="font-mono">{a.san}</span> – {a.label} (הפסד של כ-{Math.round(a.loss)} סנטי-רגלי). עדיף היה <span dir="ltr" className="font-mono">{a.best}</span>.
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            )}
            <h2 className="mb-1 text-sm font-medium">מסעים</h2>
            <ol dir="ltr" className="max-h-64 overflow-y-auto rounded-lg bg-zinc-50 p-2 font-mono text-sm dark:bg-zinc-950">
              {pairs.length === 0 && <li className="text-zinc-500">—</li>}
              {pairs.map(([w, b], i) => (
                <li key={i} className="grid grid-cols-[2.5rem_1fr_1fr]">
                  <span className="text-zinc-500">{i + 1}.</span>
                  <span>{w}</span>
                  <span>{b ?? ""}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => copy(pgnText(), "PGN הועתק")}>העתק PGN</Button>
              <Button onClick={download}>הורד PGN</Button>
              <Button onClick={() => copy(fen, "FEN הועתק")}>העתק FEN</Button>
              {copied && <span role="status" className="self-center text-sm text-emerald-700 dark:text-emerald-300">{copied}</span>}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
