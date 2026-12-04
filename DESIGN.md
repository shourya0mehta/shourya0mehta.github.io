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
| Fuel Gauge | `#FF5B1F` | its panel and mark, with white text to match the other two. White on this orange is 3.1:1: fine for the project name, under the usual 4.5:1 for the small text, so secondary text stays fully white |
| kymo | `#2E46F0` | its panel, with white text (6.5:1) |

## Type

Mona Sans (variable width and weight), self-hosted.

- Name: weight 640, width 108%, tracking -0.048em, up to 188px, set as two lines. "Mehta" is pushed in by
  1.86em of the name size, so the tail of the "y" always lands in the notch between "M" and "e". The opening
  line and the research titles hang off that same axis.
- Opening line: weight 580, width 104%, 26 to 36px (25px on phones). Each thing named carries its logo as
  an inline app-icon tile (1.1em, 27% corners) that stays on the same line as its word.
- Section headings: weight 620, width 116%, 34 to 58px.
- Project names: weight 640, width 114%, 40 to 64px.
- Body: 16px, 1.6 line height. Hero paragraph 19px.

## Components

- **Hero**: the name, roles, the opening line ("I build software for farms, weather markets, wildfire
  cameras and web apps", with the Seso, Isotherm, Fuel Gauge and kymo tiles), one paragraph, then Email,
  GitHub and LinkedIn as pill buttons. A tile jumps to its spot: Seso opens its Experience row, the others
  open their project. There is no header: the links live in the hero and again in the footer.
- **Left rail (desktop)**: a slim white pill with one icon per section. A dark disc sits behind the section
  you are in and slides as you scroll (spring). Nothing opens: pointing at an icon shows its name in a small
  dark tag beside it, and Escape hides the tag until the pointer leaves.
- **Phone dock**: the floating menu at the bottom on phones; it morphs with `clip-path` and `transform`, so
  layout never animates.
- **Section icons**: one drawn family, 1.6px strokes, used in the rail and the phone menu.
- **Profile icons**: GitHub, LinkedIn and email as filled marks from Bootstrap Icons (MIT), inside the hero
  buttons (46px tall).
- **Index rows**: logo tile, company and what it does, role, dates, and a plus that turns into a cross.
  Experience lists the engineering and research roles first; below a small "Beyond engineering" label
  come GoAhead Ventures (venture scout) and Green Pulse (the nonprofit he co-founded), so the ongoing
  non-engineering roles never sort to the top. There is no separate Leadership section. When a row opens, the rows below slide with the
  `translate` property, so a row that has not folded in yet keeps its own transform instead of jumping.
  Hovering inverts the row to ink. Rows fold into place from the top as they scroll in.
- **Project stage**: one panel that takes the color of the selected project. Tabs with each project's
  mark sit above it, with a highlight that slides and changes color; arrows and swipes move to the next
  project. Each panel holds two real screens: the main one bleeds off the right and bottom edges, and a
  second, different one the same size peeks out from behind it (Isotherm: its live dashboard page, its How it
  works page behind; Fuel Gauge: live camera view, its pipeline page behind; kymo: report, terminal run behind).
  The Isotherm dashboard shot is the real dashboard page fed a made-up snapshot (encrypted the way the page
  expects, opened with `?src=`), set on a market where its forecast and the market disagree (61% against 24%);
  the page says "Sample data, not real results" in its header. The screens behind
  are full browser views with the site's own top bar, so they read as screens, not loose pictures. The new panel slides in from the
  side it comes from, the main screen rises into place and the second one slides up from behind it, and
  its mark plays once. Clicking the open tab plays the mark again.
- **Footer**: the pond scene, its note, and last of all a line with Ithaca time and temperature, GitHub,
  LinkedIn and Email, and the kymo note.
- **Phones**: a project panel fits on one screen with its tabs (about 730px at 390 by 844): a 56px mark,
  38px name, 15.5px description and a 250px strip with the two screens.
- **Index rows**: opening unrolls the details from the top while everything below slides down by the same
  distance; closing is the same motion in reverse.

## Motion

- Durations: 140, 200, 320 and 460ms. Easing: `cubic-bezier(.16, 1, .3, 1)` to enter,
  `cubic-bezier(.7, 0, .84, 0)` to leave, a light overshoot for the menus.
- Only `transform`, `opacity` and `clip-path` animate.
- Logo marks: one short move, then back to rest. Nothing loops. A press always restarts the move (hovering
  does not pile moves up). In kymo's mark, the bump its mouth already has
  turns into a pixel sine wave that spreads through the whole mouth, rolls right for two full cycles and
  settles back into the bump (860 ms; two whole cycles, so it ends where it began).
- Reduced motion: entrances, reveals and logo moves are off; menus switch instantly.

## The frog

A small green companion (src/frog.js, inlined at build). One flat loaf with two eye bumps, dot eyes, no mouth,
no limbs. Every move is the body squashing, flipping, turning, or growing a prop out of the top of its head.

- **Where it stands**: the name, section headings (on the tallest letter under its whole body, measured from
  the font's ink), the top of the project stage, the right end of paper rows, and the pond. The right end of
  an experience row is a last resort, used only after a 1 s pause when nothing above is in view. Anything
  that is not a heading, the name, the stage or the pond sits on the right half of the screen.
  At the end of the page it heads for the pond as soon as the middle of the pond is on screen, even if the
  last heading is still in view.
- **Scrolling**: it rides along with its perch. Its canvases, bubble and click target live in one layer in
  page coordinates (absolute, not fixed), so they scroll with the words in the same frame and never lag or
  dip into the text. It moves only after you stop scrolling for about 0.3 s and has wanted the same new
  perch for about 0.4 s.
- **Getting around**: short trips are real jumps (gravity, apex above the start). About 40% of jumps with
  enough air get a trick: front flip or backflip (tucks into a ball, happy eyes), a 3D spin that shows its
  back, or a double spin; landings vary (stick it, wobble). Going up: an umbrella opens and a gust carries
  it, or a propeller sprouts and lifts it. Long drops: a paraglider (a wide flat wing on two lines from its
  shoulders, no stem, so it never reads as the umbrella), the umbrella as a parachute, or a
  pancake glide. Far away: it enters from the nearest screen edge with the prop already out.
- **3D**: the body is a loaf with depth; turning moves the eye bumps and eyes around it. It turns its head
  to follow your pointer, faces the way it jumps or flies, turns toward its bubble, looks around after some
  landings, and watches stones and leaves at the pond.
- **Idle**: blinks, breathes, ribbits, looks around, hops in place with a trick, dozes off after 30 s with
  no input (z's), startles awake. Rocking on a surface pivots on the bottom corner, so it never dips in.
- **The pond**: an SVG scene (tree, pebbles, lily pads, a flower, reeds) at the end of the footer. Hold on
  the water and let go to skip a stone: a power bar rises and falls, a full bar gives up to 9 skips, the
  best score is kept in localStorage. Tap the tree to shake it and drop a leaf. The frog watches both and
  cheers a good throw.
- **Fun facts wait to be asked for**: opening a row or switching a project tab gives it a fact, but it only
  shows a quiet "..." pill after 1.2 s. Click the frog or the pill to hear it. In Experience it stays on the
  heading while you click through rows (one row is open at a time). The fact is dropped if it moves on.
- **Bubble placement**: above it if there is room, else beside it, else below; never over the frog, kept
  inside the screen, and it avoids covering the words the frog sits on. It keeps its side while it works.
- **Intro**: on every load from the top of the page, a close-up on a blank page. It wakes, looks around, winks, and says "Hi!
  Welcome to Shourya's portfolio." in a larger bubble while turning toward it. Then it flies to the name,
  the name rises, the rest of the hero fades up and the four logos pop in one by one, and it says it will
  hop along and to tap it when it is thinking. Any input skips it with a 0.3 s flight. Reloads start at the
  top so it plays each time. Automated browsers (`navigator.webdriver`, so kymo and test scripts) skip it
  unless the URL has `?intro`, so audits measure the page rather than the opening.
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
