/// <reference lib="webworker" />
import { searchRoot } from "./simple";

self.onmessage = (e: MessageEvent<{ id: number; fen: string; depth: number; timeMs: number }>) => {
  const { id, fen, depth, timeMs } = e.data;
  const moves = searchRoot(fen, depth, timeMs);
  (self as unknown as Worker).postMessage({ id, moves });
};
