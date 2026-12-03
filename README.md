# shourya0mehta.github.io

Shourya Mehta's personal site, served by GitHub Pages from the `main` branch at
https://shourya0mehta.github.io/.

## Editing

Everything lives in `index.html`: copy, styles and the script at the bottom. There is no build step for
edits; change the file and push.

- **Experience rows** are `<button class="row">` elements inside `<ol class="index">`. The bullets that
  open under a row live in the `<div class="more">` right after it.
- **Projects** live in one stage (`.stage`). The tabs above it (`.tab`), the arrows (`.step`) and a swipe
  on phones switch between the three `<article class="world">` panels. The stage takes each project's
  color, and each panel has a logo button (`.mark`), copy, and a screenshot from the project's own site
  in `assets/shots/`.
- **Logo motion**: every mark plays one short move and comes back to rest, on hover, tap, and the first
  time its panel comes into view. Isotherm's dots ripple (`.iso.play`), Fuel Gauge's needle swings
  (`.fg.play`), and kymo's mouth carries a wave across its pixel columns (`kyWave` in the script).
- **Section menu**: on wide screens it is the pill on the left (`.rail`), which grows into labels and
  icons on hover or keyboard focus; a ring slides to the section you are reading. On phones and tablets it is the dark pill at the bottom (`.dock`),
  which grows up into the full menu.
- **Logos** are in `assets/logos/` (WebP). A square logo with its own background gets `class="tile full"`;
  a mark on transparency gets `class="tile"` and sits on a white tile.
- **Share image**: `assets/og.png` (1200 x 630).

See `DESIGN.md` for colors, type and motion rules.
