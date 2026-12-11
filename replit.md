# The Safety Signal Method (TSSM)

A calm, permission-first wellness app for people living with chronic illness and pain.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/api-server run seed` — idempotently seed fictional demo personas in the development database
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional Companion env: `ANTHROPIC_API_KEY` (server secret), `COMPANION_MODEL` (default `claude-opus-5-5`), `COMPANION_EFFORT` (default `low`), and `COMPANION_DAILY_LIMIT` (default `50`)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/app/` — Expo Router screens; `contexts/DemoPersonaContext.tsx` stores the selected fictional persona on-device.
- `artifacts/api-server/src/categories.ts` — category names, descriptions, retention defaults, summaries, and category deletion handlers.
- `artifacts/api-server/src/routes/` — Express API routes and demo-persona scoping.
- `lib/db/src/schema/` — Drizzle PostgreSQL tables; `lib/api-spec/openapi.yaml` is the API contract source of truth.
- `artifacts/mobile/constants/colors.ts` and `hooks/useColors.ts` — mobile theme tokens.

## Architecture decisions

- `X-Demo-User` selects one allowlisted fictional persona; it is demo scoping, not authentication.
- Server permissions control both check-in retention and companion context. Memory notes are used only when memory and every source category are allowed.
- Category permissions use text IDs, so new categories can be registered without changing a database enum.
- Request auto-logging is disabled; server logs must not contain user-written content.
- The Recovery Companion uses the official Anthropic SDK on the API server only. Its API key stays in Replit Secrets; no Anthropic key or Companion request text belongs in mobile code or logs.
- The app does not use Replit AI Integrations. Companion replies require the owner-provided `ANTHROPIC_API_KEY`; local greetings work without it.

## Product

TSSM offers gentle program and practice screens, optional feeling check-ins, a privacy center, and user-controlled data categories. The Recovery Companion is available through a server-side Anthropic client when configured; book knowledge is loaded from `artifacts/api-server/knowledge/tssm-book.txt`.

## User preferences

- Keep the warm light theme as the default and preserve dark tokens for a later subscriber choice.
- Do not use Replit AI Integrations, real login, payments, or publishing without approval.
- Keep costs manageable; use the configured daily Companion limit and do not publicly publish without approval.

## Gotchas

- `pnpm --filter @workspace/db run push` changes the development database schema only.
- `pnpm --filter @workspace/api-server run seed` does not overwrite existing demo data.
- `/api/companion/context-preview` is available only outside production.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
