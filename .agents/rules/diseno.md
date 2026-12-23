# Reglas de Diseño y UI

## Tokens y paleta (`app/globals.css`)
- **Marca**:
  - `--color-brand-blue`: `#0f172a` (light `#1e293b`, dark `#020617`)
  - `--color-brand-cyan`: `#06b6d4` (light `#22d3ee`, dark `#0891b2`)
  - `--color-brand-slate`: `#334155`
- **Base storefront**: `--background: #f8fafc`, `--foreground: #0f172a`, `--muted: #f1f5f9`, `--muted-foreground: #64748b`, `--border: #e2e8f0`, `--radius: 0.5rem`.
- **Variables panel `/admin`**: `--admin-navy` (`#0f172a`), `--admin-navy-hover` (`#1e293b`), `--admin-navy-deep` (`#020617`), `--admin-accent` (`#06b6d4`), `--admin-accent-hover` (`#0891b2`), `--admin-bg` (`#f8fafc`), `--admin-surface` (`#ffffff`), `--admin-surface-muted` (`#f1f5f9`), `--admin-border` (`#e2e8f0`), `--admin-text` (`#0f172a`), `--admin-text-muted` (`#475569`), `--admin-text-subtle` (`#64748b`), `--admin-radius: 0.5rem` (8px máximo).

## Tipografías (`app/layout.tsx`)
- `Inter` (`--font-inter`) → `--font-sans` (cuerpo).
- `Plus Jakarta Sans` (`--font-display`, pesos `500`, `600`, `700`, `800`) → títulos/display.
- `<html lang="es">` y `display: "swap"`.

## Utilidades y estilos base (`app/globals.css`)
- Scroll suave (`scroll-behavior: smooth`), scrollbars delgados estilizados y `:focus-visible` con outline `#06b6d4` de 2px.
- Utilidades custom: `.glass`, `.glass-dark`, `.text-gradient`, `.pause-hover`, `.no-scrollbar`, `.thin-scrollbar`, animación `--animate-scroll`.

## Reglas de UX y UI
- Mantener el encabezado actual de escritorio y no eliminar elementos existentes (ej. breadcrumbs).
- Celular: categorías solo en menú lateral (sin chips). Al hacer scroll quedan menú, buscador, carrito e ingreso.
- Categorías en orden alfabético y sin cantidad de productos.
- Banner principal compacto, con filtro oscuro y texto en una zona limpia.
- Marcar en la navegación la sección actual.
- Las secciones vacías muestran un mensaje amable y, en `/admin`, el botón de crear a mano.
- No invitar a consultar por WhatsApp en avisos o secciones; alcanza con el ícono. Sí está permitido coordinar un pedido ya armado por WhatsApp.
- Lo editable desde `/admin` no se hardcodea en la tienda.
- Panel intuitivo para personas con poco conocimiento técnico.
- Evitar una estética genérica "hecha con IA".
- No exponer datos sensibles o innecesarios al cliente.

## Nomenclatura y copy (`frontend/constants/labels.ts`)
- **Regla de oro**: en backend y API se usa `rubro` / `subrubro`; en **todo texto visible para el cliente** (títulos, breadcrumbs, filtros, mensajes, `aria-label`, metadatos) se usa **"Categoría"** y **"Subcategoría"**.
- Centralizar textos de storefront en `LABELS` (`frontend/constants/labels.ts`).
- Tono en español rioplatense ("Probá", "intentá").

## Imágenes y assets (`next.config.ts`, `public/`)
- Imágenes remotas permitidas en `next/image`: únicamente `https://res.cloudinary.com`.
- Recursos locales en `public/`: `logotipo.png`, `banners/hero-1.jpg`, `showroom/local.jpg` y placeholders SVG en `public/images/products/`.
