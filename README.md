# Tumbleworks — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Humaedi95/tumbleworks/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Humaedi95/tumbleworks/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Tumbleworks** is an original 2D physics sandbox game: a build-it, break-it
yard where you spawn crates, planks, wheels, balls, balloons, rockets and
bombs, rope them together, and watch your own verlet physics engine sort out
the mess. No network, no accounts — just you and gravity.

## How to play

- **Build:** pick a part in the toolbar (or press `1`–`7`), then click the yard to spawn it. Parts snap to a grid so towers stack neatly.
- **Drag** any part to pick it up and fling it. **Link** ropes two parts together. **Delete** removes one part. **Clear** sweeps the yard (targets stay).
- **Challenges:** stack a tower up to the gold flag line; knock all three purple target crates off their perch; launch a wheel or rocket vehicle across the pit.
- **Keys:** `Space` pause · `G` cycle gravity (Normal / Low / Moon / Zero-G) · `C` clear · `M` mute.

## The physics

A small verlet particle-and-constraint engine written from scratch
(`game/src/physics.js`): particles with previous positions, distance
constraints solved iteratively, ground/wall/platform collision, and
circle-vs-circle collision between parts. Balloons float, rockets thrust,
bombs explode, and every impact pops a synthesized WebAudio thud — no audio
files, no libraries, no external requests.

## How to run

Serve the `game/` folder with any static server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080/
```

## Layout

- `game/index.html` — page shell, toolbar, HUD, help text
- `game/src/main.js` — bootstrap, game loop, spawning, bombs, rockets
- `game/src/physics.js` — verlet engine (particles, constraints, collisions)
- `game/src/parts.js` — part factories (crate, plank, wheel, ball, balloon, rocket, bomb)
- `game/src/render.js` — canvas drawing: yard, bodies, ropes, effects
- `game/src/input.js` — mouse, keyboard and toolbar
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/challenges.js` — Tower, Knockdown and Gap Jump scoring
- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game running in a browser

Built for the [make.fun](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) bounty **best-physics-sandbox-game-20261129-0300** by A HUMAEDI, 2026. MIT licensed.
