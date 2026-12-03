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

## Checked with kymo

kymo 0.3.0 drove the page on desktop and phone (51 interactions): presses, hover, Tab, Escape, reduced
motion, targets and layout shift. It ended with no findings. Fixes along the way: Escape now folds the side
menu, the closed menus no longer swallow taps, a few transforms now respect reduced motion, and phone
targets are at least 44px.
