# JS Proyect - Backend

## Levantar toda la app con Docker

Solo hace falta Docker Desktop abierto, el repo del front al lado de este (`../JS-Proyect-FE`) y el `.env` de este repo.
No hay que instalar Node ni correr `npm install`. Desde esta carpeta:

```
docker compose up -d --build
```

- App: <http://localhost:5173> · API: <http://localhost:3000> · Postgres: `localhost:5433`
- Al arrancar aplica las migraciones. Si la base está vacía, además carga los datos de la demo (la primera vez tarda un poco más).
- Los datos quedan en el volumen `db_data` y las imágenes en `uploads/`: son los mismos que usa `npm run dev`.
- Ver logs: `docker compose logs -f backend`. Apagar todo: `docker compose down` (con `-v` **también borra la base**).
- Después de cambiar código o el `.env`, volver a correr el mismo comando.
- Usa los puertos 3000 y 5173: no se puede tener `npm run dev` abierto a la vez. Para trabajar con `npm run dev`, `npm run docker:up` levanta solo la base.
- **QR para el celular:** desde Docker no se puede detectar la IP de la PC. Poné `IP_LOCAL=192.168.x.x` en el `.env` (la que muestra `ipconfig`). Si la PC cambia de red o de IP, hay que actualizarla y volver a levantar la app.
- **Mercado Pago:** ngrok también corre en Docker. En el `.env`: `COMPOSE_PROFILES=ngrok`, `NGROK_AUTHTOKEN=` (tu token de <https://dashboard.ngrok.com/get-started/your-authtoken>) y `PUBLIC_BACKEND_URL=` (tu dominio de ngrok, con `https://`). Sin `COMPOSE_PROFILES`, ngrok no se levanta. Los pedidos que llegan se ven en <http://localhost:4040>. No puede haber otro ngrok abierto con el mismo dominio.

## Demo: base de datos con datos listos para presentar

El seed deja la app con un catálogo completo y actividad cargada (ventas, servicio técnico, favoritos,
notificaciones), para que los dashboards y reportes se vean con datos. **Todo funciona sin internet**:
las imágenes están en el repo y las sirve este backend.

### Comandos

Con la base levantada (`npm run docker:up`):

| Comando | Qué hace |
|---|---|
| `npm run demo:reset` | **Antes de presentar.** Borra la base, vuelve a aplicar las migraciones, vacía `uploads/` (imágenes subidas y PDF) y corre el seed. Deja la demo "limpia". |
| `npm run demo:setup` | Para una base vacía (recién creada): aplica las migraciones y corre el seed. No borra nada. |
| `npm run seed` | Solo el seed. Se puede correr las veces que se quiera: no duplica nada. |

> `demo:reset` borra **todos** los datos de la base del `.env` (es `prisma migrate reset`). No lo uses contra una base que tenga datos que quieras conservar.

> Si la base ya tenía una versión anterior del catálogo demo, corré `demo:reset`: `npm run seed` solo agrega los productos que faltan (los busca por nombre), así que los que cambiaron de nombre quedarían duplicados.

### Usuarios

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@admin.com` | `admin` |
| Cliente de prueba (con compras, servicios técnicos, favoritos y un armado guardado) | `user@user.com` | `user` |
| Resto de los clientes (30 en total) | p. ej. `maria@cliente.com`, `sofia.martinez@gmail.com` | `cliente` |

`john@cliente.com` usa la app en inglés y `carlos@cliente.com` está deshabilitado (para mostrar el bloqueo de cuentas).

### Qué carga

- **369 productos** en las 19 categorías (ninguna queda vacía; "Random" ahora se llama "Accesorios" y el seed la renombra en bases viejas), con precio, stock (algunos sin stock), descripción y traducción al inglés. Los componentes de PC traen sus especificaciones técnicas (socket, tipo de RAM, largo de GPU, potencia...), que usa el armador para la compatibilidad.
- **30 clientes** con nombres, correos, direcciones y teléfonos variados, registrados a lo largo del último año.
- **~550 ventas** del último año, repartidas entre los clientes, con más movimiento en los últimos meses. Las viejas están retiradas o canceladas; las de los últimos días, pagadas, en preparación o listas para entregar. Algunas son armados de PC completos con el servicio de armado. La factura en PDF se genera la primera vez que se pide.
- **~190 solicitudes de servicio técnico** en todos los estados (pendiente, esperando equipo, en revisión, en reparación, resuelta, rechazada, cerrada), con su historial de estados y las respuestas del técnico.
- Favoritos y notificaciones de los últimos días (para el admin y para los clientes).
- **Vidriera del inicio**: 16 ofertas (14 vigentes, una programada para dentro de 2 días y una vencida ayer, para mostrar que vuelve al precio normal), 10 productos destacados, 12 nuevos ingresos (los últimos productos cargados) y los 3 banners del carrusel (`prisma/seed/vidriera.ts`). Se cargan una sola vez: si el admin ya cargó ofertas, destacados, nuevos ingresos o imágenes, el seed no los toca.

Los datos se generan con una semilla fija: después de `demo:reset` siempre quedan los mismos. Las fechas son relativas al día en que se corre, así siempre hay actividad reciente.

### Imágenes

- Las fotos de productos están en `prisma/demo/imagenes/` (en el repo), normalizadas: JPG cuadrado de 800×800 con fondo blanco y el producto centrado, para que se vean parejas en el catálogo y en el detalle. Si algún producto no tiene foto, el seed genera una ilustración SVG (dibujo de la categoría, marca y nombre).
- El seed las copia a `uploads/imagenes/` y guarda la ruta relativa (`/uploads/imagenes/seed-...`), que sirve este backend. El front la pide a su propio host y Vite la reenvía al backend (proxy de `/uploads` en `vite.config.ts`).
- Las imágenes que sube el admin también se guardan en `uploads/imagenes/`.
- Los banners del carrusel son SVG (diseños de Canva) y están en `prisma/demo/carrusel/`, con las fotos que traen adentro ya comprimidas (de ~14 MB a ~1 MB entre los tres). El seed los copia a `uploads/imagenes/` como `seed-banner-*.svg`.
- En el carrusel el admin también puede subir SVG: se aceptan solo si son dibujos (sin scripts, eventos ni enlaces a otros sitios) y se sirven sin permiso para ejecutar nada. Si un SVG pesa más de 5 MB, el navegador lo pasa a JPG antes de subirlo.
- Si en una base vieja quedaron productos del seed con URLs externas (o con una ilustración que después se reemplazó por una foto), `npm run seed` los pasa a la imagen local. Las imágenes que subió el admin no se tocan.
- En el detalle del producto (y en la vista del armador) se hace clic en la imagen para verla a pantalla completa con zoom.

### Archivos del seed

- `prisma/seed.ts`: orquesta todo.
- `prisma/seed/datos.ts`: categorías, atributos técnicos, catálogo original, servicios y tipos de notificación.
- `prisma/seed/catalogoDemo.ts`: el catálogo extra de la demo.
- `prisma/seed/imagenes.ts`: imágenes locales e ilustraciones.
- `prisma/seed/demo.ts`: clientes, ventas, servicio técnico, favoritos y notificaciones.
- `prisma/seed/vidriera.ts`: ofertas, destacados, nuevos ingresos e imágenes del carrusel del inicio.
- `prisma/limpiarUploads.ts`: vacía `uploads/` en el reset.
