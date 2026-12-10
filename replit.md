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

## Product

TSSM offers gentle program and practice screens, optional feeling check-ins, a privacy center, and user-controlled data categories. The companion remains a placeholder; no AI integration is configured.

## User preferences

- Keep the warm light theme as the default and preserve dark tokens for a later subscriber choice.
- Do not add AI, real login, payments, or publishing to the data foundation step.
- Keep costs manageable; do not activate additional paid services or publicly publish without approval.

## Gotchas

- `pnpm --filter @workspace/db run push` changes the development database schema only.
- `pnpm --filter @workspace/api-server run seed` does not overwrite existing demo data.
- `/api/companion/context-preview` is available only outside production.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
