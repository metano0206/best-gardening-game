# SUNSPROUT GARDEN — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/metano0206/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/metano0206/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Bounty: [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) on make.fun.

SUNSPROUT GARDEN is a complete gardening game that runs through four seasons. You tend 24 beds: sow seeds, water them every day, and pick each crop when it is ripe. Six crops grow on different schedules and love different seasons — quick carrots for spring, tall sunflowers for summer, heavy pumpkins for autumn — so what you plant now is a real choice about what the season rewards. Wet soil carries between days, rain waters the beds for free, and out-of-season crops grow at half speed. Coins from selling your harvest buy more seeds, and the daily order board pays a bonus for the crop it asks for. Aphids settle on beds and stall growth until you squish them, every harvest makes compost that hurries the next crop along, and bees visit tall sunflowers and leave honey coins. The goal is the Harvest Festival: earn 300 coins by the end of autumn.

## How to play

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

| Action | Key / mouse |
| --- | --- |
| Use the current tool on a bed | Click |
| Tools: watering can, seeds, hand, shovel | 1 – 4 |
| Choose a seed (also switches to planting) | 5 – 0, or click a seed row |
| Buy one seed | Click the + on a seed row |
| End the day (crops grow, weather changes) | Space or Enter |
| Sell the whole harvest basket | X, or the SELL ALL button |
| Pause | P |
| Mute | M |

Start with Enter, Space or a click. Each day ends with a summary of what grew and what tomorrow's weather will be; each season turns with its own palette and a fanfare. The best festival score is kept in the browser.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library.
- `serve.ts` — a tiny local server for play-testing.
- `game/index.html` — the page: one 1280x720 canvas.
- `game/style.css` — the page's minimal styling.
- `game/src/config.js` — tuning numbers, seasons, weather, layout and tools.
- `game/src/random.js` — seeded mulberry32 random, so a seed replays the same garden.
- `game/src/crops.js` — the six crops: growth time, prices and favourite seasons.
- `game/src/state.js` — the garden rules: beds, coins, orders, pests, bees and the day cycle.
- `game/src/input.js` — keyboard and mouse input, edge-triggered so a press is one action.
- `game/src/audio.js` — WebAudio-synthesised effects and a quiet plucked melody; no audio files.
- `game/src/render.js` — all drawing: beds and crops at five growth stages, the gardener with her watering can, the seed shop, the harvest basket and the season calendar.
- `game/src/shots.js` — the four deterministic screenshot scenes, staged by hand from real garden states.
- `game/src/main.js` — boot and the fixed-timestep loop; `?shot=<name>` renders one scene for a screenshot.
- `screenshots/` — four real renders of the game (summer cover, spring planting, harvest, autumn).
- `shots.json` — the screenshot file names and their `?shot=` queries.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from the kit unchanged.

## Verify

```sh
node --check game/src/*.js
```

Serve it and open `http://localhost:8080/?shot=cover&seed=1` (or `plant`, `harvest`, `autumn`) to see each staged scene.
