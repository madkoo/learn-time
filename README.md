# Time to learn

A small browser app for children ages 5-8 to explore analog and digital clocks.

- Explore: move either hand and watch the digital time change.
- Read: choose the digital time that matches the clock.
- Set: move the hands to a target time, then check your answer.
- Missions: read or set the clock at five familiar moments in Tock's day.

Choose hours and half-hours, quarter-hours, five-minute intervals, or individual minutes under "For grown-ups". Practice is untimed, with retries and optional hints. "Show me" becomes available after an attempt. Correct answers in Missions advance only when the child chooses Continue.

## Run locally

Use Node 22.12+ or Node 24 and npm:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. On a Mac with keg-only Homebrew Node 24, first run:

```sh
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
```

## Test and build

```sh
npx playwright install chromium firefox webkit
npm run check
```

`npm run build` type-checks and creates the static site in `dist/`. `npm test` runs model tests. `npm run test:e2e` runs Playwright in Chromium, Firefox, WebKit, and mobile WebKit emulation. The browser tests start their own local server and run one worker at a time in CI to limit browser memory use.

If your environment proxies local traffic, set `NO_PROXY=127.0.0.1,localhost` (and `no_proxy` where needed) for browser tests. The sandbox must allow listening on `127.0.0.1:5173` and launching browsers.

## GitHub Pages

In the repository's **Settings → Pages**, select **GitHub Actions** as the
deployment source. The Pages workflow builds and tests the app before deploying
`dist/` on pushes to `main`; it can also be started from the Actions tab. If
the default branch has a different name, update the workflow's branch filter.
The deployment URL appears in the workflow's `github-pages` environment.

Vite's relative base supports both a root site and a repository subpath. After
deployment, open and refresh the published URL and try all four activities.
GitHub Pages requires JavaScript enabled; no server or API is needed.

## Interaction and privacy

Use the labeled hour/minute buttons with a pointer or keyboard, or drag the
hands using their visible grab cues. The active hand is outlined, and hand hit
areas are 52 CSS pixels wide even at the 320-pixel layout. When hands overlap,
grab outside the central hub, near the centre for hours or near the tip for
minutes. Only one pointer controls a hand. Escape, pointer cancellation,
resize/orientation change, or a language change restores an unfinished drag.
The page can still scroll outside hand targets. Read is not draggable.
Hand hit targets are HTML overlays aligned with the SVG hands, so native
touch gesture arbitration sees `touch-action: none` on the actual target.
The clock face and central hub retain normal scrolling.

Correct Read/Set answers show a lasting success card and matching numeric time;
Read also marks the correct choice with a checkmark. A decorative local star
burst lasts 0.9 seconds and is omitted under reduced motion. Repeated checks or
language changes do not reward again. "Next clock" becomes the primary action;
there is no automatic advance. Incorrect answers remain retryable, with optional hints that highlight the
relevant hand and its label. "Show me" gives an instructional answer without a
success reward. A
committed edit or a new activity/question clears feedback.

Choose **Language / Keel → Eesti / English**. Every page load starts in
Estonian, regardless of browser locale; English is selectable and resets to
Estonian on reload. Switching languages preserves the current question,
choices, time, outcome and focused control. The interface, accessible
descriptions and document title are translated. Numeric 12-hour times remain
visible where the answer is known. Spoken hour, half-hour and quarter-hour
phrases follow each language's convention; an unanswered Read clock never
shows the answer as text.

The app has no external fonts, accounts, analytics or network calls. It stores
only the validated highest unlocked stage (an integer from 0 to 3) in
`sessionStorage`; answers, language, preferences and unfinished missions are
not saved. Reloading starts a fresh mission in Estonian but keeps the unlocked
stage for the browser session. Browser session restoration may retain that
value, so closing a window is not a guaranteed deletion boundary. If storage
is unavailable, the app explains that new unlocks cannot be saved and remains
usable for practice. Language and contrast settings are memory-only.

## Missions

The **Missions** activity follows Tock through breakfast, going out, lunch,
play and bedtime. Each stop has one task, alternating Read and Set. A correct
answer marks the stop complete; the child chooses **Continue** to move on.
Wrong answers can be retried. **Show me** explains the clock and then offers
a different valid time for the same stop; a revealed answer does not count
as complete. **Replay day** keeps the story order and generates fresh times.
**Stop** is available during a mission and at its calm ending.

The four adult-selected precision stages remain available for practice.
Completing all five stops at the highest unlocked stage unlocks exactly the
next stage. The adult selector can choose any stage without granting unlock
credit. Earlier stages remain available. No timers, points, streaks, sound,
collectibles, profiles or social comparison are used.

Explore includes a few optional, dismissible clock discoveries. They explain
what happened when a child moves the hands but award no points or saved
progress. The scene and Tock are local inline artwork, not external assets.

Estonian spoken-time phrasing needs review by a fluent speaker. Play-testing
with children and guardians is still required; completion and replay interest
are not evidence of learning transfer.

## Validation status

`npm run build` and `npm test` pass, including 61 unit tests. Playwright tests
cover the five-stop mission, reveal replacement, stage unlocks, replay,
bilingual state preservation, Explore prompts, and existing clock
interactions, but could not be executed here. The run is **not verified in
this sandbox**: the
proxy caused a Host mismatch, and retrying with localhost excluded from the
proxy was blocked by sandbox policy (`listen EPERM` on `127.0.0.1:5173`).
Allow local listening in the sandbox before treating browser acceptance as
complete.

Automated accessibility checks are not a WCAG certification. Before release, run the browser suite and manually check VoiceOver/TalkBack (including Estonian pronunciation and single success announcements), keyboard navigation, 200% text size, 400% zoom, both orientations, and dragging/scrolling on Safari/iOS and Chrome/Android real touch devices. Have an Estonian-speaking reviewer approve the wording. Test the prototype with children and guardians, including children with access needs. Educational effectiveness has not been measured.

See [plan.md](plan.md) for the original scope, [research.md](research.md) for
the supporting clock-learning research, and [gamification-plan.md](gamification-plan.md)
for the clock-mission implementation.
