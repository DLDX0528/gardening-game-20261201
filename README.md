# Sunny Plot — a little gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/DLDX0528/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/DLDX0528/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Run a little 12-bed garden through spring, summer, autumn and winter.
Pick seeds, plant them, keep the beds watered, and harvest at the right
moment — crops pay 1.5× in their favourite season, and thirsty beds stop
growing, so rain is a gift. Earn coins, buy more seeds, and finish quests.

## How to play

- **Click a seed card** to pick it, then click an empty bed to plant.
- **Right-click a seed card** to buy one seed.
- **W** switches to the watering can; click a bed to water it (watered beds
  grow overnight, thirsty ones do not).
- **H** switches to the harvest basket; click a ripe bed to harvest it.
  Ripe crops can be clicked to harvest no matter which tool is active.
- **Space** (or the 🌙 End Day button) ends the day: crops grow, water
  drops, the season advances every 10 days, and the next day's weather
  is rolled (about 22% rain — rain soaks every bed for free).
- **1–5** pick seeds, **Q/W/H** switch tools, **arrow keys** walk the
  gardener around the bottom grass, **M** mutes the sound.
- Progress auto-saves to the browser's localStorage.

## Crops

| Crop | Seed | Sells for | Yield | Grows in | Loves |
|------|------|-----------|-------|----------|-------|
| Lettuce 🥬 | 3🪙 | 9🪙 | 2 | 2 days | Spring |
| Carrot 🥕 | 4🪙 | 12🪙 | 2 | 3 days | Winter |
| Sunflower 🌻 | 6🪙 | 16🪙 | 1 | 3 days | Summer |
| Tomato 🍅 | 8🪙 | 24🪙 | 2 | 4 days | Summer |
| Pumpkin 🎃 | 10🪙 | 34🪙 | 1 | 5 days | Autumn |

Harvest value = sell price × yield × 1.5 in the crop's favourite season.

## Files

- `game/index.html` — page skeleton (sidebar panels, canvas, toolbar)
- `game/style.css` — all layout and panel styles
- `game/src/crops.js` — crops, seasons, harvest math
- `game/src/state.js` — game state, season math, save/load
- `game/src/garden.js` — rules: plant, water, harvest, buy, quests, end day
- `game/src/render.js` — Canvas 2D drawing (beds, plants, gardener, weather)
- `game/src/input.js` — mouse and keyboard bindings
- `game/src/audio.js` — WebAudio synth sound effects, no audio files
- `game/src/shots.js` — screenshot presets and the 14-check self-test
- `game/src/main.js` — startup, HUD, tool handling, main loop
- `main.ts` — submission program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game in a headless browser

## Run it locally

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step, no network requests, no external files.

Self-test: open `game/index.html?selftest=1` — it should report
`SELFTEST 14/14`. Screenshot presets: `?shot=cover`, `?shot=plant`,
`?shot=harvest`, `?shot=autumn`.

Build the submission output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
