# Security

How Veyra Orbital's site and API defend themselves, threat by threat. Every control below is
exercised by an automated attack suite (see _Verification_).

## Attack surface

| Entry point              | Data                                          | Notes                                                   |
| ------------------------ | --------------------------------------------- | ------------------------------------------------------- |
| `GET /api/missions`      | Public schedule + availability                | Read-only                                               |
| `POST /api/reservations` | Guest PII (name, email, phone, date of birth) | The only write path                                     |
| Static site on Vercel    | —                                             | No server-side rendering, no user content rendered back |

## Threats and controls

| Threat                              | Control                                                                                                                                                                                                                                                             | Where                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| **SQL injection**                   | All queries go through Drizzle, which sends user input as bound parameters (`$1`, `$2`…). No `sql.raw`; the few `sql` fragments interpolate only column references. Inputs are also typed before they reach SQL (UUID, enums).                                      | `server/*.ts`                                   |
| **Volumetric DDoS (L3/L4/L7)**      | Absorbed by Vercel's edge (automatic DDoS mitigation). During an active attack, enable _Attack Challenge Mode_ in the Vercel dashboard.                                                                                                                             | Platform                                        |
| **API flooding / scraping**         | Fixed-window rate limits per client IP, stored in Postgres with one atomic upsert per limit (safe across serverless instances): `GET` 60/min, `POST` 5/10 min and 20/day. `429` + `Retry-After`. Counted _before_ the body is read, so junk floods are limited too. | `server/rateLimit.ts`                           |
| **Seat hoarding by bots**           | Rate limits above, plus: one reservation per email per departure (unique index), max 3 active reservations per email, honeypot form field rejected server-side.                                                                                                     | `server/reservations.ts`, `api/reservations.ts` |
| **Overselling via race conditions** | Booking runs in a transaction behind a per-mission advisory lock; double submits are deduplicated by a required `Idempotency-Key`.                                                                                                                                  | `server/reservations.ts`                        |
| **Oversized / slow bodies**         | `Content-Length` checked before reading; the stream is cut at 16 KB regardless (chunked bodies included).                                                                                                                                                           | `server/http.ts`                                |
| **CSRF**                            | JSON-only API + custom header (forces a CORS preflight) + `Origin` must match the host on `POST`. No CORS headers are sent, so other origins can't read responses.                                                                                                  | `server/http.ts`                                |
| **XSS**                             | React escapes all output; no `dangerouslySetInnerHTML`/`innerHTML`/`eval`. CSP `script-src 'self'` blocks injected scripts even if one slipped through.                                                                                                             | `vercel.json`                                   |
| **Clickjacking**                    | `frame-ancestors 'none'` + `X-Frame-Options: DENY`.                                                                                                                                                                                                                 | `vercel.json`                                   |
| **Text spoofing / junk input**      | Shared Zod schema (client + server): length caps, strict formats, control characters and bidi overrides (`U+202E`…) rejected; unknown fields are stripped (no mass assignment).                                                                                     | `shared/reservation.ts`                         |
| **ReDoS**                           | Only linear, bounded regular expressions (verified with a 5 000-char adversarial input).                                                                                                                                                                            | `shared/reservation.ts`                         |
| **Credential leak blast radius**    | The app connects as `veyra_app`: `SELECT` on missions, `SELECT, INSERT` on reservations, read/write on `rate_limits` only — it cannot update or delete bookings, change missions, or run DDL. The owner role is used only for migrations and seeding, locally.      | Neon roles                                      |
| **Secrets in code**                 | `.env` is git-ignored; history and the client bundle are scanned for connection strings. Only `VITE_`-prefixed vars could reach the browser, and none exist.                                                                                                        | —                                               |
| **Information disclosure**          | Unexpected errors return a generic `500`; details are logged server-side only. Availability responses are `no-store`.                                                                                                                                               | `server/http.ts`                                |
| **PII in logs / rate-limit table**  | Client IPs are stored only as salted SHA-256 hashes (`RATE_LIMIT_SALT`).                                                                                                                                                                                            | `server/rateLimit.ts`                           |
| **Transport / browser hardening**   | HSTS (2 years, preload), `nosniff`, strict `Referrer-Policy`, `Permissions-Policy` (camera, mic, geolocation… off), COOP `same-origin`.                                                                                                                             | `vercel.json`                                   |
| **Vulnerable dependencies**         | `npm audit --omit=dev`: 0 known vulnerabilities in runtime dependencies at the time of writing. Lockfile committed.                                                                                                                                                 | —                                               |

### Accepted trade-offs

- **`style-src 'unsafe-inline'`** — React inline styles and GSAP animations write `style` attributes.
  Styles can't execute script, and `script-src` stays strict.
- **Rate limiting in Postgres, not Redis** — fine for this traffic and needs no extra service; under a
  true flood the edge layer stops traffic before it reaches the database. At scale, move counters to
  Vercel WAF rate-limit rules or Upstash Redis.
- **No CAPTCHA** — honeypot + limits are invisible to real guests. Cloudflare Turnstile would be the
  next step if bots adapt.

## Verification

An attack suite (run locally and against production) checks, among others: injection payloads in every
field, 1 MB and chunked bodies, wrong content types, malformed JSON leaking internals, privileged extra
fields, bidi/NUL characters, cross-site `Origin`, honeypot, duplicate and excessive reservations per
email, the `POST` burst limit and `Retry-After`, and that 70 parallel `GET`s let exactly 60 through.
Database permissions were verified by connecting as `veyra_app` and attempting every forbidden
operation (update/delete reservations, modify missions, DDL, reading the migrations schema).

## Configuration

| Variable                | Where                                 | Purpose                                               |
| ----------------------- | ------------------------------------- | ----------------------------------------------------- |
| `DATABASE_URL`          | Vercel (Production + Preview), `.env` | Pooled connection as `veyra_app`                      |
| `RATE_LIMIT_SALT`       | Vercel (Production + Preview), `.env` | Salt for IP hashing                                   |
| `DATABASE_URL_UNPOOLED` | `.env` only                           | Owner connection for `npm run db:migrate` / `db:seed` |

## Reporting

This is a test project. Found something? Open an issue on the repository.
