-- Armados recomendados de la guia del armador (/armar-pc/guia): los carga el admin o el seed.
-- CreateTable
CREATE TABLE "armados_recomendados" (
    "id_armado" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_en" TEXT,
    "descripcion" TEXT NOT NULL,
    "descripcion_en" TEXT,
    "icono" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "armados_recomendados_pkey" PRIMARY KEY ("id_armado")
);

-- CreateTable
CREATE TABLE "componentes_armado_recomendado" (
    "id_armado" INTEGER NOT NULL,
    "id_producto" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "componentes_armado_recomendado_pkey" PRIMARY KEY ("id_armado","id_producto")
);

-- AddForeignKey
ALTER TABLE "componentes_armado_recomendado" ADD CONSTRAINT "componentes_armado_recomendado_id_armado_fkey" FOREIGN KEY ("id_armado") REFERENCES "armados_recomendados"("id_armado") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "componentes_armado_recomendado" ADD CONSTRAINT "componentes_armado_recomendado_id_producto_fkey" FOREIGN KEY ("id_producto") REFERENCES "productos"("id_producto") ON DELETE RESTRICT ON UPDATE CASCADE;

