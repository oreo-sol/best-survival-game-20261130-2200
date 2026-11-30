# Pulau Karang — Survive the Reef Isle

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-entry-green)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-game-orange)](https://make.fun)

Referral code: `xs5f8xt5`

A castaway survival game for make.fun's **best survival game** bounty. Washed
up on a remote Indonesian reef island, survive five days, build a signal fire,
and flag down the rescue boat at dawn.

## How to play

- **WASD / arrows** — move
- **Click / E** — gather (chop palms, mine stone, pick berries) and fight
- **Space** — attack
- **1–6** — craft: Stone Axe, Spear, Torch, Campfire, Shelter, Signal Fire
- **Q** — eat (cooked fish, berries, raw fish)
- **C** — cook fish at the campfire
- **F** — light / douse the torch
- **M** — mute

## The survival loop

Gather wood, stone, berries and fibre → craft tools → the axe lets you gather
faster, the spear lets you fight, the torch keeps wolves off at night →
campfire cooks food and shelters you → shelter slows hunger → signal fire on
day 5 brings the rescue boat at dawn. Boars charge by day; wolves hunt by
night. Rain squalls roll in with the wind. Every choice spends one resource
to save another: eat raw now or cook later, burn wood for fire or save it for
shelter.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Screenshots: `?shot=day`, `?shot=night`, `?shot=build`, `?shot=title`
(each with an optional `&seed=N`). Each preset stages a real state of the
game — a seeded world, honest inventory and crafts, creatures where the rules
would put them — and freezes it for the shot.

## Screenshots

- `1-day.jpg` — cover: morning gathering, campfire built, boar at the treeline
- `2-night.jpg` — wolves closing in, torch lit, rain squall
- `3-craft.jpg` — shelter and signal fire raised in the afternoon
- `4-title.jpg` — the title screen

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — island, weather, day/night
- `game/src/player.js` — the castaway, health, hunger, inventory
- `game/src/creatures.js` — boars, wolves, crabs
- `game/src/crafting.js` — recipes
- `game/src/audio.js` — WebAudio synth sounds, no audio files
- `game/src/hud.js` — HUD, title and end screens
- `game/src/render.js` — canvas drawing, light and weather
- `game/src/shots.js` — `?shot=` screenshot presets
- `game/src/main.js` — game loop and input
- `main.ts` — the make.fun entry program (copies game/ + screenshots/ to
  /output and writes dossier.json)
- `vendor/makefun-game.ts` — the kit's library, unchanged

All art is drawn in code and all sound is synthesized in code — the game
loads nothing over the network.
