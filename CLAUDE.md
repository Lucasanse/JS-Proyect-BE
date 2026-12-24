# JS Proyect: guía para Claude

## 1. Qué es

Ecommerce de una tienda de computación (JS): catálogo, carrito y pago con Mercado Pago, armador de PC con
control de compatibilidad, comparador, servicio técnico, presupuestos y facturas en PDF, notificaciones y panel
de administración. También revende productos del mayorista **Elit**. Interfaz en español e inglés.

Son **dos repos de git separados**, que tienen que estar uno al lado del otro:
- `JS-Proyect-BE` (este): API, base de datos y el `docker-compose.yml` de toda la app.
- `../JS-Proyect-FE`: SPA de React. Un cambio que toca las dos partes necesita un commit en cada repo.

El `README.md` de este repo detalla Docker, Elit y la demo; el del front, la carga de productos con IA y el QR.

## 2. Stack

- **Backend**: Node 24, TypeScript, Express 5, Prisma 6, PostgreSQL 16, Better Auth (email y contraseña, cookie de
  sesión), Zod 4, Mercado Pago, Google Gemini (`@google/genai`), Multer, PDFKit.
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind 4, React Router 7, i18next, cliente de Better Auth.
  En Docker lo sirve nginx.

## 3. Estructura

Backend:
- `src/server.ts`: arranque, CORS, estáticos y tareas periódicas (cotización del dólar y catálogo de Elit).
- `src/routes/index.ts`: **todas** las rutas de la API. Las de `/api/admin` pasan por `requireAuth` y `requireAdmin`.
- `src/controllers/`: lógica de cada recurso, con acceso directo a Prisma (no hay capa de servicios).
- `src/validations/`: esquemas Zod. `src/middlewares/`: auth, errores y subida de imágenes.
- `src/lib/`: integraciones (`auth.ts`, `correo.ts`, `elit.ts`, `ia.ts`).
- `src/utils/`: lógica compartida (IVA y ofertas, cotización, proveedor, PDF, notificaciones), mappers y `*.types.ts`.
- `prisma/schema.prisma`: modelos. `prisma/migrations/`: migraciones. `prisma/seed.ts` y `prisma/seed/`: datos de demo.
- `prisma/demo/`: imágenes del seed. `docker/`: script de arranque del contenedor.
- `uploads/` (fuera de git): `imagenes/` es pública; `documentos/` (PDF) solo se descarga con sesión.

Frontend (`../JS-Proyect-FE/src`):
- `main.tsx`: rutas. `layouts/`: tienda y admin. `pages/`: una carpeta por pantalla. `components/`: reutilizables.
- `services/`: llamadas a la API y sus tipos. Las URLs base están en `services/api.ts`.
- `locales/{es,en}/translation.json`: textos. `index.css`: paleta de colores (`@theme`).

### Cómo se conectan
- El navegador llama a `VITE_API_URL` (puerto 3000) con `credentials: "include"`. Better Auth atiende `/api/auth/*`.
- Vite (desarrollo) y nginx (Docker) también reenvían `/api` y `/uploads` al backend.
- La URL del backend está fija en `services/auth-client.ts` del front, y el origen `http://localhost:5173` en
  `src/lib/auth.ts`. Al cambiar de dominio hay que tocar los dos.

## 4. Docker

Los comandos se corren desde `JS-Proyect-BE`.

| Servicio | Qué hace | Puerto en la PC |
|---|---|---|
| `db` | PostgreSQL 16 | 5433 |
| `backend` | API. Al arrancar aplica migraciones y, si la base está vacía, corre el seed. Espera a `db` | 3000 |
| `frontend` | Build de Vite servido por nginx. Espera a `backend` | 5173 |
| `mailpit` | Bandeja de prueba: muestra los mails de la tienda, no manda ninguno de verdad | 8025 (y 1025 para `npm run dev`) |
| `ngrok` | URL pública para Mercado Pago. Solo con `COMPOSE_PROFILES=ngrok`. Panel en 4040 | 4040 |

```sh
docker compose up -d --build        # levantar todo, o aplicar cambios de código o del .env
docker compose restart backend      # reiniciar (NO toma cambios de código ni del .env)
docker compose logs -f backend      # ver logs
docker compose ps                   # ver estado
docker compose down                 # detener todo (conserva los datos)
```

**Desarrollo con recarga automática**: `npm run docker:up` (la base y `mailpit`) y `npm run dev` en cada repo. Usa los mismos
puertos que Docker: antes hay que frenar los contenedores `backend` y `frontend`.

## 5. Comandos dentro de los contenedores

```sh
# Migraciones
docker compose exec backend npx prisma migrate status
docker compose exec backend npx prisma migrate deploy
# Crear una migración (el montaje hace que el archivo quede en el repo)
docker compose run --rm -v ./prisma:/app/prisma --entrypoint npx backend prisma migrate dev --name <nombre>

docker compose exec backend npm run seed         # seed (se puede repetir)
docker compose exec backend npx tsc --noEmit     # tipos del backend (del código que tiene la imagen)

# Lint del front: el contenedor final es nginx y no tiene npm, se usa la etapa de build
docker build --target build -t js-fe-build ../JS-Proyect-FE
docker run --rm js-fe-build npm run lint
```

- También se pueden correr en la PC: `npm run prisma:migrate` (back), `npm run lint` y `npm run build` (front). Si cambió
  `schema.prisma`, antes correr `npx prisma generate` en el back: sin eso aparecen errores de tipos que no son reales.
- **Dependencias**: `npm install <paquete>` en la PC, en el repo que corresponda, y reconstruir la imagen. Instalarlas con
  `exec` no sirve: se pierden al recrear el contenedor y no quedan en `package.json`.
- **Tests**: no hay ninguno en los repos. En el front quedaron reportes de Playwright, sin tests ni configuración.
- **Linter**: solo ESLint en el front; hoy falla con errores previos, así que compará contra eso. El backend no tiene.
  No hay formateador en ninguno: no reformatees archivos enteros.

## 6. Volúmenes y reconstrucción

- `db_data` (volumen de Docker): la base. Sobrevive a `down`; **`docker compose down -v` la borra**.
- `./uploads` (carpeta de la PC): imágenes y PDF. La comparten Docker y `npm run dev`.
- **El código no está montado**: se copia a la imagen. Todo cambio de código, dependencias, `schema.prisma`, migraciones,
  `nginx.conf` o Dockerfile necesita `docker compose up -d --build` (o `docker compose build <servicio>` y después `up -d`).
- `VITE_API_URL` queda fija en el build del front: en Docker sale de `build.args` del compose, no del `.env` del front.
- Un cambio en el `.env` del backend no necesita build, pero sí recrear el contenedor: `docker compose up -d`.

## 7. Variables de entorno

No hay `.env.example`; la lista sale del código y del compose. Nunca escribir valores reales en archivos versionados.

Backend (`.env`):
- Base y servidor: `DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `FRONTEND_URL`, `IP_LOCAL`
- Auth: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Mails: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. Sin definir van a `mailpit`; para mandar mails
  reales se cargan los datos del servicio de envío
- Mercado Pago: `MP_ACCESS_TOKEN`, `PUBLIC_BACKEND_URL`, `NGROK_AUTHTOKEN`, `COMPOSE_PROFILES`
- IA: `IA_PROVEEDOR` (`mock` o `gemini`), `IA_API_KEY`, `IA_MODELO`, `IA_MODELO_RESPALDO`
- Elit: `ELIT_USER_ID`, `ELIT_TOKEN`, `ELIT_API_URL`, `ELIT_SYNC_INTERVALO_MIN`
- Dólar: `COTIZACION_TIPO`, `COTIZACION_INTERVALO_MIN`, `COTIZACION_REINTENTO_MIN`, `COTIZACION_MAX_HORAS`
- Docker: `FRONTEND_DIR` (ruta del front). `EN_DOCKER` la define el compose.

Frontend (`.env`): `VITE_API_URL`.

## 8. Convenciones

- Nombres, comentarios y mensajes en **español** (rioplatense con el usuario). Comentarios cortos que explican el porqué.
- Backend: `recurso.controller.ts`, `recurso.validation.ts`, `recurso.types.ts`. Frontend: componentes en PascalCase y
  servicios en camelCase.
- Prisma: modelos en PascalCase y campos en camelCase, con `@map`/`@@map` a snake_case.
- Errores del backend: `throw new AppError(status, mensaje, codigo?)`. `errorHandler` responde `{ error, codigo? }`, y los
  de Zod como 400. Express 5 captura los errores de funciones async: no hace falta `try/catch` para reenviarlos.
- Validar la entrada con un esquema de `src/validations/`. Hay controllers viejos que validan a mano.
- Usar la instancia de Prisma de `src/utils/prisma.ts`; no crear otra.
- El id del usuario sale de `req.usuario!.id` (es string: convertir con `Number`), **nunca del body ni de la URL**.
- Precios: usar siempre `src/utils/iva.ts` (IVA y ofertas); no recalcular a mano.
- Front: textos con `t("clave")` cargados en **es y en**; colores de la paleta (`bg-primary`, `text-ink`), no hex sueltos.
- Los tipos de la API están copiados a mano en `services/` del front: si cambia una respuesta, actualizar los dos repos.

## 9. Reglas importantes

Consultar **antes** de:
- **Pagos**: tocar `checkout`, `webhooks`, `ventas.controller.ts`, `iva.ts` o `refrescarAntesDePagar`. El webhook consulta
  el pago a Mercado Pago y no duplica ventas (`idPagoMp`): mantener las dos cosas. No cambiar el formato de
  `external_reference`, del que depende el registro de la venta.
- **Autenticación**: tocar `src/lib/auth.ts`, `src/middlewares/auth.ts`, roles o los modelos de sesión y cuenta.
- **Base de datos**: borrar o renombrar columnas, o editar migraciones ya aplicadas (se crea una nueva).
- **Borrar datos**: `demo:reset`, `prisma migrate reset`, `docker compose down -v` o vaciar `uploads/`.
- Agregar dependencias, o cambiar puertos o servicios del compose.

Cuidados:
- **`.env`**: no mostrar valores, no commitear, no modificar sin avisar.
- **Datos de clientes**: no loguearlos ni exponerlos. `uploads/documentos` no puede ser pública. Cada usuario ve solo lo suyo.
- **Elit**: la API tiene un límite mensual de consultas; no llamarla desde pantallas ni en bucles. El cliente no debe
  ver el origen Elit ni los costos.
- **IA**: la clave tiene cupo; para probar, usar `IA_PROVEEDOR=mock`.

Problemas conocidos (no copiar estos patrones):
- `crearOrdenCarrito` toma el id del usuario del body, y `favoritos.controller.ts` de la URL sin comprobar que sea el
  de la sesión: un usuario logueado puede operar sobre datos de otro.
- `checkout.controller.ts` usa un dominio de ngrok fijo si falta `PUBLIC_BACKEND_URL`.
- El front tiene dos configuraciones de i18n: `src/locales/index.ts` (la principal) y `src/i18n.js` (solo en `Captura`).

Estado del proyecto:
- Todavía no hay producción: el deploy se hace cuando se terminen algunas cosas pendientes. Antes hay que resolver las URLs
  fijas (sección 3) y los problemas conocidos de arriba.
- Los mails de cuenta (confirmar correo, restablecer contraseña) todavía van a `mailpit`: falta elegir el servicio de envío.
  En producción definir `NODE_ENV=production`: sin eso Better Auth no limita los intentos ni los pedidos de mails.
- Las credenciales de Mercado Pago son **de prueba**. Al pasar a las reales, revisar todo el flujo de pago con Lucas.
- La rama `mama-test` es la que ve el **cliente** (la mamá de Lucas): no subir ahí cosas a medio terminar.
- A confirmar: de qué rama sale el trabajo nuevo (`main` o `docker-test`) y dónde se va a hacer el deploy.
