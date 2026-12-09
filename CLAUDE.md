# Cheat Day

Studio-wide rules (stack, look, palette, tone, git) are in `../CLAUDE.md`. This file adds game-specific detail.
Repo `memoryleakgames/cheat-day` (public, created 5 Dec 2026), served by GitHub Pages from `main` at
https://memoryleakgames.com/cheat-day/, so pushing to `main` publishes: ask first. The home page spotlight card uses `images/home-card.png` (copied to `site/images/cheat-day.png`; copy it again after re-rendering). `DESIGN.md` summarises the design the owner approved on 5 Dec 2026
(full doc: https://claude.ai/artifact/KXiXPYiqvwfJCWqWmbxopF); change it when the rules change.
Writing review doc (all player-facing copy, from writing.js, 5 Dec 2026): https://claude.ai/artifact/Kjpr6kiprF9iXbqEfqWwHt

## What it is
A sideways bullet-hell shooter where the aliens from the arcade game you never beat as a kid grew up too (Grunts with
lanyards, Burnouts, Reply-alls, Helicopter parents...; boss: The Mortgage). Theme revised after the owner's first
playtest (5 Dec 2026): the joke is in how the aliens look and behave, not in text on them. Brutally hard without cheats (1 life, the whole ship is the hitbox); a big flashing CHEATS button
makes it a cakewalk with full points and trophies. Play area (since 5 Dec 2026): the flat look, a muted plan view per
stage with opaque flat-icon objects from that setting standing in for the aliens; the first neon look (vector lines on
black) stays behind `?neon`. Menus, HUD chips and buttons: the studio frame.

## Layout
Classic scripts sharing `window.CD`; load order writing, audio, vector, sprites, flat, game, stages, card, main.
- `js/writing.js` – ALL player-facing writing: screen copy, stage names, the aliens (name, line, stat: intro cards and
  field guide), play-area labels (stroke font: capitals, digits, `. , ! ? ' - + : / @ $ % *` only), announcer lines,
  stage clear card, continue lines, results lines, the 8 cheats (name, code, desc, emoji), 16 trophies, share text.
- `js/vector.js` – `CD.COL` (play-area palette), `CD.glow` (wide faint + thin bright stroke; no canvas blur), the
  stroke font (`CD.textPath`), big-head faces.
- `js/sprites.js` – `CD.drawSprite(ctx, type, x, y, r, o)`: each alien is a body (own colour) plus one grown-up prop
  (second colour), facing left; `CD.drawShip` (the player's fighter, wings tilt with `bank`), `CD.drawCoffee` (power-up).
- `js/flat.js` – the default look (`CD.FLAT`, off with `?neon`): muted plan-view floor drawn once and
  scrolled slowly, opaque flat-icon sprites with a thin ink outline, bullets styled to what fired them. Every stage
  has a floor plan (high street, office, wedding reception, suburb) and turns its aliens into that setting's objects,
  stage by stage (`CD.FLAT_MAP`, `CD.flatId(stage, type)`): cones, bus, e-scooters; sticky notes, filing cabinet,
  stapler, printer, office chair; place cards, bouquet, champagne flutes, wedding cake with slices, microphone; the
  boss is the house. Added 9 Dec 2026: pigeons and umbrellas (commute), laptop on a call and water cooler (office),
  photographer drone and DJ speaker (wedding), all drawn in code like the rest. The bosses are the exception: painted
  WebP frames in `images/boss/` (cut from Gemini art, source sheets outside the repo in `../cheat-day-art-ref/`),
  one per damage stage, loaded per boss by `CD.loadBossArt`, with code-drawn moving parts and fallbacks. Writing in `TEXT.flatEnemies` keyed by flat id; met objects in `cheatday.met-flat` (the field
  guide lists `CD.FLAT_IDS`). `vector.js`/`sprites.js` and the neon branches in game.js are the `?neon` look.
- `js/game.js` – the rules engine and renderer, no DOM: `CD.TUNING` (all numbers), `CD.ENEMY`, `new CD.Run({cheats,
  onEvent})`, `start(stage)`, `update(dt, input)`, `setCheat`, `bomb`, `continueStage`, `CD.render(ctx, run, scale)`.
  The world is 360 units tall; `run.W` follows the screen shape.
- `js/stages.js` – `CD.STAGES`: three ~90 s scripted stages (`[time, spawn]` events, plus `pair` for plus-ones and
  `family` for a helicopter parent and kids) and the boss stage. Each stage brings in its new aliens one at a time.
  Boss phases live in `updateBoss` in game.js (spiral + fans; 14 s shield with walls and hold music; final storm;
  bills come from the mailbox, lawnmowers from the garage in the last phase). The alternate boss, The Minivan
  (`updateVan`: car seats, a road-trip phase of luggage walls it can be hurt in, then "Check engine"), replaces The
  Mortgage one run in three once you've beaten the game (`pickBoss` in main.js; `?boss=minivan` or
  `CD.debug.boss("minivan")` to test). Stage names for the last stage come from `CD.stageText(run, i)`.
  Alien behaviours (bursts, splitting, U-turns, orbiting shielded kids, sad partners, flocks that scatter, the
  umbrella's shield, laptop beams, the cooler's chat circle, the drone from behind, the speaker on the beat via
  `CD.sound.untilBeat`) live in `updateEnemies`/`damage`/`collide`.
  Each stage has its own dim backdrop in `BACKDROP` in game.js.
- `js/audio.js` – Web Audio sound effects and a small step sequencer: loops `stage`, `stage2`, `stage3`, `boss`,
  `hold` (all original). Mute in localStorage `cheatday.muted`.
- `js/card.js` – `CD.sceneCanvas` (a real demo frame of the boss fight), `drawShare` (1080x1080), `drawPreview`.
- `js/main.js` – screens (body class `st-*`), input, typed codes, HUD, announcer, trophies, results, sharing.
  Console helpers: `CD.debug.stage(n)`, `.boss()`, `.win()`, `.die()`, `.run()`, `.forget()`.
- `tools/make_images.py` – renders `images/social-card.png` (1200x630), `images/home-card.png` (1200x675) from
  `social/card.html` and `icons/` from `tools/icon.html` with headless Edge. Re-run after the look changes.

## Rules worth knowing
- Cheats never change the score. Cheats chosen on the title screen carry into the run; `run.used` records every cheat
  turned on during a run (share emoji, trophies).
- Typed codes: arrows are U D L R; every code ends in a letter or digit that isn't a control key (W A S D X C P M are
  taken), so dodging can't trigger one by accident. Codes are our own (not any real game's).
- Death without lives left → Continue? (10 s) → restart the stage with the score it started with. 99 lives respawns in place.
- A stage ends in run state `clear` and waits for the stage clear card's Next (`run.nextStage()`); the Next button
  stays disabled for 0.9 s so bomb-mashing can't skip it.
- Intro cards: `run.notice(type)` when an alien first comes on screen; first ever → `run.intro` (the alien zooms up big,
  then the world holds still until the player taps the card, clicks Got it or presses Space/Enter/X/Esc, no sooner
  than `INTRO_MIN` 0.7 s; each card has name, line, a `more` joke and a stat; the stage banner clears); already met → a name tag. Met aliens are saved in `cheatday.met` (the field guide).
  `CD.debug.forget()` clears them for testing.
- Saved in localStorage only: `cheatday.trophies`, `cheatday.best`, `cheatday.muted`, `cheatday.met`.
- Short screens (`max-height: 430px`): menus put buttons in a right-hand column; the cheats and trophy lists scroll.
  Check every menu at 700x260 after layout changes. The arcade link sits top-left and only shows on the title screen.
- Testing tip: the Browser pane throttles animation when hidden; step `CD.debug.run().update(1/60, {})` in a loop.
- Run locally: `python -m http.server 8000` here, or open `index.html` from disk.
