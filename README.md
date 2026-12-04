# STARFALL CHARTER: 240 sectors, 100 anomaly kinds, 80 mission patterns, 12 bosses, 240 medals, 8 modes

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wantorieta15/space-exploration-akun1/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wantorieta15/space-exploration-akun1/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game for the [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) bounty on make.fun, by [@walta-exchange](https://make.fun).

## What it is

You are a Charter pilot mapping a seeded galaxy of **240 sectors** across 12 regions. Fly with WASD, aim with the mouse, fire with a click. Scan **100 anomaly kinds**, work **80 mission patterns**, fight **12 bosses** (one per region, three phases each), earn **240 chart medals**, and pick from **8 modes**: Survey, Salvage, Escort, Hunt, Race, Defense, Trade, Boss Rush.

- **Ship**: 5 upgradeable systems (Hull, Engine, Scanner, Cannon, Cargo), 5 tiers each, bought at stations.
- **Resources**: credits, helium-3, titanium, xenocrystals — all four shown live in the HUD.
- **Discovery log**: every scan, chart, salvage, kill and medal is written to the log, bottom-left.
- **Codex**: press C for the Charter Codex — region guides, anomaly field notes, boss dossiers.
- **Galaxy atlas**: press M for the 240-sector map; `[` / `]` jumps sectors.

## Determinism

The galaxy, spawns and shot scenes come from one seeded RNG (mulberry32) with a fixed 1/60 s timestep. There is no `Math.random()`, `Date.now()` or `performance.now()` in the simulation path: two runs with the same seed and inputs hash identically, bit for bit.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. Screenshots live in `screenshots/` (real renders of the game's own code, `?shot=start|play|map|end&seed=1`).

## Layout

- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/` — the playable game, plain static files, no libraries, no network.
- `game/src/` — one file per job: `config`, `random`, `galaxy`, `anomalies`, `missions`, `bosses`, `medals`, `modes`, `upgrades`, `ship`, `engine`, `render`, `input`, `audio`, `shots`, `codex`, `main`.
- `screenshots/` — 4 real renders.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## License

MIT — see `LICENSE`.
