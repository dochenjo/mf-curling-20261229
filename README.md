# HAMMER TIME! — THE PEBBLE CUP (EMBER vs FROST CURLING)

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dochenjo/mf-curling-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dochenjo/mf-curling-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**5 AI SKIPS • 5 SHOT CALLS • 5 ICE CONDITIONS • 8 STONES PER END • SWEEP TO BEND THE LINE**

A complete top-down curling game at the Pebble Palace, built around the
**Pebble Cup**: a five-rink ladder of named Frost skips — Rue Larkin the
Rookie, Cole Brann, Ines Varga the Ice Reader, Mara Quill the Hammer Queen,
and the Frost Sovereign. Win a match (2, 4 or 8 ends) to climb; each rung's
skip throws with less human error and the ice itself changes — pebbled and
slow, keen and fast, curly with a late bend, glassy, championship wild —
and the dotted aim arc always tells the truth about tonight's ice because
it runs the same physics. Before each delivery you **call the shot**
(keys 1-5: GUARD / DRAW / FREEZE / TAKEOUT / PEEL); after it rests the game
grades whether the stone did what you called, the **shot tracer** keeps its
true path on the ice (**T** replays it), and six badges (Button!, Takeout
Artist, Guardian, Sweep Master, Steal!, Cup Climber) reward the rink craft.
Aim with the mouse, charge the weight meter (guard / draw / hit / peel
zones labelled), pick your handle turn, release — then sweep with **S** to
make the stone run farther and straighter, brush trail polishing the ice
behind it. Frost's skip reads the house and calls guards, draws, freezes
and takeouts out loud. Full rules: alternating delivery, hammer throws last
and passes to the team that didn't score, blank ends keep the hammer,
hogged stones are removed, only the closest stone's team counts, and a
tied match goes to an extra end.

## Play

Static files, no build step, no network. Serve `game/` and open it:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

Mouse aims · keys 1-5 call the shot · hold mouse / SPACE to charge weight,
release to slide · hold S while sliding to sweep · Q/E handle turn ·
arrows fine-tune · T replay tracer · C practice rink (title screen) ·
P pause · M mute · R rematch. Sound is synthesised WebAudio (stone rumble,
takeout crack, brush hiss) — no audio files.

## Source layout

- `game/src/physics.js` — friction, late curl, sweeping, elastic collisions, scoring, ice conditions
- `game/src/tournament.js` — Pebble Cup ladder: 5 named skips, 5 ice conditions, 6 badges
- `game/src/shot-calls.js` — 5 shot calls, call grading, shot tracer + replay, ticker
- `game/src/match.js` — teams, ends, hammer, delivery order, score table, cup progression
- `game/src/ai-opponent.js` — Frost's shot-calling brain (searches the same physics; error shrinks up the ladder)
- `game/src/sheet-render.js` — pebbled ice, house rings, stones, sweepers, brush trail, tracer
- `game/src/hud.js` — scoreboard, cup ladder panel, shot-call card, weight meter, ticker, title
- `game/src/input.js`, `game/src/audio.js`, `game/src/demo-scenes.js`, `game/src/main.js`

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged).

Entered on [make.fun](https://make.fun/?ref=ceh6w1e0&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards
