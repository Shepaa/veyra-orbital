# AI notes

How this project was built with Claude. The raw, step-by-step log written during the work is in
[`notes/ai-log.md`](notes/ai-log.md); this file is the summary the brief asks for.

## How I used Claude

**Tool:** Claude Code (CLI, Claude Opus) as the main and only coding assistant, in one long session
across the whole task. Images were generated separately in Google Gemini from prompts Claude wrote.

**Workflow.**

1. **Brief → plan.** Claude analysed the PDF brief (explicit and implicit requirements, scoring weights,
   risks). We then cut it into 13 steps that fit under 72 hours, with a must-have tier and a
   nice-to-have tier.
2. **Rules first.** Before any UI code, [`CLAUDE.md`](CLAUDE.md) fixed the stack, the folder layout,
   design tokens only, reduced motion for every animation, the 375 px and 1920 px checks, and small,
   unsquashed commits. These are the "standing instructions" for every later prompt.
3. **One step at a time.** I drove the work step by step ("давай шаг N"). Claude proposed the approach,
   implemented it, verified it, and committed. I reviewed the result and pushed back where it was wrong.
4. **Verification by tools, not by eye.** I asked Claude to prove each step rather than claim it:
   - headless Chrome (Puppeteer) screenshots at 375 px and 1440 px;
   - end-to-end runs of the booking form, including a race against a competing booking;
   - Lighthouse and axe-core on production;
   - an overflow scan from 375 px to 1920 px;
   - an attack suite against the live API;
   - a permission matrix for the database role.

   Most of the mistakes below were caught this way.

5. **A running log.** Every prompt that mattered, every decision and every Claude mistake went into
   `notes/ai-log.md` as it happened. This file is condensed from it.
6. **A second pair of eyes.** For the final bug hunt, Claude fixed the form while a separate Claude
   agent reviewed the rest of the codebase. That agent got the files and what counts as a bug, but
   not Claude's own assumptions, so its review wasn't anchored on them. Its report was treated as a
   hypothesis: every finding was re-checked against the code or reproduced before being fixed.

**Which parts Claude did:**

| Area                      | Claude                                                                     | Me                                                                               |
| ------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Analysis and plan         | Broke down the brief, proposed the architecture and the 13-step plan       | Cut the time budget, chose the scope, chose single-deploy Vercel + Neon          |
| Design system and visuals | Tokens, type scale, layouts, the GLSL Earth, the favicon and the OG card   | Picked the hero concept (WebGL Earth over a 3D station), judged every screenshot |
| Imagery                   | Wrote the "station bible" and 10 shot prompts, reviewed each frame         | Generated all images in Gemini, chose which to keep or regenerate                |
| Frontend code             | Sections, motion, 3D scenes, the router, the multi-step form               | Reviewed; reported real-device bugs                                              |
| Backend and database      | Schema, migrations, API, transactions, rate limiting, least-privilege role | Created the Neon project and the Vercel project; set every secret myself         |
| Quality                   | Lighthouse/axe/E2E/attack scripts, an independent review agent, fixes      | Tested on my phone and the live form; decided what not to optimise               |
| Docs                      | README, SECURITY.md, this file (from the log)                              | Reviewed and edited                                                              |

## Key prompts

Prompts were written in Russian. The originals are quoted, with a translation below each.

**1. Analysis, then a plan that fits the time.**

> «Возьми файл NexaPay_ Test task, Full-Stack Developer из загрузок, и сделай его анализ полный сейчас»
> → «Часов у нас меньше. Давай составим план, по шаговый, выполнение плана?»

_"Take the NexaPay test-task file from Downloads and do a full analysis of it now." Then: "We have
fewer hours than that. Let's make a step-by-step plan, and then execute it?"_

This produced the requirement and scoring breakdown, and the decision to ship one Vercel deploy
(Vite + Functions + Neon) instead of a separate server. It also produced the 13-step plan that
everything else followed.

**2. No placeholders: Claude writes the art direction, I generate the images.**

> «давай шаг 6, но я не хочу заглушки, дай мне промты, я сгенерирую картинки (и скажи где делать это)»

_"Let's do step 6, but I don't want placeholders. Give me prompts, I'll generate the images (and tell
me where to do it)."_

Claude wrote a shared "station bible": the station's shape, materials, light and palette. That bible
is sent first so that all 10 shots look like the same place. Then it wrote one prompt per shot,
reviewed every result, and flagged two problems:

- wine sitting in a glass in microgravity, with cropped faces;
- a capsule that looked like a real company's spacecraft.

The dining shot was regenerated from its revised prompt.

**3. A real-device bug report.**

> «так, пару багов с телефона, во первых, давай на телефоне этот блок где мы скролим, и там лаунч орбит
> и так, скролить слева на права. Второе когда мы там скролим, там появляются углы по бокам, и
> пропадают, мигают типа»

_"A couple of bugs from my phone. First, on the phone, make the block we scroll through (launch,
orbit and so on) swipe left-to-right. Second, while we scroll there, corners appear at the sides and
disappear, kind of flickering."_

Claude found two causes:

- the pinned full-height stage fought the collapsing mobile address bar;
- rounded `overflow: hidden` combined with a transformed child is a known mobile compositing bug.

The fix: the pinned scroll-scrub runs only at ≥ 768 px; phones get a native scroll-snap carousel;
the cards get a forced clipping layer. Verified with emulated touch gestures in Chrome.

**4. Security as a threat model, not a checklist.**

> «давай шаг 11. Давай в этом шаге сделаем всё по секьюрити, там sql иньекции, защита от ддуос атак.
> (Возьми разбей этот шаг на подшаги, составь план, придумай все уязвимости которые у нас могут быть,
> и поставь на них защиту)»

_"Let's do step 11. In this step let's do everything about security: SQL injection, DDoS protection.
(Split this step into substeps, make a plan, think of every vulnerability we could have, and put a
defence on each.)"_

The result:

- a 15-threat model and controls, documented in [SECURITY.md](SECURITY.md);
- a least-privilege database role;
- a 20-case attack suite run locally, and a 14-case suite run against production.

**5. A bug hunt that started from one bug.**

> «Теперь поисков все возможных багов. У нас уже фижу в форме [косяк] — [скриншот], мы не должны могти
> записывать буквы в номер телефона, так же надо всё тут идеально валидировать»

_"Now a hunt for every possible bug. There's already a screw-up in the form: we shouldn't be able to
type letters into the phone number. Also, everything here needs perfect validation."_

Claude didn't stop at the phone field. A table-driven probe of the shared schema turned up much more:

- `-------` and 20-digit strings passed as phone numbers;
- names accepted digits, `!!!` and `<script>`;
- country was free text;
- a valid email pasted with a trailing space was rejected.

All of it was rebuilt:

- phones are validated per numbering plan and stored as E.164;
- country is an ISO list that pre-fills the calling code;
- names use a pattern that accepts letters from any script;
- input is filtered without moving the caret.

Because the schema is shared, the API enforces the same rules. At the same time, the review agent
(see _Workflow_ above) found 11 more bugs in the rest of the code. All 11 were confirmed and fixed.

(The standing rules every prompt relied on are in [`CLAUDE.md`](CLAUDE.md).)

## Where Claude got it wrong, and how it was fixed

The full list (about 35 items) is in the log. These are the ones that mattered most.

### Bugs that would have shipped

- **Booking without confirmation (the worst one).** One click on Continue on the guest-details step
  showed the review _and sent the reservation_. To me it looked like "the review appears and vanishes
  by itself". Continue (`type="button"`) and Confirm (`type="submit"`) were rendered in the same slot.
  React reused the element and switched its type while the click was still being handled, so the
  browser completed the click as a form submission. Now both are submit buttons with separate keys,
  and the form routes by step: only the last step books, and Enter in a field works as Continue.
- **A planet that drifted into night.** The hero planet spun under a fixed sun, about 80° in two
  minutes. The composed sunrise rotated out of frame, leaving the night side with a red rim. The live
  globe's follow camera aimed straight at the station, which is in Earth's shadow a third of the
  time, so the first view was often a dark disc. On Retina screens the globe also downloaded its own
  textures only when it scrolled into view. Fixes:
  - the hero now sways ±5° around the sunrise;
  - the follow camera aims between the station and the sun;
  - the globe prefetches its textures before it scrolls into view.
- **Permissive validation.** The first version of the guest schema checked formats loosely and was
  never tested with hostile input. A phone regex that counted characters rather than digits let
  `-------` through, and names took any characters at all. I found it by trying the live form. The
  fix is described in prompt 5 above.
- **Hash links from another page.** "Close" on `/reserve` (`/#missions`) and direct links like `/#faq`
  opened the landing page at the top. The router looked up the target before the page had rendered.
  Even after render, the pinned sections hadn't yet added their scroll distance. Now the landing
  page scrolls to the hash after its sections' effects have run.
- **A "Live" globe that wasn't live.** The simulated clock only advanced on rendered frames, and
  rendering pauses off-screen. After 30 seconds away, the station was about 2° from its real
  position. Now the clock is wall-clock time plus an offset that only time warp grows.
- **Dead ends in the booking flow.** If a departure vanished after a 409, the cabin step rendered
  nothing and the user was stuck. Now that departure is deselected and the step explains what
  happened. This was tested by mocking the API in Puppeteer, so nothing was written to the
  database.
- **Cached availability.** `/api/missions` was sent with `s-maxage=10`. The end-to-end conflict test
  (a competitor books the last Observatory mid-flow) showed that the reload after a 409 came from the
  CDN cache. So the taken cabin still looked free. Availability is now `no-store` end to end.
- **Additive blending on a transparent canvas.** The atmosphere's dark fringe accumulated alpha and
  rendered as an opaque black arc around the planet, in both the hero and the globe. Fixed with
  custom blending: colour is added and the destination alpha is kept.
- **Date of birth one day off.** The age check used local-time getters on an ISO date that is parsed
  as UTC. West of Greenwich this was off by a day. Switched to UTC getters.
- **A token that silently did nothing.** A `--duration-calm` token and `duration-calm` class were added,
  but Tailwind v4 has no `--duration-*` namespace, so no CSS was generated. Caught by grepping the
  built CSS for every custom utility.
- **Cascade order.** `sm:aspect-video`, meant for reduced motion, outranked `motion-safe:aspect-auto`.
  The pinned Journey frame came out 16:9 instead of full height. Inverted the logic: motion is the
  default, and `motion-reduce:` overrides it.
- **GSAP snap is directional by default.** Any small scroll jumped a whole chapter forward. Fixed with
  `directional: false`.
- **Soft 404.** The SPA rewrite answered every unknown URL with 200 and the landing page. Now only
  `/reserve` is rewritten; anything else gets `404.html` with a real 404 status.
- **Buttons with an arrow cursor.** Tailwind v4 resets `<button>` to `cursor: default`, which nobody
  had noticed. Found in the final detail pass and fixed.

### Mistakes in how Claude checked its own work

- **The OG card was set in Times.** The `@font-face` family was named `Serif`, which is a reserved
  generic family in CSS. Claude found it by asking DevTools which font was actually used
  (`CSS.getPlatformFontsForNode`) rather than trusting the screenshot.
- **Production security tests reported two false failures.**
  - An idle pooled owner connection from before the redeploy was counted as "production uses the
    owner role".
  - A rate-limit window boundary made the flood test look off by one.

  In both cases the evidence (`query_start` and the `rate_limits` rows) was checked before anything
  was called a vulnerability.

- **Headless Chrome in general.** "No planet" in a screenshot turned out to be headless macOS never
  ticking `requestAnimationFrame`. "Broken mobile layout" turned out to be Chrome's minimum window
  width. Claude switched to real Chrome with the GPU, rendered phones inside a 375 px iframe, and
  only then judged the UI.
- **Tests that clicked the "wrong" way.** Every end-to-end test clicked buttons with
  `element.click()` inside the page, which never reproduced the auto-booking bug above. Only a real
  mouse click (Puppeteer's `ElementHandle.click`), with the API mocked, showed a POST 100 ms after
  Continue. The reserve-flow tests now use real clicks.
- **Screenshots taken too early.** Every 3D check was a screenshot a few seconds after load, so a
  planet that drifts into night after two minutes couldn't show up. Re-tested at 6 s versus 96 s, and
  across the orbit with time warp.
- **A test that blamed the app.** The first edge-case run "failed" because the test compared a tier
  name case-sensitively against an uppercase label. The app was right; the test was fixed.
- **The zsh shell.** zsh doesn't word-split `${2:+-H "..."}` and its arrays are 1-based. One smoke
  test sent mangled headers, and one batch rename shifted every image name by one. Both were caught
  by checking the outputs and redone in bash.

### Outdated knowledge

- The NASA texture URLs Claude remembered had moved or returned 404. It switched to Solar System
  Scope textures (CC BY 4.0, credited).

## What I wrote or changed by hand

- **Direction and decisions.**
  - Chose the WebGL Earth hero over a 3D station.
  - Asked for real images instead of placeholders.
  - Kept the 3D hero on mobile instead of chasing a higher Lighthouse score.
  - Set the security scope.
  - Decided the order and cut of the steps.
- **Accounts and infrastructure.** I created the GitHub repository (personal account), the Vercel
  project and the Neon database. I set every production secret myself in the Vercel dashboard:
  - switched `DATABASE_URL` to the least-privilege role;
  - added `RATE_LIMIT_SALT`.

  Secrets never went through the chat.

- **Imagery.** I generated all 10 photographs in Gemini, chose which takes to keep, and had the
  dining scene regenerated.
- **Real-device testing.** I tested on my own phone. That is where the Journey swipe request and the
  flickering-corners bug came from; emulators did not show them. I also found the phone-field bug by
  using the live form, and that started the final bug hunt. While rehearsing the video walkthrough I found
  three more: the hero drifting into night, the globe opening dark, and the review step booking by
  itself. Each one was reproduced on production before it was fixed.
- **Scope call in the bug hunt.** The Apogee tier promised a booking for four guests that the form
  can't make. It was fixed in the copy (the lead guest reserves; the concierge adds the party) rather
  than by rebuilding the cabin model before the deadline.
- **Review.** I read every step's result and screenshots before moving on, and stopped Claude when an
  approach was wrong for the project.
