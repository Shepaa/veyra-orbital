# Veyra Orbital

Launch site for **VEYRA ORBITAL**, a fictional company selling week-long stays on a private space
station in low Earth orbit (first flights 2031). Premium, calm, cinematic. Built as a test task for
NexaPay.

**Live:** https://veyra-orbital-two.vercel.app · **AI workflow:** [AI_NOTES.md](AI_NOTES.md) ·
**Security:** [SECURITY.md](SECURITY.md)

## What's inside

- **Hero.** A real-time WebGL Earth seen from orbit, with custom GLSL: a day/night terminator, city
  lights under the clouds, sun glint on the oceans and atmospheric scattering. A CSS "horizon poster"
  paints instantly, and three.js loads only once the page is idle.
- **Journey (launch → orbit → station → return).** On desktop the section is pinned and its chapters
  cross-fade, scrubbed with GSAP ScrollTrigger and Lenis. On phones it is a native swipe carousel, and
  with reduced motion it is a plain list.
- **Live orbit, the interactive centrepiece.** It answers "Where is Veyra right now?":
  - the sun's real position and Earth's rotation for this exact moment (solar ephemeris and GMST in
    [`src/lib/orbit.ts`](src/lib/orbit.ts));
  - the station on a simulated 51.6° orbit, with live telemetry and a countdown to the next sunrise;
  - time warp, follow mode, and drag or keyboard controls.
- **Station, tiers and FAQ.** The tier cards show the next departure and the seats left, read live
  from the API.
- **Reserve a seat** (`/reserve`). A four-step form (departure → cabin → guests → review):
  - validated with the **same Zod schema the API uses**;
  - prices are live, and focus moves to each step as you go;
  - server errors map back to the right step (422 per field, 409 conflicts with a recovery action);
  - retries are safe thanks to an idempotency key, and the confirmation offers an `.ics` file.
- **API and database.** Vercel Functions (Node) with Neon Postgres via Drizzle.
  - **No overselling.** A booking runs in a transaction behind a per-mission advisory lock.
  - **Rate limits.** Requests are limited per client IP, and the runtime role has least privilege.
  - **Hardening.** A strict CSP and the other headers are set. Details in [SECURITY.md](SECURITY.md).
- **Polish.** A 404 page served with a real 404 status, an OG card, a branded favicon, per-page
  titles, and `prefers-reduced-motion` respected everywhere.

## Stack

| Layer    | Tools                                                                          |
| -------- | ------------------------------------------------------------------------------ |
| UI       | React 19, TypeScript, Vite 8, Tailwind CSS v4 (tokens in `src/index.css`)      |
| Motion   | GSAP + ScrollTrigger, Lenis, Motion (form steps), View Transitions (routes)    |
| 3D       | three.js + React Three Fiber, custom shaders, lazy-loaded                      |
| Forms    | React Hook Form + Zod 4 (schema shared with the API)                           |
| API      | Vercel Functions, Node runtime, web-standard `Request`/`Response` handlers     |
| Database | Neon Postgres, Drizzle ORM + drizzle-kit migrations                            |
| Quality  | oxlint (incl. React Compiler rules), Prettier, Lighthouse, axe-core, Puppeteer |

## Project layout

```
api/            one file per endpoint — thin: parse, rate-limit, delegate
server/         endpoint logic (missions, reservations, rate limiting, HTTP helpers, dev API plugin)
db/             Drizzle schema, migrations, seed, least-privilege role (roles.sql)
shared/         catalog (tiers, cabins, pricing) + Zod schemas used by BOTH client and API
src/
  sections/     landing page sections, one file each
  pages/        Landing, NotFound, reserve/ (multi-step form)
  components/   ui/ primitives, earth/ + globe/ (3D), header, footer, menu
  lib/          hooks and helpers (orbit math, router, API client, reduced motion…)
notes/ai-log.md running log of prompts and Claude's mistakes, written during the work
```

## API

| Method | Path                        | Notes                                                                                                                             |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/missions?tier=zenith` | Departures with live `seatsLeft` and `soldOutCabins`. `no-store`. 60 req/min per IP.                                              |
| `POST` | `/api/reservations`         | JSON body per `shared/reservation.ts`, header `Idempotency-Key: <uuid>`. 201 created, 200 replay, 422 fields, 409 conflicts, 429. |

Errors always use one shape: `{ "error": { "code", "message", "fields?" } }`.

## Run locally

Needs Node 22+ and a Postgres database (a free [Neon](https://neon.tech) project works).

```bash
npm install
cp .env.example .env            # fill in the connection strings, see below
npm run db:migrate              # as the owner (DATABASE_URL_UNPOOLED)
psql "$DATABASE_URL_UNPOOLED" -v app_password='<password>' -f db/roles.sql
npm run db:seed                 # 10 departures in 2031
npm run dev                     # site + API on http://localhost:5173
```

`npm run dev` serves `api/*.ts` through a small Vite plugin, so the full stack runs without the
Vercel CLI.

| Variable                | Used by               | Value                                     |
| ----------------------- | --------------------- | ----------------------------------------- |
| `DATABASE_URL`          | API (local + Vercel)  | Pooled connection as `veyra_app`          |
| `RATE_LIMIT_SALT`       | API (local + Vercel)  | Random secret for hashing client IPs      |
| `DATABASE_URL_UNPOOLED` | migrations, seed only | Direct owner connection. Never on Vercel. |

## Scripts

| Script                | Description                              |
| --------------------- | ---------------------------------------- |
| `npm run dev`         | Dev server with the API                  |
| `npm run build`       | Type-check and production build          |
| `npm run lint`        | oxlint                                   |
| `npm run format`      | Prettier                                 |
| `npm run db:generate` | Generate a migration from `db/schema.ts` |
| `npm run db:migrate`  | Apply migrations                         |
| `npm run db:seed`     | Seed departures (idempotent)             |

## How it was verified

The checks were run with tools, not judged by eye:

- **Lighthouse** on production. Mobile: performance 84–92, accessibility 100, best practices 100,
  SEO 100. Desktop: 100 in every category.
- **axe-core** reports 0 violations on `/`, `/reserve` and the 404 page.
- **Overflow scan** at 375, 414, 768, 1024, 1440 and 1920 px finds no horizontal overflow.
- **End-to-end tests** in Puppeteer cover the booking flow on desktop and at 375 px, including a
  competitor taking the cabin mid-flow.
- **Attack suite** against production: SQL injection, oversized bodies, CSRF, honeypot, burst
  limits, spoofed client IPs. See [SECURITY.md](SECURITY.md).
- **Database permissions** were checked by connecting as the app role and trying every forbidden
  operation.

## Decisions worth knowing

- **One Vercel deploy** (Vite site + Functions) instead of a separate Node server: it is still a
  real Node API on Postgres, with nothing extra to host.
- **A tiny router** (History API + View Transitions) instead of React Router, since there are only
  two pages.
- **The 3D hero is not hidden behind an interaction** to win a few mobile Lighthouse points. The
  planet is the first impression.
- **Rate limiting lives in Postgres**, which is enough at this scale. At real scale it would move to
  edge or WAF rules or to Redis.

## Credits

- Earth textures (day, night, clouds): [Solar System Scope](https://www.solarsystemscope.com/textures/),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), taken from the three.js examples and
  converted to WebP.
- Photography: AI-generated in Google Gemini from a shared "station bible" brief (see AI_NOTES.md).
- Fonts: [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) (OFL),
  [Geist and Geist Mono](https://vercel.com/font) (OFL).
- Veyra Orbital is fictional. Any resemblance to real spaceflight companies is coincidental.
