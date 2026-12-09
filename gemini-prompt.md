# Gemini prompts: Cheat Day sprite references (9 Dec 2026)

Gemini access ends about 21 Dec 2026, so run these soon.

How to use: open one new Gemini chat. Paste **Prompt 1** (the style plus the first sheet). Then paste each of the
next prompts **in the same chat**, one at a time, so the style stays consistent. If a sheet comes back crowded or
with labels, reply "Same sheet, fewer items per image, no text" and split it in two.

Save what you like outside the repo (for example in the iCloud `200 MemoryLeakGames` folder), then give me the file
paths. These are references. I'll decide with you, one enemy at a time, whether to keep drawing it in code or to
ship a cleaned-up image.

---

## Prompt 1: style guide + the commute

```
I'm making sprites for a 2D browser game and need consistent sprite sheets. Please read the whole style guide, then make the first sheet.

THE GAME
"Cheat Day" is a sideways-scrolling arcade shooter with gentle, dry humor about adult life in your late 30s. The player's little jet flies on the left and everything else comes in from the right. The enemies are everyday objects from each setting, coming to life: things on a commute, in an office, at a wedding reception. The boss is a flying suburban house. The joke is in how the objects look and behave, never in words on them.

CAMERA AND VIEW
Every object is drawn in a flat, straight SIDE VIEW (like a sticker or app icon), facing LEFT toward the player. No perspective, no 3/4 view, no tilt toward the camera. (The floor behind them in the game is a muted top-down floor plan, so the objects need to pop against soft gray and beige.)

ART STYLE (match exactly)
- Clean flat vector icons, like modern flat-icon illustration.
- Solid flat color fills only. Each part gets one main color plus at most one darker shade of the same color for the side or underside. No gradients, no textures, no soft shading, no glow, no drop shadows.
- Every shape has a thin, even, dark ink outline in #1E2328, the same line weight across the whole sheet.
- Simple chunky shapes with a few details; slightly rounded corners are fine.
- Objects have NO faces, eyes or mouths (unless I ask for one). Personality comes from pose and tilt.
- It must read clearly when shrunk to 64 x 64 pixels: bold silhouette, no fine detail that would turn to mush.

PALETTE (use only these, plus the outline)
sunny #FFC845 (dark #E0A22C), coral #FF6B57 (dark #D9493A), sky #3DA5F4 (dark #2478C2), grape #7A5CFF (dark #5A3FD6), leaf #3FB65A (dark #2C8C43), pink #FF9F8F, steel #59626C, light steel #9AA4AE, off-white #FBFAF6, paper #F4F1EA, bright green #80FF84 (only for small lights and screens), outline #1E2328.

SHEET LAYOUT
- Background: one flat solid magenta #FF00FF filling the whole image (I'll key it out). Not a checkerboard, not white, and no magenta anywhere in the sprites.
- A neat grid: one object per cell, about 256 x 256 px each, the object centered and filling about 80% of the cell, with clear empty space between cells. Nothing touches or overlaps, nothing is cut off.
- One row per object, its poses left to right.
- Absolutely no text, labels, numbers, letters, captions or titles anywhere in the image.

NEVER INCLUDE
Real brands, logos, trademarks or badges; readable words or company names on anything (signs, screens and packaging stay blank or show simple shapes); real people, celebrities or anyone's likeness; real car, laptop or gadget models (keep them generic); photorealism, 3D renders, pixel art.

SHEET 1: THE COMMUTE (one row each)
1. Traffic cone: standing upright; wobbling, tilted 15 degrees.
2. City bus, long, side view facing left: normal; bounced up slightly.
3. E-scooter, side view facing left, a small battery gauge on the deck: zooming forward with three green bars; tipped over and stopped with one red bar.
4. Pigeon, side view facing left, slightly round and smug: gliding with wings up; wings down; startled with wings flared and a few loose feathers (for when the flock scatters).
5. Umbrella, facing left: closed and furled; half open; fully open with the canopy facing LEFT like a shield; open and dripping, with three drops falling.
```

## Prompt 2: the office

```
Same style guide, palette, magenta background, grid and rules as before. No text anywhere.

SHEET 2: THE OFFICE (one row each)
1. Sticky note: flat with one corner curled; fluttering at a tilt.
2. Filing cabinet, three drawers, side view: the middle drawer stuck half open.
3. Stapler, side view facing left: closed; open mid-staple; jammed, with one bent staple sticking out.
4. Office printer: idle; printing, with a sheet half out of the front.
5. Loose sheet of paper: flat; curled and flying.
6. Office chair on wheels, no one sitting in it: rolling; spun halfway around.
7. Laptop, side view with the lid open facing LEFT, generic with no logo: screen dark; screen glowing bright green as a warning; screen glowing with a short beam of light starting to come out of it.
8. Office water cooler with a big upside-down water bottle: idle; bubbling with a big glug of air bubbles; knocked over and leaking.
```

## Prompt 3: the wedding reception

```
Same style guide, palette, magenta background, grid and rules as before. No text anywhere.

SHEET 3: THE WEDDING RECEPTION (one row each)
1. Folded place card with a small heart (no name on it): upright; tilted.
2. Bridal bouquet with ribbon: held upright; mid-throw, spinning.
3. Champagne flute: full with rising bubbles; tipped over and gone flat.
4. Three-tier white wedding cake with pink icing drips and a small star topper.
5. A single wedge slice of that cake with a strawberry: upright; tumbling.
6. Microphone on a stand: upright; leaning, mid-speech.
7. Small photography drone with four rotors and a camera underneath, facing LEFT, generic with no logo: hovering (rotors blurred); hovering (rotors in another position); camera flash going off as a bright starburst.
8. Party DJ speaker on a stand, one big speaker cone and one small one: idle; mid-thump with the big cone pushed out and short motion lines.
```

## Prompt 4: the boss, The Mortgage

```
Same style guide, palette, magenta background and rules as before. No text anywhere. This sheet is for a BOSS, so draw it big: about 512 x 400 px per cell.

SHEET 4: THE MORTGAGE (a flying house)
A friendly but imposing suburban starter home, side view facing LEFT, flying: sunny yellow walls, coral roof, a chimney, a blue front door, one big window, a round attic window, and two small jet engines with short flames sticking out the BACK (right side). It should look like a plain house that happens to be a warship, not a spaceship.
Row 1 (damage stages, same house): pristine; a few roof tiles missing; gutters dangling and the chimney smoking; badly battered, with the two upstairs windows shaped like angry eyebrows.
Row 2 (attachments, drawn separately so I can place them): a mailbox on a long bendy stalk with its door open; the house wrapped in a tarp with scaffolding and a spinning satellite dish on the roof (the "on hold" phase); the garage door open with a lawnmower rolling out; the lawnmower on its own, side view facing left.
Row 3 (its projectiles, smaller): a window envelope (bill); a coin; a musical note.
```

## Prompt 5: alternate boss, The Minivan

```
Same style guide, palette, magenta background and rules as before. No text anywhere. Boss size: about 512 x 400 px per cell.

SHEET 5: THE MINIVAN (an alternate boss that sometimes replaces the house)
A generic family minivan, side view facing LEFT, flying, with two small jet engines at the back like the house. Not any real model: no badge, no grille logo, no license plate text. Grape purple with a light steel trim, a roof box on top, and a simple stick-figure family decal on the back window (shapes only, no words).
Row 1: sliding side door closed; sliding door open with a car seat flying out; roof box open with luggage spilling out; damaged, with steam from the hood and one hubcap missing.
Row 2 (its projectiles, smaller): a child car seat; a suitcase; a juice box with no writing; a hubcap.
```
