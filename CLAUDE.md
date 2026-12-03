# Veyra Orbital — project rules

Launch site for VEYRA ORBITAL (fictional week-long stays on a private LEO station, first flights 2031).
Audience: wealthy, design-conscious travellers. Tone: premium, calm, cinematic.
Quality bar: arianatmar.com / linear.app / stripe.com — typography, spacing, motion, detail.

## Stack

- Vite + React 19 + TypeScript, Tailwind v4 (CSS-first config in `src/index.css`)
- Motion: GSAP + ScrollTrigger + Lenis for scroll storytelling, Motion (framer) for UI transitions
- 3D: React Three Fiber + drei (lazy-loaded)
- Forms: React Hook Form + Zod
- API: Vercel Functions (Node runtime) in `api/`
- DB: Neon Postgres + Drizzle ORM, schema/migrations/seed in `db/`

## Layout

- `src/components/ui` — primitives (Button, Container, Heading…)
- `src/sections` — landing page sections, one file per section
- `src/lib` — hooks and helpers (reduced motion, api client…)
- `shared/` — Zod schemas and types used by BOTH client and API. Never duplicate validation.
- `api/` — one file per endpoint
- `notes/ai-log.md` — running log of prompts / Claude mistakes for AI_NOTES.md

## Rules

- Import aliases: `@/` → `src/`, `@shared/` → `shared/`.
- Design tokens live in `src/index.css` `@theme`; no hard-coded colors or font sizes in components.
- Every animation must respect `prefers-reduced-motion` (content stays readable without motion).
- Mobile first; verify 375px and 1920px. 3D and heavy media are lazy-loaded with a static fallback.
- Accessibility: semantic HTML, visible focus, keyboard support, ARIA only where needed.
- Keep components small and typed; no `any`. Prettier + oxlint must pass (`npm run lint`, `npm run build`).
- Small, meaningful commits; never squash history.
