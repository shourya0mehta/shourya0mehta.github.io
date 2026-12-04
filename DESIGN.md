# Design

## Idea

A personal site that behaves like a well-made product. The frame is quiet: white, near-black type, one
typeface. Color comes only from the work itself. Each project shows up in its own brand color with a real
screen from its site, and every control answers once, precisely, then settles.

It avoids the two patterns the reference reels call out as AI defaults: a burger menu that opens a plain
list, and static rows of title, one line and an arrow.

## Color

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | page |
| `--ink` | `#0E0E10` | text, hover fill on rows, the phone menu |
| `--ink-2` | `#3B3B42` | body copy |
| `--muted` | `#696973` | secondary text (5.4:1 on white) |
| `--rule` | `#EBEBEE` | hairlines and pill borders |
| `--wash` | `#F4F4F6` | chips, open rows |
| Isotherm | `#0B0B0C` | its panel |
| Fuel Gauge | `#FF5B1F` | its panel, with `#160A04` text (6.3:1) |
| kymo | `#2E46F0` | its panel, with white text (6.5:1) |

## Type

Mona Sans (variable width and weight), self-hosted.

- Name: weight 640, width 108%, tracking -0.048em, up to 188px, set as two lines. "Mehta" is pushed in by
  1.86em of the name size, so the tail of the "y" always lands in the notch between "M" and "e". The intro
  and the research titles hang off that same axis.
- Section headings: weight 620, width 116%, 34 to 58px.
- Project names: weight 640, width 114%, 40 to 64px.
- Body: 16px, 1.6 line height. Intro 19px.

## Components

- **Floating pills**: the link pill (a dark highlight fades in on the first link you point at, then slides
  between links), the wordmark pill that grows in once the big name scrolls away, the left rail, and the
  phone dock. All morph with `clip-path` or `transform`, so layout never animates.
- **Section icons**: one drawn family, 1.6px strokes, used in the rail and the phone menu.
- **Profile icons**: the link pill shows GitHub, LinkedIn and email as filled marks from Bootstrap Icons
  (MIT) in 36px round targets (44px on phones), each with an `aria-label`. The dark highlight turns into a
  circle behind the icon you point at.
- **Index rows**: logo tile, company and what it does, role, dates, and a plus that turns into a cross.
  Hovering inverts the row to ink. Rows fold into place from the top as they scroll in.
- **Project stage**: one panel that takes the color of the selected project. Tabs with each project's
  mark sit above it, with a highlight that slides and changes color; arrows and swipes move to the next
  project. The new panel slides in from the side it comes from, its screenshot opens from a thin slit,
  and its mark plays once. Clicking the open tab plays the mark again.
- **Index rows**: opening unrolls the details from the top while everything below slides down by the same
  distance; closing is the same motion in reverse.

## Motion

- Durations: 140, 200, 320 and 460ms. Easing: `cubic-bezier(.16, 1, .3, 1)` to enter,
  `cubic-bezier(.7, 0, .84, 0)` to leave, a light overshoot for the menus.
- Only `transform`, `opacity` and `clip-path` animate.
- Logo marks: one short move, then back to rest. Nothing loops.
- Reduced motion: entrances, reveals and logo moves are off; menus switch instantly.

## The frog

A small green companion (src/frog.js, inlined at build). One flat loaf with two eye bumps, dot eyes, no mouth,
no limbs. Every move is the body squashing, flipping, turning, or growing a prop out of the top of its head.

- **Where it stands**: the name, section headings (on the tallest letter under its whole body, measured from
  the font's ink), the top of the project stage, the right end of paper rows, and the pond. The right end of
  an experience row is a last resort, used only after a 1 s pause when nothing above is in view. Anything
  that is not a heading, the name, the stage or the pond sits on the right half of the screen.
- **Scrolling**: it rides along with its perch. Its canvases, bubble and click target live in one layer in
  page coordinates (absolute, not fixed), so they scroll with the words in the same frame and never lag or
  dip into the text. It moves only after you stop scrolling for about 0.3 s and has wanted the same new
  perch for about 0.4 s.
- **Getting around**: short trips are real jumps (gravity, apex above the start). About 40% of jumps with
  enough air get a trick: front flip or backflip (tucks into a ball, happy eyes), a 3D spin that shows its
  back, or a double spin; landings vary (stick it, wobble). Going up: an umbrella opens and a gust carries
  it, or a propeller sprouts and lifts it. Long drops: a paraglider, the umbrella as a parachute, or a
  pancake glide. Far away: it enters from the nearest screen edge with the prop already out.
- **3D**: the body is a loaf with depth; turning moves the eye bumps and eyes around it. It turns its head
  to follow your pointer, faces the way it jumps or flies, turns toward its bubble, looks around after some
  landings, and watches stones and leaves at the pond.
- **Idle**: blinks, breathes, ribbits, looks around, hops in place with a trick, dozes off after 30 s with
  no input (z's), startles awake. Rocking on a surface pivots on the bottom corner, so it never dips in.
- **The pond**: an SVG scene (tree, pebbles, lily pads, a flower, reeds) under the contact links. Hold on
  the water and let go to skip a stone: a power bar rises and falls, a full bar gives up to 9 skips, the
  best score is kept in localStorage. Tap the tree to shake it and drop a leaf. The frog watches both and
  cheers a good throw.
- **Fun facts wait to be asked for**: opening a row or switching a project tab gives it a fact, but it only
  shows a quiet "..." pill after 1.2 s. Click the frog or the pill to hear it. In Experience it stays on the
  heading while you click through rows (one row is open at a time). The fact is dropped if it moves on.
- **Bubble placement**: above it if there is room, else beside it, else below; never over the frog, kept
  inside the screen, and it avoids covering the words the frog sits on. It keeps its side while it works.
- **Intro**: once per session, a close-up that opens its eyes, then flies to the name. Any input skips it
  with a 0.3 s flight.
- **Shadow**: a second canvas multiplied over the page, clipped to the surfaces under it; none on text.
- **Cost**: both canvases are a small box (7x the frog's width) that travels with it; nothing on html or
  body changes after load.
- **Reduced motion**: no intro, no idle moves, it moves between perches instantly.
- **Debug**: `?frogdebug` exposes `window.__frog` (pause, step, place, go) for frame-by-frame review.
- **Later (bookmarked)**: when it is just sitting somewhere, let it waddle sideways along the surface
  (side-on in 3D, a little bob per step) instead of only idling in place.

## Checked with kymo

kymo 0.3.0 drove the page on desktop and phone (51 interactions): presses, hover, Tab, Escape, reduced
motion, targets and layout shift. It ended with no findings, and again after the frog went in (change mode:
no new findings, no slower feedback). Fixes along the way: Escape now folds the side
menu, the closed menus no longer swallow taps, a few transforms now respect reduced motion, and phone
targets are at least 44px.
