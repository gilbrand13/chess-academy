// Copies the Stockfish WASM build (GPL-3.0, see THIRD_PARTY_LICENSES.md) into public/engine
// so the browser can load it in a Web Worker.
import fs from "node:fs";
import path from "node:path";

const src = path.join(process.cwd(), "node_modules/stockfish/bin");
const dest = path.join(process.cwd(), "public/engine");
fs.mkdirSync(dest, { recursive: true });
for (const f of ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"]) {
  fs.copyFileSync(path.join(src, f), path.join(dest, f));
}
fs.copyFileSync(path.join(process.cwd(), "node_modules/stockfish/Copying.txt"), path.join(dest, "COPYING.txt"));
console.log("Stockfish engine copied to public/engine");
