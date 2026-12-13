# Duskwater Angler

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xuyesite/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xuyesite/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A quiet fishing game on a mountain lake, built for
[make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200).
Twelve kinds of fish keep their own spots and hours: dawn trout in the
reeds, dusk pike on the prowl, catfish and glass eels after dark, and
something golden in the lily cove if the light is right. Every cast spends
a slice of the day, so where and when you fish is the game.

## How to play

- **Aim** with the mouse: Dock Shallows, Reed Bed, Lily Cove, or the Deep
  Hole. Each spot holds different fish.
- **Cast**: hold **Space** (or the mouse) to charge, release when the bar
  meets the aim mark to land it there. A better rod throws farther and
  straighter.
- **Wait**: nibbles dip the bobber — striking then spooks the fish. When it
  plunges and the **!** shows, strike fast.
- **Fight**: hold to reel, release to let it run. Watch the tension bar:
  pinned in the red, the line sings and snaps. A thrash means a run is
  coming — ease off before it goes, then wind while it rests.
- **Log [L]** tracks all twelve species, your counts and personal bests,
  and what today has been worth. **Shop [B]** sells rod, line, lure, bait
  and lantern upgrades; gear changes the cast, the fight, and what comes
  to look.
- The day runs 05:00–22:00. **N** ends it early; the report sums up the
  day, then you sleep and fish the dawn. Rain stirs the lake and the rare
  fish. **H** help, **M** sound.

Progress (coins, gear, log) is kept in your browser between visits.

## Play it

```bash
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is static
files under `game/` — no build step, no network requests, everything it
loads lives in `game/`. All art is drawn in code and all sound is
synthesised in code; the game ships no image, audio or font files.

## Shots

`shots.json` lists the four staged moments in `screenshots/`:
`?shot=hooked` (a northern pike running at dusk, line singing),
`?shot=bite` (a dawn trout taking the bait in the reeds),
`?shot=catch` (the golden koi, new to the log) and `?shot=log` (the
angler's log, nine species in). All are real renders of this game's own
code, same seed every time.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (Node 22, standard library).
- `game/index.html` — the page, a 1280×720 canvas.
- `game/src/config.js` — spots, species, gear, tuning, sky palettes.
- `game/src/random.js` — the seeded random generator.
- `game/src/state.js` — coins, gear, species log, saving.
- `game/src/fishing.js` — cast, bite and fight simulation.
- `game/src/scene.js` — sky, water, mountains, dock, weather.
- `game/src/sprites.js` — the twelve fish, the angler, rod and bobber.
- `game/src/ui.js` — HUD, meters, catch card, log, shop, day report.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — synthesised sound, no audio files.
- `game/src/main.js` — boot, loop, modes, staged shots.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
