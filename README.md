# Neon Ridge GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/albar-maker/neon-ridge-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/albar-maker/neon-ridge-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

https://make.fun/bounty/best-racing-game-20261202-2000

A complete, original top-down arcade racing game that plays offline in a desktop
browser from its own static files. Built for the make.fun bounty
[Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).

## Play

Serve `game/` with any static server and open `game/index.html`, or run:

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Drive with **arrow keys / WASD**, **Space** to use an item, **Shift** for nitro
(once the Nitro upgrade is bought), **P** pause, **R** restart, **M** mute.
Menus work with the mouse.

## What is in the game

- **3 original tracks** — Sunset Coast (sunny sweepers), Neon Ridge (night city
  hairpins), Ember Volcano (rain, long straights). Each is a closed spline loop
  with its own grip, weather, palette and decorations.
- **3 modes** — Grand Prix (6 cars, 3 laps), Time Trial (solo, best lap),
  Elimination (last car each lap is knocked out).
- **6 original cars** with different top speed, acceleration, grip and steering:
  Comet GT, Falcon S, Badger 4x4, Viper X, Rhino Heavy, Spark Mini.
- **Items and hazards** — Turbo, Shield and Oil pickups on glowing pads, oil
  slicks and cones on the road, car-vs-car bumps with spins.
- **Garage upgrades** — spend coins earned on track on Engine, Grip and Nitro.
  Progress (coins, upgrades, best laps, wins) saves on the machine.
- **Full HUD** — position, lap, race time, best lap, speed in km/h, nitro meter,
  item slot, live standings and a minimap.
- **Feel** — 3-2-1-GO light countdown, drift smoke, boost flames, sparks, speed
  lines, rain, night headlights, and a fully synthesised WebAudio soundscape
  (engine hum follows speed, no audio files).

## Layout

- `game/index.html` — the page; `game/style.css` — all styling
- `game/src/main.js` — bootstrap and game loop
- `game/src/game.js` — screens, race setup, HUD, results
- `game/src/tracks.js` — the three tracks and spline sampling
- `game/src/cars.js` — car roster, items, garage upgrades
- `game/src/physics.js` — car step, AI drivers, laps, collisions, hazards
- `game/src/render.js` — world camera, cars, particles, minimap
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/input.js` — keyboard and mouse input
- `game/src/save.js` — local progress saving
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=menu|race|garage|results`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
