"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Button, Card } from "./ui";
import { applyUci } from "@/lib/chess/game";
import { useSession } from "@/lib/auth-client";
import { guestRecordPuzzle } from "@/lib/local-store";
import type { PublicPuzzle } from "@/data/puzzles-public";
import { THEME_HE } from "@/data/themes";
import { MixedText } from "./MixedText";

type State = "solving" | "solved" | "failed";
interface Finish {
  explanation: string;
  solution: string[];
  expected?: string;
  rated: boolean;
  ratingChange: { before: number; after: number } | null;
}

function sanLine(fen: string, uciMoves: string[]): string {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const m of uciMoves) {
    const mv = applyUci(c, m);
    if (!mv) break;
    out.push(mv.san);
  }
  return out.join(" ");
}

export function PuzzleScreen({ puzzle, nextId }: { puzzle: PublicPuzzle; nextId: string | null }) {
  const { data: session } = useSession();
  const solverColor = new Chess(puzzle.fen).turn();
  const [history, setHistory] = useState<string[]>([]);
  const [state, setState] = useState<State>("solving");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const [hintText, setHintText] = useState<string[]>([]);
  const [hintSquare, setHintSquare] = useState<string | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [wrongMove, setWrongMove] = useState<string | null>(null);
  const startedRef = useRef(0);

  useEffect(() => {
    startedRef.current = Date.now();
  }, [puzzle.id]);

  const shownMoves = useMemo(() => (wrongMove ? [...history, wrongMove] : history), [history, wrongMove]);
  const fen = useMemo(() => {
    const c = new Chess(puzzle.fen);
    for (const m of shownMoves) applyUci(c, m);
    return c.fen();
  }, [puzzle.fen, shownMoves]);
  const last = shownMoves.length ? shownMoves.at(-1)! : null;

  async function onMove(uci: string) {
    if (state !== "solving" || busy) return;
    setBusy(true);
    setHintSquare(null);
    try {
      const res = await fetch(`/api/puzzles/${puzzle.id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history, move: uci, hintsUsed: hintLevel, durationMs: Date.now() - startedRef.current }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(res.status === 429 ? "יותר מדי ניסיונות בדקה. נסו שוב עוד מעט." : "המסע לא התקבל. נסו שוב.");
        return;
      }
      if (data.status === "continue") {
        setHistory([...history, uci]);
        setMessage("נכון! ממשיכים...");
        setTimeout(() => {
          setHistory((h) => [...h, data.reply]);
          setMessage(`היריב שיחק ${data.replySan}. מה עכשיו?`);
        }, 450);
        return;
      }
      const success = data.status === "solved";
      let { rated, ratingChange } = data as Finish;
      if (!session) ({ rated, ratingChange } = guestRecordPuzzle(puzzle.id, puzzle.rating, success, hintLevel));
      if (success) setHistory([...history, uci]);
      else setWrongMove(uci);
      setFinish({ explanation: data.explanation, solution: data.solution, expected: data.expected, rated, ratingChange });
      setState(success ? "solved" : "failed");
      setMessage(success ? (hintLevel ? "פתרת, בעזרת רמז." : "פתרת!") : "לא המסע הנכון.");
    } catch {
      setMessage("אין חיבור לשרת. נסו שוב.");
    } finally {
      setBusy(false);
    }
  }

  async function nextHint() {
    const level = Math.min(3, hintLevel + 1) as 1 | 2 | 3;
    const res = await fetch(`/api/puzzles/${puzzle.id}/hint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history, level }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setHintLevel(level);
    if (data.text) setHintText((t) => [...t, data.text]);
    if (data.square) setHintSquare(data.square);
  }

  function retry() {
    setHistory([]);
    setWrongMove(null);
    setState("solving");
    setFinish(null);
    setMessage("");
    setHintLevel(0);
    setHintText([]);
    setHintSquare(null);
    startedRef.current = Date.now();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
      <div className="flex flex-col items-center gap-3">
        <Board
          fen={fen}
          orientation={solverColor}
          movableColor={state === "solving" && !busy && new Chess(fen).turn() === solverColor ? solverColor : null}
          lastMove={last ? { from: last.slice(0, 2), to: last.slice(2, 4) } : null}
          hintSquare={hintSquare}
          onMove={onMove}
        />
        <p aria-live="polite" className={`min-h-6 font-medium ${state === "failed" ? "text-red-600" : state === "solved" ? "text-emerald-700 dark:text-emerald-400" : ""}`}>
          {message}
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <Card>
          <p className="text-sm text-zinc-500">{puzzle.themes.map((t) => THEME_HE[t]).join(" · ")} · קושי {puzzle.difficulty}/5 · דירוג תרגיל {puzzle.rating}</p>
          <h1 className="mt-1 text-xl font-bold">{puzzle.titleHe}</h1>
          <p className="mt-1">{puzzle.goalHe}.</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{solverColor === "w" ? "אתם משחקים בלבן." : "אתם משחקים בשחור."}</p>

          {state === "solving" && (
            <div className="mt-3">
              <Button onClick={nextHint} disabled={hintLevel >= 3 || busy}>
                {hintLevel === 0 ? "רמז" : hintLevel < 3 ? "רמז נוסף" : "אין עוד רמזים"}
              </Button>
              {hintText.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                  {hintText.map((h, i) => (
                    <li key={i}><MixedText text={h} /></li>
                  ))}
                  {hintSquare && <li>הכלי שצריך להזיז מסומן בירוק על הלוח ({hintSquare}).</li>}
                </ul>
              )}
              {hintLevel > 0 && <p className="mt-2 text-xs text-zinc-500">פתרון עם רמז נחשב כאן ככישלון לצורך הדירוג.</p>}
            </div>
          )}

          {finish && (
            <div className="mt-4 rounded-lg bg-zinc-100 p-3 text-sm dark:bg-zinc-800">
              {state === "failed" && finish.expected && (
                <p className="mb-1">
                  המסע הנכון היה <span dir="ltr" className="font-mono font-bold">{sanLine(new Chess(puzzle.fen).fen(), [...history, finish.expected]).split(" ").at(-1)}</span>.
                </p>
              )}
              <p className="mb-1">
                הפתרון המלא: <span dir="ltr" className="font-mono">{sanLine(puzzle.fen, finish.solution)}</span>
              </p>
              <p className="leading-relaxed"><MixedText text={finish.explanation} /></p>
              {finish.ratingChange ? (
                <p className="mt-2">
                  דירוג אימון בתרגילים: {Math.round(finish.ratingChange.before)} ← {Math.round(finish.ratingChange.after)}
                </p>
              ) : (
                <p className="mt-2 text-zinc-500">ניסיון חוזר: הדירוג לא משתנה, אבל התרגיל ייכנס לחזרה מרווחת.</p>
              )}
              <div className="mt-3 flex gap-2">
                <Button onClick={retry}>נסו שוב</Button>
                {nextId ? (
                  <Link href={`/puzzles/${nextId}`} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
                    לתרגיל הבא
                  </Link>
                ) : (
                  <Link href="/puzzles" className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
                    לרשימת התרגילים
                  </Link>
                )}
              </div>
            </div>
          )}
        </Card>
        {!session && <p className="text-xs text-zinc-500">כאורח, ההתקדמות נשמרת רק בדפדפן הזה. <Link className="underline" href="/register">הרשמה</Link> שומרת אותה בחשבון.</p>}
      </div>
    </div>
  );
}
