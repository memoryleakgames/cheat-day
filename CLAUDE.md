# Cheat Day

Studio-wide rules (stack, look, palette, tone, git) are in `../CLAUDE.md`. This file adds game-specific detail.
Repo `memoryleakgames/cheat-day` (public, created 5 Dec 2026), served by GitHub Pages from `main` at
https://memoryleakgames.com/cheat-day/, so pushing to `main` publishes: ask first. The home page card is still Coming soon. `DESIGN.md` summarises the design the owner approved on 5 Dec 2026
(full doc: https://claude.ai/artifact/KXiXPYiqvwfJCWqWmbxopF); change it when the rules change.
Writing review doc (all player-facing copy, from writing.js, 5 Dec 2026): https://claude.ai/artifact/Kjpr6kiprF9iXbqEfqWwHt

## What it is
A sideways bullet-hell shooter where the enemy is your phone (spam texts, robocalls, the group chat, the Extended
Warranty Mothership). Brutally hard without cheats (1 life, the whole ship is the hitbox); a big flashing CHEATS button
makes it a cakewalk with full points and trophies. Play area: neon vector lines on black (its own world); menus, HUD
chips and buttons: the studio frame.

## Layout
Classic scripts sharing `window.CD`; load order writing, audio, vector, game, stages, card, main.
- `js/writing.js` – ALL player-facing writing: screen copy, stage names, enemy labels (stroke font: capitals, digits,
  `. , ! ? ' - + : / @ $ % *` only), announcer lines, continue lines, results lines, the 8 cheats (name, code, desc,
  emoji), 15 trophies, share text.
- `js/vector.js` – `CD.COL` (play-area palette), `CD.SHAPES` (unit polylines), `CD.glow` (wide faint + thin bright
  stroke; no canvas blur), the stroke font (`CD.textPath`), big-head faces.
- `js/game.js` – the rules engine and renderer, no DOM: `CD.TUNING` (all numbers), `CD.ENEMY`, `new CD.Run({cheats,
  onEvent})`, `start(stage)`, `update(dt, input)`, `setCheat`, `bomb`, `continueStage`, `CD.render(ctx, run, scale)`.
  The world is 360 units tall; `run.W` follows the screen shape.
- `js/stages.js` – `CD.STAGES`: three ~90 s scripted stages (`[time, spawn]` events) and the boss stage.
  Boss phases live in `updateBoss` in game.js (spiral + fans; 14 s shield with walls and hold music; final storm).
- `js/audio.js` – Web Audio sound effects and a small step sequencer: loops `stage`, `stage2`, `stage3`, `boss`,
  `hold` (all original). Mute in localStorage `cheatday.muted`.
- `js/card.js` – `CD.sceneCanvas` (a real demo frame of the boss fight), `drawShare` (1080x1080), `drawPreview`.
- `js/main.js` – screens (body class `st-*`), input, typed codes, HUD, announcer, trophies, results, sharing.
  Console helpers: `CD.debug.stage(n)`, `.boss()`, `.win()`, `.die()`, `.run()`.
- `tools/make_images.py` – renders `images/social-card.png` (1200x630), `images/home-card.png` (1200x675) from
  `social/card.html` and `icons/` from `tools/icon.html` with headless Edge. Re-run after the look changes.

## Rules worth knowing
- Cheats never change the score. Cheats chosen on the title screen carry into the run; `run.used` records every cheat
  turned on during a run (share emoji, trophies).
- Typed codes: arrows are U D L R; every code ends in a letter or digit that isn't a control key (W A S D X C P M are
  taken), so dodging can't trigger one by accident. Codes are our own (not any real game's).
- Death without lives left → Continue? (10 s) → restart the stage with the score it started with. 99 lives respawns in place.
- Saved in localStorage only: `cheatday.trophies`, `cheatday.best`, `cheatday.muted`.
- Short screens (`max-height: 430px`): menus put buttons in a right-hand column; the cheats and trophy lists scroll.
  Check every menu at 700x260 after layout changes. The arcade link sits top-left and only shows on the title screen.
- Testing tip: the Browser pane throttles animation when hidden; step `CD.debug.run().update(1/60, {})` in a loop.
- Run locally: `python -m http.server 8000` here, or open `index.html` from disk.
