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
no text). Waiting on the owner to run them and bring back file paths.
