# AI log (raw material for AI_NOTES.md)

## 2026-12-03

### Analysis & planning

- Prompt: "Возьми файл NexaPay_ Test task… и сделай его анализ полный" → Claude read the brief PDF, broke down
  explicit/implicit requirements, scoring weights (visual+motion = 45%), risks, architecture and a 72h plan.
- Prompt: "Часов у нас меньше. Давай составим план, по шаговый" → plan compressed to ~20–23h with
  must-have (steps 1–9) vs nice-to-have tiers. Decision: single Vercel deploy (Vite + Vercel Functions)
  instead of monorepo + separate Fastify — saves ops time, still a real Node API + Postgres.

### Step 1 — scaffold

- Claude scaffolded Vite react-ts, Tailwind v4, Prettier, path aliases, CLAUDE.md.

### Step 2 — design system

- Concept: deep-space dark palette + one warm "sunlight on the hull" accent; Instrument Serif (display),
  Geist (body), Geist Mono (technical labels: altitude, inclination, T+ timers). Tokens in `@theme`.
- **Claude got it wrong:** defined a `--duration-calm` token and used `duration-calm` — Tailwind v4 has no
  `--duration-*` theme namespace, so the class silently generated nothing. Caught by grepping the built CSS
  for every custom utility; replaced with `duration-700`.
- **Claude got it wrong:** prettier-plugin-tailwindcss sorted custom classes (`max-w-page`, `py-section`)
  as unknown → wrong order. Fix: `tailwindStylesheet: ./src/index.css` in `.prettierrc.json`.
- Verification: headless Chrome screenshots at 1440px and 375px. The first 375px shot looked broken —
  headless Chrome has a ~500px minimum window width; re-shot inside a 375px iframe → layout was correct.

### Step 3 — database (Neon + Drizzle)

- Followed Neon's onboarding prompt (`neon init` / `login` / `deploy`). Before running it, Claude verified the
  `neon` npm package is official (repo `neondatabase/neon-pkgs`) and used `npx` instead of a global install.
- Side effects Claude flagged: `neon init` silently installed a Neon plugin into the global Claude Code and
  Codex configs, and added `@neon/env` (unused → removed) and `@neon/config` (moved to devDependencies).
- DB region chosen to match Vercel functions (`us-east-1` / `iad1`).
- Driver decision: `@neondatabase/serverless` Pool (WebSocket) + `drizzle-orm/neon-serverless`, not the HTTP
  driver — booking needs an interactive transaction with `SELECT … FOR UPDATE` to avoid overselling seats.
- Schema: `missions`, `reservations`, pg enums for tier/cabin, CHECK constraints, FK, idempotency key.
  Tiers/cabins are static catalog in `shared/catalog.ts`; validation in `shared/reservation.ts` (Zod 4),
  reused by client and API.
- **Claude got it wrong:** first age check used local-time getters on an ISO date (parsed as UTC) → birthday
  off by one day in western timezones. Switched to UTC getters.
- Verified: migration applied, seed idempotent (ran twice → still 10 missions), constraint tests (bad guests,
  unknown cabin, return<launch, orphan FK) all rejected by Postgres; Zod schema tests pass.

### Step 4 — API

- Vercel Functions with web-standard handlers (`export const GET/POST = handle(...)`), thin files in `api/`,
  logic in `server/`. Custom Vite plugin (`server/dev-api-plugin.ts`) serves `api/*.ts` in `npm run dev`,
  so the full stack runs locally without the Vercel CLI.
- `GET /api/missions?tier=` — live seats left + sold-out limited cabins. `POST /api/reservations` — Zod
  validation (422 with per-field errors), required `Idempotency-Key`, transaction with `SELECT … FOR UPDATE`.
- **Claude got it wrong:** first draft of the missions query had a leftover `jsonb_object_agg` column
  (unused, and would error on duplicate keys) — removed in review before running. `HttpError` used TS
  parameter properties, rejected by `erasableSyntaxOnly`; rewritten as explicit fields.
- **Claude got it wrong (test harness):** zsh doesn't word-split `${2:+-H "..."}`, so the first smoke test
  sent a mangled header and every POST returned an empty 400. Rewrote the smoke test in bash with an args array.
- Verified locally: 422/404/400/405 paths, 201 create, 200 idempotent replay, observatory limit 409,
  race of 3 parallel bookings for 4 seats → exactly two 201 + one 409, 3 parallel same-key submits →
  one booking. Test rows (`@example.test`) deleted afterwards.

### Step 5 — hero (WebGL Earth)

- Prompt: "Давай второй вариант, Земля на WebGL". Composition decided with Claude: horizon view from orbit
  (huge planet below the fold, sunrise at the limb) instead of a small globe — reads as "you are up there".
- Custom GLSL: day/night blend over a soft terminator, warm city lights dimmed by cloud, ocean sun glint
  from the roughness channel, drifting clouds, fresnel atmosphere + back-face halo shell.
- three.js lazy-loaded (separate chunk); CSS "horizon poster" paints instantly and crossfades to WebGL;
  error boundary keeps the poster if WebGL fails; reduced motion → single still frame (`frameloop="demand"`).
- Self-hosted + preloaded display font for LCP; countdown to VO-001 from the shared catalog.
- **Claude got it wrong:** NASA Visible Earth URLs it knew had moved/404'd; after 3 failed hosts switched to
  Solar System Scope textures (CC BY 4.0, credited in README).
- **Claude got it wrong:** first headless-Chrome screenshot showed no planet — headless macOS has no display
  link so rAF never ticked. Switched to puppeteer-core driving real Chrome with GPU; the scene was fine.
- **Claude got it wrong (visual):** first render showed polar ice and a thick orange rim — axial tilt pointed
  the pole at the camera, twilight band too wide. Re-oriented to show the tropics; narrowed the dusk band.
  Mobile: CSS poster circle (sized in vmax) rose behind the header on portrait screens — fixed geometry.
- Replaced drei (`useTexture`, `Stars`) with a cached `loadTexture()` + React 19 `use()` and a custom
  starfield — removes React Compiler lint warnings about mutating hook values. Chunk size was dominated by
  three.js itself (R3F registers the whole namespace), not drei.

### Step 6a — missions, FAQ, footer, mobile menu

- Human decision: no placeholder images — Claude wrote a 10-shot image brief (shared "station bible" +
  style prompt sent first in one Gemini thread for consistency); the human generates the images.
- Tier cards show live "next departure · N of M seats left" from `GET /api/missions` (loading skeleton,
  error state) — the full-stack part is visible on the landing page, not only in the form.
- FAQ on native `<details name>` (exclusive accordion, accessible without ARIA work); mobile menu on native
  `<dialog>` + `showModal()` (focus trap, Esc, inert background) with `@starting-style` fade.
- SPA rewrite in `vercel.json` (everything except `/api/*` → `index.html`) ahead of the `/reserve` route.
- Lint (React Compiler purity) flagged `new Date()` in render in the footer → hoisted to a module constant.
- Puppeteer: `networkidle0` never fires on the Vite dev server (HMR socket) → wait for `load`.

### Step 6b — journey + station (images by Gemini)

- Images: 10 shots generated by the human in Gemini from Claude's brief (station bible + style prompt first,
  then one shot per message). Claude reviewed every frame, flagged shot 9 (wine sitting in a glass in
  microgravity, cropped faces) and the Dragon-lookalike capsule; shot 9 was regenerated from Claude's prompt.
- **Claude got it wrong:** batch-renaming in zsh used a 0-based loop over a 1-based array → every file name
  shifted by one (first saved as `.webp`). Caught by listing outputs; redone in bash and spot-checked visually.
- Journey: one DOM for both modes — chapters stacked absolutely in a pinned stage and cross-faded by a
  scrubbed GSAP timeline with label snapping; under reduced motion the same `<article>`s flow as a list.
- **Claude got it wrong:** `sm:aspect-video` (meant for reduced motion) out-ranked `motion-safe:aspect-auto`
  in the cascade → the pinned frame was 16:9 instead of full height. Inverted it: default = motion styles,
  `motion-reduce:` overrides.
- **Claude got it wrong:** GSAP snap is directional by default → any small scroll jumped a whole chapter
  forward. Set `directional: false`. (Remaining jumps in screenshots come from programmatic scroll velocity.)
- Phones: tall cover-fit frames upscale 16:9 photos; `sizes` told the browser 100vw, so it picked the 800px
  variant → blurry. Added an `(orientation: portrait) 180vh` hint. Film-grain overlay masks the 1376px source.
- Lenis smooth scroll on GSAP's ticker; `[data-reveal]` batch fade-ups. Both off under reduced motion.

### Step 7 — reserve flow

- `/reserve` as a lazy-loaded page behind a ~40-line router (History API + View Transitions + link
  interception) instead of adding React Router for a single extra route.
- React Hook Form + `zodResolver(reservationSchema)` — the exact schema the API validates with; each step
  calls `trigger(step.fields)`. Native radios (sr-only) inside card labels → arrow keys / screen readers work.
- Server errors mapped back into the form: 422 field errors → `setError` + jump to the owning step; 409
  (seats/cabin gone) → banner with a recovery action + availability reload; network/500 → retry with the
  SAME Idempotency-Key (key rotates only after success). Shared `quote()` for pricing (Apogee includes the
  Observatory). Focus moves to each step heading; success screen offers an .ics for the launch.
- **Claude got it wrong:** `/api/missions` had `Cache-Control: public, s-maxage=10`. E2E conflict test
  (competitor books the Observatory mid-flow) showed the post-409 reload came back `fromCache=true`, so the
  taken cabin still looked available. Availability is now `no-store` end to end.
- Verified with puppeteer E2E (desktop + 375px): empty-step errors, pod disables 2 guests, live total,
  invalid email + under-18 errors, focus management, submit loading state, success reference; and the
  409 conflict path. Test bookings (`@example.test`) deleted after each run.

### Step 9 — interactive centrepiece: live orbit tracker

- Idea (Claude's proposal, accepted): not just "a globe you can rotate" but "Where is Veyra right now?" —
  real sun position and Earth rotation for this moment (low-precision solar ephemeris + GMST in
  `src/lib/orbit.ts`), a simulated 51.6°/92.7-min orbit, telemetry (lat/lon, sunlit/shadow, next sunrise),
  time warp 1×/60×/600×, follow mode. Math sanity-checked against known values (sun declination on Dec 3
  ≈ −22.1°, subsolar longitude at 12:00 UTC ≈ −2.5°, max latitude 51.6°, ~15 sunrises/day).
- Shared `Planet` component extracted from the hero so both scenes use one shader/texture path.
- Custom drag controls instead of OrbitControls: OrbitControls captures every touch, so the page couldn't
  scroll past the globe on phones. Touch = horizontal only with `touch-action: pan-y`; mouse = both axes;
  arrow keys for keyboard users; inertia off under reduced motion; time warp locked to Live.
- Perf: both canvases stop rendering when scrolled out of view (`frameloop="never"`), globe chunk is only
  mounted when the section first approaches.
- **Claude got it wrong:** mutable controls first lived in `useState` → React Compiler lint errors; moved to
  a ref (`controls.current`), sun vector to a module constant, trail uniforms via an object ref.
- **Claude got it wrong (visual):** camera too close (globe clipped); follow view looked straight down so the
  orbit was edge-on (a straight line) — added a yaw/pitch offset.
- **Claude got it wrong (rendering, also in the hero):** additive blending accumulated alpha on a
  transparent canvas → the atmosphere's dark fringe rendered as an opaque black arc. Custom blending: add
  colour, keep destination alpha.
- An import mistake during that fix threw in the scene — the error boundary caught it and the page kept
  working with the static fallback (verified, then fixed).

### Mobile feedback round (human tested on a phone)

- Human: "on the phone, make the launch/orbit/station/return block swipe left-to-right" and "while scrolling,
  corners appear at the sides and flicker".
- Diagnosis: the pinned `h-dvh` stage fights the collapsing mobile address bar (viewport height changes →
  ScrollTrigger refresh → frame jumps), and rounded `overflow:hidden` + transformed child is a known mobile
  compositing bug (corners drop for a frame).
- Fix: pinned scrub only at ≥768px via `gsap.matchMedia`; phones get a native CSS scroll-snap carousel with
  a chapter indicator (tap to jump). Cards get `isolate` + `mask-image` to force a real clipping layer.
- Verified with CDP touch gestures: horizontal swipe advances the chapter, a vertical swipe on the carousel
  still scrolls the page, no pin-spacer on mobile, desktop pin unchanged.

### Step 10 — responsive, performance, accessibility (measured, not eyeballed)

- Tools: Lighthouse 12 (prod, mobile + desktop), axe-core injected via puppeteer (landing + /reserve,
  after scrolling so lazy sections mount), an overflow scan at 375/414/768/1024/1440/1920, a Tab-order walk.
- Baseline: mobile perf 78 / a11y 95 / SEO 92; desktop 100 / 95 / 92. No horizontal overflow anywhere.
- Fixes: `ink-faint` 0.40→0.56 alpha (axe: 3.3:1 on small mono labels); reveal via opacity instead of
  `visibility` (hidden-until-scrolled headings were invisible to auditors → "heading-order"); logo
  `aria-label` didn't match its visible text; SPA rewrite served HTML as robots.txt; hero three.js chunk
  deferred to `requestIdleCallback` after load; faster headline reveal (it is the LCP element); 64-segment
  sphere and fewer stars on phones; skip link.
- After: mobile perf 84–92 (TBT varies 270–500 ms run to run) / a11y 100 / BP 100 / SEO 100;
  desktop 100 across the board. LCP 3.4 s → 2.3 s on mobile.
- Decision (human + Claude): NOT gating the 3D hero behind first interaction just to push the mobile score
  into the 90s — the remaining long task is WebGL shader/texture setup (~370 ms at Lighthouse's 4× CPU
  throttle, ~90 ms on a real phone), and hiding the planet would be gaming the metric at the cost of the
  actual first impression.
- **Claude got it wrong:** `'requestIdleCallback' in window` narrowed `window` to `never` in the fallback
  branch (TS) — the Safari < 18 fallback would never have type-checked; rewritten as a typeof check.

### Step 11 — security (human asked: "SQL injections, DDoS protection — split into substeps, think of every vulnerability we could have and protect against it")

- Claude produced a threat model (15 threats) → plan 11.1–11.7 → implementation → automated attack suite.
- 11.1 audit: every `sql` fragment interpolates only columns (Drizzle binds user input as $n params); no
  XSS sinks; no secrets in git history or the client bundle; 0 runtime vulns.
- **Claude got it wrong (audit):** first grep for raw SQL used `sql\`` and missed typed fragments like
``sql<number>`…` ``; widened the pattern before concluding.
- 11.2 API input: body cap enforced on Content-Length _and_ while streaming (old code read the whole body
  before checking, and counted chars not bytes); `Origin` check on POST; control chars + bidi overrides
  rejected; honeypot field.
- 11.3 Postgres-backed fixed-window rate limiting (atomic upsert, salted IP hashes, Retry-After),
  one reservation per email per departure (unique index), max 3 per email. Pool `max: 1` + connect timeout.
- 11.4 Least-privilege DB role `veyra_app`; owner used only for migrations/seed. `SELECT … FOR UPDATE`
  needs UPDATE rights on missions, so the per-mission lock became `pg_advisory_xact_lock` — same
  serialisation, no write access to missions. 12-case permission matrix verified as the app role.
- 11.5 CSP (strict `script-src`), HSTS, nosniff, frame-ancestors none, Referrer/Permissions/COOP.
- 11.6 Attack suite: 20/20 locally (SQLi in every field, 1 MB + chunked bodies, mass assignment, NUL/bidi,
  ReDoS timing, cross-site Origin, honeypot, hoarding limits, POST burst + Retry-After, 70 parallel GETs →
  exactly 60 allowed). Proved injection strings are stored as inert text.
- **Claude got it wrong:** `no-control-regex` lint disable landed on the wrong line after Prettier wrapped
  the regex; moved the directive onto the wrapped line.
- 11.7 Production (after the human switched Vercel's `DATABASE_URL` to `veyra_app` + added
  `RATE_LIMIT_SALT`): 14 checks against the live URL — cross-site Origin 403, bad Idempotency-Key 400,
  honeypot 422 with no field hints, SQLi payloads stored verbatim (201, table intact), 1 MB body 413,
  bidi + privileged fields 422, idempotent replay 200, burst 429 + `Retry-After`, **spoofed `x-real-ip` /
  `X-Forwarded-For` still 429** (Vercel overwrites them), 70 parallel GETs → exactly 60 in a window, all
  prod DB sessions run as `veyra_app`. Test rows removed with the owner role.
- **Claude got it wrong (test, not prod):** two checks first "failed": (1) the role watcher listed every
  session in `pg_stat_activity`, so an idle pooled owner connection from before the redeploy counted —
  `query_start` showed it hadn't run anything since; (2) the GET-flood assertion assumed the earlier GET
  shared the flood's fixed window, but they straddled a minute boundary (`rate_limits` rows: 1 + 75).
  Checked the evidence before calling either a vulnerability.

### Step 12 — polish (favicon, OG card, 404, detail pass)

- Favicon: the repo still shipped Vite's default logo. Claude drew a 64×64 SVG mark (night-side Earth
  with a sunlit crescent, orbit passing in front, station in sun gold), rendered PNG touch icons from
  it with headless Chrome and checked legibility at 16 px. First draft read as "Saturn" (ring fully in
  front, flat blue planet) — redone with the back half of the orbit hidden behind the planet.
- OG card 1200×630 composed in HTML from the station shot + real brand fonts, screenshotted to JPEG.
- **Claude got it wrong:** named the `@font-face` family `Serif` — a generic CSS family keyword — so
  Chrome silently rendered Times. Caught it by asking DevTools (`CSS.getPlatformFontsForNode`) which
  font was actually used instead of trusting the screenshot; renamed the family.
- 404: the SPA rewrite sent every unknown URL a 200 + landing page (soft 404). Now Vercel rewrites only
  `/reserve`; anything else gets `404.html` (second Vite entry of the same app) with a real 404 status.
  Phone layout iterated twice from screenshots (capsule overlapping the copy → photo confined to the
  top 60% with a mask).
- Detail pass found that Tailwind v4 resets `<button>` to `cursor: default` — every button on the site
  showed an arrow. Restored the pointer for enabled buttons; plus `text-wrap: pretty`, tabular figures
  in the price summary, dark scrollbar, `<noscript>`, per-page tab titles, shared `<Wordmark>`.

### Bug hunt (human found the first one)

- Human, testing the live form: "мы не должны мочь записывать буквы в номер телефона, так же надо всё
  тут идеально валидировать" (letters were accepted in the phone field; validate everything perfectly).
- **Claude got it wrong (step 7):** the guest schema was too permissive and nobody had probed it with
  hostile input. A table-driven probe found: phones `-------`, `(( )) ()`, 20 digits, `+0…` all valid;
  names with digits, `!!!`, emoji, `<script>`; country as free text (`12345`); and the reverse bug —
  an email pasted with a trailing space was _rejected_ (Zod checked the format before trimming).
- Fix: libphonenumber-js validation per numbering plan (stored as E.164), an ISO country select that
  pre-fills the calling code, a Unicode-aware name pattern (tested with Anne-Marie, O’Brien, J. R.,
  Nguyễn, Шепелев, 李, अनिल), trim-before-validate, input filtering that keeps the caret, `maxLength`
  mirroring the schema, notes counter, DOB picker min off by one day. Same schema → API enforces it.
- In parallel, a separate Claude agent was given the rest of the codebase (not the form) for a
  fresh-eyes bug review, without Claude's own assumptions in the brief.
- The review agent returned 11 findings. Each was re-checked against the code (and, where possible,
  reproduced in the browser) before fixing — the agent's report was treated as a hypothesis, not a
  verdict. All 11 held up; 10 fixed in code, 1 (Apogee "four guests" promise the form couldn't
  keep) fixed in copy. Most notable: hash links from /reserve landed at the top of the page (target
  looked up before render), and the "Live" globe drifted from real time whenever it was off-screen
  (clock only advanced on rendered frames). Each fix verified with a repro script; edge cases of the
  booking flow (departure vanishing after a 409, retries after a lost response) tested by mocking
  the API in Puppeteer, so nothing was written to the database.
- **Claude got it wrong (test):** first edge-case run "failed" because the test compared a tier
  name case-sensitively against an uppercase label — the app was right, the test wasn't.
- Human (real visit): "the globe first appears dark and only looks normal after I hover it; same with
  the big hero planet — and now there's a red outline, looks bad".
- **Claude got it wrong (step 5 and 9):** both were composition bugs that short screenshot runs could
  never catch. The hero planet spun 0.012 rad/s under a fixed sun — ~80° in two minutes, so the
  sunrise rotated away and the night side with its red terminator rim filled the frame; every test
  screenshot was taken within seconds of load. The globe's follow camera aimed straight at the
  station, which is in Earth's shadow a third of the time (and was, in real time, during the
  visit) — dragging turned follow off, which is why "hovering" seemed to fix it. Reproduced both on
  production (hero at 6 s vs 96 s; globe across 600× warp) before changing anything. Fix: the hero
  sways ±5° around the composed sunrise; follow aims between the station and the sun.
- Follow-up from the human: "the globe isn't shown right away — just a red ball first". Reproduced
  with the human's setup (1918 px Retina, throttled network): the hero picks 4k textures there while
  the globe picks 2k, so nothing was cached and the globe only started downloading once on screen;
  then the camera eased in from the night side, and the dusk tint read as a red rim. Fixed with an
  earlier mount (prefetch 1.5 viewports ahead), a snapped first frame, and a softer tint; verified
  by scrolling like a reader — textures now finish ~300 ms before the globe enters the screen.
- Human: "the review step (with Edit buttons) appears and then disappears by itself — it shouldn't
  move on on its own".
- **Claude got it wrong (step 7), and its tests hid it:** one click on Continue on the details step
  showed the review _and submitted the booking_. Continue (`type="button"`) and Confirm
  (`type="submit"`) were rendered in the same slot, React reused the element and changed its type
  during the click, and the browser finished the click as a submission. Every earlier E2E test
  clicked via `element.click()` inside `page.evaluate`, which didn't reproduce it; a real mouse click
  (Puppeteer `ElementHandle.click`) with the API mocked showed a POST 100 ms after Continue. Fixed
  by making both buttons submit buttons with distinct keys and letting the form route by step.
