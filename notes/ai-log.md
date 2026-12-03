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
