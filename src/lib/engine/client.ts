"use client";
/**
 * Browser engine: Stockfish 19 (WASM, single thread) in a Web Worker, with a small
 * built-in engine as fallback if Stockfish cannot load. Never blocks the UI thread.
 */
import { Chess } from "chess.js";
import { getLevel } from "./levels";

export type EngineKind = "stockfish" | "fallback";

export interface EngineLine {
  uci: string;
  /** Centipawns from the side to move; mates are +/-100000 minus plies. */
  score: number;
}

const STOCKFISH_URL = "/engine/stockfish-19-lite-single.js";
const LOAD_TIMEOUT_MS = 10000;

class StockfishWorker {
  private worker: Worker;
  private listeners: ((line: string) => void)[] = [];
  private queue: Promise<unknown> = Promise.resolve();

  constructor() {
    this.worker = new Worker(STOCKFISH_URL);
    this.worker.onmessage = (e: MessageEvent) => {
      const line = typeof e.data === "string" ? e.data : String(e.data);
      for (const l of [...this.listeners]) l(line);
    };
  }

  private waitFor(predicate: (line: string) => boolean, timeoutMs: number, onLine?: (l: string) => void) {
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners = this.listeners.filter((l) => l !== listener);
        reject(new Error("engine timeout"));
      }, timeoutMs);
      const listener = (line: string) => {
        onLine?.(line);
        if (predicate(line)) {
          clearTimeout(timer);
          this.listeners = this.listeners.filter((l) => l !== listener);
          resolve(line);
        }
      };
      this.listeners.push(listener);
    });
  }

  send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  async init() {
    const ready = this.waitFor((l) => l === "uciok", LOAD_TIMEOUT_MS);
    this.send("uci");
    await ready;
    this.send("setoption name Hash value 16");
    this.send("setoption name Threads value 1");
    const ok = this.waitFor((l) => l === "readyok", LOAD_TIMEOUT_MS);
    this.send("isready");
    await ok;
  }

  /** Runs one search. Searches are serialized. */
  analyse(fen: string, opts: { skill: number; movetimeMs?: number; depth?: number; multipv: number }) {
    const run = async () => {
      const lines = new Map<number, EngineLine>();
      this.send(`setoption name Skill Level value ${opts.skill}`);
      this.send(`setoption name MultiPV value ${opts.multipv}`);
      this.send(`position fen ${fen}`);
      const done = this.waitFor(
        (l) => l.startsWith("bestmove"),
        (opts.movetimeMs ?? 5000) + 15000,
        (l) => {
          const m = l.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
          if (m) {
            const v = Number(m[3]);
            const score = m[2] === "cp" ? v : v > 0 ? 100000 - v : -100000 - v;
            lines.set(Number(m[1]), { uci: m[4], score });
          }
        },
      );
      const limits = [opts.depth ? `depth ${opts.depth}` : "", opts.movetimeMs ? `movetime ${opts.movetimeMs}` : ""].join(" ");
      this.send(`go ${limits}`);
      const best = await done;
      const bestUci = best.split(" ")[1];
      const sorted = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      if (sorted.length === 0 && bestUci && bestUci !== "(none)") sorted.push({ uci: bestUci, score: 0 });
      return sorted;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  terminate() {
    this.worker.terminate();
  }
}

class FallbackWorker {
  private worker: Worker;
  private seq = 0;
  constructor() {
    this.worker = new Worker(new URL("./simple.worker.ts", import.meta.url), { type: "module" });
  }
  analyse(fen: string, depth: number, timeMs: number): Promise<EngineLine[]> {
    const id = ++this.seq;
    return new Promise((resolve) => {
      const handler = (e: MessageEvent<{ id: number; moves: EngineLine[] }>) => {
        if (e.data.id !== id) return;
        this.worker.removeEventListener("message", handler);
        resolve(e.data.moves.map((m: { uci: string; score: number }) => ({ uci: m.uci, score: m.score })));
      };
      this.worker.addEventListener("message", handler);
      this.worker.postMessage({ id, fen, depth, timeMs });
    });
  }
  terminate() {
    this.worker.terminate();
  }
}

export class ChessEngine {
  kind: EngineKind = "stockfish";
  private sf: StockfishWorker | null = null;
  private fb: FallbackWorker | null = null;

  /** Loads Stockfish; on failure switches to the fallback engine. Resolves with the engine kind. */
  async init(): Promise<EngineKind> {
    try {
      if (typeof WebAssembly !== "object") throw new Error("no wasm");
      this.sf = new StockfishWorker();
      await this.sf.init();
      this.kind = "stockfish";
    } catch {
      this.sf?.terminate();
      this.sf = null;
      this.fb = new FallbackWorker();
      this.kind = "fallback";
    }
    return this.kind;
  }

  /** Chooses the bot's move for a level (1-8). */
  async botMove(fen: string, level: number): Promise<string> {
    const cfg = getLevel(level);
    const chess = new Chess(fen);
    const legal = chess.moves({ verbose: true });
    if (cfg.errorKind === "random" && Math.random() < cfg.errorRate) {
      const m = legal[Math.floor(Math.random() * legal.length)];
      return m.from + m.to + (m.promotion ?? "");
    }
    const multipv = cfg.errorKind === "top3" ? 3 : 1;
    let lines: EngineLine[];
    if (this.sf) {
      lines = await this.sf.analyse(fen, { skill: cfg.skill, movetimeMs: cfg.movetimeMs, depth: cfg.depth, multipv });
    } else {
      lines = await this.fb!.analyse(fen, cfg.fallbackDepth, Math.max(300, cfg.movetimeMs));
    }
    if (lines.length === 0) {
      const m = legal[0];
      return m.from + m.to + (m.promotion ?? "");
    }
    if (cfg.errorKind === "top3" && Math.random() < cfg.errorRate) {
      const top = lines.slice(0, 3);
      return top[Math.floor(Math.random() * top.length)].uci;
    }
    return lines[0].uci;
  }

  /** Strong analysis, for hints and post-game review. */
  async analyse(fen: string, opts: { movetimeMs?: number; depth?: number; multipv?: number } = {}): Promise<EngineLine[]> {
    if (this.sf) {
      return this.sf.analyse(fen, { skill: 20, movetimeMs: opts.movetimeMs, depth: opts.depth, multipv: opts.multipv ?? 1 });
    }
    return this.fb!.analyse(fen, 3, opts.movetimeMs ?? 800);
  }

  dispose() {
    this.sf?.terminate();
    this.fb?.terminate();
  }
}
