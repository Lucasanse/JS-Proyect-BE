-- Ofertas y destacados en los productos
ALTER TABLE "productos"
  ADD COLUMN "destacado" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "oferta_tipo" TEXT,
  ADD COLUMN "oferta_valor" DECIMAL(10,2),
  ADD COLUMN "oferta_inicio" TIMESTAMP(3),
  ADD COLUMN "oferta_fin" TIMESTAMP(3);

-- La oferta es PORCENTAJE (valor 1 a 99) o PRECIO_FINAL (valor > 0), y el fin no puede ser antes del inicio
ALTER TABLE "productos" ADD CONSTRAINT "productos_oferta_check" CHECK (
  ("oferta_tipo" IS NULL AND "oferta_valor" IS NULL)
  OR ("oferta_tipo" = 'PORCENTAJE' AND "oferta_valor" > 0 AND "oferta_valor" < 100)
  OR ("oferta_tipo" = 'PRECIO_FINAL' AND "oferta_valor" > 0)
);
ALTER TABLE "productos" ADD CONSTRAINT "productos_oferta_fechas_check" CHECK (
  "oferta_inicio" IS NULL OR "oferta_fin" IS NULL OR "oferta_inicio" < "oferta_fin"
);

CREATE INDEX "productos_destacado_idx" ON "productos"("destacado");

-- Carrusel de imagenes del inicio
CREATE TABLE "slides_carrusel" (
    "id_slide" SERIAL NOT NULL,
    "imagen_url" TEXT NOT NULL,
    "titulo" TEXT,
    "subtitulo" TEXT,
    "enlace" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "slides_carrusel_pkey" PRIMARY KEY ("id_slide")
);
