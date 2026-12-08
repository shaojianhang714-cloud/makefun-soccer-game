# Golden Hour Street Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/shaojianhang714-cloud/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/shaojianhang714-cloud/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Golden Hour Street Soccer — a complete original 5-a-side soccer game.
Sunset FC (orange) take on Harbor FC (blue) under the floodlights: two
minutes on the clock, a crowd that jumps when the ball crosses the line,
and a match that ends at full time.

## How it plays

- You control the Sunset player nearest the ball (gold ring). Control
  switches automatically as play moves.
- **WASD / arrow keys** move, **Shift** sprints (watch the stamina bar),
  **X** passes to the best-placed team-mate, **Space** hold to charge a
  shot and release to shoot — or **click** anywhere to shoot at that spot.
- Shots rise off the grass; the keeper guards the line and rushes out for
  loose balls; team-mates push up in support and press when you lose it.
- Goals pause play for a celebration, then the conceding team kicks off.
  At 0:00 the whistle blows twice and the full-time screen shows the
  result. **R** starts a new match, **P** pauses.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome. No network request,
no build step: plain static files under `game/`.

## Files

- `game/src/config.js` — pitch, teams, speeds, stamina and ball tuning
- `game/src/random.js` — seeded random for deterministic screenshots
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesised whistle, kick and crowd sounds
- `game/src/ball.js` — ball physics, rising shots, posts and goal-line test
- `game/src/players.js` — players, formation, pressing and keeper AI
- `game/src/match.js` — kick-off, clock, score, goals and full time
- `game/src/render.js` — crowd, pitch, players, ball, scoreboard, screens
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=`)
- `game/src/main.js` — boot and the fixed-step game loop

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

---

Entered on [make.fun](https://make.fun/?ref=YOUR_REFERRAL_CODE&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards
