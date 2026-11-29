# Score prompt and auto-posting (design)

29 November 2026. Status: approved.

## Intent

Posting a score takes too many steps today: open Scores, pick the game, type a name, submit. Instead, the
site should ask for a username when a player sets a new best, and entering it posts the score.

## Decided by Ahmed

- Ask for a username once. After that, new personal bests post automatically under it.
- Any new personal best triggers this, not only top 10 scores.

## Goals, non-goals, anti-goals

- **Goal:** a new best in any game with a public board reaches the board without a visit to Scores.
- **Non-goals:** accounts, unique names, back-posting bests set before this change, API or board changes.
- **Anti-goals:** publishing before the visitor has entered or confirmed a name; interrupting a run; typing
  a name steering the game underneath.

## Approaches

1. **One shared score poster at desk level (chosen).** Games report "my run ended"; one module decides
   whether to prompt, post or do nothing, and one component draws the prompt and notice. One place for the
   rules, a one-line change in most games.
2. **Fire from the code that saves bests.** No per-game changes, but Pong, Blackjack and Breakout save bests
   mid-run, so the prompt would interrupt play.
3. **A prompt inside each game.** Fits each layout, but repeats the same form and rules eight times.

## Behaviour

**When.** At the end of a run that beat the best this browser had when the run began.

| Game | Run ends |
|---|---|
| Typing, Snake, Breakout, Pong | game over (or leaving the app) |
| Minesweeper, Solitaire | a win |
| Daily Minesweeper | winning today's board (posts to the daily board) |
| Gurtle | solving the daily with a longer best streak |
| Blackjack | going broke, or leaving the app |

Leaving the app mid-run also counts for any of these if a new best was saved. Closing the tab mid-run does
not; the score can still be posted from Scores.

**First time.** A prompt shows the score, a username box (16 characters), **Post score**, **Not now** and
**Don't ask again**. It says that later bests will post automatically. A name already saved from earlier
manual posting is filled in, but is never used without this confirmation.

- Post score: posts, remembers the name, turns auto-posting on, shows the rank. A rejected name or a failed
  request keeps the prompt open with the error, and auto-posting stays off.
- Not now: asks again at the next new best.
- Don't ask again: auto-posting off.

**Afterwards.** New bests post silently with a short notice such as "Posted as Sam, #3". A failure says it
could not post and to try from Scores.

**Control.** Scores shows "Posting new bests as Sam" with **Turn off**, or "Auto-posting is off" with
**Turn on** (the next new best prompts again, name filled in, which is also how to rename). The existing
Submit button in Scores stays, for older bests. The post forms in daily Minesweeper and Gurtle are hidden
while auto-posting is on and kept otherwise.

## Constraints

- Games listen for keys on `window` (Snake takes WASD, Space and Enter), so the prompt must keep its key
  presses to itself, Escape included.
- A full-screen game only shows its own element, so the prompt must appear inside it.
- Portrait phones follow the desk-app contract (320 px wide, 16 px inputs, no surprise keyboard).
- Same API, same guards. The limits are 20 posts per hour (10 for daily) per IP.
- Privacy Policy: say that later bests are published automatically until turned off, list the new
  preference in local storage, and update the date.
- Copy lives in `en.ts`, with no em dashes.

## Left to the builder

Module and component names, the storage shape for the preference, notice timing, a short delay before the
prompt so a held game key does not type into it, and tests for the decision logic under `npm run test:games`.
