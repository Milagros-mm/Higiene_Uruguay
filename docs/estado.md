# Estado del Proyecto

Último commit analizado en `main`: `0dc0fe5` (`Merge pull request #44 from Milagros-mm/fix/store-config-route-exports`).

## Implementado en el repositorio
- **Storefront público (`app/`)**: inicio (`/`), catálogo (`/catalogo`, `/productos`, `/categoria/[...slug]`), detalle de producto (`/producto/[slug]`), marcas (`/marcas`), carrito (`/carrito`), mayoristas (`/mayoristas`), contacto (`/contacto`), cómo comprar (`/como-comprar`), sobre nosotros (`/sobre-nosotros`), legales (`/privacidad`, `/terminos`).
- **Autenticación y cuenta**: login (`/login`), registro (`/registro`), recuperación de clave con OTP (`/recuperar-clave`), perfil (`/cuenta`), Auth.js con `proxy.ts`, roles `CUSTOMER` / `ADMIN` / `SUPER_ADMIN`, rate limit y `otpMailer` (nodemailer).
- **Panel de administración (`/admin`)**: dashboard, productos (lista, nuevo, edición, carga masiva/asignación bulk y tracking de sueltos), rubros, subrubros, marcas, pedidos, clientes, configuración, sincronización y logs.
- **APIs (`app/api/`)**: endpoints públicos de catálogo/productos/categorías/config/health/pedidos, auth/OTP, CRUD admin (productos, bulk, rubros, subrubros, marcas, pedidos, clientes, descuentos, usuarios, upload-signature Cloudinary, config) y sync (`/api/sync/products`, `/api/sync/logs`).
- **Agente de sincronización Apolo**: `middleware/apollo-agent/` con lectura `latin1` de `stock_articulo`, hash `SHA-256`, lotes hacia Vercel y scripts `.bat` para Windows.
- **CI y seguridad**: GitHub Actions (`ci.yml`, `security.yml`, `keep-alive.yml`), Dependabot, `.gitleaks.toml` y `.githooks/pre-commit`.
- **Tests presentes en `tests/`**: `admin-products-bulk.test.ts`, `auth-security.test.ts`, `cart-pricing.test.ts`, `orders-discounts.test.ts`, `wholesale.test.ts`.

## Avances recientes (últimos PRs en `main`)
- **PR #44**: claves de configuración de tienda movidas fuera de `route.ts` a `backend/services/storeConfigConstants.ts`.
- **PR #43**: ajustes de UI admin/controles de contraseña y coordinación de entrega por WhatsApp sin dirección obligatoria.
- **PR #42**: actualización de GitHub Actions vía Dependabot.
- **PR #41**: carga de catálogo completo en admin, ordenamiento, asignación masiva y tracking de stock a granel (`isBulk`).
- **PR #40 / #39**: mejoras de seguridad, limpieza de `exceljs` y ejecución de Semgrep vía `pip`.

## Pendientes
*(Anotaciones sin resolver ni aprobar; sin asumir causas ni soluciones.)*

### Admin
- 1310 de 1311 productos figuran sin stock (cifra verificada en BD al 22/12/2026; previamente 1307 de 1308).
- Aviso de sincronización en `/admin/sincronizacion` que no abre.
- Origen de "más vendidos/vistos".
- Quitar "Nuevo producto".
- Estados vacíos en rubros y marcas.
- Revisar Datos de la tienda (función de cada campo y cantidad de fotos).

### Tienda
- Márgenes del encabezado y barra lateral (en pantallas anchas, logo/buscador/Ingresar/carrito lejos de los bordes y barra lateral muy pegada al logo).
- Catálogo muestra menos productos que los cargados (hoy 1296 de 1311 en BD; previamente 1293 de 1308).
- Confirmar si `AVENTA` incluye IVA.
- Mensaje de ofertas vacías.
- Agregar a la lista mayorista desde el catálogo.
- Horarios.
- Revisar Cómo comprar.

### Cuenta
- Evaluar quitar particular/empresa (en Mi cuenta > Mis datos).
- Revisar qué hace "Eliminar cuenta".

### Sincronización
- Cuándo se guarda el hash en `sync-state.json`.

### Alcance
- Estado real de cupones y alias bancarios.

### Limpieza
- `README.md` y `middleware/README.md` desactualizados (indican Next.js 14, Excel, `scripts/sync-apollo.ts` y `start.bat`).
- Script `store:explore` en `package.json` apunta a `middleware/scripts/explore-store-db.ts` (no trackeado en Git).
- Tests en CI (`package.json` no tiene script `test` ni `ci.yml` ejecuta `tests/`).
- Uso de `frontend/mock` (`mock-data.ts` sigue importado en `app/producto/[slug]/page.tsx`, `BenefitsBar.tsx`, `ContactSection.tsx`, `AdminCatalogContext.tsx`, `CartContext.tsx`).

### Conflictos detectados entre las reglas y el código actual
- **Creación de productos desde la web**: existen `app/admin/productos/nuevo/page.tsx` y `POST` en `app/api/admin/products/route.ts`.
- **Stock y `isBulk`**: `frontend/utils/wholesale.ts` (`tracksProductStock`) excluye sueltos sin `controlarStock`; `backend/services/stockAvailability.ts`, `app/api/orders/route.ts` y `app/api/sync/products/route.ts` usan `trackStock` (default `false`) y omiten validación cuando es `false`. Además, `ProductCard.tsx`, `ProductDetailClient.tsx` y `CartContext.tsx` no topan la cantidad agregada contra el stock disponible.
- **Productos con precio 0**: `app/api/catalog/route.ts` y `app/api/orders/route.ts` filtran `price: { gt: 0 }`, pero `backend/services/catalogService.ts` (`buildPublicWhere`, `getBackendProductBySlug`, `getBackendRelatedProducts`) no lo filtra.
- **Categorías alfabéticas y sin cantidad**: `frontend/components/catalog/CategoryFilterTree.tsx` muestra `({cat.productCount})` y `({sub.productCount})`; `backend/services/catalogService.ts` y `app/api/catalog/route.ts` ordenan por `[{ order: "asc" }, { name: "asc" }]`.
- **Avisos/textos de WhatsApp**: `frontend/constants/labels.ts` define `whatsappInquiry: "CONSULTAR POR WHATSAPP"`, y `frontend/components/home/BenefitsStrip.tsx` incluye `"Atención por WhatsApp"`. (Los textos que solo coordinan un pedido ya armado sí están permitidos.)
- **Datos editables desde `/admin` hardcodeados**: `frontend/constants/labels.ts` hardcodea `storePickupAddress: "14 de Julio 14, Concepción del Uruguay"`, y `frontend/components/home/ContactSection.tsx` importa `storeInfo` desde `@/lib/mock-data`.

### A confirmar
- **Entorno productivo (Vercel + PostgreSQL)**: estado real del deploy, dominio activo y variables de entorno configuradas.
- **Agente en el local**: si `middleware/apollo-agent` ya está instalado, probado con `sync-una-vez.bat` y programado en Windows.
- **Credenciales externas**: configuración activa de SMTP/Gmail, Cloudinary, `SYNC_API_KEY` y `SITE_PRIVATE_MODE`.
- **Dependencias**: `pnpm audit --audit-level=high` corre con `continue-on-error: true` en CI hasta actualizar `next-auth` (`5.0.0-beta.32`).
- **Datos comerciales**: datos iniciales cargados en `SiteConfig` / `BankAccount`.
