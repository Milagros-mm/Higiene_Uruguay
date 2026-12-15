# Agente Local de Sincronización Apolo → Higiene Uruguay

Agente ultraliviano de **solo lectura** para instalar en la PC física del local (donde corre MySQL de Apolo GesCom). Corre bajo demanda mediante el **Programador de Tareas de Windows** cada 10–15 minutos, consumiendo **0 MB de RAM en reposo**.

## Qué hace
- Lee exclusivamente la tabla `stock_articulo` con usuario MySQL de solo lectura (`charset: latin1`).
- Calcula hashes `SHA-256` por SKU (`sync-state.json`): si no hubo cambios, **no envía ningún request**.
- Detecta altas, cambios de precio/stock, desactivaciones (`ADESACT = 1` o `ANOVENTA = 1`) y bajas físicas (`deletedSkus`).
- Envía lotes de 100 artículos por HTTPS a `https://higiene-uruguay.vercel.app/api/sync/products` autenticados con `X-Sync-Key` (nunca requiere `DATABASE_URL` en la PC del local).

---

## Qué debe incluir la carpeta `apollo-agent` que llevás al local

Copiá la carpeta `middleware/apollo-agent` completa con:
- `dist/` *(código ya compilado)*
- `node_modules/` *(dependencias ya instaladas, no requiere descargar paquetes en el local)*
- `src/`
- `.env` *(con `API_BASE_URL` y `API_SYNC_KEY` ya cargados; los datos `GESCOM_DB_*` los completás en el local)*
- `.env.example`, `.gitignore`, `package.json`, `tsconfig.json`
- `sync-una-vez.bat` *(para la prueba manual)*
- `run-sync.bat` *(para la tarea automática de Windows)*
- `README.md`

> **Seguridad:** `.env`, `logs/`, `sync-state.json`, `node_modules/` y `dist/` están en `.gitignore`. Nunca subas el `.env` a Git ni lo compartas por WhatsApp/chats. Si alguna vez se expusieron credenciales anteriores de MySQL, creá un usuario nuevo de **solo lectura** (`SELECT` únicamente sobre `stock_articulo`) o cambiá la contraseña en el local.

---

## Paso a paso en la PC del local

### 1. Verificar o instalar Node.js 20+ LTS
1. Abrí **Símbolo del sistema (`cmd`)** o **PowerShell** en la PC del local y corré:
   ```cmd
   node -v
   ```
2. Si muestra `v20...` o superior, ya está listo.
3. Si dice que no se reconoce el comando, instalá Node.js desde el archivo `.msi` del pendrive (descargado previamente de `https://nodejs.org`, versión **LTS** para Windows):
   - Hacé doble clic en el instalador `.msi` → **Next**.
   - Aceptá los términos de licencia → **Next**.
   - Dejá la carpeta de instalación por defecto → **Next**.
   - En **Custom Setup**, asegurate de que esté activada la opción **Add to PATH** (viene marcada por defecto) → **Next**.
   - En la pantalla siguiente (*Tools for Native Modules*), dejala **sin marcar** → **Next** → **Install** → **Finish**.
   - Cerrá la consola y volvé a abrir una nueva para confirmar con `node -v`.

### 2. Copiar la carpeta al disco de la PC
Copiá la carpeta `apollo-agent` completa desde el pendrive a una ruta fija, por ejemplo:
```text
C:\HigieneUruguay\apollo-agent
```
*(No la ejecutes directamente desde el pendrive para que no falle si luego lo desconectás).*

### 3. Completar el archivo `.env` con los datos de Apolo
Abrí `C:\HigieneUruguay\apollo-agent\.env` con el Bloc de notas y verificá las variables:
```env
GESCOM_DB_HOST=localhost
GESCOM_DB_PORT=3306
GESCOM_DB_NAME=nombre_base_gescom
GESCOM_DB_USER=usuario_solo_lectura
GESCOM_DB_PASS=contrasena_mysql

API_BASE_URL=https://higiene-uruguay.vercel.app
API_SYNC_KEY=tu_clave_sync_api_key
SYNC_BATCH_SIZE=100
```
- **Guardá el archivo** (`Ctrl + S`) y asegurate de que no quede guardado como `.env.txt`.

### 4. Primera prueba manual
1. Verificá que la PC del local tenga **conexión a internet** (la necesita para enviar los productos a Vercel).
2. Hacé doble clic en **`sync-una-vez.bat`**.
3. En la ventana negra vas a ver la cantidad de artículos leídos de `stock_articulo` y los lotes enviados (`200 OK`).
4. Si algo falla, revisá el detalle en `C:\HigieneUruguay\apollo-agent\logs\sync-YYYY-MM-DD.log`.
5. Entrá desde el navegador a **`https://higiene-uruguay.vercel.app/admin/sincronizacion`** y **`/admin/productos`** para confirmar que cargaron los artículos reales.

### 5. Automatizar cada 10–15 minutos (Programador de Tareas de Windows)
Solo hacé este paso después de confirmar que `sync-una-vez.bat` funcionó bien:

1. Abrí **Programador de Tareas** de Windows → **Crear tarea...** (no "Tarea básica").
2. Pestaña **General**:
   - Nombre: `Higiene Uruguay - Sync Apolo`
   - Marcar **Ejecutar tanto si el usuario inició sesión como si no**
   - Marcar **Ejecutar con los privilegios más altos**
3. Pestaña **Desencadenadores** → **Nuevo...**:
   - Iniciar la tarea: **Al iniciar el equipo** (o según una programación diaria)
   - Marcar **Repetir la tarea cada: `10 minutos`** (o `15 minutos`) durante **`Indefinidamente`**.
4. Pestaña **Acciones** → **Nueva...**:
   - Acción: **Iniciar un programa**
   - Programa o script: `C:\HigieneUruguay\apollo-agent\run-sync.bat`
   - **Iniciar en (opcional):** `C:\HigieneUruguay\apollo-agent\` *(muy importante completar este campo)*
5. Pestaña **Configuración**:
   - En *Si la tarea ya está en ejecución*: elegir **No iniciar una nueva instancia**.
6. Guardá la tarea con la contraseña de Windows si te la pide.

---

## Solución rápida de problemas
- **`Error ECONNREFUSED` o `Access denied` al conectar a MySQL:** revisá `GESCOM_DB_HOST`, `GESCOM_DB_PORT`, `GESCOM_DB_NAME`, `GESCOM_DB_USER` y `GESCOM_DB_PASS` en `.env`.
- **`401 No autorizado` desde Vercel:** `API_SYNC_KEY` en el `.env` del agente no coincide exactamente con `SYNC_API_KEY` en Vercel.
- **No aparecen productos nuevos en la segunda corrida:** el agente usa `sync-state.json` para enviar solo cambios. Si querés forzar el reenvío completo, ejecutá en consola dentro de la carpeta:
  ```cmd
  npm run sync:full
  ```
- **Ver logs de cada corrida:** revisá `logs/sync-YYYY-MM-DD.log`.
