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
- Intro: two sentences, weight 560, width 104%, 20 to 23px (22px on phones). Roles, wins and the closing
  line: 16.5px (15.5px on phones), with the key phrase of each win in weight 600 ink.
- Section headings: weight 620, width 116%, 34 to 58px.
- Project names: weight 640, width 114%, 40 to 64px.
- Body: 16px, 1.6 line height. The hero's left column uses one 16.5px size for the roles and the hello (the nudge
  is 15px); color does the rest: roles in ink-2 at weight 500, the hello in ink, the nudge in muted gray.

## Components

- **Hero**: two columns on wide screens. Left, in reading order: the name, the two roles (Member of Technical
  Staff @ Seso; Information Science & Global Development @ Cornell), his hello as one paragraph in his own
  voice, properly capitalized, built on his puzzles-vs-mysteries framing ("Hi, I'm Shourya! I believe there are only two
  types of problems: puzzles, solved by uncovering missing information, and mysteries, solved by unconventional analysis
  of existing excess information. Today's biggest issues are mysteries
  systematically misdiagnosed as puzzles. With AI opening up new mysteries in every field, I want to chase the most
  interesting ones with curious people through ML & product building."), a muted nudge ("click through the shelf to learn more", the arrow pointing right on
  wide screens and down on phones; "tap" on touch screens), and the email, GitHub and LinkedIn logos. On a computer
  (fine pointer) a click on an email logo also copies the address and Todd says "Shourya's email is copied too, in case no
  mail app opened.", since mailto opens nothing for a lot of webmail users; phones just open Mail. Right: the
  shelf. On phones the space above the name is `clamp(64px, 9vh, 92px)` (about 76px), so the top of the shelf case
  shows on the first screen. Keep the left column to these few text pieces; no tagline, highlights or header (the links live here and
  again in the footer).
- **The shelf**: three shelves of his things, drawn with three.js in the frog's style (flat colors, soft
  round shadows, no shadow maps). The shelf sizes itself from its width and keeps its own spacing, starting at the top of the name (books
  about 169px tall at 1440) and running a little past the link logos rather than squeezing to meet them: squeezed,
  the boba's straw touched the shelf above and so did the record's disc when it slid out. Between shelves there is
  room for both (about 40px over the straw and 30px over the disc fully out at 1440). The column is a grid item with
  `min-width: 0`, so its drawn height can't feed back through its aspect ratio and widen it on phones. The case is in the page from the start, so it arrives with the hero (it comes in by a veil of page color
  fading off it, never by fading the column itself: an ancestor with opacity below 1 cuts frosted glass off from what's
  behind it, so the shelf showed sharp through the doors for a moment), and the drawn shelf fades in behind it
  only once it is final (fonts in and titles redrawn, the sleeve art loaded or failed, capped at 2.5 s), so nothing
  behind the glass changes after it first shows. When the page loads the shelf sits behind a case: a white frame with two frosted
  sliding glass doors and small pulls at the seam, so the first look is the text beside it and only a blur of color
  behind the glass. Hover parts the doors a few pixels, showing a sharp sliver of the shelf; a press slides them away
  into the frame, the frame fades as they part (from 80 ms, gone by 400 ms), and the shelf is exactly as it was
  (460 ms on the motion tokens, inside kymo's 500 ms budget for what a press sets off; instant with reduced motion).
  The press that skips Todd's opening is only that: its click no longer lands on the case that comes in under the
  pointer (on Dec 30 it opened the case before the visitor had seen it).
  The shelf is inert until then, so Tab reaches the case first and, opened from the keyboard, focus moves to the first
  book. Without WebGL there is no case over the plain chips. Where a browser can't blur behind an element, the doors
  still mute the shelf with their white tint. Top: six books, in this order: Looking for Alaska first (its line, "read every john green book after this",
  sets up that the things here tell you about him), then reactions and anecdotes alternating (The Creative Act, When
  Breath Becomes Air, Dreams from My Father, Tao Te Ching, Norwegian Wood, which leans on the rest; each slot keeps
  the original row's size, so the skyline stays the same whichever book stands there) (titles only, condensed caps,
  seen spine-on), a pile of pinecones, a pencil in front. Middle: a thrifted dad cap (one flat sage green, #5E9E78, with soft panel seams, a small eyelet near the top of
  each panel and its button; brown was tried and read badly; gradients, patches and creases made it read as shaded 3D instead of flat color, and
  dashed topstitching read as too detailed next to everything else), taro boba in a clear cup
  (the tea fills the cup, pearls, matte like everything else, show where they press against it, and they are clipped to the tea's outline
  with a stencil, so from no angle and at no point in the swirl does a pearl poke out of the cup), his plush. Bottom: a record half out of
  its sleeve (its label pale gold, #EDDD9F), a basketball, a pickleball. Each thing has an invisible button over it with a small dark card.
  Books show the title, then the author on the same line in lighter type ("Looking for Alaska · John Green"); his own
  lines about the books read as forced, so they went. Every card is one line (cards are up to 384px wide). Everything
  else shows one line in his own words, kept short enough for one line, and no name, since the name is
  what you can already see ("50+ species of pinecones collected", "doodling + music on top", "i will never say no to
  thrifting", "taro is the goat", "my emotional support plushie", "22% of what i listen to is this album",
  "lebron lebron lebrooon", "i WILL become 5.0+ dupr"). The name stays each button's accessible label and the plain
  chip text. Voices: everything on the page is him in first person; Todd speaks only in his bubble, about him by name ("Shourya", never "he"),
  the page and himself, and never restates what the page already says. See "The shelf: principles" for how things look, move and where cards go. The frog
  looks at what you point at. On phones the shelf sits under the intro; a tap plays the click move and shows
  the card. Without a graphics card (software WebGL) the shadows redraw only at rest; with one they redraw at most
  every 30 ms while something moves (the shadow pass is five extra renders of the scene and ten blurs, about as much as
  the frame itself, and shadows this soft look the same at half rate), and at full quality once things settle. If
  WebGL fails, the things show as plain chips. After a resize the shelf refits a frame later: refitting inside the
  ResizeObserver's own callback sets the shelf's height, which browsers reported as a "ResizeObserver loop" page error.
- **Left rail (desktop)**: a slim white pill with one icon per section. A dark disc sits behind the section
  you are in and slides as you scroll (spring). Nothing opens: pointing at an icon shows its name in a small
  dark tag beside it, and Escape hides the tag until the pointer leaves. A jump to Projects (the rail, the phone
  menu or a link to #projects) lands low enough to show the whole project panel with 40px of page under it (above
  the phone menu when it's there), never so low that the tabs leave the screen; where the panel can't fit with its
  tabs (phones), the tabs win.
- **Page width**: `main` clips sideways overflow (`overflow-x: clip`, which makes no scroll container), so the
  shelf's canvas and the project screens that reach past the right edge on phones can't widen the page or make
  phones render it zoomed out.
- **Phone dock**: the floating menu at the bottom on phones; it morphs with `clip-path` and `transform`, so
  layout never animates.
- **Section icons**: one drawn family, 1.6px strokes, used in the rail and the phone menu.
- **Profile icons**: email, GitHub and LinkedIn as filled marks from Bootstrap Icons (MIT), standalone with no
  ring: about 26px in ink in the hero and 22px in muted gray in the footer, each in a 44px target. Hover dims
  the hero logos and inks the footer ones.
- **Index rows**: logo tile, company and what it does, role, dates, and a plus that turns into a cross.
  The two startups (Seso, PangeAI) show who backs them, so a recruiter who doesn't know the name can tell: the
  amount raised follows what they do after a dot ("Farm visa and payroll startup · $50M+ raised"), and a plain
  list of backers sits on the line below in 13px muted type ("Founders Fund, Index Ventures, BOND"; "Plug and
  Play, RTP Global, Stanford"). Where the company column is under 304px (phones, and windows under about 1150px
  wide) the description and amount don't fit on one line, so the amount moves up beside the company name instead
  ("Seso · $50M+ raised"). It is a grid inside a container query, so it stays two small lines at every width; three
  read as too much. Experience lists the engineering and research roles first; below a small "Beyond engineering" label
  come GoAhead Ventures (venture scout) and Green Pulse (the nonprofit he co-founded), so the ongoing
  non-engineering roles never sort to the top. There is no separate Leadership section. When a row opens, the rows below slide with the
  `translate` property, so a row that has not folded in yet keeps its own transform instead of jumping.
  Hovering inverts the row to ink. The ink and the open row's wash are two layers on the row that fade (opacity),
  never a fading background color: Chrome runs a background-color fade on its own clock, and a row clicked open while
  its dark fade was still running drew one frame with no background, white words on white (Dec 30 recording). While
  the wheel or trackpad scrolls, no row turns dark and the dark one lets go; the next move of the mouse picks up the
  row under it. A double-click on a row is one press: its second click selects nothing, and counts only if it lands
  on the same row (the rows move when one opens, and it used to select a word in the panel that slid under the
  pointer, or open a link). Fast taps on a row that holds still still toggle it. Rows fold into place from the top as they scroll in (tied to the scroll, see
  Motion). Opening a row below an open row that has scrolled out of view keeps the row you tapped still: the
  rows below it don't slide up by the closing panel, its own panel opens under it, and when the fold ends the page
  scrolls by exactly the space the closed panel took (on a phone that panel can be taller than the screen, and the
  tapped row used to slide off the top). A row opened low on the screen (on a phone, right at your thumb) unfolds
  below the fold, so once it has opened the page glides up just enough to show its panel above the phone menu, never
  pushing the row's own line above 72px from the top; a panel already 60% (or 220px) in view stays put. Before Dec 30
  you had to scroll for it, and Todd had no fact for a row you couldn't see.
- **Project stage**: one panel that takes the color of the selected project. Tabs with each project's
  mark sit above it, with a highlight that slides and changes color; arrows and swipes move to the next
  project. Each panel holds two real screens: the main one bleeds off the right and bottom edges, and a
  second, different one the same size peeks out from behind it (Isotherm: its live dashboard page, its How it
  works page behind; Fuel Gauge: live camera view, its pipeline page behind; kymo: report, terminal run behind;
  Villicus: the app itself, run locally on its made-up demo workspace, on a farm's Imagery tab in crop health on
  July 13 (Sentinel-2), when its trouble shows as pale patches in the green (a farm with problems reads better than a
  healthy one), and the late summer report it drafted for that farm behind; every name,
  phone number and email in that workspace is invented, so it is safe to show). Four projects, in this
  order: Isotherm, Villicus, Fuel Gauge, kymo. Villicus is raspberry #B0164C, its own brand color; its mark is its
  favicon, four fields of crop rows and a satellite. The mark is padded and shifted so the block of fields is what's
  centered (the satellite pokes out of the top right corner), so it sits in its tab circle and tile like the others.
  Its move is a sweep: the satellite pings (shrinks and springs back), then a gap opens in the middle of the farm
  and sweeps once round it clockwise, starting at the satellite. Each row gives way at its inner end and springs
  back, so the mark's square outline holds while the middle turns, like a scan passing over the fields. CSS keyframes
  (scaleX or scaleY from the row's outer end), each row's delay set at build time from its angle round the middle;
  the sweep spreads its delays over 160 ms, so the last row lands by 480 ms (inside kymo's 500 ms budget), ending
  exactly where it began. Villicus links only to its site; its code is private. On phones the tabs
  show names only, so all four fit; each panel still shows its mark large.
  The Isotherm dashboard shot is the real dashboard page fed a made-up snapshot (encrypted the way the page
  expects, opened with `?src=`), set on a market where its forecast and the market disagree (61% against 24%);
  the page says "Sample data, not real results" in its header. The screens behind
  are full browser views with the site's own top bar, so they read as screens, not loose pictures. The new panel slides in from the
  side it comes from, the main screen rises into place and the second one slides up from behind it, and
  its mark plays once. Clicking the open tab plays the mark again.
- **Footer**: the pond scene, its note, and last of all a line with Ithaca time and temperature, the same
  three icon links, and "thanks for stopping by :)". Wide screens: one row (time left, logos centered, sign-off
  right). Phones: centered under the centered pond, the logos first, then the two small lines together.
- **Phones**: the Projects heading, its tabs and the panel fit on one screen with white space under them (heading
  top to panel bottom 617px at 390 by 844): the 48px mark sits beside the 34px name, a 15px description, the stack,
  the links, and a 168px strip with the two screens; the panel is 487px.
- **Index rows**: opening slides the details down from under their row (their box clips them while they
  move) while everything below slides down by the same distance; closing is the same motion in reverse.
  Both are the same kind of move (translate), so they stay together in Safari, which can run a clip-path
  animation on a different clock than a transform and leave the old text showing over the rows below.
  Switching between two rows of the same height still holds everything below both at its offset for the
  whole move (from and to are equal but not zero), so nothing drops for the fold and snaps back after.
- **Folds near the bottom of the page**: a fold that leaves the page shorter than where you are scrolled
  would make the browser pull the page up in one jump the moment the space goes. Instead, at the press the
  page scrolls to where it will end up and each top-level block (main, the footer) starts shifted back by the
  same amount, so nothing moves on screen yet; then the blocks glide home with the fold, on the fold's own
  animation clock. At the very bottom the footer and the pond (and the frog napping in it) stay still while
  the content above slides down over the fold. Scrolling in step with the fold from script was tried first:
  Safari ran the fold a frame ahead of the scroll and the pond twitched.
- **Research**: on phones each paper's Code link comes after its title and authors (stacked, it used to land
  between the venue and the title). Three papers show; the two AGU 2024 posters sit behind a plain "2 more" button (its name for
  screen readers adds "AGU 2024 posters") that slides them out the same way, so the whole section fits on
  one screen. "Show fewer" folds them back with the same move.

## The shelf: principles

1. **His things, his palette.** Everything on it is something he keeps, in the site's flat colors (the
   frog's green, the orange, yellow, sky blue, ink and paper) or its real color pulled toward them. Flat
   shading from one soft light; nothing glossy, the boba pearls included.
2. **Printed detail only.** Texture is print or construction you'd see in life: a title on a spine,
   stitching on the cap, seams on the basketball, holes in the pickleball. No noise, no decorative gradients.
3. **Seen straight on.** The camera faces the shelves with a small 9 degree tilt. Things sit the way they
   would on a real shelf; books show only their spines and their tops are the cover color, so it never
   feels like you're peering over them.
4. **True to size, at rest.** Sizes keep their real relationships, everything touches the shelf where it
   would, and each has a soft contact shadow.
5. **Two moves for each thing.** Pointing is a light touch: the thing notices (the big pinecone rocks, the
   pencil rocks onto an edge, the cap rocks onto its brim, the cup wobbles and its straw sways, the plush
   jiggles, the basketball gives under your hand, the pickleball rolls a little), or comes out to be looked
   at while you point (a book slides up out of the row, the record slides partway out of its sleeve).
   Clicking does what you'd do with it: flick the pinecone, pick up the pencil by its eraser end and let go,
   toss the cap, swirl the boba, squeeze the plush, play the record, dribble the basketball, bounce the
   pickleball off a paddle. Books have no click move. The record comes all the way out and spins while you
   stay on it; move on and it winds down and slides back into its sleeve.
6. **Physics, not wiggles.** Every move has a cause and follows it. Standing things rock about the edge they
   lean on and settle with smaller, quicker rocks. Falls use gravity and bounce lower each time (the
   basketball keeps more of its bounce than the pickleball). Balls turn as far as they roll. Soft things
   squash, hold and fill back out slowly. A knock passes on: the flicked cone knocks the small one, the
   basketball's landing makes the pickleball hop, the dropped pencil rolls toward a face. Liquids lag: the
   pearls keep swirling after the cup stops. Every move ends exactly where it started.
7. **Cards stay out of the way, and still.** A card is placed once, clear of everywhere its thing can reach
   whether you point at it or click it, so it never has to move when the thing does. Things that jump up when
   clicked (the balls, the cap, the pencil, the record) get their card below them, which they never reach; the
   rest go above or below, whichever covers less of the other things. Once one card is open, moving to the
   next thing glides the card there (no waiting) while its size eases from one to the other; the new words
   are in at once (they fade up from 40% in 140 ms) and show only inside the black box as it changes, so it
   never glides over empty and never lets words poke past its edge (until Dec 31 the words waited for the box,
   and it crossed the shelf as an empty black pill). If the next card belongs on the other side, it fades out
   and back in rather than sweeping across the thing. A card's width comes from a hidden copy of its words
   with a few pixels to spare, and its height is never set, so its black box always grows to hold its words
   even if a browser wraps them differently.
8. **Still when asked.** With reduced motion nothing on the shelf moves and the cards just fade.

## Motion

- Durations: 140, 200, 320 and 460ms. Easing: `cubic-bezier(.16, 1, .3, 1)` to enter,
  `cubic-bezier(.7, 0, .84, 0)` to leave, a light overshoot for the menus.
- Only `transform` (and `translate`/`scale`), `opacity` and `clip-path` animate; anything that has to move in step with
  something else moves with the same property, never a clip next to a transform.
- Logo marks: one short move, then back to rest. Nothing loops. kymo's pixel mark is drawn frame by frame in whole
  pixels from script, so it stays crisp and ends exactly where it began; Villicus uses keyframes that end on its exact
  pixels. A press always restarts the move (hovering
  does not pile moves up). In kymo's mark, the bump its mouth already has
  turns into a pixel sine wave that spreads through the whole mouth, rolls right for two full cycles and
  settles back into the bump (860 ms; two whole cycles, so it ends where it began).
- Scroll reveals (section headings, Beyond engineering, the tabs bar, research rows and the 2 more button fade up;
  experience rows fold down) are tied to the scroll where the browser supports scroll-driven animations (Safari 26+,
  Chrome 115+): `animation-timeline: view()` over `entry 0px` to `entry 140px`, so each is fully in once its top is
  140px up the screen at any scroll speed, and it runs backward when you scroll back. They used to fire once on an
  IntersectionObserver at 92% of the screen and take 460 ms, which on a phone flick meant blank space, then content
  popping in. Other browsers keep that older reveal. The hero's hello keeps its own entrance.
  A view() timeline goes by where the page lays a block out, and the row and "2 more" slides move blocks only on
  screen (translate), so a row that slid up into view while a panel closed stayed folded until the slide ended, then
  popped in, and opening a row folded away rows still on screen at once (Dec 11: "choppy, takes a sec for stuff to
  load back in"). While blocks slide, `followSlides` gives every fold and fade inside them a run on the slide's own
  clock, with keyframes set from where each one really is on screen at each moment (the same ease-out over the same
  140px), so rows fold in as they rise and out as they're pushed down, exactly as scrolling would. When the slide
  ends the layout matches the screen and the timeline takes over from the same state. Checked frame by frame
  against the scroll curve: within 0.003 opacity in Chrome and Safari, desktop and phone, with no jump at the end.
- Reduced motion: entrances, reveals, logo moves and the shelf's moves are off; menus switch instantly.

## The frog

Todd, a small green companion (src/frog.js, inlined at build). One flat loaf with two eye bumps, dot eyes, no mouth,
no limbs. Every move is the body squashing, flipping, turning, or growing a prop out of the top of its head.

- **Where it stands**: the name, section headings (on the tallest letter under its whole body, measured from
  the font's ink), the top of the project stage, the right end of paper rows, and the pond. On phones he also sits
  on "tap through the shelf to learn more", right above the shelf: the shelf fills the screen there, and with no spot
  near it he used to stay up on the name, out of sight, while you played with it. Further down the shelf he stands at
  the foot of the closed case, and once it's open, at the right end of the bottom shelf next to the pickleball (the
  drawn shelf reports where its front edge is). If no spot is in the comfortable middle of the screen, any spot where
  he's fully in view beats staying where he was (Dec 7: random sessions caught him stranded above the screen while the
  shelf filled it). The right end of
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
  the water and let go to skip a rock (the note under it reads "Hold on the pond to skip a rock."): a power bar
  rises and falls, a full bar gives up to 9 skips, the
  best score is kept in localStorage. Tap the tree to shake it and drop a leaf. The frog watches both and
  cheers a good throw.
- **Fun facts wait to be asked for**: opening a row or switching a project tab gives it a fact, and the Research list
  has one comment of its own. Each fact adds something the page doesn't say (never a restatement of a bullet): an
  accomplishment, context or a fun fact. Todd always calls him "Shourya", never "he", but not every line opens with
  the name: some lead with the thing itself (the CEO, the data, the paper), so tapping through the rows doesn't read
  formulaic. A quiet "..." shows
  0.5 s later; click the frog or the dots to hear it. Every fact is tied to its subject (the row, the project panel,
  the research list): the dots only show while that subject is on screen (about a row's worth, above the phone menu),
  from a spot on it or within 150px of it, and the fact is dropped 1.2 s after you scroll away from it, so he never
  talks about a project from the pond or about a row you left behind. The pond is nap time: no facts there at
  all, and a waiting fact never pulls him out of it. The open project and the research list offer their fact whenever
  they're on screen and nothing else is waiting (checked a few times a second), so Research still gets its dots after
  the pond, and with both on screen they no longer steal the dots from each other (observers that fired as a section
  crossed set lines did both). A fact you let time out (18 s) waits until its section has left the screen, and none
  comes within 2.5 s of his last line. The dots only show while at least half of
  him is on screen (riding his spot off the top used to leave them at the screen edge pointing at nothing), and he
  skips his idle moves while they're up, since a hop in place hid them for a moment. On phones, where a heading is usually far off
  screen, he goes to the nearest spot beside the subject. The project already open when you first reach the stage
  gets its dots too, with no tab switch (before Dec 7 Isotherm only spoke up once you'd left it and come back).
  A row opened from the bottom of a phone screen unfolds below it and the page then glides its panel into view (see
  Experience rows), so its fact waits until enough of the row is on screen, for as long as the row stays open (up to
  30 s); until Dec 30 it was dropped, so a row tapped low on a phone never got its fact. Opening a row or picking a project yourself always offers its fact, even one you've heard (for an afternoon on Dec 7
  he skipped facts you'd heard, and reopening a row felt broken); on their own, the open project and Research only
  offer a fact you haven't heard yet. Switching tabs drops the dots of the tab you left.
- **Bubble**: it hangs off a point next to his head (the tip of its tail): above him if there is room,
  else beside him, else below; never over him, inside the screen, and clear of the words he sits on. The tail is an
  SVG drawn every frame from a straight part of the box's edge (clear of the rounded corners) to that point, so it
  always reaches him and leans when he's near a screen edge; the box never goes further from him than the tail can
  reach, even past a screen edge, so if you scroll him away mid-sentence the bubble leaves with him. Thinking ("...")
  is a thought bubble: the pill and two small circles trailing to his head. It moves with him in the same frame,
  glides when it slides along an edge, and swaps sides with a 200 ms pop from his head (at most about once a second);
  while he is being scrolled off screen it keeps its side. A line stays up 0.9 s plus 31 ms per character (1.8 to
  7 s), and its words come in at 22 to 36 ms apart. It is sized to its words: as narrow as it can be without adding a line, so the
  lines come out even with no empty strip down the side. It grows out of its tail, the words come in a few at a time while he bobs,
  and he turns (or looks up or down) toward it while he talks.
- **Closing a line**: on a phone the bubble often sits over what you want to read, so a line can be closed: tap the
  bubble or tap him (that tap only closes it; no hop), or scroll on 160px on a phone, 240px on a computer (a smaller
  nudge keeps it). Only your own scrolling counts (a wheel, a swipe, a scroll key): the page moving itself, like a row
  closing above or the browser keeping its place, used to close lines the moment they appeared. On a computer the bubble washes gray under the pointer, like the dots. A line tapped closed counts
  as heard and isn't said again.
- **Intro**: on every load from the top of the page it starts so close on Todd that the whole screen is his
  green and all you see are his eyes, shut. They open (a peek, a squint, then wide), he looks left and right,
  and the camera pulls back (zooming evenly) while the page color comes in around him. In the middle of the
  screen he winks and says "Hi, I'm Todd! Welcome to Shourya's portfolio." Then he flies to the name, the
  name rises, the rest of the hero fades up and the four logos pop in one by one, and he says he will hop
  along and to tap him when he is thinking. A tiny script at the top of the page puts the green up before
  the first paint, so the page never flashes first. Any input skips it with a fast version of the same camera move: from wherever he is,
  his size shrinks by ratio and his eyes travel in a straight line to his spot by the name (0.7 s from the close-up,
  0.5 s from the middle of the screen), his eyes open if they were shut, the name and hero come in alongside, and he
  stays above the page until he lands. If you scroll his spot away mid-flight (often the very scroll that skipped),
  he heads for the spot now in view instead of flying off the top of the screen. Automated browsers (`navigator.webdriver`, so kymo and test scripts)
  skip it unless the URL has `?intro`, so audits measure the page rather than the opening.
  Skipping it never skips meeting him: whatever he hadn't said yet (his name, then the tap tip; just the tip
  if his name was up long enough to read) he says once he's settled. The same goes when the opening doesn't
  play at all (a link into the page, reduced motion). Owed lines wait for a quiet moment: he's sitting still on
  screen, you haven't scrolled for a second, and no fact is waiting for you. A line counts as said once it has been
  up about a second (his name too); one cut off sooner is said once more later, never a third time. They are for the
  start only, so they lapse 20 s after the skip, and as soon as you're past the opening: the dots show for a fact,
  you hear one, you tap a line closed, or he answers you (the email copy). (Before Dec 7 a cut-off line was replayed
  every time, so opening rows right after a skip made him repeat his hello ten times, and his hello could still come
  after a fact.)
- **Shadow**: a second canvas multiplied over the page, clipped to the surfaces under it; none on text.
- **Cost**: both canvases are a small box (7x the frog's width) that travels with it; nothing on html or
  body changes after load. The frog's canvas sits in a wrapper: the wrapper's transform carries where he is, the
  canvas's own transform only his breathing (one transform each, so the browser can animate the breathing by itself),
  and the wrapper is what stacks above the cover in the opening. How he rests without frames is under Speed.
- **Reduced motion**: no intro, no idle moves, it moves between perches instantly.
- **Debug**: `?frogdebug` exposes `window.__frog` (pause, step, place, go) for frame-by-frame review.
- **Later (bookmarked)**: when it is just sitting somewhere, let it waddle sideways along the surface
  (side-on in 3D, a little bob per step) instead of only idling in place.

- **Link previews**: og:url and og:image point at https://shouryamehta.com (with a canonical link); the project
  buttons link straight to shouryamehta.com/isotherm/, /fuel-gauge/ and /kymo/ (github.io only redirects there).

## Speed

December 30 audit: every interaction timed on the old and new builds (phone at 4x CPU slowdown, desktop at full
speed; numbers and method in the speed audit doc). The rules it left:

- **Nothing heavy at load.** The page's own scripts run in about 0.2 s on a phone. After the load event the shelf's
  code (shelf3d.js, three.js, about 700 kB) and its sleeve art are fetched and parsed in the background
  (`modulepreload`), so nothing later waits on the network. The 3D shelf is set up once the opening is over and Todd
  has said his hello (`window.toddSettled`, 12 s after the opening at the latest), a piece at a time, each in a quiet
  moment: no press, scroll or key in the last 400 ms and Todd not mid-hop, mid-line or mid-trick and owing no line of
  his hello (`window.toddQuiet()`). A
  piece starts right after a frame and waits 4 s at most; pressing the case ends the waiting. Shaders compile with
  `compileAsync`, textures go to the graphics card two per piece, and the first frame waits for a quiet moment too.
  Setting it all up during the load froze a phone for about a second; run without the quiet-moment rule, it stalled
  him mid-greeting.
- **The shelf is never empty.** A picture of the finished shelf holds its place until the 3D shelf is drawn:
  `assets/shelf/poster.webp` (5 kB, 100 px) is inlined under the canvas (`data-poster`) and gets its source two frames
  after the first paint (set in the first frame, it held first paint back by about 20 ms on desktop). After the load
  `poster-sharp.webp` (54 kB, 700 px) is fetched first, ahead of the shelf's code; it goes straight in only if it
  came within 350 ms (otherwise the swap became the page's largest paint on slow 4G, 2.3 s instead of 1.4), and
  otherwise goes in when the case is pressed before the 3D shelf is up. The pictures are the 3D shelf's own drawing,
  clear wherever nothing is drawn (exact transparency: a lossy one turned the faint shadows into flat grey shapes),
  over the canvas's whole box, past the shelf's edges where the boards' soft shadows fall, and scaled with the
  shelf's width (margins in percent of it, `max-width: none`). So the drawn shelf replaces the picture in one frame
  with nothing to see. Until Dec 31 the picture stopped at the shelf's edge and the drawn shelf faded in over it:
  opening the case early showed the shadows cut off in a straight line, then growing out, and the fade drew the soft
  shadows twice (darker) until the picture went. A press on a thing before the swap plays its move once the drawn
  shelf is up. On a phone on slow 4G the case looks full at 0.9 s instead of 3.6 s. Rebuild both pictures with
  `tools/shelf_poster.py` (it prints the numbers for the CSS) whenever anything on the shelf changes.
- **Safari's spines match.** Safari can't set a width on canvas text (no `fontStretch`, and it ignores
  `condensed` in the font), so its book titles came out in Mona Sans's wide cut, unlike Chrome and unlike the
  picture. Where `fontStretch` is missing, the titles use `assets/fonts/mona-sans-spine.woff2`, a 5 kB static cut
  of the same font (width 75, weight 780, capitals, digits and a little punctuation, made with fontTools), and the
  shelf waits for it before its first look.
- **The shelf draws only on screen.** Its observer has no margin (with 120 px it kept drawing every frame of a move
  while it sat just off the top of the screen).
- **Todd rests without frames.** When nothing about him is changing he stops asking for frames and sleeps on a timer
  until his next blink, glance, idle move or owed line (`napFor()`); input near him, a scroll, a change of layout or
  any call into him wakes him, and `catchUp()` steps his clock through the time he slept. A frame that would look the
  same as the last isn't drawn, and his shadow is redrawn only when he moves. His breathing is a CSS animation on the
  canvas while he rests and is drawn into the frame while every frame is drawn anyway (talking, a bubble up); both
  follow the wall clock, so the handover doesn't jolt. Perch positions are measured once per change of layout
  (`geo`), not every frame. Dozing z's are spans animated by the browser. Idle at phone speed this took forced layouts
  from 602 to 2 every 10 s and position reads from 4398 to 89.
- **Nothing animates out of sight.** The pond's reeds and lily pads pause until the pond is within 240 px of the
  screen; project screenshots load once Projects is within 1200 px.
- **Touch gets no hover look.** Experience rows get their hover style from pointer movement only on devices that can
  hover, so a tap no longer leaves a row dark (the black flash), and the tap highlight is off.
- **Todd always has somewhere to sit.** The two papers under "2 more" are perches whenever their list is open (they
  don't fade in, so they never got the class that made the first papers perches). With only them on screen he used
  to stay on a paper above, out of sight.

## Checked with kymo

kymo 0.3.0 drove the page on desktop and phone (51 interactions): presses, hover, Tab, Escape, reduced
motion, targets and layout shift. It ended with no findings, and again after the frog went in (change mode:
no new findings, no slower feedback). Fixes along the way: Escape now folds the side
menu, the closed menus no longer swallow taps, a few transforms now respect reduced motion, and phone
targets are at least 44px.

December 2026: the new opening, the shelf and the shorter Research ended with no findings on desktop and
phone, and the change check against the previous live page found nothing new and no slower feedback across
47 shared interactions. Fixes along the way: shelf cards open only once the pointer settles (passing over
the shelf no longer flashes them), you can move onto a card, Escape keeps it closed until the pointer moves,
pressing a thing dips its card, and software WebGL gets the lighter shadow mode.

Villicus round (still cards, the record going home, Villicus, folds that land at the bottom): the full audit
(96 interactions) found one suggestion, the hidden "AGU 2024 posters" label on the "2 more" button hopping
between boxes while Research slid in; the button now anchors it, and the replay found nothing new. The
change check against the previous build found nothing else new; two shelf presses that came out slower were
noise (51 ms and 6 ms on replay). The Villicus logo's pass was cut to fit kymo's half-second budget.

## Icons

- **Favicon**: Todd, drawn in build.py from frog.js's own shape constants (his loaf body, raised eye domes, black
  eyes; body #1EB85A), as a vector `assets/favicon.svg` on a transparent background, a `favicon.ico` (16, 32, 48)
  at the site root for Safari and older browsers, and `assets/apple-touch-icon.png` (Todd on white, 180px) for home
  screens. The links carry `?v=todd` so browsers that cached the old "S" pick him up.
