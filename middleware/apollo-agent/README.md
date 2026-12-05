# Agente Local de Sincronización Apolo → Higiene Uruguay

Agente ultraliviano de solo lectura para instalar en la PC física del local (donde reside MySQL de Apolo GesCom). Corre bajo demanda mediante el **Programador de Tareas de Windows** cada 10–15 minutos, consumiendo **0 MB de RAM en reposo**.

## Características
- Lee exclusivamente la tabla `stock_articulo` con usuario MySQL de solo lectura (`charset: latin1`).
- Calcula hashes `SHA-256` por SKU (`sync-state.json`): si no hubo cambios, **no envía ningún request**.
- Detecta altas, cambios de precio/stock, desactivaciones (`ADESACT = 1` o `ANOVENTA = 1`) y bajas físicas (`deletedSkus`).
- Envía lotes de 100 artículos por HTTPS autenticados con `X-Sync-Key` (nunca requiere `DATABASE_URL` en la PC local).

## Instalación en la PC del local (15 minutos)

1. **Instalar Node.js 20+ LTS** (marcar *Add to PATH*). Verificar con `node -v`.
2. **Copiar esta carpeta** a una ruta fija, por ejemplo: `C:\HigieneUruguay\apollo-agent`.
3. **Crear el archivo `.env`** copiando `.env.example` y completando:
   - `GESCOM_DB_HOST`, `GESCOM_DB_PORT`, `GESCOM_DB_NAME`, `GESCOM_DB_USER`, `GESCOM_DB_PASS`
   - `API_BASE_URL` (URL `https://` de producción en Vercel)
   - `API_SYNC_KEY` (misma clave que `SYNC_API_KEY` en el servidor)
4. **Primera prueba manual:** doble clic en `sync-una-vez.bat`. Verifica en pantalla y en `/admin/sincronizacion` que cargaron los artículos.
5. **Automatizar en Windows (Programador de Tareas):**
   - Abrir **Programador de Tareas** → *Crear tarea*.
   - **General:** marcar *Ejecutar tanto si el usuario inició sesión como si no* y *Ejecutar con los privilegios más altos*.
   - **Desencadenadores:** *Nuevo* → *Al iniciar el equipo* → marcar *Repetir la tarea cada: 10 minutos* (o 15 min) durante *Indefinidamente*.
   - **Acciones:** *Iniciar un programa* → `C:\HigieneUruguay\apollo-agent\run-sync.bat` y completar **Iniciar en (opcional)** con `C:\HigieneUruguay\apollo-agent\`.
   - **Configuración:** seleccionar *No iniciar una nueva instancia* si la tarea ya está en ejecución.

## Comandos útiles
- Forzar sincronización completa (ignora hashes locales): `npm run sync:full`
- Ver logs de cada corrida: carpeta `logs/sync-YYYY-MM-DD.log`
