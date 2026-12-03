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
