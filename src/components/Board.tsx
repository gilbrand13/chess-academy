"use client";
/**
 * Original chessboard component (no third-party board library).
 * Click or drag to move, keyboard navigation (arrows + Enter/Space), legal-move dots,
 * last move and check highlight, flip, promotion picker. The board itself is always
 * left-to-right (file a on White's left), even when the page is RTL.
 */
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Chess, type Square } from "chess.js";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const PIECE_HE: Record<string, string> = { k: "מלך", q: "מלכה", r: "צריח", b: "רץ", n: "פרש", p: "רגלי" };

export interface BoardProps {
  fen: string;
  orientation: "w" | "b";
  /** Which side the user may move; null = board is read-only. */
  movableColor: "w" | "b" | null;
  lastMove?: { from: string; to: string } | null;
  /** Extra highlighted square (e.g. a hint). */
  hintSquare?: string | null;
  onMove: (uci: string) => void;
}

export function Board({ fen, orientation, movableColor, lastMove, hintSquare, onMove }: BoardProps) {
  const chess = useMemo(() => new Chess(fen), [fen]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [focus, setFocus] = useState<Square>(orientation === "w" ? "e2" : "e7");
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; size: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const squareRefs = useRef(new Map<string, HTMLButtonElement>());
  const [prevFen, setPrevFen] = useState(fen);

  // Reset selection when the position changes (React "adjust state on prop change" pattern).
  if (prevFen !== fen) {
    setPrevFen(fen);
    setSelected(null);
    setPromotion(null);
  }

  const canMove = movableColor !== null && chess.turn() === movableColor && !chess.isGameOver();
  const targets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(chess.moves({ square: selected, verbose: true }).map((m) => m.to));
  }, [chess, selected]);

  const checkSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    for (const row of chess.board()) for (const p of row) if (p && p.type === "k" && p.color === chess.turn()) return p.square;
    return null;
  }, [chess]);

  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = orientation === "w" ? FILES : [...FILES].reverse();

  function ownPiece(sq: Square) {
    const p = chess.get(sq);
    return !!p && p.color === chess.turn();
  }

  function tryMove(from: Square, to: Square) {
    const legal = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (legal.length === 0) return false;
    if (legal.some((m) => m.promotion)) {
      setPromotion({ from, to });
      return true;
    }
    setSelected(null);
    onMove(from + to);
    return true;
  }

  function activate(sq: Square) {
    if (!canMove) return;
    if (selected && sq !== selected && tryMove(selected, sq)) return;
    if (ownPiece(sq)) setSelected(sq === selected ? null : sq);
    else setSelected(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const f = FILES.indexOf(focus[0]);
    const r = Number(focus[1]);
    const dir = orientation === "w" ? 1 : -1;
    let nf = f;
    let nr = r;
    if (e.key === "ArrowUp") nr += dir;
    else if (e.key === "ArrowDown") nr -= dir;
    else if (e.key === "ArrowRight") nf += dir;
    else if (e.key === "ArrowLeft") nf -= dir;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(focus);
      return;
    } else if (e.key === "Escape") {
      setSelected(null);
      return;
    } else return;
    e.preventDefault();
    if (nf < 0 || nf > 7 || nr < 1 || nr > 8) return;
    const next = `${FILES[nf]}${nr}` as Square;
    setFocus(next);
    squareRefs.current.get(next)?.focus();
  }

  function squareFromPoint(x: number, y: number): Square | null {
    const el = document.elementFromPoint(x, y)?.closest("[data-square]");
    return (el?.getAttribute("data-square") as Square) ?? null;
  }

  function onPointerDown(e: PointerEvent, sq: Square) {
    if (!canMove || !ownPiece(sq) || e.button !== 0) return;
    setSelected(sq);
    const size = (boardRef.current?.getBoundingClientRect().width ?? 480) / 8;
    setDrag({ from: sq, x: e.clientX, y: e.clientY, size });
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY });
  }

  function onPointerUp(e: PointerEvent) {
    if (!drag) return;
    const to = squareFromPoint(e.clientX, e.clientY);
    const from = drag.from;
    setDrag(null);
    if (to && to !== from) tryMove(from, to);
  }

  const dragPiece = drag ? chess.get(drag.from) : null;
  const sqSize = drag?.size ?? 0;

  return (
    <div className="relative w-full max-w-[min(92vw,560px)] select-none" dir="ltr">
      <div
        ref={boardRef}
        role="grid"
        aria-label="לוח שחמט"
        className="grid aspect-square w-full touch-none grid-cols-8 overflow-hidden rounded-lg shadow-lg ring-1 ring-black/10"
        onKeyDown={onKeyDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {ranks.map((rank, ri) =>
          files.map((file, fi) => {
            const sq = `${file}${rank}` as Square;
            const piece = chess.get(sq);
            const light = (FILES.indexOf(file) + rank) % 2 === 0;
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isTarget = targets.has(sq);
            const label = `${sq}${piece ? ` ${PIECE_HE[piece.type]} ${piece.color === "w" ? "לבן" : "שחור"}` : ""}`;
            return (
              <button
                key={sq}
                type="button"
                data-square={sq}
                ref={(el) => {
                  if (el) squareRefs.current.set(sq, el);
                }}
                tabIndex={sq === focus ? 0 : -1}
                aria-label={label}
                aria-pressed={selected === sq}
                onFocus={() => setFocus(sq)}
                onClick={() => activate(sq)}
                onPointerDown={(e) => onPointerDown(e, sq)}
                className={[
                  "relative flex aspect-square items-center justify-center outline-none",
                  light ? "bg-board-light" : "bg-board-dark",
                  "focus-visible:z-10 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sky-500",
                ].join(" ")}
              >
                {isLast && <span className="absolute inset-0 bg-yellow-300/45" />}
                {selected === sq && <span className="absolute inset-0 bg-sky-400/50" />}
                {hintSquare === sq && <span className="absolute inset-0 animate-pulse bg-emerald-400/55" />}
                {checkSquare === sq && <span className="absolute inset-0 bg-[radial-gradient(circle,rgba(239,68,68,0.9)_0%,rgba(239,68,68,0)_70%)]" />}
                {isTarget && (
                  <span
                    className={
                      piece
                        ? "absolute inset-[4%] rounded-full border-[5px] border-black/25"
                        : "absolute h-[30%] w-[30%] rounded-full bg-black/25"
                    }
                  />
                )}
                {piece && !(drag && drag.from === sq) && (
                  <span
                    aria-hidden
                    className={`piece relative text-[min(10.5vw,60px)] leading-none ${piece.color === "w" ? "piece-white" : "piece-black"}`}
                  >
                    {GLYPH[piece.type]}
                  </span>
                )}
                {fi === 0 && (
                  <span aria-hidden className={`absolute left-0.5 top-0 text-[10px] font-semibold ${light ? "text-board-dark" : "text-board-light"}`}>
                    {rank}
                  </span>
                )}
                {ri === 7 && (
                  <span aria-hidden className={`absolute bottom-0 right-1 text-[10px] font-semibold ${light ? "text-board-dark" : "text-board-light"}`}>
                    {file}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {drag && dragPiece && (
        <span
          aria-hidden
          className={`piece pointer-events-none fixed z-50 leading-none ${dragPiece.color === "w" ? "piece-white" : "piece-black"}`}
          style={{ left: drag.x - sqSize / 2, top: drag.y - sqSize / 2, fontSize: sqSize * 0.85, width: sqSize, textAlign: "center" }}
        >
          {GLYPH[dragPiece.type]}
        </span>
      )}

      {promotion && (
        <div role="dialog" aria-label="בחר כלי להכתרה" className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
          <div className="flex gap-2 rounded-xl bg-white p-3 shadow-xl dark:bg-zinc-800" dir="rtl">
            {(["q", "r", "b", "n"] as const).map((p) => (
              <button
                key={p}
                type="button"
                autoFocus={p === "q"}
                aria-label={PIECE_HE[p]}
                onClick={() => {
                  const { from, to } = promotion;
                  setPromotion(null);
                  setSelected(null);
                  onMove(from + to + p);
                }}
                className={`piece flex h-16 w-16 items-center justify-center rounded-lg text-5xl hover:bg-zinc-200 dark:hover:bg-zinc-700 ${chess.turn() === "w" ? "piece-white" : "piece-black"}`}
              >
                {GLYPH[p]}
              </button>
            ))}
            <button type="button" onClick={() => setPromotion(null)} className="px-2 text-sm text-zinc-500">
              ביטול
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
