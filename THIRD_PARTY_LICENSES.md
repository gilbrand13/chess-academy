# Third-party licenses

Direct runtime dependencies (versions as installed on 2026-12-19). Copyright notices are kept in each package under `node_modules/`.

| Package | Version | License | Source |
|---|---|---|---|
| @prisma/adapter-pg | 7.10.1 | Apache-2.0 | https://github.com/prisma/orm |
| @prisma/client | 7.10.1 | Apache-2.0 | https://github.com/prisma/orm |
| better-auth | 1.7.31 | MIT | https://github.com/better-auth/better-auth |
| chess.js | 1.4.0 | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| next | 16.5.3 | MIT | vercel/next.js |
| pg | 8.23.1 | MIT | git://github.com/brianc/node-postgres |
| react | 19.3.1 | MIT | https://github.com/react/react |
| react-dom | 19.3.1 | MIT | https://github.com/react/react |
| server-only | 0.0.1 | MIT | https://reactjs.org/ |
| stockfish | 19.0.2 | GPL-3.0 | git://github.com/nmrugg/stockfish.js |
| zod | 4.6.7 | MIT | https://github.com/colinhacks/zod |

## Notes

- **Stockfish (GPL-3.0).** The browser downloads the Stockfish 19 WebAssembly build (`public/engine/`, copied from the `stockfish` npm package on install) and runs it in a separate Web Worker that talks to the app only over the UCI text protocol. The full license text is served at `/engine/COPYING.txt`, and the source is at https://github.com/official-stockfish/Stockfish and https://github.com/nmrugg/stockfish.js (19.0.2). Our reading is that this is an aggregate, not a derivative work, so the rest of the app does not have to be GPL. This is not legal advice; get one before any commercial use.
- **sharp / libvips (LGPL-3.0-or-later)** come in through Next.js image optimization (optional dependency, dynamically linked native library). The app does not use `next/image`.
- **Not used:** Chessground (GPL-3.0). The board is original code.
- **Pieces:** Unicode chess symbols drawn with the system font. No third-party piece artwork.
- **Puzzles:** all 20 are original (CC0-1.0), see `src/data/puzzles.ts`.
- **Fonts:** Heebo (SIL Open Font License 1.1), loaded through `next/font`.

Dev-only tools (TypeScript, ESLint, Vitest, Prisma CLI, tsx) are not shipped to users.
