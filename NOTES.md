# Cheat Day: running notes

## New enemies, boss refresh and Gemini sprites (started 9 Dec 2026)

Goal from the owner: more enemy variety, a better-looking Mortgage (or an occasional alternate boss), and use Gemini
(hand-painted in the Gemini app, access ends about 21 Dec 2026) to make sprite references.

How enemies work today (so new ones fit):
- Each alien *type* is a behavior (`CD.ENEMY` and `updateEnemies` in `js/game.js`). In the flat look (the default) each
  stage turns the types into objects from its setting (`CD.FLAT_MAP` in `js/flat.js`): cones, bus, scooter; sticky note,
  filing cabinet, stapler, printer, chair; place card, bouquet, flutes, cake and slices, mic. Boss: the house.
- Sprites are drawn in code: flat fills from `CD.FLATCOL` with a thin ink (#1E2328) outline, seen side-on, facing left,
  on a muted top-down floor plan. Radius 9 to 28 world units (the world is 360 tall), so roughly 50 to 150 screen px.
- Bullets are styled to what fired them (staples, tickets, confetti, envelopes, hold-music notes).
- Movement kinds today: line, stop, dive, uturn, orbit. Fire: aimed, fan, ring, spiral, wall, plus burst/rest.

### Brainstorm offered to the owner (9 Dec 2026)
Commute: pigeon flock (V formation, scatters when one is hit), double-parked delivery van (parks, lobs parcels in arcs),
umbrella (opens as a front shield that blocks shots, closes to fire drips).
Office: router (bullets freeze mid-air "buffering" then carry on; reboots when hit), laptop on a call (telegraphed
"screen share" beam), water cooler (pulls nearby enemies into a chat circle; they all fire when it breaks up).
Wedding: photographer drone (comes in from behind you), gift box (shoot it open, the bread maker inside fights on),
DJ speaker (rings on the music's beat), bunting (a long snake of flags following its lead flag).
Boss: refresh the house (damage states, mailbox and garage attacks, tarp and satellite dish for the hold phase).
Alternate bosses: Student Loans (mortarboard; "compounding" bullets that split), The Minivan (sliding door launches
car seats, roof box drops luggage). Choice: first win is always The Mortgage; afterward a random pick, plus a
boss-select cheat code.

Picks (owner, 9 Dec 2026):
- Commute: pigeon flock, umbrella. Office: laptop on a call, water cooler. Wedding: photographer drone, DJ speaker.
- Boss: refresh the Mortgage house; alternate boss The Minivan. Not picked: Student Loans, boss-select cheat, van,
  router, gift box, bunting.
- Boss choice (my default, confirm when building): first win always The Mortgage; afterward The Minivan 1 run in 3.

Gemini prompts: `gemini-prompt.md` (5 sheets: commute, office, wedding, Mortgage, Minivan; magenta key background,
no text). I ran all five myself in the owner's Gemini (Chrome, signed in) on 9 Dec 2026, in one chat titled
"Commute Sprite Generation" (Nano Banana 3). All five came back clean: magenta background, no text, engines at the back.
First read: more detailed than the in-game code art (inner panels, extra shading), so the small enemies probably stay
drawn in code with these as the guide; the bosses' damage states are the best candidates for image sprites.
Downloaded with the owner's OK (9 Dec 2026): five JPEGs (1.75k to 2.3k px) copied to
`../cheat-day-art-ref/` (outside the repo) as 1-commute ... 5-minivan.jpeg; transparent cut-outs in `cut/` (made by
a magenta key + blob split; the minivan row and one Mortgage pair came out merged and need a re-cut).
`compare-code-vs-gemini.png` there: code sprites vs Gemini cut-outs at in-game size. At that size they sit together
fine; Gemini's are a bit more detailed with light shading, and a faint magenta fringe shows on edges (JPEG source).

Recommendation given to the owner: the six new enemies are drawn in code (they need continuous animation: wing
flaps, the umbrella opening, rotors, the speaker's thump on the beat, the laptop screen; and they must match the 16
code-drawn neighbors). The Mortgage and the Minivan become image sprites (WebP, one per damage stage) with
code-drawn moving parts on top (flames, smoke, mailbox, door), because the boss is alone on screen, so the richer
look can't clash, and a boss should look special.

### Built (9 Dec 2026, owner: "Yes, build it")
- Six new enemies drawn in code (flat look; the ?neon look borrows alien shapes): pigeon flock, umbrella (shield),
  laptop (warning line, then beam; Do Not Disturb and bombs stop beams), water cooler (chat circle, up to 5), drone
  (warning chevron, then in from behind), DJ speaker (rings on the music's beat via `CD.sound.untilBeat`). Each has an
  intro card, field-guide entry and its own bullet look (feather, raindrop, bubble, flash, sound wave).
- Bosses as painted WebP (`images/boss/`, 12 files, ~320 KB total; only one boss's set loads per run):
  The Mortgage with 4 damage frames + tarp frame, mailbox that fires the bills, lawnmowers in phase 3;
  The Minivan (4 frames, car seats, luggage walls in a phase it can be hurt in, hubcaps in "Check engine").
  Hits brighten the painted art instead of fading it.
- Boss choice: first win always The Mortgage; after the "legend" trophy, The Minivan 1 run in 3. `?boss=minivan`.
- Copy changed: trophies "legend" and "expired" now say "the final boss"; new share line for the Minivan.
- Tested in the Browser pane (stepped engine): all 3 stages clear with every new behavior active; both bosses beaten;
  both looks (flat and ?neon) render every frame without errors; field guide 21/21 with the painted bosses.
- Not checked: a real phone (painted bosses are upscaled ~1.5x on 3x screens, may look slightly soft), no-cheat
  difficulty with the new enemies, 700x260 menus (no menu layout changed).
- Exporter scripts used: magenta key + despill + blob cut, then frames aligned on a shared canvas (bottom edge and
  the centre of the bottom strip). If the art is redone, re-cut from the sheets in ../cheat-day-art-ref/.
- Stale: the design doc and writing review artifacts (don't list the new enemies or the Minivan).
