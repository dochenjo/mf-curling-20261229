# HAMMER TIME! — EMBER vs FROST CURLING

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dochenjo/mf-curling-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dochenjo/mf-curling-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**8 STONES PER END • REAL CURL PHYSICS • SWEEP TO BEND THE LINE**

A complete top-down curling match at the Pebble Palace: you skip the red
**Ember** rink against the blue **Frost** AI over 2, 4 or 8 ends. Aim with
the mouse and watch the dotted arc curl, charge the weight meter (guard /
draw / hit / peel zones are labelled), pick your handle turn, release — then
sweep with **S** to make the stone run farther and straighter, brush trail
polishing the ice behind it. Frost's skip reads the house and calls guards,
draws, freezes and takeouts out loud. Full rules: alternating delivery,
hammer throws last and passes to the team that didn't score, blank ends keep
the hammer, hogged stones are removed, only the closest stone's team counts,
and a tied match goes to an extra end.

## Play

Static files, no build step, no network. Serve `game/` and open it:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

Mouse aims · hold mouse / SPACE to charge weight, release to slide ·
hold S while sliding to sweep · Q/E handle turn · arrows fine-tune ·
P pause · M mute · R rematch. Sound is synthesised WebAudio (stone rumble,
takeout crack, brush hiss) — no audio files.

## Source layout

- `game/src/physics.js` — friction, late curl, sweeping, elastic collisions, scoring
- `game/src/match.js` — teams, ends, hammer, delivery order, score table
- `game/src/ai-opponent.js` — Frost's shot-calling brain (searches the same physics)
- `game/src/sheet-render.js` — pebbled ice, house rings, stones, sweepers, brush trail
- `game/src/hud.js` — scoreboard, weight meter, banners, title / how-to-play
- `game/src/input.js`, `game/src/audio.js`, `game/src/demo-scenes.js`, `game/src/main.js`

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged).

Entered on [make.fun](https://make.fun/?ref=ceh6w1e0&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards
