# Score Prompt and Auto-posting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ask for a username on the first new personal best, then post later bests automatically.

**Architecture:** A framework-free store (`src/lib/games/score-post.ts`) decides whether to prompt, post or do
nothing and does the POST. Games call a one-line hook when a run ends. One host component in `DeskView` draws
the prompt and notice, portalling into the full-screen element when there is one.

**Tech Stack:** Next.js, React (`useSyncExternalStore`, `createPortal`), `node:test` via `tsx`.

**Spec:** `docs/superpowers/specs/2026-11-29-score-prompt-design.md`

## Global Constraints

- No API, validation or service changes. Bodies match what the forms send today, honeypot `website` included.
- Username: trimmed, 1 to 16 characters. Storage keys: `hiscore-name` (existing), `hiscore-auto` (`'on'`,
  `'off'` or `'ask'`; absent means ask), through `readJson` / `writeJson`.
- Never publish before a name has been confirmed in the prompt.
- Visitor copy in `en.ts`, no em dashes. Portrait: 320 px wide, 16 px inputs, `ArcadeButton size="xl"`.
- Do not commit or push (owner's rule). No test post may reach Redis.

## Review Focus

1. `hiscore-auto` is `on` but the saved name is blank or not a string: prompt, never post a blank name.
2. Network failure or a non-JSON reply: an error or failure notice, never a crash or a false "Posted".
3. A better score arrives while the prompt is still open: the prompt offers the better one.
4. A Blackjack "best" at or below the 1000 starting stake (losing the first hand records one): ignored.
5. Game keys pressed while the prompt is up (Snake WASD/Space/Enter, Escape): nothing reaches the game or
   the desk.

---

### Task 1: Decision logic and store

**Files:** Create `src/lib/games/score-post.ts`, `src/lib/games/score-post.test.ts`.

**Interfaces (produces):**

```ts
export type AutoPost = 'ask' | 'on' | 'off'
export const NAME_KEY = 'hiscore-name'
export const AUTO_KEY = 'hiscore-auto'
export interface ScoreOffer { game: HiscoreGameId; score: number; date?: string } // date = daily board
export interface PostNotice { id: number; ok: boolean; name: string; rank: number | null }
export interface PosterState { prompt: ScoreOffer | null; notice: PostNotice | null; auto: AutoPost; name: string }
export function countsAsNewBest(game: HiscoreGameId, score: number, previous: number): boolean
export interface PosterDeps { read(key: string): unknown; write(key: string, value: unknown): void; best(key: string): number; fetch: typeof fetch }
export function createScorePoster(deps: PosterDeps): {
  subscribe(listener: () => void): () => void
  snapshot(): PosterState                 // same object until something changes
  markStart(game: HiscoreGameId): void    // remember the best as a run begins
  checkRun(game: HiscoreGameId): void     // offer if the best beat it; no-op without markStart
  offer(offer: ScoreOffer): Promise<void>
  submit(name: string, website: string): Promise<{ ok: boolean; error: string | null }>
  notNow(): void
  setAuto(auto: 'ask' | 'off'): void      // both drop anything pending
  saveName(name: string): void
  clearNotice(id: number): void
}
export const scorePoster: ReturnType<typeof createScorePoster> // real storage and fetch
```

- [ ] **Step 1: Write the failing tests** with a `Map`-backed `read`/`write`/`best` and a recording fake `fetch`.
  - `countsAsNewBest`: snake 5 over 3 true, 3 over 3 false; minesweeper 40 over 0 and over 50 true, 60 over 50
    false, 2 false (implausible); blackjack 1000 over 0 false, 1100 over 0 true.
  - `checkRun` without `markStart`, or with an unchanged best: no prompt. Twice after one new best: one offer.
  - First best: `prompt` set, no fetch. `submit(' Sam ', '')` POSTs `/api/highscores` with
    `{game,name:'Sam',score,website:''}`, saves the name, sets `on`, clears the prompt, notice has the rank.
  - Failed `submit` (`{error:'Name rejected.'}`, then a throwing fetch): returns `ok:false` with that error,
    then `null`; prompt stays; auto still `ask`; name not saved. Blank name: `ok:false`, no fetch.
  - Auto `on`: offer posts at once; success without `rank` gives `rank: null`; failure gives `ok:false` notice.
  - Auto `on` with blank or numeric stored name: prompts. Auto `off`: nothing.
  - `notNow` then a new best prompts again; `setAuto('off')` stays quiet.
  - Daily offer POSTs `/api/highscores/daily` with `date`.
  - Pending snake 5, then snake 9: prompt shows 9. Pending snake and typing: one `submit` posts both.
- [ ] **Step 2:** `npm run test:games` fails: module not found.
- [ ] **Step 3: Implement.** Pending offers live in a `Map` keyed `game|date`; the prompt is its first value.
  `countsAsNewBest` uses `isPlausibleScore`, `lowerIsBetter` (previous 0 means none) and a blackjack floor of
  1000. `markStart`/`checkRun` keep baselines in memory and move the baseline on each check.
- [ ] **Step 4:** `npm run test:games` passes.

### Task 2: Prompt, notice and hook

**Files:** Create `src/components/room/ScorePoster.tsx`, `src/components/room/useScoreRun.ts`. Modify
`src/components/room/DeskView.tsx` (mount inside both screen contexts, after `AnimatePresence`),
`src/lib/i18n/dictionaries/en.ts` (`desk.scorePrompt`).

**Interfaces (produces):** `<ScorePoster />` (no props; copy via `useT().desk`);
`useScoreRun(game: HiscoreGameId): () => void`, which calls `markStart` on mount, returns a stable
`endRun` (= `checkRun`), and on unmount runs `checkRun` in a `queueMicrotask` so a game's own unmount save
(Breakout) lands first.

- [ ] **Step 1: Copy.** `desk.scorePrompt`: `title` "New best!", `daily` "Today's Minesweeper", `ask`
  "Pick a username to post it. Later bests post automatically.", `namePh` "your name", `post` "Post score",
  `posting` "Posting...", `notNow` "Not now", `never` "Don't ask again", `posted` "Posted as {name}, #{n}",
  `postedNoRank` "Posted as {name}", `failed` "Could not post your score. Try from Scores.", `error`
  "Could not post. Try again.", `autoOn` "Posting new bests as {name}", `turnOff` "Turn off", `autoOff`
  "Auto-posting is off", `turnOn` "Turn on". Game names and units come from `desk.highscoresApp`.
- [ ] **Step 2: Host.** The blocker covers the screen as soon as an offer exists; the card appears 700 ms
  later. `role="dialog" aria-modal`. Focus the input then, except on touch (focus the card). A window
  **capture** `keydown` listener while blocking: always `stopPropagation`; Escape is Not now; `preventDefault`
  when the target is outside the card (not Tab, not Ctrl/Meta/Alt chords). Never block `keyup`. Portal into
  `document.fullscreenElement` when set, scaling by `max(1, min(innerWidth/536, innerHeight/308))`. Portrait:
  card near the top. Notice: `aria-live="polite"`, `pointer-events: none`, gone after 4 s.
- [ ] **Step 3:** `npm run type-check` passes.

### Task 3: Games and Scores app

**Files:** Modify `DeskTyping.tsx`, `DeskSnake.tsx`, `DeskMinesweeper.tsx`, `DeskSolitaire.tsx`,
`DeskBreakout.tsx`, `DeskPong.tsx`, `DeskBlackjack.tsx`, `DeskGurtle.tsx`, `DeskHighscores.tsx`.

- [ ] **Step 1:** `const endRun = useScoreRun('<id>')` in each game, called when: Typing, test done and best
  recorded; Snake, status leaves `playing`; Minesweeper, classic win recorded; Solitaire,
  `winPhase === 'panel'`; Breakout and Pong, `view === 'over'`; Blackjack, `outOfChips`.
- [ ] **Step 2:** Gurtle: declare the hook **after** the effect that writes `BEST_KEYS.gurtleStreak` (so a
  streak already stored is not "new"), then an effect calling `endRun` on `stats.maxStreak`.
- [ ] **Step 3:** Daily Minesweeper: where the finished result is saved, if won,
  `scorePoster.offer({ game: 'minesweeper', date, score: elapsed })`.
- [ ] **Step 4:** Hide the daily Minesweeper post form and Gurtle's name row while `auto === 'on'`. In all
  three manual forms, replace `writeJson(NAME_KEY, …)` with `scorePoster.saveName(…)` **after** success, so a
  rejected name is never remembered.
- [ ] **Step 5:** Scores: status line in the submit row. `on`: `autoOn` + Turn off (`setAuto('off')`);
  `off`: `autoOff` + Turn on (`setAuto('ask')`); `ask`: nothing.
- [ ] **Step 6:** `npm run type-check && npm run lint && npm run test:games` pass.

### Task 4: Privacy Policy and docs

**Files:** Modify `en.ts` (`legal.privacy`), `CLAUDE.md` ("Games and scores"), `docs/room.md`,
`docs/history.md`.

- [ ] **Step 1:** `date` "29 November 2026". Score-board item in `s2items`: after you post from the new-best
  prompt, later personal bests are sent under that name automatically until you turn it off in the Scores
  app. `s6p3`: add the score-board name and the auto-posting choice to what is stored locally, and that
  automatic posts leave the device too.
- [ ] **Step 2:** Note in `CLAUDE.md` that a game with a public board calls `useScoreRun`; describe the flow
  in `docs/room.md`; add the history entry.

### Task 5: Verify

- [ ] **Step 1:** `npm run type-check && npm run lint && npm run test:games && npm run test:room && npm run build`.
- [ ] **Step 2:** In the Browser pane, **first** stub `window.fetch` for score POSTs (no real writes). Play a
  Typing test to the end: prompt appears; Escape closes only the prompt; Post shows the notice; a better run
  posts without a prompt; Scores shows Turn off. Check Snake keys are swallowed under the prompt and a
  375x812 viewport. Console has no errors.
