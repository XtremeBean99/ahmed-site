# Turtle flight plan

**Goal:** the gag in `docs/superpowers/specs/2026-12-13-turtle-flight-design.md`.
**Architecture:** `turtle-flight.ts` is a pure function of elapsed time; `TurtleFlight.tsx` draws it; `RoomGurtle`
schedules it. Executed in one session by its author. No commits unless the owner asks.

- [x] **1. Art.** `scripts/draw-gurtle.mjs`: room frames `alert sniff strain fly-1..3 panic-1..2 chomp yelp shock` per
  look (92x64, no hover), plus `scent-hand-1..2.png` and `feather.png`; add to `generate-lighting.mjs`. The existing
  turtle files must not change.
- [x] **2. Timeline.** `src/lib/room/turtle-flight.ts` + test: `flightPose(ms): FlightPose`,
  `cuesBetween(from, to): FlightCue[]`, `FLIGHT_MS`. Tests: starts and ends at `TURTLE_RECT` facing left; no jump over
  40 px between 40 ms ticks; wings only between pop and burst; nose reaches the pie; stays on stage; a cue fires once;
  cues over 250 ms old are dropped.
- [x] **3. Room.** `TurtleFlight.tsx`; schedule in `RoomGurtle` (`paused`, `onCue`); `RoomCat` reports `onOutChange`;
  tones `flap`, `pop`, `bonk`.
- [x] **4. Check.** Browser: both looks, reduced motion, pie clickable mid-flight, no refetching. Then room tests,
  type-check, lint, build.
- [x] **5. Docs.** `docs/room.md`, `docs/gurtle.md`, `docs/history.md`, `CLAUDE.md` version line.
