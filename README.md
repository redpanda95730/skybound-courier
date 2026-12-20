# Skybound Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/redpanda95730/skybound-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/redpanda95730/skybound-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

An original, self-contained HTML5 flight game for make.fun's "best flight
game" bounty. No build step, no external assets, no network access — it runs
fully offline in any modern desktop browser.

You are a courier pilot in a little red propeller plane. Roll down the
runway, pull up to take off, then thread golden rings (+150, dead-centre
"Perfect ring" +250), collect star arcs (+60), dodge storm balloons and
spiky mines (near misses earn +40), and mind your fuel and airspeed — fly
too slowly and you stall. The world speeds up, hazards thicken, and the sky
cycles through morning, midday, sunset, night and dawn (~95 s). The HUD
shows score, distance, hearts, fuel, and SPD / ALT / HDG instruments.

## Controls

- ↑ / W climb · ↓ / S dive · → / D / Space throttle · ← / A brake
- Mouse / touch: hold and drag to steer
- Enter start · P pause · M mute · R restart

## Layout

- `game/index.html` — page shell; loads the classic scripts in `game/src/`
  (config, audio, state, input, spawning, update, render, hud, main), each
  with one job. All art is procedural canvas drawing; all sound is
  synthesized with WebAudio.
- `main.ts` — entry hand-in: copies `game/` and `screenshots/` to `/output`
  (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored
  make.fun library in `vendor/makefun-game.ts` (kit copy, unchanged).
- `screenshots/` — three real browser renders of the game (cover first);
  `shots.json` lists the `?shot=` staging each was taken with.
- `serve.ts` — tiny local static server: `node serve.ts`, then open
  http://localhost:8080.

## Run locally

```sh
node serve.ts                       # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```
