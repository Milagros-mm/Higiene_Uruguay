# Datos y Sincronización (Prisma + Apolo)

## Base de datos principal (`prisma/schema.prisma`)
- Motor: **PostgreSQL** (`DATABASE_URL` y `DIRECT_URL`).
- Modelos principales:
  - **Auth / seguridad**: `User`, `Account`, `Session`, `VerificationToken`, `OtpCode`, `RateLimitBucket`.
  - **Catálogo web**: `Category`, `SubCategory`, `Brand`, `Product`, `ProductImage`.
  - **Ventas y marketing**: `Order`, `BankAccount`, `Coupon`, `Discount`.
  - **Configuración y monitoreo**: `SiteConfig` (claves `STORE_CONFIG`, `PROMO_CONFIG`), `SyncLog`.

## Arquitectura de sincronización Apolo → Web
Flujo unidireccional de **solo lectura** desde la PC del local (sin exponer `DATABASE_URL` en el local):
1. `middleware/apollo-agent` consulta únicamente `stock_articulo` en MySQL con `charset: "latin1"`.
   - Columnas leídas (`src/db.ts`): `KeyID`, `ACOD` (`sku`), `ADES` (`rawName`), `AVENTA` (`price`), `AEXIS` (`stock`), `ABARRA` (`barcode`), `ARUB`, `ASUB`, `AMAR`, `ADESACT`, `ANOVENTA`.
2. Calcula hash `SHA-256` por SKU y lo persiste en `sync-state.json`. Si no hay cambios, no envía requests.
3. Detecta SKUs eliminados físicamente (`deletedSkus`). Si `stock_articulo` devuelve 0 filas, aborta la sincronización para evitar bajas falsas.
4. Envía lotes por HTTPS a `POST {API_BASE_URL}/api/sync/products` (por defecto 100 artículos, acotado entre 10 y 200) con header `X-Sync-Key` y hasta 3 reintentos con backoff exponencial ante errores de red/5xx.
5. `app/api/sync/products/route.ts` valida con `zod`, crea nuevos con `createMany({ skipDuplicates: true })`, actualiza existentes en lotes de concurrencia 20, desactiva `deletedSkus` (`erpActive: false`) y registra un `SyncLog` en el lote final (`isFinalBatch: true`).

## Soberanía de datos (en `POST /api/sync/products`)
- **Controla Apolo (actualiza en cada sync)**: `erpName`, `name` *(solo si `isNameEdited === false`)*, `price`, `stock` (normalizado `>= 0`), `stockWithoutValidData` (`true` si stock `<= 0` o no numérico), `barcode`, `erpRubroCode`, `erpSubrubroCode`, `erpBrandCode`, `erpActive` (`ADESACT != 1 && ANOVENTA != 1`), `lastSyncedAt`.
- **Controla la Web (el sync nunca los sobrescribe)**: `isActive`, `name` cuando `isNameEdited === true`, `description`, `usageInstructions`, `warnings`, `suitableSurfaces`, `compareAtPrice`, `unit`, `imageUrl`, `imagePublicId`, `images`, `categoryId`, `subCategoryId`, `brandId`, `isFeatured`, `trackStock`, `isBulk`.
- **Doble baja lógica**: un producto requiere `erpActive === true` (Apolo) y `isActive === true` (admin web) para publicación activa (ver índice `@@index([erpActive, isActive])`).

## Reglas de negocio y catálogo
- Todos los productos tienen stock, incluidos los sueltos (funcionan igual que los demás); `isBulk` es solo una marca.
- No se puede agregar al carrito más unidades que el stock disponible, y con stock `0` no se puede agregar.
- Los pedidos web no descuentan el stock guardado; se gestiona en Apolo.
- El pedido se envía por WhatsApp; no hay pasarela de pagos.
- Comprar con cuenta es opcional.
- No se crean productos desde la web.
- Los productos con precio 0 no se muestran ni se pueden comprar.
- Solo se hacen compras minoristas. La cotización mayorista se pide con al menos un producto en la lista.

## Ejecución del agente (`middleware/apollo-agent/`)
- Scripts `.bat`: `sync-una-vez.bat` (prueba manual) y `run-sync.bat` (Programador de Tareas de Windows cada 10–15 min).
- Archivos locales ignorados en Git: `.env`, `sync-state.json`, `logs/`, `node_modules/`, `dist/`.
- *A confirmar*: si el agente ya está instalado y corriendo en la PC del local, y si el usuario MySQL de solo lectura ya fue creado allí.
- *Nota*: `middleware/README.md` todavía menciona `scripts/sync-apollo.ts` y `start.bat`, que no existen en el repo actual.
