# make-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aris99i/make-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aris99i/make-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**EMBERKEEPER** — an original arcade game: you are the Keeper of the last light, a flame-orb adrift in a dark sea. Catch the falling embers, blast the gloomshards that hunt you, and graze danger for double points. Every wave comes faster, and every fifth wave brings a Herald. Score at the top, lives in the corner, wave number on the right, and a game over that shows your final score.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

Move with the mouse or WASD, hold click or Space to fire. P pauses, M mutes, R restarts instantly. Screenshots live in `screenshots/`; the hand-in program is `main.ts` (Node 22, standard library only).

## How to play

- **Embers** fall from every gloomshard you blast (65% chance; the Herald drops five). Catch one for 10 points, and your combo climbs: each pickup adds ×0.1, up to ×3.0.
- **Graze:** catch an ember within 120 px of a live enemy and it pays double — the risk is the point.
- **Waves** grow by two enemies each time and get 5% faster per wave; clearing one pays a 50 × wave bonus. Every fifth wave a **Herald** arrives: 14 HP, worth 500, and it spawns shards until you burn it down.
- **Lives:** three flames, top left. A hit costs one flame and resets your combo; 1.6 s of invulnerability follows each hit. Lose all three and the game over screen shows your final score, waves cleared, best combo, embers, grazes and shards blasted.

## Files

- `game/index.html` — the shell; `game/src/` — the game, one file per job (`config`, `random`, `audio`, `input`, `world`, `render`, `shots`, `main`).
- `game/src/shots.js` — the four screenshot scenes (`?shot=start|play|herald|end`): each plays the real rules forward with an autopilot, so every screenshot is a frame of a real game, not a mockup.
- `screenshots/` — the four staged renders, 1280×800 JPEGs.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output dir and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pps563g6&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
