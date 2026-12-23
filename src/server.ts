import "dotenv/config";
import express from "express";
import cors from "cors";
import { errorHandler } from "./middlewares/errorHandler";
import { apiRouter } from "./routes";
import { auth } from "./lib/auth";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { iniciarCronCotizacion } from "./utils/cotizacion";
import { iniciarCronProveedor } from "./utils/proveedor";
import { CARPETA_IMAGENES } from "./middlewares/subirImagen";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use(express.json());

// Muestra cada request en consola: "GET /health"
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// Solo desarrollo: MP vuelve por ngrok (que llega a este BE) y, si FRONTEND_URL esta definida en el .env
// (ej. http://localhost:5173), se reenvia al FE conservando la query. Sin la variable no hace nada.
if (process.env.FRONTEND_URL) {
  const frontend = process.env.FRONTEND_URL.replace(/\/$/, "");
  app.get("/checkout/:estado", (req, res) => {
    res.redirect(`${frontend}${req.originalUrl}`);
  });
}

// Imagenes de productos subidas por el admin: http://localhost:3000/uploads/imagenes/xxx.webp
// Solo se sirve la carpeta de imagenes: uploads/documentos (facturas y presupuestos) no es publica.
// Los SVG (banners del carrusel) se sirven sin permiso para ejecutar nada, aunque se abran directo en el navegador.
app.use(
  "/uploads/imagenes",
  express.static(CARPETA_IMAGENES, {
    maxAge: "7d",
    setHeaders: (res, archivo) => {
      if (archivo.endsWith(".svg")) {
        res.setHeader("Content-Security-Policy", "default-src 'none'; img-src data:; style-src 'unsafe-inline'");
        res.setHeader("X-Content-Type-Options", "nosniff");
      }
    },
  }),
);

app.use("/api", apiRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  iniciarCronCotizacion();
  iniciarCronProveedor();
});
