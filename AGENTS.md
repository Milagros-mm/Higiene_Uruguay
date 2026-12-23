# AGENTS.md — Higiene Uruguay

Guía operativa mínima del repositorio. Ver detalle en:
- [.agents/rules/codigo.md](.agents/rules/codigo.md) — stack, arquitectura, convenciones y checks.
- [.agents/rules/diseno.md](.agents/rules/diseno.md) — tokens, tipografía, copy y UI.
- [.agents/rules/datos-sync.md](.agents/rules/datos-sync.md) — Prisma, agente Apolo y soberanía de datos.
- [docs/estado.md](docs/estado.md) — estado actual del proyecto y pendientes.

## Resumen del proyecto
E-commerce de insumos de higiene para Higiene Uruguay (Concepción del Uruguay) con storefront público, panel `/admin` y sincronización unidireccional desde el ERP local Apolo (MySQL) hacia PostgreSQL vía API.

## Stack real (`package.json`)
- **Framework**: Next.js `16.5.1` (App Router) + React `19.3.1` + TypeScript `5.9.3` (`strict: true`).
- **Estilos**: Tailwind CSS `4.3.5` (`@tailwindcss/postcss`).
- **Base de datos**: PostgreSQL + Prisma `6.19.3`.
- **Auth**: `next-auth` `5.0.0-beta.32` + `@auth/prisma-adapter`.
- **Validación / Mail / Íconos**: `zod` `4.6.7`, `nodemailer` `10.6.7`, `lucide-react` `1.92.0`, `bcryptjs` `3.0.3`.
- **Gestor de paquetes**: `pnpm` (CI usa `pnpm` 11 y Node 22).

## Reglas rápidas para trabajar en este repo
- **Idioma**: comunicación y copy visible al usuario en español (rioplatense en UI); código, nombres técnicos, comentarios y commits en inglés.
- **Validar cambios**: correr `pnpm exec prisma validate`, `pnpm exec tsc --noEmit`, `pnpm lint` y `pnpm build` (mismos checks de `.github/workflows/ci.yml`).
- **No tocar `middleware/apollo-agent`** como parte del build raíz: está excluido en `tsconfig.json` y `eslint.config.mjs`. Tiene su propio `package.json` y `package-lock.json`.
- **Secretos**: nunca commitear `.env`, `sync-state.json` ni `logs/`. El repo incluye `.githooks/pre-commit` y `.gitleaks.toml`.
- **Datos**: nunca pisar campos web-owned durante la sincronización de Apolo (ver `.agents/rules/datos-sync.md`).
- **Fuentes de verdad**: `README.md` y `middleware/README.md` contienen referencias desactualizadas (ej. Next.js 14, Excel, `scripts/sync-apollo.ts`). Confiar en el código actual.

## Forma de trabajo
- Antes de cambios grandes, proponer un plan y esperar aprobación.
- Modificar solo lo pedido; no rediseñar ni eliminar funcionalidades.
- No actualizar dependencias (incluido Next.js) sin permiso.
- No ejecutar migraciones ni cambios sobre datos reales sin confirmación.
- Al terminar, correr los checks y actualizar @docs/estado.md.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
