# Reglas de Código

## Estructura del repositorio
- `app/`: rutas App Router, layouts y Route Handlers (`app/api/**`).
- `backend/`: lógica de servidor — `auth/`, `db/prisma.ts`, `services/`, `types/`.
- `frontend/`: UI — `components/{admin,cart,catalog,home,layout,product,ui}`, `context/`, `services/`, `adapters/`, `constants/labels.ts`, `utils/`, `types/`, `mock/`.
- `middleware/apollo-agent/`: agente local independiente (Node + TypeScript + `mysql2`) para sincronización Apolo → API.
- `middleware/scripts/`: `create-admin.ts`, `seed.ts`.
- `prisma/schema.prisma`: esquema PostgreSQL.
- `tests/`: tests unitarios (`*.test.ts`). *Runner oficial a confirmar* (`package.json` no define script `test`).
- `proxy.ts`: middleware de entrada con `NextAuth(authConfig).auth` para proteger rutas (incluye soporte de `SITE_PRIVATE_MODE`).

## Path aliases (`tsconfig.json`)
- `@frontend/*` → `./frontend/*`
- `@backend/*` → `./backend/*`
- `@middleware/*` → `./middleware/*`
- `@/components/*` → `./frontend/components/*`
- `@/types` / `@/types/*` → `./frontend/types`
- `@/lib/*` → `./frontend/mock/*`, `./frontend/utils/*`
- `@/*` → `./*`

## Estilo y formato
- ESLint (`eslint.config.mjs`): `eslint-config-next/core-web-vitals`, `eslint-config-next/typescript` y `eslint-plugin-prettier/recommended`.
- Prettier (`.prettierrc`): `semi: true`, `singleQuote: false`, `tabWidth: 2`, `trailingComma: "all"`, `printWidth: 100`, `endOfLine: "auto"`.
- TypeScript con `strict: true` y `noEmit: true`.

## Scripts (`package.json`)
- `pnpm dev` / `pnpm build` / `pnpm start`
- `pnpm lint` (`eslint .`)
- `pnpm db:seed` (`tsx middleware/scripts/seed.ts`)
- `pnpm store:explore` (`tsx middleware/scripts/explore-store-db.ts` — *archivo ausente en el repo, a confirmar*)

## Convenciones de arquitectura y seguridad
- **Roles** (`backend/auth/roles.ts`): `CUSTOMER`, `ADMIN`, `SUPER_ADMIN`. Usar `isAdminRole` / `isSuperAdminRole` y `requireAdmin` para rutas protegidas.
- **Route Handlers**: no exportar constantes arbitrarias desde archivos `route.ts` (ej. claves movidas a `backend/services/storeConfigConstants.ts` en PR #44).
- **Validación**: validar payloads externos con `zod` (ejemplo: `app/api/sync/products/route.ts`).
- **Sync machine-to-machine**: autenticar `/api/sync/products` con header `X-Sync-Key` validado en tiempo constante (`backend/auth/verifySyncKey.ts`, env `SYNC_API_KEY`).
- **Rate limit y OTP**: existen modelos `OtpCode` y `RateLimitBucket` y servicios `otpService.ts`, `otpMailer.ts`, `rateLimit.ts`.
- **Variables de entorno conocidas** (valores reales *a confirmar*): `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `SYNC_API_KEY`. En `apollo-agent`: `GESCOM_DB_HOST`, `GESCOM_DB_PORT`, `GESCOM_DB_NAME`, `GESCOM_DB_USER`, `GESCOM_DB_PASS`, `API_BASE_URL`, `API_SYNC_KEY`, `SYNC_BATCH_SIZE`.

## CI y seguridad (`.github/workflows/`)
- `ci.yml`: `pnpm install --frozen-lockfile`, `prisma validate`, `prisma generate`, `tsc --noEmit`, `pnpm lint`, `pnpm build`.
- `security.yml`: CodeQL (`javascript-typescript`), Semgrep (`p/typescript`, `p/react`, `p/nextjs`, `p/owasp-top-ten`), Gitleaks, Dependency Review en PRs y `pnpm audit --audit-level=high` (actualmente `continue-on-error: true` por dependencias beta como `next-auth`).
- Hook local: `git config core.hooksPath .githooks`.
