# The room and desk in depth

Detail moved out of CLAUDE.md on 13 October 2026 (verbatim, with stale notes fixed only where marked). CLAUDE.md keeps the rules; this file keeps the per-app and per-sprite detail.

## Desk view (`DeskView.tsx`)
Close-up art (`desk-closeup.png` and `desk-closeup-lamp-off.png`, crossfaded+flickered via
`lampOn`/`lampFlicker` props passed from Room) with a clickable lamp toggle at (8,88 160×480)
Screen modes: `desktop | paint | minesweeper | snake | blackjack | solitaire | pong | breakout | chess | mahjong |
readme | music | legal | guestbook | settings | terminal | movie | typing | highscores | request | gurtle`. Desktop icons:
LinkedIn (external), GitHub (external), Settings, Music, Paint, Minesweeper, Snake, Blackjack, Solitaire, Pong,
Breakout, Chess, Mahjong, Gurtle, README, Guestbook, Request, Movie, Legal, Scores, Typing (21: a 7-column grid in
landscape, three full rows so the Terminal's `~/Desktop` file row still fits under it; 4 columns and six rows in
portrait (full), where the icon box is 48 px and the row gap 4 px). Known issue: six rows fit a 640 px tall phone but
are clipped on a short one (seen at 375x553). `gurtle` (`DeskGurtle.tsx`) has its own notes in
`docs/gurtle.md`. (Links/webring was removed
in v19; `terminal` stays konami-only and has no icon.)
**Shelf and iPod in the desk view (v23).** The close-up only shows the shelf's underside (rows 0..60), so
`desk-shelf-top.png` / `-lamp-off.png` (1408x270, drawn by `scripts/draw-desk-shelf.mjs` from the close-up's own
colours: side boards, back wall, a top board copied from the bottom one, the wall and lamp light above) sit at
stage y -270..0. Everything on the stage is inside a camera div; looking up translates it +270 px (0.7 s; the stage
clips with `overflow: hidden`). The items are their own art, not the room's: `scripts/draw-desk-shelf-items.mjs`
draws each one straight on and from below (fronts only, a sliver of side face toward the eye, 1 art px = 2 stage px
with 1 px black outlines like the close-up), one sprite each (books separate) with the room's rest + two-step
highlight frames (`desk-shelf-<id>-1..3.png`), and writes boxes and hit masks to `desk-shelf-sprites.ts`
(`DESK_SHELF_ITEMS` in `desk-shelf.ts`). `DeskShelf.tsx` renders them as `AnimatedSprite`s, then repaints the lip
(close-up rows 24..61) over their feet, so at rest only the bottoms show. At rest the items are `inert` and the strip is one "look up" button; ▲ Shelf
(on the wall right of the shelf), the wheel over the desk art, or the strip look up; ▼ Desk, the wheel or Escape (first
rung of the ladder) look down. Clicking a game, the VHS or Typing's Highscores button opens the app and looks down;
books open the e-reader (Room now renders `RoomReader` in the desk branch too); Catan opens /catan. Items dim with the
lamp. The iPod is `RoomIpod` at 2x on the desk right of the pad (`DESK_IPOD`). `RoomObject`'s button now fills its
box (`w-full h-full`), which the 2x sprites need; room sprites are unchanged since their box is the image.
`ShelfBooks` lets only the spines take the pointer (the box overlapped the Catan boxes' hotspot).
`typing` (`DeskTyping.tsx`, engine `src/lib/games/typing-engine.ts`, tests in `typing-engine.test.ts`): 15/30/60 s
tests over the shuffled `phrases.ts`; the clock starts on the first character; a transparent input over the text takes
the keys (phone keyboards and IME work); WPM counts correct characters, accuracy every keystroke; best WPM in
`BEST_KEYS.typing`. `highscores` (`DeskHighscores.tsx`): your best per game from games storage beside
`GET /api/highscores`' boards; posting sends your stored best under a name kept in `hiscore-name`.
**Score prompt** (`score-post.ts` store, `ScorePoster.tsx`, `useScoreRun.ts`): when a run beats the best it
started with, `hiscore-auto` decides: absent or `ask` shows the username prompt (Post score / Not now / Don't ask
again), `on` posts at once with a short notice, `off` does nothing. Runs end at game over or a win (Blackjack: out
of chips), and leaving the app checks too; closing the tab does not. Blackjack bests at or below the 1000 stake are
ignored. The prompt takes every keydown in the capture phase (games listen on `window`) and portals into the
full-screen element. While `on`, the daily Minesweeper and Gurtle post forms are hidden. `request`
(`DeskRequest.tsx`): name and contact optional, message 5..1000, `POST /api/feature-request` (30/hr per IP).
`terminal` (`DeskTerminal.tsx` + `TermEditor.tsx`, engine in `src/lib/terminal/`): a client-only Linux
shell. `shell/` is an async bash interpreter (quoting, expansions, arrays, arithmetic, control flow,
functions, pipes, redirections, heredocs, aliases, `~/.bashrc`; an 8 s busy-time budget and Ctrl+C abort
stop runaway loops). `commands/*.ts` hold ~200 commands (coreutils, grep/sed/awk, jq, bc, tar, cowsay...)
merged in `commands/index.ts`, which also owns `help`/`man`. `editors/nano.ts` and `editors/vim*.ts` are
pure state machines rendered as a char grid; `TermEditor` feeds keys through a hidden textarea (so IME and
phone keyboards work) and swallows Escape so vim never closes the desk. Files live in a `VFS` saved to
`room-terminal-fs-v1` (1.5 MB cap), history in `room-terminal-history-v1`. Files in `~/Desktop` show as
icons on the pixel desktop (`DeskDesktop` `files`), clicking one opens it in nano; `download FILE` saves
to the visitor's real machine. Tests: `npm run test:terminal` (520). Design log: `docs/archive/todo-2026.md` (TRM).
`paint` (`DeskPaint.tsx`: 107×50 pixel canvas, 10-colour palette, pencil/eraser/fill tools,
persistent to `room-paint-v1`, PNG download), `minesweeper` (`DeskMinesweeper.tsx`: 9×9/10
mines, pure engine in `src/lib/games/minesweeper-engine.ts`, first-click safety,
right-click/long-press/F-key flagging, roving-tabindex keyboard play, best-time
localStorage), `snake` (`DeskSnake.tsx`: square 14×14 board at 16 px cells — the board must keep
`box-sizing: content-box`, since the global border-box rule in `globals.css` would shrink its
padding box by the border and knock the last row and column out of step with the grid; pure engine in
`src/lib/games/snake-engine.ts`, walls kill, arrows/WASD read from the **window** so a desk
click cannot break the controls, Space pauses, Enter restarts, auto-pause on tab hide,
best score in games storage; on touch screens a new game waits for the first swipe, D-pad press, board tap or
Start, while the desk with a mouse starts at once), `chess` (`DeskChess.tsx` + the pure engine in `src/lib/games/chess-engine.ts`: legal-move generation,
SAN, FEN/PGN, draw rules, and a time-bounded alpha-beta `bestMove` at four levels, Beginner to Expert; the app
plays the CPU as White, Black or random, or two players on one screen with optional auto-flip. The board is
DOM squares in a `role="grid"` with pieces as run-length SVG paths built from 10x10 pixel masks (outline grown
at build time, so any size stays crisp); click-to-move, drag-and-drop on pointer events, a roving keyboard
cursor on the focused board (arrows, Enter/Space; Escape closes the innermost layer first, in the capture phase,
before DeskView's app-to-desktop ladder sees it), promotion picker (also Q/R/B/N), last-move/check/selection
tints, captured pieces with material lead, SAN move list, Undo (takes back the CPU reply too; it replays the
history from the start, so it survives a reload), Flip, Hint (`bestMove` at level 3), Resign (two clicks) and
Copy PGN. The CPU thinks inside a 250 ms `setTimeout` guarded by a game-id ref, so New/Undo/unmount cancel it.
The game, settings and orientation save to `chess-save`, the win/loss/draw record against the CPU to
`chess-stats` (both in games storage); a finished saved game reopens for review without re-counting),
`mahjong` (`DeskMahjong.tsx` shell + `mahjong/`: `tile-art.tsx`, `Solitaire.tsx`, `FourPlayer.tsx`,
`mahjong-store.ts`, `labels.ts`, `chrome.ts`; pure engines `mahjong-tiles.ts`, `mahjong-solitaire.ts`,
`mahjong-engine.ts` + `mahjong-scoring.ts` + `mahjong-bot.ts`, tests via `npm run test:mahjong`). A mode picker
(Solitaire layout Turtle/Pyramid/Fortress and a dim-blocked-tiles setting; 4-Player bots Easy/Normal/Hard, minimum
faan 0/1/3, East round or full game, bot speed, auto-pass chow offers) plus Resume for the saved game. Tiles are
drawn in code: DOM boxes with an ivory face, a green side (box-shadow depth) and SVG faces on a 20x28 grid (dots,
bamboo sticks and a bird, characters with numeral + 萬, winds, dragons with a blue-frame white dragon, flowers and
seasons), simplified below 17 px wide; CJK glyphs come from the visitor's system fonts. Solitaire scales the layout
to fit (integer unit sizes, layers offset up-left), only free tiles respond, a hovered or selected tile is magnified
in the side panel (HUD row in portrait), Hint flashes a pair, Undo, Shuffle (offered when stuck), a timer and best
time per layout; keys H, U or Ctrl+Z, S, N. 4-Player is you (seat 0) against three bots under Hong Kong rules: the
engine is stepped one action at a time on a 70-560 ms `setTimeout` guarded by a game-id ref (New/unmount cancel it);
click a tile to select and again to discard (or the Discard button), claim prompts (Chow with each option shown,
Pung, Kong, Win, Pass; Escape or Space passes), tsumo and kong buttons, a "Ready, waiting on" row from
`waitingTiles`, four rivers with the last discard ringed, a log, a hand-over panel (winner, tiles, faan breakdown,
payments) and a match summary. Keys: arrows pick a tile, Enter discards, P/C/K/W/Space for claims, Escape closes the
hand-over panel or clears the selection before DeskView's ladder. Portrait stacks the opponents on top, the rivers
2x2, and the hand in two rows of seven with 38 px action buttons. Storage (games storage): `mahjong-save` (the game
in progress and its mode, validated by each engine's `validateSave`), `mahjong-prefs` (settings last used),
`mahjong-stats` (solitaire best time and wins per layout; 4-player matches and hands won, best faan). Before each
fresh 4-player hand `mahjong/AutoTable.tsx` plays the automatic table as pixel art: a 132x132 canvas scaled up
`pixelated`, every sprite drawn in code on the art grid (tiles with a back and an ivory near edge, 9x9 dice, 5x7
pixel faces on your rack) and the clock stepped at 20 fps so things hop pixel to pixel (tiles tumble into the
centre hatch as its lid turns, pinwheel walls pop up two high, dice, the deal off the wall at the break in blocks
of four to the racks; the overlay fades out in four hard steps; skippable with a click, Enter, Space or Escape;
off under reduced motion or the `tableAnim` pref); bots wait for it. Hint (H, or the strip button) in 4-Player
asks `hintFor` in `mahjong-bot.ts` (the hard bot's move plus the shanten after a suggested discard): the tile
glows, the matching claim/Win button shows pressed, and a line says why. Practice (menu button beside Start) is a
coached hand from `src/lib/games/mahjong-tutorial.ts`: a stacked deal where you discard a lone wind, pung, chow
from your left, get ready and win by self-draw; the bots follow a script and pass every claim, `coachFor` reads
the step from the state, only the coach's move is accepted (a nudge otherwise), and nothing is saved or recorded. Every `TileView` inside
`TileTipLayer` (`mahjong/tile-tip.tsx`, context in `tip-context.ts`) gets a mouse-hover tooltip from
`tile-info.ts`: the Chinese, its pinyin, the meaning and how the tile plays (copy in `mahjongApp.tileInfo`);
`tip={false}` opts a tile out. `mahjong/Tutorial.tsx` holds How to play for each mode (tiles, a tile guide, then
that mode's rules; `mahjong-solitaire-tutorial-seen`, `mahjong-four-tutorial-seen`),
`readme` (`DeskReadme.tsx`: renders `site-text.txt`), `music`
(`DeskMusic.tsx`: playlist picker), `legal` (`DeskLegal.tsx`: privacy/terms tabs, scrollable
legal doc). The `browser` mode was removed (Spec 1, July 2026). Escape ladder app→desktop→room.
Speakers (left 190,265 175×300; right 1005,270 215×300) are mute-toggle buttons with
press-dip and muted glyph. Music notes emit from the driver holes (left: 284,349 r34 /
284,478 r50; right: 1118,352 r38 / 1115,472 r52) at a constant 1100 ms rate, 2000 ms
float, pooled `<img>`s + CSS keyframes.
The desk mouse (110×80 sprite) follows the pointer proportionally within x 975–1140,
y 572–635 via rAF + lerp writing transforms directly (never React state per pointer event);
rest point (1007,608); static on touch/reduced-motion. Idle screensaver after 15 s.
Mouse jitter triggers on any click outside the screen area.

## Audio (`RoomAudioProvider` + `playlist.ts` + `NowPlaying`)
One context provider mounted above both views owning a single `Audio` element.
**It must ALWAYS provide context** — gating it behind reduced motion crashed every
reduced-motion visitor once (`useRoomAudio()` throws outside the provider). Reduced motion
never disables sound, only animation. Track index lives in a ref (URL string-matching against
`audio.src` broke `ended` advancement once). Autoplay is attempted only after a user
activation (v28: before one, a refused `play()` still downloaded about 1 MB), and the element gets its `src` only
right before the first `play()`. Volume defaults to 0.3, adjustable via a NowPlaying range slider, persisted as `volume` in `room-save-v1`. Track advance (skip and `ended`) picks randomly, never repeating the current track. `NowPlaying` (bottom-left, both views):
36×36 cover: the track's cover file, or a cassette-SVG placeholder if it fails to load. Title 12px, artist 10px, play/pause/skip 18px icons. All labels
from dictionaries. The shipped `.m4a` tracks carry no embedded art, so every track needs a cover file. NowPlaying renders the cover only after mount (the
server render would otherwise preload track 0's cover) and hides its volume slider where media volume is
read-only (iOS). Covers are 128x128 thumbnails in `public/audio/covers/` generated by `npm run covers` (ffmpeg)
from the originals in `assets/audio-covers/`; add new covers there and rerun. **Sound effects** (`RoomSfxProvider`)
are fetched once, decoded once and played through Web Audio (buffer source plus gain) on the shared
AudioContext that `tone()` also uses; it is unlocked on the first real user activation (a touch `pointerdown` is
not one: it listens to pointerup, touchend, click and keydown until the context runs).

## Room-view objects (`objects.ts` registry + `AnimatedSprite`)
monitor (235,257 402×350, 4 frames: rest + 3-frame hover highlight, play-once-hold,
with an 18-frame Win98 boot-screen overlay on the glass (270,282 214×171) that plays
simultaneously and also holds its last frame → zoom to desk; zoom origin stays at
stage (360,331) = rect + (125,74)) · poster (997,78 134×247, 14 frames from `draw-poster.mjs`, loop from frame 3,
click toast) · bonsai (1241,291 99×131, 5 growth stages × 6 frames, loop from frame 3, `tooltipAlign="right"` because the
centred bubble overflowed the right edge) · pie (1187,360 64×42, 3 frames, play-once-hold → `/recipes` in a new tab,
steam as for the coffee) · lamp (60,300 110×220, hover tooltip, toggles lamp-off art
crossfade + flicker, persisted) · coffee (160,475 83×83, 6 frames: rest + 5-frame hover
highlight, play-once-hold) with three staggered CSS steam wisps (`steam-rise` keyframes,
per-wisp `--sway`/`--dur`, negative delays, rendered behind the mug) ·
side table (641,409 232×210, clickable, 2 frames: drawer closed/open, its left side under the desk painted into both source frames by `scripts/draw-side-table-side.mjs`, click toggles with tooltip, −2px hover lift, dims with the lamp, persisted in `sideTableOpen` pref) ·
wall calendar (`CALENDAR_RECT` 653,98 81×130, no sprite: `RoomCalendar` draws it on a canvas, see Room features below) ·
digital clock (658,386 71×55, single frame, no hover lift; SideTableClock renders live user
time in LED green #35e65c on the blank face — digit plane (679,409) 43×22, skewY(−11°),
1 Hz colon blink gated by reduced motion, updates every 10 s; click toggles 12/24 h via
`clock24h` pref) · VHS and shelf games (`SHELF_ITEMS` in `objects.ts`, built from the generated
`shelf-games.ts`: nine 3-frame sprites right of the books, play-once-hold, in paint order: three VHS sleeves
standing spine out (the film's cover on the side), a chessboard leaning on the wall with chessmen in front, two
floppies, an open card box, the Breakout cartridge, a candybar phone, three mahjong tiles, the A+K cards with chip
stacks, the Pong cartridge. Tall things lean on the back wall and small ones stand in front, packed from x ~255
to ~477 on the front lip so the last quarter of the shelf stays bare. They overlap, so each passes
`hitPath` to AnimatedSprite: the box lets the pointer through and only a clip-path pixel mask takes
it, and the later sprite in the list is the one in front; a game zooms to the desk and opens that app through
`openDeskApp` → `pendingApp`/`initialApp`, the VHS plays the film (`playTape`), and DeskView's open event counts the
discovery) · bedside book (`BEDSIDE_BOOK`, 739,533 46×55, the book in the side table's cubby:
opens the Guestbook the same way; dims with the lamp via AnimatedSprite `dimmed`; not rendered
while the drawer is open, since the drawer covers it).
All AnimatedSprite
objects (poster, bonsai, coffee) and the Monitor share a −2px hover lift (`motion.img`/
`motion.div` with `animate={{ y: -2 }}`, `DURATION.fast`). Desktop speakers
(`RoomSpeakers.tsx`): art layer (146,292 435×218) crossfades/flickers with the lamp;
cabinets (left 148,355 108×154; right 490,290 91×141) are mute-toggle buttons with hover tooltips, rendered
AFTER the monitor so they win its overlapping anchor rect; notes emit from driver holes
(left 215,408 r15 / 215,463 r25; right 546,345 r14 / 546,397 r24). Adding an object: entry in
`ROOM_OBJECTS` → sprites in `public/room/` → copy in `en.ts` → render in `Room.tsx`.

## Sprite pipeline and style guide (former STYLE.md)
Source art in `assets/pixel-art/` (repo-internal, not deployed); web sprites in `public/room/`
as raw PNG served via `<img>` with `image-rendering: pixelated` — **never `next/image`**
(resampling destroys pixel art). Multi-frame sprites are cropped to a **shared union bbox
+2 px pad** across all frames so playback never jitters (`scripts/extract-*.mjs`).
Source art is organised by category under `assets/pixel-art/`:
- `background/` — full-canvas room backgrounds + bedroom-gen-original
- `bonsai/` — the full-grown tree's frames (`tree1..5.png`); `scripts/draw-bonsai.mjs` builds every growth
  stage from them (stages 1-3 drawn in code on the same pot, 5 adds blossoms) plus the hover highlight frames
- `xtreme-bean-animation/` — the splash's 28 frames; `scripts/extract-xtreme.mjs` packs them (in-betweens off) into
  `public/room/xtreme-sheet.png`
- `close-up-desk/` — desk close-up art + mouse-only-closeup
- `coffee/` — coffee mug + steam source frames
- `music-sfx/` — music-note sprite art
- `poster/` — kitagawa poster frames (`kitagawa-1..5.png`; only 1 is used now, animated by
  `scripts/draw-poster.mjs`) + `hypergamy.png` (click-swap art)
- `shelf/` — catan boxes and `books1..3.png` (three book spines), each a rest frame plus two highlight frames,
  cropped by `scripts/extract-shelf.mjs`. The VHS and the eight desk-game objects (`vhs`, `chess`,
  `minesweeper`, `solitaire`, `breakout`, `snake`, `mahjong`, `blackjack`, `pong`, each
  `<id>.png`/`<id>2.png`/`<id>3.png`) are generated, not hand-drawn. Their textures and palette live in
  `scripts/shelf-art.mjs`, shared with the desk close-up's shelf (`draw-desk-shelf-items.mjs`, which draws the
  same objects straight on, back-wall ones lifted a few px). `scripts/draw-shelf-games.mjs` places the
  textured faces in the shelf's own 3D space (u along the shelf, v up, w depth 0 front lip..1 back wall) and
  projects them with the oblique projection measured off the background (front lip y 242 at x 300 rising
  0.135 px/px, depth vector (-54,-16)), so boxes show their top and left side, boards and floppies lean on the
  back wall and the objects overlap at different depths. It outlines each part in black and grows
  the #f6da9c highlight 1 px then 2 px. `extract-shelf.mjs` crops them and writes
  `src/lib/room/shelf-games.ts` (generated: each box in paint order plus a pixel hit mask; `SHELF_IDS` there
  must follow `OBJECTS` in the draw script). Edit the art or placements and rerun
  `node scripts/draw-shelf-games.mjs && node scripts/extract-shelf.mjs && npm run lighting`
  (and `node scripts/draw-desk-shelf-items.mjs` for the close-up)
- `room-view-monitor/` — monitor+keyboard+mouse base + highlight frames,
  `room-view-monitor/monitor-loading/` — Win98 boot-screen frames,
  room-speakers lamp-on/off art
Palette: warm dusk bedroom — wall #4a3e3a, wood #6b4d3a/#5a3d2a/#4a3020, floor #3a2820,
bezel #2a2220; lamp amber from the left, dusk-blue window light from the right; clean 1 px
outlines, no anti-aliasing. UI palette for bubbles/toasts: #3d2e1e fill, #5a4430 border,
#e8d5b0 text. Lettering: Chakra Petch, SIL Open Font License, through `next/font/google` in `layout.tsx` (`--font-pixel`; the pixel font was retired in v41)
via `next/font/local` → `--font-pixel`, fallback `"Courier New", monospace`.
Lighting variants: `public/room/lighting/<state>/` generated from the `public/room/`
originals (dusk = originals); regenerate with `npm run lighting` after ANY sprite
re-extraction.

Extracted sprite ledger: poster-1..14 (997,78 134×247) · saitama-1..26 (745,76 193×243) · window/* (1211,79 197×324) · cat-bowl-* (800,640 52×30) ·
monitor-1..4 (235,257 402×350, rest + hover highlight) ·
monitor-loading-1..18 (270,282 214×171, boot screen on the glass) ·
room-speakers / room-speakers-lamp-off (146,292 435×218) ·
bonsai-<stage 1..5>-<frame 1..6> (1241,291 99×131) · pie-1..3 (1187,360 64×42) · pie-steam (16×34) · desk-closeup (full canvas) ·
desk-closeup-lamp-off (full canvas) · background / background-lamp-off
(full canvas) · mouse (1007,608 110×80) · speaker-left/right (speaker rects) · note-1..3
(~16–21×22) · coffee-1..6 (160,475 83×83) · coffee-steam (187,460 25×45) ·
side-table-1..2 (641,409 232×210) · side-table-clock (658,386 71×55) · kitchen-timer-1..3 (746,414 36×36) · bedside-book-1..3
(739,533 46×55) — all extracted by scripts/extract-side-table.mjs from
assets/pixel-art/background/; the book is cut out of side-table-1 (hole filled with the cubby
colours) so it can lift · shelf-<game>-1..3 for the eight desk games (boxes generated into `src/lib/room/shelf-games.ts`).
Background (`background.png`, ~55 KB) loads `fetchpriority="high"` as the LCP element.

## Audio licences (former audio-licences.md)
Owner direction 6 July 2026: deployment treated as private/testing; commercial recordings ship
at the owner's informed risk; revisit before public promotion. The domain is publicly
reachable. (General information, not legal advice.) The playlist is 21 tracks (`src/lib/room/playlist.ts`), shipped
as `public/audio/<id>.m4a` with masters in `assets/audio/`. No licence is recorded for any of them, so treat each as
a commercial recording until shown otherwise:
cant-look-in-my-eyes, remember-summer-days (cover: summer-days.jpg), hako-is-alive, always, morphine-slowed,
pyramids, where-were-you-when-i-needed-you-the-most, headlines, swim-good, slow-jamz, year-of-the-cat,
shut-up-my-moms-calling, erin-go-bragh, welcome-to-heartbreak, day-n-nite-nightmare, cosmic-gloom,
kiss-from-a-rose, some, come-undone, luo-zhi-san-qian, stereo-love.
The same applies to the film at `public/video/shrek.mp4`.

## Room features (moved from CLAUDE.md, 27 November 2026)

**Splash** (`XtremeSplash.tsx`, timing in `src/lib/room/splash.ts`, tested): one sheet
`public/room/xtreme-sheet.png` from `scripts/extract-xtreme.mjs` (the 28 hand-drawn frames at 120 ms; the script
can generate in-betweens with `TWEENS`, but the owner prefers the animation as drawn). Full play on the first visit and when `splashAt` is a day old, else a short cut from the white
logo. The first frame is held until every eager `<img>` behind it has finished and fonts are in (4 s cap). Any key
or press skips it; reduced motion skips it entirely.

**The bonsai** (`src/lib/room/bonsai.ts`, tested; art from `scripts/draw-bonsai.mjs`): stage by visit (1 sprout,
2 from visit 2, 3 from visit 4, 4 the hand-drawn tree from visit 7, 5 in bloom from visit 12), `?bonsai=1..5`
forces one. Six frames per stage (`bonsai-<stage>-<frame>.png`): rest, 1 px highlight, then four 2 px swaying
frames that `AnimatedSprite` loops (`loopFrom`). Rendered only after prefs load, like the cat.

**The pie** (art from `scripts/draw-pie.mjs`): a hot lattice pie on the windowsill, left of the bonsai, that opens
the cookbook (`/recipes`) in a new tab like Catan. Its wisps reuse the coffee's `steam-rise` animation; reduced
motion keeps two still ones, so it still looks hot.

**The turtle's flight** (`TurtleFlight.tsx`, scheduled by `RoomGurtle`; `src/lib/room/turtle-flight.ts`, tested; art from
`scripts/draw-gurtle.mjs`): 20 s after the room opens, then every 3 to 5 minutes, the smell of the pie beckons Gurtle
(or Jurtle), who pops out tiny wings, flies up, burns his mouth, loses the wings, bounces off the bed and lands on his
shell (11.9 s). `flightPose(ms)`, `scentAt`, `trailAt`, `feathersAt` and `cuesBetween` are functions of the elapsed time;
the beats are in `FLIGHT`. In the air he is scenery (no button, no pointer events), so the pie stays clickable. He waits
while he is hovered or swapping, the cat is being fed, the tour runs, the room is zooming or the tab is hidden, and
retries every 2 s. Sounds are the `flap`, `pop` and `bonk` tones (plus `blip`); cues over 250 ms late are dropped. The
scent hand and ribbon are never graded. Reduced motion gets a still 2.4 s sniff towards the window instead. `?fly`
starts the first flight after 2 s. If the pie, the bed or `CAT_SPOTS` move, check the points at the top of the module.

**The kitchen timer** (`RoomTimer.tsx`, `TIMER_RECT` in `objects.ts`; art from `scripts/draw-timer.mjs`: rest, then the
highlight grown 1 and 2 px; graded like any sprite, through `npm run lighting`): stands right of the side-table clock
only while the cookbook has a timer, and shows the minutes left in the clock's green (`TIMER_FACE`; "0" when done,
whole hours such as "2h" above 99 minutes). It shows the timer that is done, else the next to end, else the paused one
with least left (`pickShown` in `src/lib/room/kitchen-timer.ts`, tested), and a click opens that dish in a new tab. It
reads the cookbook's saved timers through `useCookbook()`, so a timer started in a recipe tab appears here through the
`storage` event. Its one-second clock runs inside `RoomTimer` and only while something is counting down, so the rest of
the room never re-renders for it. The room imports only `use-cookbook.ts`, `store.ts`, `timers.ts` and `rainy.ts` from the cookbook, never
`recipes.ts` (see `docs/recipes.md`).

**The kitchen alarm** (`use-kitchen-timers.ts`, rules in `decideRings`, tested): when a timer ends while the room tab is
in front, Room plays the `mew` tone (in the room and at the desk, following the SFX settings), and in the room view
also wakes the cat (`alarm` prop of `RoomCat`: no purr, no discovery, a cat that is eating is left alone) and toasts
`room.timerRang` with the dish for 4 s. A tab in the background stays quiet, and so does one that was hidden when
the timer ended and comes back later, because the recipe tab already rang. Each end rings at most once, a timer
that ended more than 90 s ago never rings, and with nothing counting the hook sets no timeout. The hook sits above
Room's desk-view return, so it survives the move between views. Reduced motion stops the cat's walks and the
timer's blink, never the sound.

**The cat** (`RoomCat.tsx`, art from `scripts/draw-cat.mjs`, drawn in code on a 2 px grid): sleeps at one of
`CAT_SPOTS` chosen by `visitCount`, breathes on a 1.3 s two-frame loop with drifting Zs, wakes for 3.5 s on a
click (mew + purr tones, a toast line from `room.catWake`, the `cat` discovery). Rendered only after prefs load.
Its bowl (`CAT_BOWL` in `src/lib/room/cat-feeding.ts`, tested) is on the floor by the bed: a click fills it
(`kibble` tone) and the cat plays a timeline (`feedingTimeline`/`feedingPose`): sits up, walks to the mattress
edge, crouches, leaps down, walks to the bowl, eats for 4.8 s while it empties (`room.catFed` toast, `fed`
discovery), then leaps back up and curls up where it was. Profile sprites: `cat-walk-1..4` (frames advance with
distance, so paws never slide), `cat-crouch`, `cat-leap`, `cat-eat-1..2`. Reduced motion skips the walks.

**The window** (`RoomWindow.tsx`, `src/lib/room/window-view.ts`, tested; art from `scripts/draw-window.mjs`): a
pixel city cut to the two panes of glass, one still per lighting state and weather (`/room/window/<light>-<weather>.png`,
never graded), with looping rain, snow and night twinkle frames. Weather is Canberra's from `/api/weather`;
`?weather=clear|rain|snow|heavy-rain|heavy-snow` forces it. `RoomWindow` reports the weather to Room once it is known
(`onWeather`, no second request). On rain or snow the first window click of a page load also toasts a dish for 4 s
(`room.rainyDay` / `room.snowyDay`, the dish from `rainyPick(visitCount)` in `src/lib/recipes/rainy.ts`, five dishes
copied from the recipes so the room does not load them); the click still cycles the light, and a click on a clear day
or before the weather arrives does not use the suggestion up.

**The poster** (`scripts/draw-poster.mjs`): 14 frames from `kitagawa-1.png`: rest, 1 px highlight, then a
12-frame hover loop (`POSTER_LOOP_FROM`): the printed hearts bob behind her, a glint sweeps the glossy print, a
sparkle at her fingertips. She herself never moves (an earlier version that moved her looked wrong).

**The Saitama poster** (`scripts/draw-saitama.mjs`, box widened 16 px left to x 745 for the punch): built from
the layers of `assets/pixel-art/poster/saitama.ase` (the script reads the .ase itself): 26 frames at 50 ms: rest,
highlight, the fist growing out of his raised hand and over the poster's edge (drawn above the frame and cape),
an impact (overshoot, jolt, burst), then a 12-frame idle loop (`SAITAMA_LOOP_FROM`): the
sunburst boils with streaks flying out, power ticks round the fist, a shine on his head. Click still swaps to
`poster-alt.png`.

**The calendar** (`RoomCalendar.tsx`; dates, occasions and wall geometry in `src/lib/room/calendar.ts`, art in
`calendar-art.ts`, both tested): no sprite files. `drawCalendar` paints RGBA for `CALENDAR_RECT` at one pixel per
stage pixel: the page is drawn flat, then bent onto the wall through `WALL_VANISHING_POINT` (measured off the
Saitama poster), while glyphs (a 3x5 font), the ring round today and the nail are stamped whole so text never
shears. Monday-first grid, past days faded, Sundays red, southern-hemisphere seasonal picture (spring is
Floriade), dots on fixed-date `OCCASIONS`. It grades itself with the lighting grades copied from
`generate-lighting.mjs` (keep them in step), draws its own two-step hover outline, and turns the page at local
midnight and on tab return. The date is unknown until mount, so SSR and hydration agree.

**The tour** (`RoomTour.tsx`, steps and target rects in `src/lib/room/tour.ts`): a spotlight inside the stage
(stage coordinates, so it follows scale and pan) and a caption card fixed to the viewport. Phones pan each
target to the centre. Arrow keys step, Escape closes (capture phase, before the room's own handlers). The last
step is the guestbook: its button zooms to the desk and opens it. The pie has a step of its own.

## Daily challenge

**Daily challenge** (`src/lib/games/daily.ts`): the day is the UTC date, so the whole world shares one board.
Minesweeper's daily board is seeded from `dailySeed('minesweeper', date)` (FNV-1a -> `mulberry32`) with the
centre pre-opened (`createDailyBoard`), so it does not depend on the first click. One try a day, remembered in
games storage (`minesweeper-daily`); the clock starts on the first move; daily wins never touch the classic best.
`POST /api/highscores/daily` accepts today or yesterday (UTC) only. Scores has a "Daily Minesweeper" tab. To add
a daily game, extend `DAILY_GAMES`; Solitaire would need a solver first, since some Klondike deals cannot be won.
